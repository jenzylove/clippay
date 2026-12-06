import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { SupportedLocalCurrency } from "./constants.js";

function resolveDefaultLocalDbPath(): string {
  const cwd = process.cwd();
  const rootCandidate = path.resolve(cwd, "../../data/clippay.sqlite");
  if (fs.existsSync(path.resolve(cwd, "../../package.json")) && path.basename(cwd) === "api") {
    return rootCandidate;
  }
  return path.resolve(cwd, "data/clippay.sqlite");
}

interface SqliteStatementLike {
  run: (...args: unknown[]) => unknown;
  get: (...args: unknown[]) => unknown;
  all: (...args: unknown[]) => unknown[];
}

interface SqliteDbLike {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementLike;
  close: () => void;
}

function tryOpenNodeSqlite(filePath: string): SqliteDbLike | null {
  try {
    const req = createRequire(path.join(process.cwd(), "package.json"));
    const mod = req("node:sqlite") as { DatabaseSync?: new (p: string) => SqliteDbLike };
    if (!mod?.DatabaseSync) return null;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const db = new mod.DatabaseSync(filePath);
    db.exec("PRAGMA journal_mode = WAL;");
    return db;
  } catch {
    return null;
  }
}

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
  sessionStatus: "active" | "revoked" | "expired" | "awaiting_funds";
  expiryUnix: number;
  allowPreExistingVideo: boolean;
  createdAt: string;
  postBonusUsdt?: number;
  minChannelAgeDays?: number;
  minChannelSubscribers?: number;
  unverifiedMaxPerClipUsdt?: number;
  requireSelfVerified?: boolean;
  humanDailyCapUsdt?: number;
  /** Outside brand funding: the wallet the brand pays from, and the deposit that made it live */
  funderWallet?: string;
  fundingAmountAtomic?: string;
  fundingFromBlock?: string;
  fundingTxHash?: string;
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
  status: "paid" | "pending" | "rejected" | "reverted_by_altana";
  rejectionReason: string | null;
  x402FeeWaived: boolean;
  x402TxHash: string | null;
  textileTxHash: string | null;
  erc8004TxHash: string | null;
  erc8021Verified: boolean;
  createdAt: string;
  channelId?: string;
  bonusUsdt?: number;
  /** Self human nullifier behind the payout wallet, when verified */
  humanNullifier?: string;
  /** Measured time from the claim request to the payout transaction confirming */
  settledInMs?: number;
  /** Who triggered the payout: the clipper, the agent's own re-check, or a judge pass */
  paidBy?: "claim" | "watch" | "judge";
  judgePass?: string;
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
    | "self_bot_block"
    | "brand_funding"
    | "agent_data_purchase";
  label: string;
  txHash: string | null;
  celoscanUrl: string | null;
  erc8021Verified: boolean;
  detailsJson: string;
  createdAt: string;
}

/**
 * Verified Celo Mainnet (42220) transactions already settled on-chain by ClipPay.
 * Hydrated ONLY in ephemeral serverless deployments (VERCEL=1) where local SQLite is not persisted.
 */
