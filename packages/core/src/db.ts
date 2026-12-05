import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import type { SupportedLocalCurrency } from "./constants.js";

const REPO_ROOT_DEFAULT_DB = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../data/clippay.sqlite"
);

export interface CampaignRecord {
  id: string;
  title: string;
  brandName: string;
  sourceVideoUrl: string;
  requiredTag: string;
  ratePer1kUsdt: number;
  maxPerClipUsdt: number;
  totalBudgetUsdt: number;
  spentUsdt: number;
  altanaWalletAddress: string;
  altanaSessionId: string;
  sessionStatus: "active" | "revoked" | "expired";
  expiryUnix: number;
  allowPreExistingVideo: boolean;
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  campaignId: string;
  videoId: string;
  videoUrl: string;
  videoTitle: string;
  channelTitle: string;
  thumbnailUrl: string;
  clipperAgentId: string;
  clipperHumanNullifier: string;
  clipperWallet: string;
  payoutCurrency: SupportedLocalCurrency;
  verifiedViews: number;
  paidDeltaViews: number;
  payoutUsdt: number;
  payoutLocalFormatted: string;
  status: "paid" | "rejected" | "reverted_by_altana";
  rejectionReason: string | null;
  x402FeeWaived: boolean;
  x402TxHash: string | null;
  textileTxHash: string | null;
  erc8004TxHash: string | null;
  erc8021Verified: boolean;
  createdAt: string;
}

export interface ProofRecord {
  id: string;
  category:
    | "erc8004_register"
    | "erc8004_reputation"
    | "x402_settlement"
    | "textile_fx_payout"
    | "altana_session_grant"
    | "altana_cap_revert"
    | "altana_session_revoke"
    | "self_bot_block";
  label: string;
  txHash: string | null;
  celoscanUrl: string | null;
  erc8021Verified: boolean;
  detailsJson: string;
  createdAt: string;
}

export class ClipPayDatabase {
  private db: DatabaseSync;

  constructor(dbPath: string = process.env.CLIPPAY_DB_PATH ?? REPO_ROOT_DEFAULT_DB) {
    const resolved = path.isAbsolute(dbPath)
      ? dbPath
      : dbPath === "./data/clippay.sqlite"
        ? REPO_ROOT_DEFAULT_DB
        : path.resolve(dbPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    this.db = new DatabaseSync(resolved);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        brand_name TEXT NOT NULL,
        source_video_url TEXT NOT NULL,
        required_tag TEXT NOT NULL,
        rate_per_1k_usdt REAL NOT NULL,
        max_per_clip_usdt REAL NOT NULL,
        total_budget_usdt REAL NOT NULL,
        spent_usdt REAL NOT NULL DEFAULT 0,
        altana_wallet_address TEXT NOT NULL,
        altana_session_id TEXT NOT NULL,
        session_status TEXT NOT NULL DEFAULT 'active',
        expiry_unix INTEGER NOT NULL,
        allow_pre_existing_video INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        video_url TEXT NOT NULL,
        video_title TEXT NOT NULL,
        channel_title TEXT NOT NULL,
        thumbnail_url TEXT NOT NULL,
        clipper_agent_id TEXT NOT NULL,
        clipper_human_nullifier TEXT NOT NULL,
        clipper_wallet TEXT NOT NULL,
        payout_currency TEXT NOT NULL,
        verified_views INTEGER NOT NULL,
        paid_delta_views INTEGER NOT NULL,
        payout_usdt REAL NOT NULL,
        payout_local_formatted TEXT NOT NULL,
        status TEXT NOT NULL,
        rejection_reason TEXT,
        x402_fee_waived INTEGER NOT NULL DEFAULT 0,
        x402_tx_hash TEXT,
        textile_tx_hash TEXT,
        erc8004_tx_hash TEXT,
        erc8021_verified INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
      );

      CREATE TABLE IF NOT EXISTS proofs (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        label TEXT NOT NULL,
        tx_hash TEXT,
        celoscan_url TEXT,
        erc8021_verified INTEGER NOT NULL DEFAULT 0,
        details_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_submissions_video ON submissions(campaign_id, video_id);
      CREATE INDEX IF NOT EXISTS idx_submissions_nullifier ON submissions(campaign_id, clipper_human_nullifier);
    `);
  }

  createCampaign(input: Omit<CampaignRecord, "spentUsdt" | "sessionStatus" | "createdAt">): CampaignRecord {
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO campaigns (
        id, title, brand_name, source_video_url, required_tag,
        rate_per_1k_usdt, max_per_clip_usdt, total_budget_usdt, spent_usdt,
        altana_wallet_address, altana_session_id, session_status,
        expiry_unix, allow_pre_existing_video, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'active', ?, ?, ?)
    `);
    stmt.run(
      input.id,
      input.title,
      input.brandName,
      input.sourceVideoUrl,
      input.requiredTag,
      input.ratePer1kUsdt,
      input.maxPerClipUsdt,
      input.totalBudgetUsdt,
      input.altanaWalletAddress,
      input.altanaSessionId,
      input.expiryUnix,
      input.allowPreExistingVideo ? 1 : 0,
      createdAt
    );

    return {
      ...input,
      spentUsdt: 0,
      sessionStatus: "active",
      createdAt,
    };
  }

