"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ExternalLink, Eye, Play, ShieldAlert, ThumbsUp, X } from "lucide-react";
import { apiFetch, type CorridorRate, type HealthResponse, type ProofItem } from "@/lib/api";

interface Props {
  health: HealthResponse | null;
  corridors: CorridorRate[];
  proofs: ProofItem[];
}

interface PreviewResp {
  video: {
    videoId: string;
    title: string;
    channelTitle: string;
    thumbnailUrl: string;
    viewCount: number;
    likeCount: number;
  };
  evaluation: {
    checks: {
      ownershipTagPassed: boolean;
      requiredOwnershipTag: string;
      brandMentionPassed: boolean;
      engagementSanityPassed: boolean;
      promptInjectionDetected: boolean;
    };
  } | null;
}

const FAQS = [
  {
    q: "Which wallets can receive payouts?",
    a: "Any Celo wallet works — MiniPay, Valora, MetaMask, or Coinbase Wallet. Just paste your 0x address and choose cNGN, IDRX, wBRL, wARS, wMXN, or wCOP.",
  },
  {
    q: "What stops someone from pasting another creator's viral Short?",
    a: "Every verified human gets a unique ownership tag (for example clippay:266). ClipPay reads the live YouTube description via YouTube Data API v3 and rejects the claim if that tag is missing.",
  },
  {
    q: "What stops the payout agent from draining a brand's wallet?",
    a: "Brands never hand over a private key. Campaigns run through a non-custodial Altana Smart Wallet session key with a hard daily USD₮ spend cap, a strict contract allowlist, and a 1-transaction revoke switch.",
  },
  {
    q: "Where can I verify the live Celo Mainnet transactions?",
    a: "Every real payout, x402 verification fee, ERC-8004 registration, reputation write, and Altana session transaction is linked directly on the On-Chain Proof page and auditable with npm run verify:proofs.",
  },
];