export const VERIFIED_MAINNET_PROOFS: Array<Omit<ProofRecord, "createdAt">> = [
  {
    id: "prf_mainnet_x402_01",
    category: "x402_settlement",
    label: "Setup test: x402 payment ($0.02 USDC) from the vault to our own fee wallet",
    txHash: "0xd36136052849d828739cafe4ac85d171cfabf2ed25583053e0b2c308c9f4e1e6",
    celoscanUrl: "https://celoscan.io/tx/0xd36136052849d828739cafe4ac85d171cfabf2ed25583053e0b2c308c9f4e1e6",
    erc8021Verified: false,
    detailsJson: JSON.stringify({ agentId: "266", facilitator: "https://api.x402.celo.org" }),
  },
  {
    id: "prf_mainnet_fx_idrx",
    category: "textile_fx_payout",
    label: "Setup test: $1.00 USD₮ swapped to 18,511.45 IDRX and sent to our own wallet",
    txHash: "0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b",
    celoscanUrl: "https://celoscan.io/tx/0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b",
    erc8021Verified: true,
    detailsJson: JSON.stringify({ corridor: "USDT-IDRX", codes: ["altana", "celo_7acee0d9c819"] }),
  },
  {
    id: "prf_mainnet_fx_cngn",
    category: "textile_fx_payout",
    label: "Setup test: $1.00 USD₮ swapped to 1,456.13 cNGN and sent to our own wallet",
    txHash: "0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7",
    celoscanUrl: "https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7",
    erc8021Verified: true,
    detailsJson: JSON.stringify({ corridor: "USDT-cNGN", codes: ["altana", "celo_7acee0d9c819"] }),
  },
  {
    id: "prf_mainnet_altana_grant",
    category: "altana_session_grant",
    label: "Altana session key granted: $10 a day USD₮ cap, allowlist of 6 corridors, 7 day expiry",
    txHash: "0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee",
    celoscanUrl: "https://celoscan.io/tx/0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee",
    erc8021Verified: false,
    detailsJson: JSON.stringify({ wallet: "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da" }),
  },
  {
    id: "prf_mainnet_altana_revoke_live",
    category: "altana_session_revoke",
    label: "Altana revoke of the session key that made the payouts above; its next call was refused (key unknown)",
    txHash: "0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f",
    celoscanUrl: "https://celoscan.io/tx/0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f",
    erc8021Verified: false,
    detailsJson: JSON.stringify({
      revokedKeyHash: "0xcb3c114ee6efe9653580be565618e9f93a7763f299a9867732cb7b7be7dac867",
      refusalAfterRevoke: "Key hash 0xcb3c114ee6efe9653580be565618e9f93a7763f299a9867732cb7b7be7dac867 is unknown.",
    }),
  },
  {
    id: "prf_mainnet_altana_grant_live",
    category: "altana_session_grant",
    label: "Fresh Altana session key for the live campaign: $10 a day USD₮ cap, allowlist, 14 day expiry",
    txHash: "0xab0615fafc2844917820fb23af31d4483543de56865274a4b121734269853f4a",
    celoscanUrl: "https://celoscan.io/tx/0xab0615fafc2844917820fb23af31d4483543de56865274a4b121734269853f4a",
    erc8021Verified: false,
    detailsJson: JSON.stringify({ wallet: "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da" }),
  },
  {
    id: "prf_mainnet_erc8004_creator",
    category: "erc8004_register",
    label: "ERC-8004 agent #10265 registered (team key, Self agent #266)",
    txHash: "0x95724055f1b07eeb7d833a703cc250bf4d39fcc1ffe248f25b408212ebdbf67c",
    celoscanUrl: "https://celoscan.io/tx/0x95724055f1b07eeb7d833a703cc250bf4d39fcc1ffe248f25b408212ebdbf67c",
    erc8021Verified: true,
    detailsJson: JSON.stringify({ agentId: "10265", selfAgentId: "266" }),
  },
  {
    id: "prf_mainnet_erc8004_verifier",
    category: "erc8004_register",
    label: "ERC-8004 verifier agent #10262 registered",
    txHash: "0x7598713a8c3431f68c110c6d01bf119306ccf3819fb4ecb36ac7897fe11e0912",
    celoscanUrl: "https://celoscan.io/tx/0x7598713a8c3431f68c110c6d01bf119306ccf3819fb4ecb36ac7897fe11e0912",
    erc8021Verified: true,
    detailsJson: JSON.stringify({ agentId: "10262" }),
  },
];

/**
 * The one live campaign ClipPay runs on mainnet. Funded by the ClipPay vault, paid to outside clippers.
 */
