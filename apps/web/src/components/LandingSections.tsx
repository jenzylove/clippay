"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  Play,
  Scissors,
  ShieldCheck,
  ThumbsUp,
  Video,
} from "lucide-react";
import { apiFetch, type Campaign } from "@/lib/api";

interface Props {
  campaigns: Campaign[];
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
}

const FAQS = [
  {
    q: "How do I start earning as a clipper?",
    a: "Enter your Celo wallet to get your code, add the code and the brand tag to the caption of your Short, TikTok or Reel, then paste the link. People verified with Self, and established channels, get a one time $1 bonus, and every clip then earns from its new views.",
  },
  {
    q: "How do brands or YouTubers request clips?",
    a: "A brand sets what it pays per 1,000 views, the most one Short can earn and a total budget, then funds its own Celo vault. The payout agent can only spend inside those limits, and the brand can switch it off in one transaction.",
  },
  {
    q: "Which wallets can receive local payouts?",
    a: "Any Celo wallet works, including MiniPay, Valora and MetaMask. You pick Nigerian Naira (cNGN), Indonesian Rupiah (IDRX), Brazilian Real (wBRL), Argentine Peso (wARS) or Colombian Peso (wCOP). How much each currency can take depends on live Textile FX depth.",
  },
  {
    q: "How do you stop bots and fake views from draining a campaign?",
    a: "The code in the description is made from the payout wallet, so nobody can claim a Short they do not own. Each Short is paid to one wallet only, and only for new views. Views with almost no likes or comments are refused. Above all, the agent's key has an on chain daily cap, so the most it could ever lose is that cap.",
  },
];

