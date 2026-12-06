"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Play, Scissors, Sparkles } from "lucide-react";
import type { CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
}

const DEMO_CLIPS = [
  {
    id: "lagos",
    city: "Lagos",
    currency: "cNGN" as const,
    symbol: "₦",
    fallbackRate: 1456.42,
    usdtEarned: 3,
    creatorHandle: "Example clip",
    title: "Why paying people in their own currency matters",
    viewsLabel: "Example: 1,000 views",
    timecode: "00:18:12",
    gradient:
      "radial-gradient(circle at 65% 28%, rgba(230,57,70,0.42), transparent 52%), radial-gradient(circle at 22% 78%, rgba(22,163,74,0.34), transparent 56%), linear-gradient(160deg, #1a1d26 0%, #0b0d12 100%)",
  },
  {
    id: "jakarta",
    city: "Jakarta",
    currency: "IDRX" as const,
    symbol: "Rp ",
    fallbackRate: 18572.61,
    usdtEarned: 3,
    creatorHandle: "Example clip",
    title: "The best 30 seconds of a builder keynote",
    viewsLabel: "Example: 1,000 views",
    timecode: "00:24:06",
    gradient:
      "radial-gradient(circle at 30% 30%, rgba(14,165,233,0.38), transparent 52%), radial-gradient(circle at 75% 75%, rgba(22,163,74,0.34), transparent 56%), linear-gradient(160deg, #151b24 0%, #0b0d12 100%)",
  },
  {
    id: "saopaulo",
    city: "São Paulo",
    currency: "wBRL" as const,
    symbol: "R$ ",
    fallbackRate: 5.31,
    usdtEarned: 3,
    creatorHandle: "Example clip",
    title: "How creators get paid, in one minute",
    viewsLabel: "Example: 1,000 views",
    timecode: "00:11:29",
    gradient:
      "radial-gradient(circle at 60% 25%, rgba(245,158,11,0.38), transparent 52%), radial-gradient(circle at 28% 80%, rgba(22,163,74,0.36), transparent 56%), linear-gradient(160deg, #1b1a16 0%, #0b0d12 100%)",
  },
];

const WAVEFORM = [34, 68, 52, 92, 60, 82, 44, 76, 88, 54, 70, 42, 64, 38];