export const LIVE_CAMPAIGN_SEED = {
  id: "camp_clippay_launch",
  title: "Make a Short about paying people on Celo",
  brandName: "ClipPay",
  sourceVideoUrl: "https://clippay-jet.vercel.app",
  requiredTag: "@celo",
  ratePer1kUsdt: 2,
  postBonusUsdt: 1,
  minChannelAgeDays: 30,
  minChannelSubscribers: 25,
  maxPerClipUsdt: 3,
  unverifiedMaxPerClipUsdt: 1.5,
  requireSelfVerified: true,
  humanDailyCapUsdt: 5,
  totalBudgetUsdt: 10,
  allowPreExistingVideo: true,
  createdAt: "2026-12-05T23:00:00.000Z",
  expiryUnix: Math.floor(Date.parse("2026-12-19T23:00:00.000Z") / 1000),
} as const;

export interface WatchedClip {
  campaignId: string;
  videoUrl: string;
  clipperWallet: string;
  payoutCurrency: SupportedLocalCurrency;
  addedAt: string;
  lastCheckedAt: string | null;
}

export interface LedgerState {
  campaigns: CampaignRecord[];
  submissions: SubmissionRecord[];
  proofs: ProofRecord[];
  watched?: WatchedClip[];
}

/** A separate small budget for judge passes, so judge payouts never mix with real clippers' numbers. */
export const JUDGE_CAMPAIGN_ID = "camp_judge_pass";

export class ClipPayDatabase {
  private db: SqliteDbLike | null;
  private memCampaigns = new Map<string, CampaignRecord>();
  private memSubmissions: SubmissionRecord[] = [];
  private memProofs: ProofRecord[] = [];
  private memWatched: WatchedClip[] = [];

  constructor(dbPath?: string, options: { memoryOnly?: boolean } = {}) {
    const isVercel = process.env.VERCEL === "1";
    if (options.memoryOnly) {
      this.db = null;
      return;
    }
    const localDefault = resolveDefaultLocalDbPath();
    const chosen =
      dbPath ??
      process.env.CLIPPAY_DB_PATH ??
      (isVercel ? "/tmp/clippay.sqlite" : localDefault);

    const resolved = path.isAbsolute(chosen)
      ? chosen
      : chosen === "./data/clippay.sqlite"
        ? isVercel
          ? "/tmp/clippay.sqlite"
          : localDefault
        : path.resolve(chosen);

    this.db = tryOpenNodeSqlite(resolved);
    if (this.db) {
      this.migrate();
    }

    if (isVercel && process.env.VITEST !== "true") {
      this.hydrateVerifiedMainnetStateIfEmpty();
    }
  }

  private hydrateVerifiedMainnetStateIfEmpty(): void {
    this.ensureLiveCampaign();
  }

