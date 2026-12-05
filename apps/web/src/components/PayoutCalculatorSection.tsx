"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Zap } from "lucide-react";
import type { CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
}

const MARKETS = [
  { code: "cNGN", country: "Nigeria", symbol: "₦", fallbackRate: 1456.42 },
  { code: "IDRX", country: "Indonesia", symbol: "Rp ", fallbackRate: 18572.61 },
  { code: "wBRL", country: "Brazil", symbol: "R$ ", fallbackRate: 5.31 },
  { code: "wARS", country: "Argentina", symbol: "ARS ", fallbackRate: 1758.26 },
  { code: "wCOP", country: "Colombia", symbol: "COP ", fallbackRate: 3538.94 },
] as const;

export function PayoutCalculatorSection({ corridors }: Props) {
  const [views, setViews] = useState(25000);
  const [ratePer1k, setRatePer1k] = useState(1.5);
  const [marketIdx, setMarketIdx] = useState(0);

  const market = MARKETS[marketIdx];
  const liveStr = corridors.find((c) => c.currency === market.code)?.indicativeRatePerUsdt;
  const fxRate = liveStr ? Number(liveStr) : market.fallbackRate;

  const earnedUsd = (views / 1000) * ratePer1k;
  const earnedLocal = earnedUsd * fxRate;
  const agencyAfterFees = earnedLocal * 0.91;

  return (
    <section id="calculator" className="border-b border-[#ECEEF2] bg-[#FAFBFD]">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10 lg:py-24"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Interactive Controls */}
          <div className="space-y-7 lg:col-span-6">
            <div>
              <h2 className="font-display text-[32px] font-bold leading-[1.1] tracking-[-0.035em] text-[#0D0E11] sm:text-[40px]">
                See what one viral Short pays in your currency.
              </h2>
              <p className="mt-3 text-[16px] text-[#525866]">
                Slide the view count and pick your country. Rates update live from real Celo FX
                liquidity — zero wire fees, zero 30-day waits.
              </p>
            </div>

            {/* Country Selector */}
            <div className="flex flex-wrap gap-2">
              {MARKETS.map((m, i) => (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setMarketIdx(i)}
                  className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
                    i === marketIdx
                      ? "bg-[#0D0E11] text-white"
                      : "border border-[#D8DCE4] bg-white text-[#525866] hover:border-[#0D0E11] hover:text-[#0D0E11]"
                  }`}
                >
                  {m.country}
                </button>
              ))}
            </div>

            {/* Views Slider */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label className="text-[14px] font-semibold text-[#0D0E11]">
                  YouTube Short views
                </label>
                <span className="font-display text-[22px] font-bold text-[#0D0E11]">
                  {views.toLocaleString()} views
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={views}
                onChange={(e) => setViews(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E2E6EE] accent-[#E63946]"
              />
              <div className="flex justify-between font-mono text-[11.5px] text-[#7A8191]">
                <span>1,000</span>
                <span>25,000</span>
                <span>50,000</span>
                <span>100,000</span>
              </div>
            </div>

            {/* Rate per 1k selector */}
            <div className="flex flex-wrap items-center gap-2.5 text-[13.5px]">
              <span className="font-medium text-[#525866]">Bounty rate per 1k views:</span>
              {[1, 1.5, 2, 3].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRatePer1k(r)}
                  className={`rounded-full px-3.5 py-1 font-mono text-[12.5px] font-semibold transition ${
                    ratePer1k === r
                      ? "bg-[#E63946] text-white"
                      : "border border-[#D8DCE4] bg-white text-[#374151] hover:border-[#0D0E11]"
                  }`}
                >
                  ${r.toFixed(2)}
                </button>
              ))}
            </div>
          </div>

          {/* Right Live Output Comparison — clean hairline display, zero nested cards */}
          <div className="border-t border-[#E6E8EE] pt-10 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#15803D]">
                <Zap className="h-4 w-4" />
                With ClipPay ({market.country})
              </div>
              <motion.div
                key={`${market.code}-${views}-${ratePer1k}`}
                initial={{ opacity: 0.6, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="font-display text-[48px] font-extrabold tracking-[-0.04em] text-[#0D0E11] sm:text-[58px]"
              >
                {market.symbol}
                {earnedLocal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </motion.div>
              <div className="text-[14.5px] text-[#525866]">
                Arrives in <strong>6 seconds</strong> straight to your wallet (${earnedUsd.toFixed(2)}{" "}
                bounty converted at live rate).
              </div>
            </div>

            <div className="mt-8 border-t border-[#ECEEF2] pt-6">
              <div className="flex items-center justify-between text-[14px] text-[#7A8191]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  Traditional agency / USD wire
                </span>
                <span className="font-mono line-through">
                  {market.symbol}
                  {agencyAfterFees.toLocaleString(undefined, { maximumFractionDigits: 0 })} after 30
                  days
                </span>
              </div>
              <p className="mt-2 text-[13px] text-[#7A8191]">
                You keep{" "}
                <strong className="text-[#15803D]">
                  +{market.symbol}
                  {(earnedLocal - agencyAfterFees).toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </strong>{" "}
                more and skip the 30-day wait.
              </p>
            </div>

            <div className="mt-8">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-full bg-[#0D0E11] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#E63946]"
              >
                Pick a bounty and start earning
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