  listCampaigns(): CampaignRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM campaigns ORDER BY created_at DESC`)
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapCampaign(r));
  }

  getCampaign(id: string): CampaignRecord | null {
    const row = this.db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? this.mapCampaign(row) : null;
  }

  updateCampaignSpent(id: string, deltaUsdt: number): void {
    this.db
      .prepare(`UPDATE campaigns SET spent_usdt = spent_usdt + ? WHERE id = ?`)
      .run(deltaUsdt, id);
  }

  setCampaignSessionStatus(id: string, status: "active" | "revoked" | "expired"): void {
    this.db.prepare(`UPDATE campaigns SET session_status = ? WHERE id = ?`).run(status, id);
  }

  getPreviouslyPaidViews(campaignId: string, videoId: string): number {
    const row = this.db
      .prepare(
        `SELECT COALESCE(SUM(paid_delta_views), 0) AS total_paid
         FROM submissions
         WHERE campaign_id = ? AND video_id = ? AND status = 'paid'`
      )
      .get(campaignId, videoId) as { total_paid?: number } | undefined;
    return Number(row?.total_paid ?? 0);
  }

  getVideoOwnerNullifier(campaignId: string, videoId: string): string | null {
    const row = this.db
      .prepare(
        `SELECT clipper_human_nullifier
         FROM submissions
         WHERE campaign_id = ? AND video_id = ? AND status = 'paid'
         LIMIT 1`
      )
      .get(campaignId, videoId) as { clipper_human_nullifier?: string } | undefined;
    return row?.clipper_human_nullifier ?? null;
  }

  getPaidSubmissionCountByAgent(clipperAgentId: string): number {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM submissions WHERE clipper_agent_id = ? AND status = 'paid'`
      )
      .get(clipperAgentId) as { cnt?: number } | undefined;
    return Number(row?.cnt ?? 0);
  }

  recordSubmission(sub: Omit<SubmissionRecord, "createdAt">): SubmissionRecord {
    const createdAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO submissions (
          id, campaign_id, video_id, video_url, video_title, channel_title, thumbnail_url,
          clipper_agent_id, clipper_human_nullifier, clipper_wallet, payout_currency,
          verified_views, paid_delta_views, payout_usdt, payout_local_formatted,
          status, rejection_reason, x402_fee_waived, x402_tx_hash, textile_tx_hash,
          erc8004_tx_hash, erc8021_verified, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        sub.id,
        sub.campaignId,
        sub.videoId,
        sub.videoUrl,
        sub.videoTitle,
        sub.channelTitle,
        sub.thumbnailUrl,
        sub.clipperAgentId,
        sub.clipperHumanNullifier,
        sub.clipperWallet,
        sub.payoutCurrency,
        sub.verifiedViews,
        sub.paidDeltaViews,
        sub.payoutUsdt,
        sub.payoutLocalFormatted,
        sub.status,
        sub.rejectionReason,
        sub.x402FeeWaived ? 1 : 0,
        sub.x402TxHash,
        sub.textileTxHash,
        sub.erc8004TxHash,
        sub.erc8021Verified ? 1 : 0,
        createdAt
      );
    return { ...sub, createdAt };
  }

  listSubmissions(campaignId?: string): SubmissionRecord[] {
    const rows = (
      campaignId
        ? this.db
            .prepare(`SELECT * FROM submissions WHERE campaign_id = ? ORDER BY created_at DESC`)
            .all(campaignId)
        : this.db.prepare(`SELECT * FROM submissions ORDER BY created_at DESC LIMIT 50`).all()
    ) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      campaignId: String(r.campaign_id),
      videoId: String(r.video_id),
      videoUrl: String(r.video_url),
      videoTitle: String(r.video_title),
      channelTitle: String(r.channel_title),
      thumbnailUrl: String(r.thumbnail_url),
      clipperAgentId: String(r.clipper_agent_id),
      clipperHumanNullifier: String(r.clipper_human_nullifier),
      clipperWallet: String(r.clipper_wallet),
      payoutCurrency: String(r.payout_currency) as SupportedLocalCurrency,
      verifiedViews: Number(r.verified_views),
      paidDeltaViews: Number(r.paid_delta_views),
      payoutUsdt: Number(r.payout_usdt),
      payoutLocalFormatted: String(r.payout_local_formatted),
      status: String(r.status) as SubmissionRecord["status"],
      rejectionReason: r.rejection_reason ? String(r.rejection_reason) : null,
      x402FeeWaived: Boolean(r.x402_fee_waived),
      x402TxHash: r.x402_tx_hash ? String(r.x402_tx_hash) : null,
      textileTxHash: r.textile_tx_hash ? String(r.textile_tx_hash) : null,
      erc8004TxHash: r.erc8004_tx_hash ? String(r.erc8004_tx_hash) : null,
      erc8021Verified: Boolean(r.erc8021_verified),
      createdAt: String(r.created_at),
    }));
  }

  recordProof(proof: Omit<ProofRecord, "createdAt">): ProofRecord {
    const createdAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO proofs (
          id, category, label, tx_hash, celoscan_url, erc8021_verified, details_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        proof.id,
        proof.category,
        proof.label,
        proof.txHash,
        proof.celoscanUrl,
        proof.erc8021Verified ? 1 : 0,
        proof.detailsJson,
        createdAt
      );
    return { ...proof, createdAt };
  }

  listProofs(): ProofRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM proofs ORDER BY created_at DESC LIMIT 100`)
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      category: String(r.category) as ProofRecord["category"],
      label: String(r.label),
      txHash: r.tx_hash ? String(r.tx_hash) : null,
      celoscanUrl: r.celoscan_url ? String(r.celoscan_url) : null,
      erc8021Verified: Boolean(r.erc8021_verified),
      detailsJson: String(r.details_json),
      createdAt: String(r.created_at),
    }));
  }

  close(): void {
    this.db.close();
  }

  private mapCampaign(r: Record<string, unknown>): CampaignRecord {
    return {
      id: String(r.id),
      title: String(r.title),
      brandName: String(r.brand_name),
      sourceVideoUrl: String(r.source_video_url),
      requiredTag: String(r.required_tag),
      ratePer1kUsdt: Number(r.rate_per_1k_usdt),
      maxPerClipUsdt: Number(r.max_per_clip_usdt),
      totalBudgetUsdt: Number(r.total_budget_usdt),
      spentUsdt: Number(r.spent_usdt),
      altanaWalletAddress: String(r.altana_wallet_address),
      altanaSessionId: String(r.altana_session_id),
      sessionStatus: String(r.session_status) as CampaignRecord["sessionStatus"],
      expiryUnix: Number(r.expiry_unix),
      allowPreExistingVideo: Boolean(r.allow_pre_existing_video),
      createdAt: String(r.created_at),
    };
  }
}