  /** Creates the live campaign once if the ledger does not have it yet. */
  ensureLiveCampaign(): void {
    if (!this.getCampaign(JUDGE_CAMPAIGN_ID)) {
      const judge = this.createCampaign({
        id: JUDGE_CAMPAIGN_ID,
        title: "Judge pass",
        brandName: "ClipPay",
        sourceVideoUrl: "https://clippay-jet.vercel.app",
        requiredTag: "",
        ratePer1kUsdt: 0,
        maxPerClipUsdt: 1,
        totalBudgetUsdt: 10,
        postBonusUsdt: 1,
        altanaWalletAddress:
          process.env.ALTANA_WALLET_ADDRESS?.trim() || "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da",
        altanaSessionId: "env_session",
        expiryUnix: LIVE_CAMPAIGN_SEED.expiryUnix,
        allowPreExistingVideo: true,
      });
      if (!this.db) this.memCampaigns.set(judge.id, judge);
    }
    const existing = this.getCampaign(LIVE_CAMPAIGN_SEED.id);
    if (existing) {
      // Rules come from code; spend, status and history come from the ledger.
      if (!this.db) {
        this.memCampaigns.set(existing.id, {
          ...existing,
          title: LIVE_CAMPAIGN_SEED.title,
          requiredTag: LIVE_CAMPAIGN_SEED.requiredTag,
          ratePer1kUsdt: LIVE_CAMPAIGN_SEED.ratePer1kUsdt,
          maxPerClipUsdt: LIVE_CAMPAIGN_SEED.maxPerClipUsdt,
          totalBudgetUsdt: LIVE_CAMPAIGN_SEED.totalBudgetUsdt,
          postBonusUsdt: LIVE_CAMPAIGN_SEED.postBonusUsdt,
          minChannelAgeDays: LIVE_CAMPAIGN_SEED.minChannelAgeDays,
          minChannelSubscribers: LIVE_CAMPAIGN_SEED.minChannelSubscribers,
          unverifiedMaxPerClipUsdt: LIVE_CAMPAIGN_SEED.unverifiedMaxPerClipUsdt,
          requireSelfVerified: LIVE_CAMPAIGN_SEED.requireSelfVerified,
          humanDailyCapUsdt: LIVE_CAMPAIGN_SEED.humanDailyCapUsdt,
          allowPreExistingVideo: LIVE_CAMPAIGN_SEED.allowPreExistingVideo,
        });
      }
      // Test drafts that were never funded do not belong on the public list
      for (const [id, c] of this.memCampaigns) {
        if (c.sessionStatus === "awaiting_funds") this.memCampaigns.delete(id);
      }
      return;
    }
    const created = this.createCampaign({
      id: LIVE_CAMPAIGN_SEED.id,
      title: LIVE_CAMPAIGN_SEED.title,
      brandName: LIVE_CAMPAIGN_SEED.brandName,
      sourceVideoUrl: LIVE_CAMPAIGN_SEED.sourceVideoUrl,
      requiredTag: LIVE_CAMPAIGN_SEED.requiredTag,
      ratePer1kUsdt: LIVE_CAMPAIGN_SEED.ratePer1kUsdt,
      maxPerClipUsdt: LIVE_CAMPAIGN_SEED.maxPerClipUsdt,
      totalBudgetUsdt: LIVE_CAMPAIGN_SEED.totalBudgetUsdt,
      postBonusUsdt: LIVE_CAMPAIGN_SEED.postBonusUsdt,
      minChannelAgeDays: LIVE_CAMPAIGN_SEED.minChannelAgeDays,
      minChannelSubscribers: LIVE_CAMPAIGN_SEED.minChannelSubscribers,
      unverifiedMaxPerClipUsdt: LIVE_CAMPAIGN_SEED.unverifiedMaxPerClipUsdt,
      requireSelfVerified: LIVE_CAMPAIGN_SEED.requireSelfVerified,
      humanDailyCapUsdt: LIVE_CAMPAIGN_SEED.humanDailyCapUsdt,
      altanaWalletAddress:
        process.env.ALTANA_WALLET_ADDRESS?.trim() || "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da",
      altanaSessionId: "env_session",
      expiryUnix: LIVE_CAMPAIGN_SEED.expiryUnix,
      allowPreExistingVideo: LIVE_CAMPAIGN_SEED.allowPreExistingVideo,
    });
    created.createdAt = LIVE_CAMPAIGN_SEED.createdAt;
    if (!this.db) this.memCampaigns.set(created.id, created);
  }

  /** Snapshot of the in memory ledger, for durable storage between serverless runs. */
  exportState(): LedgerState {
    return {
      campaigns: Array.from(this.memCampaigns.values()),
      submissions: this.memSubmissions.slice(),
      proofs: this.memProofs.slice(),
      watched: this.memWatched.slice(),
    };
  }

  importState(state: LedgerState | null): void {
    this.memCampaigns = new Map((state?.campaigns ?? []).map((c) => [c.id, c]));
    this.memSubmissions = (state?.submissions ?? []).slice();
    this.memProofs = (state?.proofs ?? []).slice();
    this.memWatched = (state?.watched ?? []).slice();
    this.ensureLiveCampaign();
  }

  /** Wallet that owns a video in a campaign: the first wallet that was paid for it. */
  getVideoOwnerWallet(campaignId: string, videoId: string): string | null {
    const hit = this.listSubmissions(campaignId).find(
      (s) => s.videoId === videoId && (s.status === "paid" || s.status === "pending")
    );
    return hit?.clipperWallet ?? null;
  }