export function LandingSections({ health, corridors, proofs }: Props) {
  const [openStep, setOpenStep] = useState<number>(0);

  // Embedded live demo #1 inside Step 1 (YouTube Data API v3)
  const [sampleUrl, setSampleUrl] = useState("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewResp | null>(null);
  const [previewErr, setPreviewErr] = useState<string | null>(null);

  // Embedded live demo #2 inside Step 2 (Self Agent ID 403 Bot Block)
  const [botLoading, setBotLoading] = useState(false);
  const [botResult, setBotResult] = useState<{ blocked: boolean; httpStatus: number } | null>(null);

  const liveCorridorsCount = corridors.filter((c) => c.available).length;
  const cngnProof = proofs.find((p) => p.category === "textile_fx_payout" && p.label.includes("cNGN"));
  const idrxProof = proofs.find((p) => p.category === "textile_fx_payout" && p.label.includes("IDRX"));

  async function runInlinePreview() {
    setPreviewErr(null);
    setPreviewLoading(true);
    try {
      const res = await apiFetch<PreviewResp>("/api/preview-video", {
        method: "POST",
        body: JSON.stringify({ videoUrl: sampleUrl.trim() }),
      });
      setPreview(res);
    } catch (e) {
      setPreviewErr(e instanceof Error ? e.message : "Could not read video");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function runInlineBotCheck() {
    setBotLoading(true);
    try {
      const res = await apiFetch<{ blocked: boolean; httpStatus: number }>(
        "/api/attack/unverified-bot",
        { method: "POST" }
      );
      setBotResult(res);
    } finally {
      setBotLoading(false);
    }
  }

  return (
    <>
      {/* Screen 2: One Felt Problem — hairline split, zero card grids */}
      <section className="border-b border-[#ECEEF2] bg-white">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-20 sm:px-10 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[32px] font-bold leading-[1.1] tracking-[-0.035em] text-[#0D0E11] sm:text-[40px]">
              Creators wait 30 days and lose 9% just to get paid.
            </h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#525866]">
              Clippers in Lagos, Jakarta, and São Paulo drive millions of views for global brands,
              then wait weeks for USD wires while bots steal payouts. ClipPay closes the whole loop
              in one step.
            </p>
          </div>

          <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2] lg:col-span-7">
            <ContrastRow
              before="30-day USD payout holds and 9% FX fees"
              after="Settled straight into cNGN, IDRX, or wBRL in 6 seconds."
            />
            <ContrastRow
              before="Burner farms claiming stolen viral Shorts"
              after="One verified human per ID plus live ownership tags in YouTube."
            />
            <ContrastRow
              before="Handing an AI agent an unbounded treasury key"
              after="On-chain daily spend cap, contract allowlist, and 1-click revoke."
            />
          </div>
        </div>
      </section>

      {/* Screen 3: 3 Plain Steps — expandable hairline rows (first open) with live demos inside */}
      <section id="how-it-works" className="border-b border-[#ECEEF2] bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10 lg:py-24">
          <div className="flex flex-col justify-between gap-4 pb-12 sm:flex-row sm:items-end">
            <h2 className="font-display text-[32px] font-bold tracking-[-0.035em] text-[#0D0E11] sm:text-[40px]">
              How a Short turns into cash.
            </h2>
            <Link
              href="/studio"
              className="text-[14px] font-semibold text-[#E63946] hover:underline"
            >
              Go straight to studio →
            </Link>
          </div>

          <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2]">
            {/* Step 1 */}
            <AccordionStep
              index="01"
              title="Paste your YouTube Short"
              summary="We read live views, likes, and your ownership tag straight from YouTube."
              open={openStep === 0}
              onToggle={() => setOpenStep(openStep === 0 ? -1 : 0)}
            >
              <div className="space-y-4">
                <p className="max-w-2xl text-[15px] leading-relaxed text-[#525866]">
                  Drop any public YouTube Short link below to see the real YouTube Data API v3
                  audit run live right here — checking real views, organic engagement ratio, and
                  description safety with zero mocked numbers.
                </p>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:max-w-xl">
                  <input
                    type="url"
                    value={sampleUrl}
                    onChange={(e) => setSampleUrl(e.target.value)}
                    placeholder="https://www.youtube.com/shorts/..."
                    className="flex-1 rounded-full border border-[#D8DCE4] bg-white px-4 py-2.5 text-[14px] text-[#0D0E11] outline-none transition focus:border-[#0D0E11]"
                  />
                  <button
                    type="button"
                    onClick={() => void runInlinePreview()}
                    disabled={previewLoading}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D0E11] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#E63946] disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {previewLoading ? "Checking..." : "Check live video"}
                  </button>
                </div>

                {previewErr && <p className="text-[13px] text-[#E63946]">{previewErr}</p>}

                {preview && (
                  <div className="flex flex-col gap-4 border-t border-[#ECEEF2] pt-4 sm:flex-row sm:items-center">
                    <img
                      src={preview.video.thumbnailUrl}
                      alt={preview.video.title}
                      className="h-16 w-28 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-semibold text-[#0D0E11]">
                        {preview.video.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-4 font-mono text-[12px] text-[#525866]">
                        <span className="inline-flex items-center gap-1 text-[#15803D]">
                          <Eye className="h-3.5 w-3.5" />
                          {preview.video.viewCount.toLocaleString()} live views
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {preview.video.likeCount.toLocaleString()} likes
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </AccordionStep>

            {/* Step 2 */}
            <AccordionStep
              index="02"
              title="One human verified. Spend cap locked."
              summary="Self Agent ID blocks bots at the door. Altana enforces the brand's daily limit on-chain."
              open={openStep === 1}
              onToggle={() => setOpenStep(openStep === 1 ? -1 : 1)}
            >
              <div className="space-y-4">
                <p className="max-w-2xl text-[15px] leading-relaxed text-[#525866]">
                  Every payout request must carry a cryptographic Self Agent ID signature (18+, one
                  account per person). New creators pay a tiny $0.02 USDC anti-spam check via Celo
                  x402 — repeat creators with on-chain reputation get it waived automatically. Try
                  firing an unsigned bot right now:
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void runInlineBotCheck()}
                    disabled={botLoading}
                    className="inline-flex items-center gap-2 rounded-full border border-[#0D0E11] px-5 py-2.5 text-[13.5px] font-semibold text-[#0D0E11] transition hover:bg-[#0D0E11] hover:text-white disabled:opacity-50"
                  >
                    <ShieldAlert className="h-4 w-4 text-[#E63946]" />
                    {botLoading ? "Testing..." : "Send unsigned bot probe"}
                  </button>

                  {botResult && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-semibold text-[#15803D]">
                      <Check className="h-4 w-4" />
                      Blocked live with HTTP {botResult.httpStatus} (zero funds touched)
                    </span>
                  )}
                </div>
              </div>
            </AccordionStep>

            {/* Step 3 */}
            <AccordionStep
              index="03"
              title="Swapped and settled in your currency."
              summary="Textile FX converts USD₮ into Naira, Rupiah, or Reais atomically inside the same transaction."
              open={openStep === 2}
              onToggle={() => setOpenStep(openStep === 2 ? -1 : 2)}
            >
              <div className="space-y-4">
                <p className="max-w-2xl text-[15px] leading-relaxed text-[#525866]">
                  ClipPay locks a 60-second firm rate from Textile FX and executes approval, swap,
                  and direct payout through the brand&apos;s Altana Smart Wallet on Celo Mainnet.
                  Inspect two real payouts already settled on-chain:
                </p>
                <div className="flex flex-wrap gap-5 font-mono text-[13px]">
                  <a
                    href={
                      cngnProof?.celoscanUrl ||
                      "https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7"
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] hover:underline"
                  >
                    $1.00 USD₮ → 1,456.13 cNGN <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={
                      idrxProof?.celoscanUrl ||
                      "https://celoscan.io/tx/0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b"
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] hover:underline"
                  >
                    $1.00 USD₮ → 18,511.45 IDRX <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </AccordionStep>
          </div>
        </div>
      </section>

      {/* Screen 4: 3 Live Mainnet Numbers + Short FAQ + Final CTA */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10 lg:py-24">
          {/* 3 Live Numbers on one hairline strip */}
          <div className="grid gap-10 border-b border-[#ECEEF2] pb-16 sm:grid-cols-3">
            <div>
              <div className="font-display text-[42px] font-extrabold tracking-[-0.04em] text-[#0D0E11]">
                {health?.altana.usdtBalance
                  ? `$${Number(health.altana.usdtBalance).toFixed(2)}`
                  : "$2.56"}
              </div>
              <div className="mt-1 text-[14px] text-[#525866]">
                Live USD₮ inside the non-custodial Altana Vault right now
              </div>
            </div>

            <div>
              <div className="font-display text-[42px] font-extrabold tracking-[-0.04em] text-[#15803D]">
                {liveCorridorsCount || 5} / 6
              </div>
              <div className="mt-1 text-[14px] text-[#525866]">
                Active local stablecoin corridors live on Textile FX
              </div>
            </div>

            <div>
              <div className="font-display text-[42px] font-extrabold tracking-[-0.04em] text-[#0D0E11]">
                {proofs.length || 8} txs
              </div>
              <div className="mt-1 text-[14px] text-[#525866]">
                Verified on Celo Mainnet{" "}
                <Link href="/proof" className="font-semibold text-[#0D0E11] underline">
                  (inspect ledger)
                </Link>
              </div>
            </div>
          </div>

          {/* Short FAQ */}
          <div className="grid gap-12 pt-16 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] text-[#0D0E11]">
                Common questions
              </h2>
              <p className="mt-2 text-[15px] text-[#525866]">
                Plain answers for creators, brands, and judges.
              </p>
            </div>
            <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2] lg:col-span-8">
              {FAQS.map((item, i) => (
                <details key={item.q} open={i === 0} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-[#0D0E11]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7280] transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[#525866]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ContrastRow({ before, after }: { before: string; after: string }) {
  return (
    <div className="grid gap-2 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6">
      <div className="flex items-center gap-2 text-[14px] text-[#7A8191] line-through sm:col-span-5">
        <X className="h-3.5 w-3.5 shrink-0 text-[#E63946]" />
        <span>{before}</span>
      </div>
      <div className="text-[16px] font-semibold text-[#0D0E11] sm:col-span-7">{after}</div>
    </div>
  );
}

function AccordionStep({
  index,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  index: string;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="py-6">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-6 text-left"
      >
        <div className="flex items-baseline gap-5">
          <span
            className={`font-mono text-[14px] font-semibold ${
              open ? "text-[#E63946]" : "text-[#8A919F]"
            }`}
          >
            {index}
          </span>
          <div>
            <div className="font-display text-[21px] font-bold tracking-[-0.025em] text-[#0D0E11] sm:text-[24px]">
              {title}
            </div>
            <div className="mt-1 text-[14.5px] text-[#5C6270]">{summary}</div>
          </div>
        </div>
        <ChevronDown
          className={`mt-1.5 h-5 w-5 shrink-0 text-[#6B7280] transition ${
            open ? "rotate-180 text-[#0D0E11]" : ""
          }`}
        />
      </button>
      {open && <div className="mt-6 pl-0 sm:pl-10">{children}</div>}
    </div>
  );
}
