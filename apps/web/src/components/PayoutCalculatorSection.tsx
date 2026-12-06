"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Zap } from "lucide-react";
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

  return (
    <section id="calculator" className="border-b border-[#DFE2F7] bg-[#F4F5FF]">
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
              <h2 className="font-display text-[32px] font-black leading-[1.1] tracking-[-0.015em] text-[#0D0F2E] sm:text-[40px]">
                See what views are worth in your currency.
              </h2>
              <p className="mt-3 text-[16px] text-[#4A4F78]">
                Slide the view count and pick your country. The rate is the live Textile FX quote on
                Celo. Every bounty also caps what one Short can earn, so check the bounty before you clip.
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
                      ? "bg-[#1C34FF] text-white"
                      : "border border-[#C9CDF0] bg-white text-[#4A4F78] hover:border-[#0D0F2E] hover:text-[#0D0F2E]"
                  }`}
                >
                  {m.country}
                </button>
              ))}
            </div>

            {/* Views Slider */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label className="text-[14px] font-semibold text-[#0D0F2E]">
                  YouTube Short views
                </label>
                <span className="font-display text-[22px] font-black text-[#0D0F2E]">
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
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#DFE2F7] accent-[#1C34FF]"
              />
              <div className="flex justify-between font-mono text-[11.5px] text-[#6A6F98]">
                <span>1,000</span>
                <span>25,000</span>
                <span>50,000</span>
                <span>100,000</span>
              </div>
            </div>

            {/* Rate per 1k selector */}
            <div className="flex flex-wrap items-center gap-2.5 text-[13.5px]">
              <span className="font-medium text-[#4A4F78]">Bounty rate per 1k views:</span>
              {[1, 1.5, 2, 3].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRatePer1k(r)}
                  className={`rounded-full px-3.5 py-1 font-mono text-[12.5px] font-semibold transition ${
                    ratePer1k === r
                      ? "bg-[#1C34FF] text-white"
                      : "border border-[#C9CDF0] bg-white text-[#2C3160] hover:border-[#0D0F2E]"
                  }`}
                >
                  ${r.toFixed(2)}
                </button>
              ))}
            </div>
          </div>

          {/* Right live output */}
          <div className="border-t border-[#DFE2F7] pt-10 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#D4146F]">
                <Zap className="h-4 w-4" />
                At this rate ({market.country})
              </div>
              <motion.div
                key={`${market.code}-${views}-${ratePer1k}`}
                initial={{ opacity: 0.6, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="font-display text-[48px] font-black tracking-[-0.015em] text-[#D4146F] sm:text-[58px]"
              >
                {market.symbol}
                {earnedLocal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </motion.div>
              <div className="text-[14.5px] text-[#4A4F78]">
                ${earnedUsd.toFixed(2)} of bounty money, swapped at today&apos;s live rate and sent to your wallet in one
                transaction.
              </div>
            </div>

            <div className="mt-8">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-full bg-[#1C34FF] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#1428D6]"
              >
                See the open bounty
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