  /** The agent keeps re-reading a claimed clip and pays new views when they are worth it. */
  watchClip(w: Omit<WatchedClip, "addedAt" | "lastCheckedAt">): void {
    if (this.memWatched.some((x) => x.campaignId === w.campaignId && x.videoUrl === w.videoUrl)) return;
    this.memWatched.push({ ...w, addedAt: new Date().toISOString(), lastCheckedAt: null });
  }

  /** Oldest checked first; clips stop being watched 14 days after they were added. */
  listWatchedClips(): WatchedClip[] {
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    this.memWatched = this.memWatched.filter((w) => Date.parse(w.addedAt) > cutoff);
    return this.memWatched
      .slice()
      .sort((a, b) => (a.lastCheckedAt ?? "").localeCompare(b.lastCheckedAt ?? ""));
  }

  touchWatchedClip(campaignId: string, videoUrl: string, remove = false): void {
    if (remove) {
      this.memWatched = this.memWatched.filter((w) => !(w.campaignId === campaignId && w.videoUrl === videoUrl));
      return;
    }
    const w = this.memWatched.find((x) => x.campaignId === campaignId && x.videoUrl === videoUrl);
    if (w) w.lastCheckedAt = new Date().toISOString();
  }

  isJudgePassUsed(pass: string): boolean {
    return this.memSubmissions.some((s) => (s.status === "paid" || s.status === "pending") && s.judgePass === pass);
  }

  /** The one time bonus is paid once per YouTube channel per campaign. */
  hasChannelReceivedBonus(campaignId: string, channelId: string): boolean {
    return this.listSubmissions(campaignId).some(
      (s) => (s.status === "paid" || s.status === "pending") && s.channelId === channelId && (s.bonusUsdt ?? 0) > 0
    );
  }

  /** What one person (by Self nullifier) was paid today on a bounty, over all their wallets. */
  getHumanPaidTodayUsdt(campaignId: string, humanNullifier: string, now = Date.now()): number {
    const day = new Date(now).toISOString().slice(0, 10);
    return this.listSubmissions(campaignId)
      .filter((s) => (s.status === "paid" || s.status === "pending") && s.humanNullifier === humanNullifier && (s.createdAt ?? "").slice(0, 10) === day)
      .reduce((acc, s) => acc + s.payoutUsdt, 0);
  }

  /** For Self verified clippers the bonus is once per person, across all their wallets and channels. */
  hasHumanReceivedBonus(campaignId: string, humanNullifier: string): boolean {
    return this.listSubmissions(campaignId).some(
      (s) => (s.status === "paid" || s.status === "pending") && s.humanNullifier === humanNullifier && (s.bonusUsdt ?? 0) > 0
    );
  }

  getPreviouslyPaidUsdt(campaignId: string, videoId: string): number {
    return this.listSubmissions(campaignId)
      .filter((s) => s.videoId === videoId && (s.status === "paid" || s.status === "pending"))
      .reduce((acc, s) => acc + s.payoutUsdt, 0);
  }

  private migrate(): void {
    if (!this.db) return;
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
    const record: CampaignRecord = {
      ...input,
      spentUsdt: 0,
      sessionStatus: "active",
      createdAt,
    };

    if (!this.db) {
      this.memCampaigns.set(record.id, record);
      return record;
    }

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

    return record;
  }

  listCampaigns(): CampaignRecord[] {
    if (!this.db) {
      return Array.from(this.memCampaigns.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    }
    const rows = this.db
      .prepare(`SELECT * FROM campaigns ORDER BY created_at DESC`)
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapCampaign(r));
  }

  getCampaign(id: string): CampaignRecord | null {
    if (!this.db) {
      return this.memCampaigns.get(id) ?? null;
    }
    const row = this.db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? this.mapCampaign(row) : null;
  }

