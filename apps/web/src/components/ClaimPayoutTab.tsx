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
    notes?: string[];
    checks: {
      ownershipTagPassed: boolean;
      requiredOwnershipTag: string;
      isShortPassed: boolean;
      brandMentionPassed: boolean;
      publishDatePassed: boolean;
      engagementSanityPassed: boolean;
      promptInjectionDetected: boolean;
      channelEstablished?: boolean;
      humanVerified?: boolean;
    };
    metrics: {
      totalViews: number;
      previouslyPaidViews: number;
      deltaViews: number;
      postBonusUsdt?: number;
      channelAgeDays?: number | null;
      channelSubscribers?: number | null;
    };
    payoutUsdt: number;
  } | null;
}

interface ClaimResult {
  approved: boolean;
  textileQuote?: {
    quoteId: string;
    corridor: string;
    effectiveRate: string;
    buyAmountFormatted: string;
  };
  transactions?: {
    textileSettlementTxHash: string;
    textileSettlementCeloscanUrl: string;
    erc8021Verified: boolean;
  };
}

interface Props {
  campaigns: Campaign[];
  initialCampaignId?: string | null;
  onClaimCompleted: () => void;
}

export function ClaimPayoutTab({
  campaigns,
  initialCampaignId,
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
  const [ownershipCode, setOwnershipCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const walletValid = /^0x[a-fA-F0-9]{40}$/.test(clipperWallet.trim());
  const [inMiniPay, setInMiniPay] = useState(false);
  const [selfVerified, setSelfVerified] = useState<boolean | null>(null);
  const [selfLink, setSelfLink] = useState<{ deepLink: string; scanUrl: string } | null>(null);
  const [selfStarting, setSelfStarting] = useState(false);

  // Inside MiniPay the wallet is already known: read it, no pasting
  useEffect(() => {
    const eth = (window as unknown as { ethereum?: { isMiniPay?: boolean; request: (a: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth?.isMiniPay) return;
    setInMiniPay(true);
    eth
      .request({ method: "eth_requestAccounts" })
      .then((accounts) => {
        if (accounts?.[0]) setClipperWallet(accounts[0]);
      })
      .catch(() => undefined);
  }, []);

  // Self status of the wallet; keeps checking while a verification is open
  useEffect(() => {
    if (!walletValid) {
      setSelfVerified(null);
      return;
    }
    let cancelled = false;
    const check = () =>
      apiFetch<{ verified: boolean }>(`/api/self/status?wallet=${encodeURIComponent(clipperWallet.trim())}`)
        .then((r) => {
          if (cancelled) return;
          setSelfVerified(r.verified);
          if (r.verified) setSelfLink(null);
        })
        .catch(() => undefined);
    void check();
    const t = selfLink ? setInterval(check, 5000) : null;
    return () => {
      cancelled = true;
      if (t) clearInterval(t);
    };
  }, [clipperWallet, walletValid, selfLink]);

  async function startSelf() {
    setSelfStarting(true);
    try {
      const r = await apiFetch<{ deepLink: string; scanUrl: string }>("/api/self/start", {
        method: "POST",
        body: JSON.stringify({ wallet: clipperWallet.trim() }),
      });
      setSelfLink(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Self verification could not start. Please try again.");
    } finally {
      setSelfStarting(false);
    }
  }

  useEffect(() => {
    setCopied(false);
    if (!walletValid) {
      setOwnershipCode(null);
      return;
    }
    let cancelled = false;
    apiFetch<{ code: string }>(
      `/api/ownership-code?wallet=${encodeURIComponent(clipperWallet.trim())}`
    )
      .then((r) => {
        if (!cancelled) setOwnershipCode(r.code);
      })
      .catch(() => {
        if (!cancelled) setOwnershipCode(null);
      });
    return () => {
      cancelled = true;
    };
  }, [clipperWallet, walletValid]);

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
      setError("Paste the link to your Short, TikTok or Reel first.");
      return;
    }
    setPreviewLoading(true);
    try {
      const data = await apiFetch<PreviewResult>("/api/preview-video", {
        method: "POST",
        body: JSON.stringify({
          videoUrl: targetUrl,
          campaignId: selectedCampaign?.id,
          clipperWallet: walletValid ? clipperWallet.trim() : undefined,
        }),
      });
      setPreview(data);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "We could not check that Short. Please try again.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setClaimResult(null);

    if (!selectedCampaign) {
      setError("There is no open campaign right now.");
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
      setError(err instanceof Error ? err.message : "The payout did not go through. Please try again.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div>
    <div className="mb-10 rounded-2xl border border-[#E6E8EE] bg-[#F8F9FB] px-5 py-5 sm:px-6">
      <p className="text-[12px] font-semibold text-[#E63946]">Try it yourself in two minutes</p>
      <ol className="mt-3 grid gap-3 text-[14px] leading-relaxed text-[#374151] sm:grid-cols-4">
        <li><strong className="text-[#0D0E11]">1.</strong> Open this in MiniPay, or enter any Celo wallet. You get your code.</li>
        <li><strong className="text-[#0D0E11]">2.</strong> Add the code and <strong>{selectedCampaign?.requiredTag ?? "@celo"}</strong> to the caption of any YouTube Short, TikTok or Instagram Reel you posted. On TikTok or Instagram you can put the code in your bio instead.</li>
        <li><strong className="text-[#0D0E11]">3.</strong> Paste the Short&apos;s link and press Preview to see the live check.</li>
        <li><strong className="text-[#0D0E11]">4.</strong> Press pay. The agent swaps dollars into your currency and sends it to your wallet.</li>
      </ol>
      <p className="mt-3 text-[12.5px] text-[#6B7280]">
        Every channel at least {selectedCampaign?.minChannelAgeDays ?? 30} days old with {selectedCampaign?.minChannelSubscribers ?? 25} or more subscribers gets a one time ${selectedCampaign?.postBonusUsdt ?? 1}. After that, each Short earns ${selectedCampaign?.ratePer1kUsdt ?? 2} per 1,000 new views, up to ${selectedCampaign?.maxPerClipUsdt ?? 3}.
      </p>
    </div>
    <div className="grid gap-12 lg:grid-cols-12">
      <form onSubmit={handleClaim} className="space-y-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
              Get paid for your Short
            </h2>
            <p className="mt-1 text-[14.5px] text-[#525866]">
              Enter your wallet, put your code in the Short&apos;s description, paste the link, get paid in your currency.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[13px] font-semibold text-[#0D0E11]">Active campaign</label>
          <select
            value={selectedCampaign?.id ?? ""}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14px] text-[#0D0E11] outline-none transition focus:border-[#0D0E11]"
          >
            {activeCampaigns.length === 0 ? (
              <option value="">No open campaigns right now</option>
            ) : (
              activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.brandName}): ${c.ratePer1kUsdt} per 1,000 views, up to ${c.maxPerClipUsdt} a Short
                </option>
              ))
            )}
          </select>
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
                  {cur.label}, {cur.country}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#0D0E11]">
              {inMiniPay ? "Paying to your MiniPay wallet" : "Your Celo wallet"}
            </label>
            {inMiniPay ? (
              <p className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 font-mono text-[13.5px] text-[#0D0E11]">
                {walletValid ? `${clipperWallet.slice(0, 6)}…${clipperWallet.slice(-4)}` : "Connecting…"}
              </p>
            ) : (
              <input
                type="text"
                required
                placeholder="0x… (MiniPay or any Celo wallet)"
                value={clipperWallet}
                onChange={(e) => setClipperWallet(e.target.value)}
                className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 font-mono text-[13.5px] text-[#0D0E11] placeholder:text-[#9CA3AF] outline-none transition focus:border-[#0D0E11]"
              />
            )}
          </div>
        </div>

        {walletValid && selfVerified === true && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]">
            <strong>Verified human with Self.</strong> You can earn up to ${selectedCampaign?.maxPerClipUsdt ?? 3} a Short and get the
            one time bonus. The bonus is once per person, across all your wallets and channels.
          </div>
        )}
        {walletValid && selfVerified === false && (
          <div className="rounded-xl border border-[#E6E8EE] bg-[#F8F9FB] px-4 py-3.5 text-[13px] text-[#374151]">
            <p>
              <strong className="text-[#0D0E11]">Earn more by verifying you are a real person.</strong> Unverified clippers earn up to $
              {selectedCampaign?.unverifiedMaxPerClipUsdt ?? 1.5} a Short. Verified clippers earn up to $
              {selectedCampaign?.maxPerClipUsdt ?? 3} and get the bonus on any channel. You scan your passport once in the free
              Self app; ClipPay never sees it.
            </p>
            {!selfLink ? (
              <button
                type="button"
                onClick={() => void startSelf()}
                disabled={selfStarting}
                className="mt-3 rounded-full bg-[#0D0E11] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {selfStarting ? "Opening…" : "Verify with Self"}
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <a
                  href={selfLink.deepLink}
                  className="rounded-full bg-[#0D0E11] px-4 py-2 text-[13px] font-semibold text-white"
                >
                  Open the Self app
                </a>
                <img src={selfLink.scanUrl} alt="Scan with the Self app" className="h-28 w-28 rounded-lg border border-[#E6E8EE]" />
                <span className="text-[12.5px] text-[#6B7280]">Waiting for your scan… this updates by itself.</span>
              </div>
            )}
          </div>
        )}

        {ownershipCode && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3.5">
            <p className="text-[13px] font-semibold text-[#0D0E11]">Your code</p>
            <div className="mt-1.5 flex items-center gap-3">
              <code className="font-mono text-[15px] font-bold text-[#15803D]">{ownershipCode}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(ownershipCode).then(() => setCopied(true));
                }}
                className="text-[12.5px] font-semibold text-[#0D0E11] underline underline-offset-4"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#525866]">
              Put this code and <strong>{selectedCampaign?.requiredTag ?? "@celo"}</strong> in your Short&apos;s description.
              The code is made from your wallet, so only the person who owns the channel can point a Short at this wallet.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-[13px] font-semibold text-[#0D0E11]">Link to your Short, TikTok or Reel</label>
          <div className="flex gap-2.5">
            <input
              type="url"
              required
              placeholder="youtube.com/shorts/…, tiktok.com/@you/video/…, or instagram.com/reel/…"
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
          {claiming ? "Checking your Short and paying you..." : `Check my Short and pay me in ${currency}`}
        </button>
      </form>

      {/* Right Inspection Column — clean hairline division, zero card-in-card */}
      <div className="border-t border-[#ECEEF2] pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        {preview && (
          <div className="space-y-5">
            <div className="text-[12px] font-semibold text-[#15803D]">
              Live from YouTube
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
                  label={`Your code (${preview.evaluation.checks.requiredOwnershipTag})`}
                  ok={preview.evaluation.checks.ownershipTagPassed}
                />
                <CheckRow label="It is a Short (3 minutes or less)" ok={preview.evaluation.checks.isShortPassed} />
                <CheckRow label="Verified human with Self (bonus and higher cap)" ok={Boolean(preview.evaluation.checks.humanVerified)} />
                <CheckRow
                  label={`Channel can get the bonus${preview.evaluation.metrics.channelAgeDays != null ? ` (${preview.evaluation.metrics.channelAgeDays} days old, ${preview.evaluation.metrics.channelSubscribers ?? "hidden"} subscribers)` : ""}`}
                  ok={Boolean(preview.evaluation.checks.channelEstablished)}
                />
                <CheckRow
                  label="Campaign tag match"
                  ok={preview.evaluation.checks.brandMentionPassed}
                />
                <CheckRow
                  label="Views look real"
                  ok={preview.evaluation.checks.engagementSanityPassed}
                />
                <CheckRow
                  label="No instructions aimed at the agent"
                  ok={!preview.evaluation.checks.promptInjectionDetected}
                />
                <div className="flex items-center justify-between py-3 font-mono text-[13px]">
                  <span className="text-[#525866]">
                    New views: {preview.evaluation.metrics.deltaViews.toLocaleString()}
                  </span>
                  <span className="font-bold text-[#15803D]">
                    {preview.evaluation.approved
                      ? `You get $${preview.evaluation.payoutUsdt.toFixed(2)}`
                      : "Not ready to pay yet"}
                  </span>
                </div>
                {preview.evaluation.approved && (preview.evaluation.notes?.length ?? 0) > 0 && (
                  <ul className="space-y-1.5 py-3 text-[12.5px] leading-relaxed text-[#525866]">
                    {preview.evaluation.notes!.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                )}
                {preview.evaluation.reasons.length > 0 && (
                  <ul className="space-y-1.5 py-3 text-[12.5px] leading-relaxed text-[#991B1B]">
                    {preview.evaluation.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {preview && !preview.evaluation && (
          <p className="mt-4 text-[13px] text-[#525866]">Enter your wallet to see whether this Short can be paid.</p>
        )}

        {claimResult && (
          <div className="mt-6 space-y-4 border-t border-[#ECEEF2] pt-6">
            <div className="flex items-center gap-2 text-[#15803D]">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="font-display text-[18px] font-bold">
                {claimResult.approved ? "You have been paid" : "Not paid"}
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
              </div>
            )}

            {claimResult.transactions && (
              <div className="space-y-2 text-[13px]">
                <TxLink
                  label="See the payment on Celoscan"
                  url={claimResult.transactions.textileSettlementCeloscanUrl}
                />
              </div>
            )}
          </div>
        )}

        {!preview && !claimResult && (
          <div className="space-y-3">
            <div className="text-[12px] font-semibold text-[#7A8191]">How it works</div>
            <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#0D0E11]">
              Real views, checked live on YouTube.
            </h3>
            <p className="text-[14.5px] leading-relaxed text-[#525866]">
              Paste your Short and press <strong>Preview</strong> to see its live views and what it can earn
              before anything is paid. Earnings go out once a Short has earned $1.
            </p>
          </div>
        )}
      </div>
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
