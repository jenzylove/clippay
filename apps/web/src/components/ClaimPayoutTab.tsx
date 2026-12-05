"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  PlayCircle,
  Send,
  ShieldCheck,
  ThumbsUp,
  XCircle,
} from "lucide-react";
import { apiFetch, type Campaign, type LocalCurrency } from "@/lib/api";

const CURRENCIES: Array<{ code: LocalCurrency; label: string; country: string }> = [
  { code: "cNGN", label: "cNGN", country: "Nigeria (Naira)" },
  { code: "IDRX", label: "IDRX", country: "Indonesia (Rupiah)" },
  { code: "wBRL", label: "wBRL", country: "Brazil (Real)" },
  { code: "wARS", label: "wARS", country: "Argentina (Peso)" },
  { code: "wMXN", label: "wMXN", country: "Mexico (Peso)" },
  { code: "wCOP", label: "wCOP", country: "Colombia (Peso)" },
];

interface PreviewResult {
  video: {
    videoId: string;
    url: string;
    title: string;
    description: string;
    channelTitle: string;
    thumbnailUrl: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
  };
  evaluation: {
    approved: boolean;
    reasons: string[];
    checks: {
      ownershipTagPassed: boolean;
      requiredOwnershipTag: string;
      brandMentionPassed: boolean;
      publishDatePassed: boolean;
      engagementSanityPassed: boolean;
      promptInjectionDetected: boolean;
    };
    metrics: {
      totalViews: number;
      previouslyPaidViews: number;
      deltaViews: number;
    };
    payoutUsdt: number;
  } | null;
}

interface ClaimResult {
  approved: boolean;
  verifiedAgent?: {
    agentId: string;
    tier: 1 | 2;
    x402FeeWaived: boolean;
  };
  textileQuote?: {
    quoteId: string;
    corridor: string;
    effectiveRate: string;
    buyAmountFormatted: string;
  };
  transactions?: {
    x402TxHash: string | null;
    x402CeloscanUrl: string | null;
    textileSettlementTxHash: string;
    textileSettlementCeloscanUrl: string;
    erc8004ReputationTxHash: string | null;
    erc8004ReputationCeloscanUrl: string | null;
    erc8021Verified: boolean;
  };
  evaluation?: {
    reasons: string[];
    payoutUsdt: number;
  };
}

interface Props {
  campaigns: Campaign[];
  clipperAgentId: string | null;
  onClaimCompleted: () => void;
}