  updateCampaignSpent(id: string, deltaUsdt: number): void {
    if (!this.db) {
      const c = this.memCampaigns.get(id);
      if (c) c.spentUsdt += deltaUsdt;
      return;
    }
    this.db
      .prepare(`UPDATE campaigns SET spent_usdt = spent_usdt + ? WHERE id = ?`)
      .run(deltaUsdt, id);
  }

  /** Brands that fund their own bounty: mark it live once their deposit is seen on chain. */
  markCampaignFunded(id: string, fundingTxHash: string, funderWallet: string | null = null): void {
    const c = this.memCampaigns.get(id);
    if (c) {
      c.sessionStatus = "active";
      c.fundingTxHash = fundingTxHash;
      if (funderWallet) c.funderWallet = funderWallet;
    }
  }

  /** Drop unfunded requests older than a day so the ledger stays small. */
  pruneUnfundedRequests(maxAgeMs = 24 * 60 * 60 * 1000): void {
    const now = Date.now();
    for (const [id, c] of this.memCampaigns) {
      if (c.sessionStatus === "awaiting_funds" && now - Date.parse(c.createdAt) > maxAgeMs) {
        this.memCampaigns.delete(id);
      }
    }
  }

  setCampaignSessionStatus(id: string, status: CampaignRecord["sessionStatus"]): void {
    if (!this.db) {
      const c = this.memCampaigns.get(id);
      if (c) c.sessionStatus = status;
      return;
    }
    this.db.prepare(`UPDATE campaigns SET session_status = ? WHERE id = ?`).run(status, id);
  }

  getPreviouslyPaidViews(campaignId: string, videoId: string): number {
    if (!this.db) {
      return this.memSubmissions
        .filter((s) => s.campaignId === campaignId && s.videoId === videoId && (s.status === "paid" || s.status === "pending"))
        .reduce((acc, s) => acc + s.paidDeltaViews, 0);
    }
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
    if (!this.db) {
      const hit = this.memSubmissions.find(
        (s) => s.campaignId === campaignId && s.videoId === videoId && (s.status === "paid" || s.status === "pending")
      );
      return hit?.clipperHumanNullifier ?? null;
    }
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
    if (!this.db) {
      return this.memSubmissions.filter(
        (s) => s.clipperAgentId === clipperAgentId && (s.status === "paid" || s.status === "pending")
      ).length;
    }
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM submissions WHERE clipper_agent_id = ? AND status = 'paid'`
      )
      .get(clipperAgentId) as { cnt?: number } | undefined;
    return Number(row?.cnt ?? 0);
  }

  /** Turn a pending receipt into a paid one once the transaction is on chain. */
  finalizeSubmission(id: string, patch: Partial<SubmissionRecord>): SubmissionRecord | null {
    const sub = this.memSubmissions.find((x) => x.id === id);
    if (!sub) return null;
    Object.assign(sub, patch);
    return sub;
  }

  /** Drop a pending receipt whose transaction never went out. */
  dropSubmission(id: string): void {
    this.memSubmissions = this.memSubmissions.filter((x) => x.id !== id);
  }

  recordSubmission(sub: Omit<SubmissionRecord, "createdAt">): SubmissionRecord {
    const createdAt = new Date().toISOString();
    const record: SubmissionRecord = { ...sub, createdAt };
    if (!this.db) {
      this.memSubmissions.unshift(record);
      return record;
    }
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
    return record;
  }

  listSubmissions(campaignId?: string): SubmissionRecord[] {
    if (!this.db) {
      return campaignId
        ? this.memSubmissions.filter((s) => s.campaignId === campaignId)
        : this.memSubmissions.slice(0, 50);
    }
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
    const record: ProofRecord = { ...proof, createdAt };
    if (!this.db) {
      this.memProofs.unshift(record);
      return record;
    }
    this.db
      .prepare(
        `INSERT OR REPLACE INTO proofs (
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
    return record;
  }

  listProofs(): ProofRecord[] {
    if (!this.db) {
      return this.memProofs.slice(0, 100);
    }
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
    this.db?.close();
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