export function LandingSections({ campaigns }: Props) {
  const [openStep, setOpenStep] = useState<number>(0);

  // Clean Web2 live YouTube check inside Step 2 (no raw URL shown until user types or clicks Try)
  const [videoInput, setVideoInput] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewResp | null>(null);
  const [previewErr, setPreviewErr] = useState<string | null>(null);

  const activeCampaigns = campaigns.filter((c) => c.sessionStatus === "active");

  async function runPreview(override?: string) {
    const target = (override ?? videoInput).trim();
    if (!target) {
      setPreviewErr("Paste any YouTube Short link or click Try a sample video.");
      return;
    }
    setPreviewErr(null);
    setPreviewLoading(true);
    try {
      const res = await apiFetch<PreviewResp>("/api/preview-video", {
        method: "POST",
        body: JSON.stringify({ videoUrl: target }),
      });
      setPreview(res);
    } catch (e) {
      setPreviewErr(e instanceof Error ? e.message : "Could not load that YouTube video.");
    } finally {
      setPreviewLoading(false);
    }
  }

  return (
    <>
      {/* Section 2: What You Stand to Gain — Two Clear Sides (Clippers & Creators) */}
      <section className="border-b border-[#DFE2F7] bg-white">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10 lg:py-24"
        >
          <div className="max-w-2xl">
            <h2 className="font-display text-[32px] font-black leading-[1.1] tracking-[-0.015em] text-[#0D0F2E] sm:text-[42px]">
              Built for both sides of every viral clip.
            </h2>
            <p className="mt-3 text-[16.5px] text-[#4A4F78]">
              Clippers get paid for real views in their own money. Brands only pay for clips that mention them, from a
              wallet ClipPay never touches.
            </p>
          </div>

          <div className="mt-14 grid gap-12 border-t border-[#DFE2F7] pt-12 lg:grid-cols-2 lg:gap-16">
            {/* For Clippers */}
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1C34FF]">
                <Scissors className="h-4 w-4" />
                For Clippers
              </div>
              <h3 className="font-display text-[26px] font-black tracking-[-0.015em] text-[#0D0F2E]">
                Get paid for your edits as your views grow.
              </h3>
              <ul className="space-y-3.5 text-[15px] text-[#4A4F78]">
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">Pick an open bounty</strong> with clear pay
                    per 1,000 views and a clear cap per Short.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">Get paid in your local currency</strong>{" "}
                    (Naira, Rupiah, Reais, Pesos), swapped on chain at the live Textile FX rate.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">No invoices</strong>. As your Short grows,
                    claim the new views again and get paid for those.
                  </span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0D0F2E] underline underline-offset-4 transition hover:text-[#1C34FF]"
                >
                  Browse open bounties <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* For Creators & Brands */}
            <div className="space-y-5 border-t border-[#DFE2F7] pt-10 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#D4146F]">
                <Video className="h-4 w-4" />
                For YouTubers and brands
              </div>
              <h3 className="font-display text-[26px] font-black tracking-[-0.015em] text-[#0D0F2E]">
                Turn one long video into many Shorts, with a budget that cannot run away.
              </h3>
              <ul className="space-y-3.5 text-[15px] text-[#4A4F78]">
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">Pay for new views only</strong>. Stolen links
                    fail the wallet code check and views with no engagement are refused.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">A daily cap on chain</strong>. The agent&apos;s
                    Altana key cannot spend past it, whatever it is told.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
                  <span>
                    <strong className="text-[#0D0F2E]">Switch it off in one transaction</strong>. The
                    money stays in your own vault until a Short earns it.
                  </span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/studio?tab=launch"
                  className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0D0F2E] underline underline-offset-4 transition hover:text-[#D4146F]"
                >
                  Post a clipping bounty <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Section 3: How It Works — 3 Animated Expandable Steps with Live Interactive Preview */}
      <section id="how-it-works" className="border-b border-[#DFE2F7] bg-white">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10 lg:py-24"
        >
          <div className="flex flex-col justify-between gap-4 pb-12 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-[32px] font-black tracking-[-0.015em] text-[#0D0F2E] sm:text-[42px]">
                How ClipPay works.
              </h2>
              <p className="mt-2 text-[16px] text-[#4A4F78]">
                Three simple steps from editing a clip to cash in your wallet.
              </p>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#1C34FF] hover:underline"
            >
              Open the studio <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="divide-y divide-[#DFE2F7] border-y border-[#DFE2F7]">
            {/* Step 1 */}
            <AnimatedStep
              index="01"
              title="Pick an open bounty and post your Short"
              summary="Get your code from your wallet and add it to the caption of a Short, TikTok or Reel you posted."
              open={openStep === 0}
              onToggle={() => setOpenStep(openStep === 0 ? -1 : 0)}
            >
              <div className="space-y-4">
                {activeCampaigns.length > 0 ? (
                  <div className="divide-y divide-[#DFE2F7] border-y border-[#DFE2F7]">
                    {activeCampaigns.slice(0, 2).map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="text-[15px] font-bold text-[#0D0F2E]">{c.title}</div>
                          <div className="mt-0.5 text-[13.5px] text-[#4A4F78]">
                            {c.brandName} · Pays{" "}
                            <strong className="text-[#D4146F]">
                              ${c.ratePer1kUsdt} per 1,000 views
                            </strong>{" "}
                            (up to ${c.maxPerClipUsdt}/clip)
                          </div>
                        </div>
                        <Link
                          href={`/studio?tab=claim&campaign=${c.id}`}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1C34FF] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#1428D6]"
                        >
                          Clip this bounty <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[14.5px] text-[#4A4F78]">
                    There is no open bounty right now. Check back soon.
                  </p>
                )}
              </div>
            </AnimatedStep>

            {/* Step 2 */}
            <AnimatedStep
              index="02"
              title="Paste your link and the agent checks it live"
              summary="The agent reads the live views on YouTube, TikTok or Instagram, checks your code matches your wallet, and pays new views only."
              open={openStep === 1}
              onToggle={() => setOpenStep(openStep === 1 ? -1 : 1)}
            >
              <div className="space-y-4">
                <p className="max-w-2xl text-[14.5px] text-[#4A4F78]">
                  Test our live YouTube checker right here with any public Short or video:
                </p>
                <div className="flex flex-col gap-2.5 sm:max-w-xl sm:flex-row">
                  <input
                    type="url"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="Paste any YouTube Short link..."
                    className="flex-1 rounded-full border border-[#C9CDF0] bg-white px-4 py-2.5 text-[14px] text-[#0D0F2E] placeholder:text-[#9497BD] outline-none focus:border-[#0D0F2E]"
                  />
                  <button
                    type="button"
                    onClick={() => void runPreview()}
                    disabled={previewLoading}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1C34FF] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#1428D6] disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {previewLoading ? "Checking..." : "Check video"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
                      setVideoInput(sample);
                      void runPreview(sample);
                    }}
                    className="text-[13px] font-semibold text-[#1C34FF] underline underline-offset-4 hover:text-[#0D0F2E]"
                  >
                    Try sample
                  </button>
                </div>

                {previewErr && <p className="text-[13px] text-[#8A1A4A]">{previewErr}</p>}

                {preview && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-4 border-t border-[#DFE2F7] pt-4 sm:flex-row sm:items-center"
                  >
                    <img
                      src={preview.video.thumbnailUrl}
                      alt={preview.video.title}
                      className="h-16 w-28 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-semibold text-[#0D0F2E]">
                        {preview.video.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-4 text-[13px] text-[#4A4F78]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#D4146F]">
                          <Eye className="h-3.5 w-3.5" />
                          {preview.video.viewCount.toLocaleString()} live views
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {preview.video.likeCount.toLocaleString()} likes
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </AnimatedStep>

            {/* Step 3 */}
            <AnimatedStep
              index="03"
              title="Get paid straight to your wallet in local cash"
              summary="No bank wires. Your dollars are swapped into your currency and sent to your wallet in one transaction."
              open={openStep === 2}
              onToggle={() => setOpenStep(openStep === 2 ? -1 : 2)}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#4A4F78]">
                  Every payout converts automatically at live market rates into Nigerian Naira,
                  Indonesian Rupiah, Brazilian Reais, Argentine Pesos or Colombian Pesos, and every
                  payout is a public Celo mainnet transaction.
                </p>
                <Link
                  href="/proof"
                  className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-[#D4146F] underline underline-offset-4 hover:text-[#0D0F2E]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  See every payout on chain
                </Link>
              </div>
            </AnimatedStep>
          </div>
        </motion.div>
      </section>

      {/* Section 4: Short FAQ */}
      <section className="bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="mx-auto grid max-w-[1280px] gap-12 px-6 py-20 sm:px-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-4">
            <h2 className="font-display text-[30px] font-black tracking-[-0.015em] text-[#0D0F2E]">
              Questions, answered.
            </h2>
            <p className="mt-2 text-[15px] text-[#4A4F78]">
              Everything clippers and creators ask before getting started.
            </p>
          </div>
          <div className="divide-y divide-[#DFE2F7] border-y border-[#DFE2F7] lg:col-span-8">
            {FAQS.map((item, i) => (
              <details key={item.q} open={i === 0} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-[#0D0F2E]">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6A6F98] transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[#4A4F78]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Section 5: Welcoming Dark Closing CTA Band (Pin 13 architectural finish) */}
      <section className="mx-auto max-w-[1280px] px-6 pb-16 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="relative overflow-hidden rounded-[32px] bg-[#1C34FF] px-8 py-16 text-center text-white sm:px-16 sm:py-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(255,184,217,0.35),transparent_65%)]"
          />
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-[34px] font-black leading-[1.06] tracking-[-0.015em] sm:text-[48px]">
              Ready to get paid for your Shorts?
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[16px] leading-relaxed text-white/70">
              Make a Short for the open bounty today and get paid in your own currency.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[16px] font-black text-[#1C34FF] transition hover:-translate-y-0.5 hover:bg-[#FFB8D9]"
              >
                Start clipping now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/studio?tab=launch"
                className="rounded-full border border-white/20 bg-white/[0.06] px-7 py-3.5 text-[15px] font-semibold text-white transition hover:border-white/50 hover:bg-white/10"
              >
                Post a creator bounty
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}

function AnimatedStep({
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
            className={`font-mono text-[14px] font-semibold transition-colors ${
              open ? "text-[#1C34FF]" : "text-[#6A6F98]"
            }`}
          >
            {index}
          </span>
          <div>
            <div className="font-display text-[21px] font-black tracking-[-0.015em] text-[#0D0F2E] sm:text-[24px]">
              {title}
            </div>
            <div className="mt-1 text-[14.5px] text-[#4A4F78]">{summary}</div>
          </div>
        </div>
        <ChevronDown
          className={`mt-1.5 h-5 w-5 shrink-0 text-[#6A6F98] transition-transform duration-200 ${
            open ? "rotate-180 text-[#0D0F2E]" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-6 pl-0 sm:pl-10">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