export function HeroPlayhead({ corridors }: Props) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % DEMO_CLIPS.length);
    }, 4400);
    return () => clearInterval(timer);
  }, []);

  const clip = DEMO_CLIPS[activeIdx];
  const liveRateStr = corridors.find((c) => c.currency === clip.currency)?.indicativeRatePerUsdt;
  const effectiveRate = liveRateStr ? Number(liveRateStr) : clip.fallbackRate;
  const localPayout = effectiveRate * clip.usdtEarned;

  return (
    <section className="relative overflow-hidden border-b border-[#ECEEF2] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 pb-20 pt-14 sm:px-10 sm:pb-24 sm:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Pitch */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6E8EE] bg-[#F8F9FB] px-3.5 py-1.5 text-[12.5px] font-medium text-[#374151]">
              <Sparkles className="h-3.5 w-3.5 text-[#E63946]" />
              <span>Payouts for Shorts, TikTok and Reels clippers, on Celo</span>
            </div>

            <h1 className="font-display mt-6 text-[46px] font-extrabold leading-[1.03] tracking-[-0.045em] text-[#0D0E11] sm:text-[60px] lg:text-[64px]">
              <span className="relative inline-block pr-3.5">
                Clip videos
                <motion.span
                  aria-hidden="true"
                  animate={{ opacity: [1, 0.35, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute bottom-2 right-0.5 top-2 w-[4px] rounded-full bg-[#E63946]"
                />
              </span>
              <br />
              you love.
              <br />
              Get paid today.
            </h1>

            <p className="mt-6 max-w-[450px] text-[17px] leading-[1.62] text-[#525866]">
              Brands post bounties for short videos. Tag any YouTube Short, TikTok or Reel you posted, paste the link, and get paid
              in your own currency, straight to your wallet. Real views only, checked live.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/studio"
                className="group inline-flex items-center gap-2 rounded-full bg-[#E63946] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_rgba(230,57,70,0.24)] transition hover:-translate-y-0.5 hover:bg-[#d32f3d]"
              >
                See the open bounty
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/studio?tab=launch"
                className="rounded-full border border-[#D8DCE4] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#0D0E11] transition hover:border-[#0D0E11]"
              >
                Post a bounty
              </Link>
              <Link href="/judge" className="text-[14.5px] font-semibold text-[#0D0E11] underline underline-offset-4">
                Judging? Try it in a minute
              </Link>
            </div>

            {/* Interactive City Switcher Pills */}
            <div className="mt-10 flex flex-wrap items-center gap-2 text-[12.5px] text-[#6B7280]">
              <span className="mr-1">Pays out in:</span>
              {DEMO_CLIPS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    idx === activeIdx
                      ? "bg-[#0D0E11] text-white"
                      : "bg-[#F3F4F6] text-[#525866] hover:bg-[#E5E7EB]"
                  }`}
                >
                  {c.city}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Right Animated Layered 9:16 Studio Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center lg:col-span-7"
          >
            {/* Soft studio glow behind the composed stage only */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(230,57,70,0.12),rgba(22,163,74,0.1)_55%,transparent_72%)] blur-3xl"
            />

            <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
              {/* Left Floating Verification Chip — completely beside phone */}
              <motion.div
                animate={{ y: [-4, 4, -4] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="order-2 w-full max-w-[205px] rounded-[20px] border border-[#E6E8EE] bg-white px-4 py-3.5 shadow-[0_20px_48px_rgba(13,14,17,0.07)] sm:order-1 sm:-mt-40"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Checked on YouTube
                </div>
                <div className="font-display mt-1 text-[17px] font-bold tracking-[-0.025em] text-[#0D0E11]">
                  {clip.creatorHandle}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
                  Your code in the description, matched to your wallet
                </div>
              </motion.div>

              {/* Center Layered 9:16 Vertical Short Phone */}
              <div className="order-1 relative z-10 sm:order-2">
                {/* Subtle back depth card (layered Shorts stack feel) */}
                <div
                  aria-hidden="true"
                  className="absolute -right-3.5 top-6 -z-10 h-[410px] w-[248px] rotate-[4deg] rounded-[34px] bg-[#ECEEF2]"
                />
                <div
                  aria-hidden="true"
                  className="absolute -left-3.5 top-8 -z-10 h-[400px] w-[248px] -rotate-[4deg] rounded-[34px] bg-[#F4F5F8]"
                />

                <div className="relative flex h-[452px] w-[262px] shrink-0 flex-col justify-between rounded-[36px] bg-[#0D0E11] p-4 text-white shadow-[0_36px_80px_rgba(13,14,17,0.24)] ring-1 ring-black/10">
                  {/* Top Bar */}
                  <div className="flex items-center justify-between font-mono text-[11px] text-white/75">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E63946]" />
                      {clip.timecode}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/60">
                      <Scissors className="h-3 w-3" /> SHORT
                    </span>
                  </div>

                  {/* Animated Clip Canvas */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={clip.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.02 }}
                      transition={{ duration: 0.35 }}
                      style={{ background: clip.gradient }}
                      className="relative my-3.5 flex flex-1 flex-col justify-between overflow-hidden rounded-[22px] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-black/35 px-2.5 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-md">
                          {clip.city}
                        </span>
                        <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#86EFAC] backdrop-blur-md">
                          Live views
                        </span>
                      </div>

                      <div className="flex items-center justify-center">
                        <motion.div
                          whileHover={{ scale: 1.08 }}
                          className="flex h-14 w-14 items-center justify-center rounded-full bg-white/18 backdrop-blur-md ring-1 ring-white/25"
                        >
                          <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
                        </motion.div>
                      </div>

                      <div>
                        <div className="text-[13.5px] font-semibold leading-snug text-white">
                          {clip.title}
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-[#86EFAC]">
                          {clip.viewsLabel}
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Animated Waveform Scrubber */}
                  <div className="relative flex h-10 items-center gap-[3px] rounded-[12px] bg-white/[0.08] px-2.5 py-2">
                    {WAVEFORM.map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-[2px] ${
                          i < 9 ? "bg-[#22C55E]" : "bg-white/25"
                        }`}
                      />
                    ))}
                    <motion.span
                      aria-hidden="true"
                      animate={{ left: ["14%", "74%", "74%"] }}
                      transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute -bottom-1 -top-1 w-[2.5px] rounded-full bg-[#E63946] shadow-[0_0_12px_rgba(230,57,70,0.9)]"
                    />
                  </div>
                </div>
              </div>

              {/* Right Floating Payout Chip — completely beside phone, zero text wrap */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={clip.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.35 }}
                  className="order-3 w-full max-w-[248px] shrink-0 rounded-[20px] border border-[#16A34A]/25 bg-white px-4 py-3.5 shadow-[0_20px_48px_rgba(13,14,17,0.07)] sm:mt-44"
                >
                  <div className="text-[11px] font-semibold text-[#6B7280]">
                    Example payout for one Short
                  </div>
                  <div className="font-display mt-1 whitespace-nowrap text-[20px] font-extrabold tracking-[-0.03em] text-[#15803D]">
                    {clip.symbol}
                    {localPayout.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
                    Paid in {clip.currency} at today&apos;s Textile FX rate
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
