"use client";

import { useEffect, useState } from "react";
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
}

interface Props {
  campaigns: Campaign[];
  initialCampaignId?: string | null;
  clipperAgentId: string | null;
  onClaimCompleted: () => void;
}

export function ClaimPayoutTab({
  campaigns,
  initialCampaignId,
  clipperAgentId,
  onClaimCompleted,
}: Props) {
  const activeCampaigns = campaigns.filter((c) => c.sessionStatus === "active");
  const [campaignId, setCampaignId] = useState(
    initialCampaignId || activeCampaigns[0]?.id || ""
  );

  useEffect(() => {
    if (initialCampaignId) {
      setCampaignId(initialCampaignId);
    } else if (!campaignId && activeCampaigns[0]?.id) {
      setCampaignId(activeCampaigns[0].id);
    }
  }, [initialCampaignId, activeCampaigns, campaignId]);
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
      setError("Launch an active campaign first in Brand vault.");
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
    <div className="grid gap-12 lg:grid-cols-12">
      <form onSubmit={handleClaim} className="space-y-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
              Claim a local payout
            </h2>
            <p className="mt-1 text-[14.5px] text-[#525866]">
              Paste your YouTube Short link, preview live views, and settle in local currency.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
              setVideoUrl(sample);
              void runPreview(sample);
            }}
            className="text-[13px] font-semibold text-[#E63946] underline underline-offset-4 hover:text-[#0D0E11]"
          >
            Load sample video
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-[13px] font-semibold text-[#0D0E11]">Active campaign</label>
          <select
            value={selectedCampaign?.id ?? ""}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14px] text-[#0D0E11] outline-none transition focus:border-[#0D0E11]"
          >
            {activeCampaigns.length === 0 ? (
              <option value="">No active campaigns yet — create one in Brand vault</option>
            ) : (
              activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.brandName}) — ${c.ratePer1kUsdt}/1k views, max ${c.maxPerClipUsdt}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[13px] font-semibold text-[#0D0E11]">YouTube Short URL</label>
          <div className="flex gap-2.5">
            <input
              type="url"
              required
              placeholder="https://www.youtube.com/shorts/..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="flex-1 rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14px] text-[#0D0E11] placeholder:text-[#9CA3AF] outline-none transition focus:border-[#0D0E11]"
            />
            <button
              type="button"
              onClick={() => void runPreview()}
              disabled={previewLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D0E11] bg-white px-4 py-3 text-[13.5px] font-semibold text-[#0D0E11] transition hover:bg-[#0D0E11] hover:text-white disabled:opacity-50"
            >
              <PlayCircle className="h-4 w-4" />
              {previewLoading ? "Checking..." : "Preview"}
            </button>
          </div>
          {clipperAgentId && (
            <p className="text-[12.5px] text-[#6B7280]">
              Include{" "}
              <code className="font-mono font-semibold text-[#15803D]">
                clippay:{clipperAgentId}
              </code>{" "}
              in your YouTube description to prove ownership.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#0D0E11]">Payout currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as LocalCurrency)}
              className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14px] text-[#0D0E11] outline-none transition focus:border-[#0D0E11]"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.label} — {cur.country}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#0D0E11]">
              Celo wallet (MiniPay / EVM)
            </label>
            <input
              type="text"
              required
              placeholder="0x..."
              value={clipperWallet}
              onChange={(e) => setClipperWallet(e.target.value)}
              className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 font-mono text-[13.5px] text-[#0D0E11] placeholder:text-[#9CA3AF] outline-none transition focus:border-[#0D0E11]"
            />
          </div>
        </div>

        {error && (
          <div className="border-l-2 border-[#E63946] bg-[#FEF2F2] px-4 py-3 text-[13.5px] text-[#991B1B]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={claiming || activeCampaigns.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_26px_rgba(230,57,70,0.2)] transition hover:bg-[#d32f3d] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {claiming
            ? "Verifying Self ID + x402 + Textile FX + Altana..."
            : `Verify Short & claim ${currency}`}
        </button>
      </form>

      {/* Right Inspection Column — clean hairline division, zero card-in-card */}
      <div className="border-t border-[#ECEEF2] pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        {preview && (
          <div className="space-y-5">
            <div className="text-[12px] font-semibold text-[#15803D]">
              Live YouTube Data API v3 result
            </div>
            <div className="flex gap-4">
              <img
                src={preview.video.thumbnailUrl}
                alt={preview.video.title}
                className="h-20 w-28 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-[#0D0E11]">
                  {preview.video.title}
                </p>
                <p className="text-[13px] text-[#6B7280]">{preview.video.channelTitle}</p>
                <div className="mt-2.5 flex flex-wrap gap-4 font-mono text-[12px] text-[#0D0E11]">
                  <span className="inline-flex items-center gap-1 text-[#15803D]">
                    <Eye className="h-3.5 w-3.5" />
                    {preview.video.viewCount.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#525866]">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {preview.video.likeCount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {preview.evaluation && (
              <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2] text-[13px]">
                <CheckRow
                  label={`Ownership tag (${preview.evaluation.checks.requiredOwnershipTag})`}
                  ok={preview.evaluation.checks.ownershipTagPassed}
                />
                <CheckRow
                  label="Campaign tag match"
                  ok={preview.evaluation.checks.brandMentionPassed}
                />
                <CheckRow
                  label="Organic engagement ratio"
                  ok={preview.evaluation.checks.engagementSanityPassed}
                />
                <CheckRow
                  label="Clean description (no injection)"
                  ok={!preview.evaluation.checks.promptInjectionDetected}
                />
                <div className="flex items-center justify-between py-3 font-mono text-[13px]">
                  <span className="text-[#525866]">
                    Unpaid views: {preview.evaluation.metrics.deltaViews.toLocaleString()}
                  </span>
                  <span className="font-bold text-[#15803D]">
                    Est. ${preview.evaluation.payoutUsdt.toFixed(2)} USD₮
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {claimResult && (
          <div className="mt-6 space-y-4 border-t border-[#ECEEF2] pt-6">
            <div className="flex items-center gap-2 text-[#15803D]">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="font-display text-[18px] font-bold">
                {claimResult.approved ? "Mainnet payout settled" : "Submission rejected"}
              </h3>
            </div>

            {claimResult.textileQuote && (
              <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2] text-[13px]">
                <div className="flex justify-between py-2.5">
                  <span className="text-[#525866]">Corridor</span>
                  <span className="font-mono font-semibold text-[#0D0E11]">
                    {claimResult.textileQuote.corridor}
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#525866]">Amount sent</span>
                  <span className="font-mono font-bold text-[#15803D]">
                    {claimResult.textileQuote.buyAmountFormatted} {currency}
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#525866]">Creator tier</span>
                  <span className="font-semibold text-[#0D0E11]">
                    Tier {claimResult.verifiedAgent?.tier}
                    {claimResult.verifiedAgent?.x402FeeWaived
                      ? " (x402 waived)"
                      : " ($0.02 x402 paid)"}
                  </span>
                </div>
              </div>
            )}

            {claimResult.transactions && (
              <div className="space-y-2 text-[13px]">
                <TxLink
                  label="Textile FX + Altana payout tx"
                  url={claimResult.transactions.textileSettlementCeloscanUrl}
                />
                {claimResult.transactions.x402CeloscanUrl && (
                  <TxLink
                    label="x402 verification fee tx"
                    url={claimResult.transactions.x402CeloscanUrl}
                  />
                )}
                {claimResult.transactions.erc8004ReputationCeloscanUrl && (
                  <TxLink
                    label="ERC-8004 reputation tx"
                    url={claimResult.transactions.erc8004ReputationCeloscanUrl}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {!preview && !claimResult && (
          <div className="space-y-3">
            <div className="text-[12px] font-semibold text-[#7A8191]">Live inspector</div>
            <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#0D0E11]">
              Real views, checked in real time.
            </h3>
            <p className="text-[14.5px] leading-relaxed text-[#525866]">
              Paste any YouTube Short link and click <strong>Preview</strong> (or click{" "}
              <strong className="text-[#E63946]">Load sample video</strong>) to pull live stats from
              YouTube Data API v3 before settling.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-[#374151]">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#15803D]">
          <CheckCircle2 className="h-3.5 w-3.5" /> Pass
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#E63946]">
          <XCircle className="h-3.5 w-3.5" /> Missing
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
      className="flex items-center justify-between border-b border-[#ECEEF2] py-2 font-mono text-[12.5px] text-[#0D0E11] transition hover:text-[#E63946]"
    >
      <span>{label}</span>
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