export function ClaimPayoutTab({ campaigns, clipperAgentId, onClaimCompleted }: Props) {
  const activeCampaigns = campaigns.filter((c) => c.sessionStatus === "active");
  const [campaignId, setCampaignId] = useState(activeCampaigns[0]?.id ?? "");
  const [videoUrl, setVideoUrl] = useState("");
  const [clipperWallet, setClipperWallet] = useState("");
  const [currency, setCurrency] = useState<LocalCurrency>("cNGN");

  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);

  const [claiming, setClaiming] = useState(false);
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedCampaign =
    campaigns.find((c) => c.id === campaignId) ?? activeCampaigns[0] ?? null;

  async function handlePreview() {
    setError(null);
    setClaimResult(null);
    if (!videoUrl.trim()) {
      setError("Paste a live YouTube Short URL first.");
      return;
    }
    setPreviewLoading(true);
    try {
      const data = await apiFetch<PreviewResult>("/api/preview-video", {
        method: "POST",
        body: JSON.stringify({
          videoUrl: videoUrl.trim(),
          campaignId: selectedCampaign?.id,
          clipperAgentId: clipperAgentId ?? undefined,
        }),
      });
      setPreview(data);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "Failed to preview video");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setClaimResult(null);

    if (!selectedCampaign) {
      setError("Launch an active campaign first in the Launch Campaign tab.");
      return;
    }

    setClaiming(true);
    try {
      const res = await apiFetch<ClaimResult>("/api/claim", {
        method: "POST",
        body: JSON.stringify({
          campaignId: selectedCampaign.id,
          videoUrl: videoUrl.trim(),
          clipperWallet: clipperWallet.trim(),
          payoutCurrency: currency,
        }),
      });
      setClaimResult(res);
      onClaimCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Claim execution failed");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleClaim}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7"
      >
        <div>
          <h3 className="text-lg font-semibold text-white">Claim Local-Currency Payout</h3>
          <p className="mt-1 text-sm text-slate-400">
            Paste your live YouTube Short URL. ClipPay checks your Self Agent ID, fetches real views
            from YouTube Data API v3, locks a 60s Textile FX quote, and settles via Altana on Celo
            Mainnet.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-300">
            Active Campaign
          </label>
          <select
            value={selectedCampaign?.id ?? ""}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
          >
            {activeCampaigns.length === 0 ? (
              <option value="">No active campaigns yet — create one in Launch Campaign</option>
            ) : (
              activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.brandName}) · ${c.ratePer1kUsdt}/1k views · max ${c.maxPerClipUsdt}/clip
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-300">
            Live YouTube Short URL
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              required
              placeholder="https://www.youtube.com/shorts/..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handlePreview}
              disabled={previewLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-emerald-500/60 hover:text-emerald-300 disabled:opacity-50"
            >
              <PlayCircle className="h-4 w-4" />
              {previewLoading ? "Checking..." : "Preview"}
            </button>
          </div>
          {clipperAgentId && (
            <p className="text-xs text-slate-400">
              Ownership proof required in YouTube description:{" "}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
                clippay:{clipperAgentId}
              </code>
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-300">
              Payout Currency (Textile FX)
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as LocalCurrency)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.label} — {cur.country}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-300">
              Clipper Celo Wallet (Any Wallet / MiniPay)
            </label>
            <input
              type="text"
              required
              placeholder="0x..."
              value={clipperWallet}
              onChange={(e) => setClipperWallet(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={claiming || activeCampaigns.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {claiming
            ? "Running Self ID + x402 + Textile FX + Altana Settlement..."
            : `Verify Short & Claim Instant ${currency}`}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-5">
        {preview && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex gap-3">
              <img
                src={preview.video.thumbnailUrl}
                alt={preview.video.title}
                className="h-20 w-28 rounded-lg object-cover border border-slate-700"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{preview.video.title}</p>
                <p className="text-xs text-slate-400">{preview.video.channelTitle}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    {preview.video.viewCount.toLocaleString()} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5 text-amber-400" />
                    {preview.video.likeCount.toLocaleString()} likes
                  </span>
                </div>
              </div>
            </div>

            {preview.evaluation && (
              <div className="mt-4 space-y-2 border-t border-slate-800 pt-3 text-xs">
                <CheckRow
                  label={`Ownership Tag (${preview.evaluation.checks.requiredOwnershipTag})`}
                  ok={preview.evaluation.checks.ownershipTagPassed}
                />
                <CheckRow
                  label="Campaign Brand Tag Match"
                  ok={preview.evaluation.checks.brandMentionPassed}
                />
                <CheckRow
                  label="Organic Engagement Ratio (Anti-Bot-View)"
                  ok={preview.evaluation.checks.engagementSanityPassed}
                />
                <CheckRow
                  label="Prompt-Injection Free Description"
                  ok={!preview.evaluation.checks.promptInjectionDetected}
                />
                <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2">
                  <span className="text-slate-400">
                    Unpaid Delta Views: {preview.evaluation.metrics.deltaViews.toLocaleString()}
                  </span>
                  <span className="font-mono font-semibold text-emerald-400">
                    Est. ${preview.evaluation.payoutUsdt.toFixed(2)} USD₮
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {claimResult && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-5">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <h4 className="font-semibold">
                {claimResult.approved ? "Mainnet Payout Settled!" : "Submission Rejected"}
              </h4>
            </div>

            {claimResult.textileQuote && (
              <div className="mt-3 rounded-xl bg-slate-950/80 p-3 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Textile FX Corridor</span>
                  <span className="font-mono text-white">{claimResult.textileQuote.corridor}</span>
                </div>
                <div className="mt-1 flex justify-between text-slate-400">
                  <span>Settled Amount</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {claimResult.textileQuote.buyAmountFormatted} {currency}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-slate-400">
                  <span>Creator Tier</span>
                  <span className="text-amber-300">
                    Tier {claimResult.verifiedAgent?.tier}
                    {claimResult.verifiedAgent?.x402FeeWaived ? " (x402 Fee Waived)" : " ($0.02 x402 Paid)"}
                  </span>
                </div>
              </div>
            )}

            {claimResult.transactions && (
              <div className="mt-3 space-y-1.5 text-xs">
                <TxLink
                  label="Textile FX + Altana Payout Tx"
                  url={claimResult.transactions.textileSettlementCeloscanUrl}
                />
                {claimResult.transactions.x402CeloscanUrl && (
                  <TxLink
                    label="x402 Verification Settlement Tx"
                    url={claimResult.transactions.x402CeloscanUrl}
                  />
                )}
                {claimResult.transactions.erc8004ReputationCeloscanUrl && (
                  <TxLink
                    label="ERC-8004 Reputation Attestation"
                    url={claimResult.transactions.erc8004ReputationCeloscanUrl}
                  />
                )}
                <div className="pt-1 text-[11px] text-emerald-300">
                  ERC-8021 Attribution:{" "}
                  {claimResult.transactions.erc8021Verified ? "Verified On-Chain" : "Pending Index"}
                </div>
              </div>
            )}
          </div>
        )}

        {!preview && !claimResult && (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-sm text-slate-400">
            Paste any live YouTube Short URL and click <strong className="text-white">Preview</strong>{" "}
            to fetch live view counts, likes, and ownership-tag status directly from YouTube Data API
            v3.
          </div>
        )}
      </div>
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-300">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" /> Pass
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-rose-400">
          <XCircle className="h-3.5 w-3.5" /> Fail
        </span>
      )}
    </div>
  );
}

function TxLink({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
    >
      <span>{label}</span>
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
