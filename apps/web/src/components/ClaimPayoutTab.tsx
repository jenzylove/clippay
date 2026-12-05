"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  PlayCircle,
  Send,
  ShieldCheck,
  Sparkles,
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

  async function runPreview(urlOverride?: string) {
    setError(null);
    setClaimResult(null);
    const targetUrl = (urlOverride ?? videoUrl).trim();
    if (!targetUrl) {
      setError("Paste a live YouTube Short URL first.");
      return;
    }
    setPreviewLoading(true);
    try {
      const data = await apiFetch<PreviewResult>("/api/preview-video", {
        method: "POST",
        body: JSON.stringify({
          videoUrl: targetUrl,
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
        className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6 sm:p-7 lg:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              Claim Local-Currency Payout
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Paste a live YouTube Short URL. ClipPay verifies Self Agent ID, fetches real YouTube
              stats, locks a 60s Textile FX quote, and settles via Altana on Celo Mainnet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
              setVideoUrl(sample);
              void runPreview(sample);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#FCFF52]/30 bg-[#FCFF52]/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#FCFF52] transition hover:bg-[#FCFF52]/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Test Live YouTube API
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Active Campaign Vault
          </label>
          <select
            value={selectedCampaign?.id ?? ""}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-3 text-sm text-white outline-none transition focus:border-[#FCFF52]/60"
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
          <label className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Live YouTube Short URL
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              required
              placeholder="https://www.youtube.com/shorts/..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="flex-1 rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-[#FCFF52]/60"
            />
            <button
              type="button"
              onClick={() => void runPreview()}
              disabled={previewLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:border-[#35D07F]/60 hover:text-[#35D07F] disabled:opacity-50"
            >
              <PlayCircle className="h-4 w-4" />
              {previewLoading ? "Checking..." : "Preview"}
            </button>
          </div>
          {clipperAgentId && (
            <p className="text-xs text-zinc-500">
              Ownership proof checked in live YouTube description:{" "}
              <code className="rounded-md border border-white/10 bg-[#05070A] px-1.5 py-0.5 font-mono text-[#35D07F]">
                clippay:{clipperAgentId}
              </code>
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Payout Currency (Textile FX)
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as LocalCurrency)}
              className="w-full rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-3 text-sm text-white outline-none transition focus:border-[#FCFF52]/60"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.label} — {cur.country}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Clipper Celo Wallet (Any EVM / MiniPay)
            </label>
            <input
              type="text"
              required
              placeholder="0x..."
              value={clipperWallet}
              onChange={(e) => setClipperWallet(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-3 font-mono text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-[#FCFF52]/60"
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FCFF52] px-5 py-3.5 text-sm font-bold text-[#05070A] shadow-[0_0_28px_rgba(252,255,82,0.18)] transition hover:bg-[#eef141] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {claiming
            ? "Running Self ID + x402 + Textile FX + Altana Settlement..."
            : `Verify Short & Claim Instant ${currency}`}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-5">
        {preview && (
          <div className="rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#35D07F]">
                Live YouTube Data API v3 Audit
              </span>
              <span className="font-mono text-[10px] text-zinc-500">{preview.video.videoId}</span>
            </div>
            <div className="flex gap-3.5">
              <img
                src={preview.video.thumbnailUrl}
                alt={preview.video.title}
                className="h-20 w-28 rounded-xl border border-white/10 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{preview.video.title}</p>
                <p className="text-xs text-zinc-400">{preview.video.channelTitle}</p>
                <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-xs text-zinc-300">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#35D07F]" />
                    {preview.video.viewCount.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5 text-[#FCFF52]" />
                    {preview.video.likeCount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {preview.evaluation && (
              <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-4 text-xs">
                <CheckRow
                  label={`Ownership Tag (${preview.evaluation.checks.requiredOwnershipTag})`}
                  ok={preview.evaluation.checks.ownershipTagPassed}
                />
                <CheckRow
                  label="Campaign Brand Tag Match"
                  ok={preview.evaluation.checks.brandMentionPassed}
                />
                <CheckRow
                  label="Organic Engagement Ratio (Anti-Bot)"
                  ok={preview.evaluation.checks.engagementSanityPassed}
                />
                <CheckRow
                  label="Prompt-Injection Free Description"
                  ok={!preview.evaluation.checks.promptInjectionDetected}
                />
                <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#05070A] px-3.5 py-2.5">
                  <span className="text-zinc-400">
                    Unpaid Views: {preview.evaluation.metrics.deltaViews.toLocaleString()}
                  </span>
                  <span className="font-mono font-bold text-[#FCFF52]">
                    Est. ${preview.evaluation.payoutUsdt.toFixed(2)} USD₮
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {claimResult && (
          <div className="rounded-3xl border border-[#35D07F]/40 bg-[#35D07F]/[0.06] p-5">
            <div className="flex items-center gap-2 text-[#35D07F]">
              <ShieldCheck className="h-5 w-5" />
              <h4 className="font-display font-bold">
                {claimResult.approved ? "Mainnet Payout Settled!" : "Submission Rejected"}
              </h4>
            </div>

            {claimResult.textileQuote && (
              <div className="mt-3 rounded-2xl border border-white/[0.08] bg-[#05070A] p-3.5 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Textile FX Corridor</span>
                  <span className="font-mono text-white">{claimResult.textileQuote.corridor}</span>
                </div>
                <div className="mt-1.5 flex justify-between text-zinc-400">
                  <span>Settled Amount</span>
                  <span className="font-mono font-bold text-[#FCFF52]">
                    {claimResult.textileQuote.buyAmountFormatted} {currency}
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between text-zinc-400">
                  <span>Creator Tier</span>
                  <span className="text-[#35D07F]">
                    Tier {claimResult.verifiedAgent?.tier}
                    {claimResult.verifiedAgent?.x402FeeWaived
                      ? " (x402 Fee Waived)"
                      : " ($0.02 x402 Paid)"}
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
              </div>
            )}
          </div>
        )}

        {!preview && !claimResult && (
          <div className="flex h-full flex-col justify-between rounded-3xl border border-dashed border-white/12 bg-[#0B0F14]/50 p-6">
            <div className="space-y-3">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Real-Time Verification Inspector
              </div>
              <h4 className="font-display text-lg font-bold text-white">
                Zero hardcoded views. 100% live YouTube API v3.
              </h4>
              <p className="text-sm leading-relaxed text-zinc-400">
                Click <strong className="text-[#FCFF52]">Test Live YouTube API</strong> or paste
                any YouTube Short URL to inspect real view counts, likes, ownership-tag status, and
                prompt-injection checks right now.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2.5 font-mono text-[11px] text-zinc-400">
              <div className="rounded-xl border border-white/[0.07] bg-[#05070A] p-3">
                <div className="text-zinc-500">Anti-Spam</div>
                <div className="mt-0.5 font-semibold text-white">$0.02 USDC x402</div>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#05070A] p-3">
                <div className="text-zinc-500">Tier 2 Creators</div>
                <div className="mt-0.5 font-semibold text-[#35D07F]">Fee Waived</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-zinc-300">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#35D07F]">
          <CheckCircle2 className="h-3.5 w-3.5" /> PASS
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-mono font-semibold text-rose-400">
          <XCircle className="h-3.5 w-3.5" /> FAIL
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
      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-2.5 text-zinc-200 transition hover:border-[#FCFF52]/40 hover:text-[#FCFF52]"
    >
      <span>{label}</span>
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
