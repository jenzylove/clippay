"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Campaign, CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
  campaigns?: Campaign[];
}

const COLS = 25;
const ROWS = 40;
const TOTAL = COLS * ROWS; // 1,000 dots, one per real view

const CHECKS = ["Mentions the brand", "3 minutes or less", "Real likes and comments", "No trick caption"];

/** Dots inside a play arrow in the middle of the clip are drawn pink. */
function isArrow(col: number, row: number) {
  return col >= 8 && col <= 17 && Math.abs(row - 19) <= (17 - col) * 0.7;
}

// Animation timeline, in ticks of 50 ms.
const FILL_TICKS = ROWS; // one row per tick, bottom up
const CHECK_GAP = 6;
const LAND_TICK = FILL_TICKS + CHECKS.length * CHECK_GAP + 4;
const LOOP_TICKS = LAND_TICK + 80;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

function Tick({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
        on ? "scale-100 bg-[#FFB8D9]" : "scale-75 bg-white/15"
      }`}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2 5.2l2 2 4-4.4" stroke={on ? "#1C34FF" : "transparent"} strokeWidth="1.8" fill="none" />
      </svg>
    </span>
  );
}

export function HeroPlayhead({ corridors, campaigns = [] }: Props) {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setTick((v) => (v + 1) % LOOP_TICKS), 50);
    return () => clearInterval(t);
  }, [reduced]);

  const step = reduced ? LOOP_TICKS - 1 : tick;
  const litRows = Math.min(ROWS, step);
  const checksOn = Math.max(0, Math.min(CHECKS.length, Math.floor((step - FILL_TICKS) / CHECK_GAP) + 1));
  const landed = step >= LAND_TICK;

  const bounty = campaigns.find((c) => c.id === "camp_clippay_launch") ?? campaigns[0];
  const rate = bounty?.ratePer1kUsdt;
  const ngnRate = corridors.find((c) => c.currency === "cNGN")?.indicativeRatePerUsdt;

  const dots = useMemo(() => {
    const out: { key: number; row: number; arrow: boolean }[] = [];
    for (let i = 0; i < TOTAL; i++) {
      const row = Math.floor(i / COLS);
      out.push({ key: i, row, arrow: isArrow(i % COLS, row) });
    }
    return out;
  }, []);

  return (
    <section className="cp-raw relative overflow-hidden bg-[#1C34FF] text-white">
      <div className="mx-auto flex max-w-[1296px] flex-col items-center px-5 pb-20 pt-10 sm:px-10 sm:pb-24 sm:pt-12">
        <h1 className="font-display cp-raw text-center text-[62px] font-black leading-[0.86] tracking-[-0.015em] sm:text-[104px]">
          Every view
          <br />
          pays you.
        </h1>
        <p className="mt-5 max-w-[340px] text-center text-[20px] font-medium leading-[1.25] text-white/70 sm:max-w-[760px] sm:text-[24px]">
          Post a clip that mentions a brand, paste the link, and get paid in your own money.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-6 sm:gap-8">
          <Link
            href="/studio"
            className="rounded-full bg-white px-7 pb-3.5 pt-2.5 text-[20px] font-black text-[#1C34FF] transition hover:bg-[#FFB8D9]"
          >
            See the open bounty
          </Link>
          <Link
            href="/studio?tab=launch"
            className="border-b-2 border-white/30 text-[20px] font-bold text-white transition hover:border-white"
          >
            Post a bounty
          </Link>
        </div>

        {/* The composed object: checks, the 1,000 dot clip, the payout */}
        <div className="mt-14 grid w-full grid-cols-1 items-center gap-10 sm:mt-16 lg:w-auto lg:grid-cols-[260px_auto_300px] lg:gap-14">
          <div className="order-3 flex flex-col items-start gap-3 justify-self-center lg:order-1 lg:items-end lg:justify-self-end lg:gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/65">Agent checks the clip</span>
            {CHECKS.map((label, i) => (
              <div key={label} className="flex items-center gap-2.5 text-[19px] font-bold lg:flex-row-reverse sm:text-[21px]">
                <Tick on={i < checksOn} />
                <span className={i < checksOn ? "text-white" : "text-white/55"}>{label}</span>
              </div>
            ))}
          </div>

          <div className="relative order-1 justify-self-center lg:order-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(255,184,217,0.42),rgba(255,184,217,0)_62%)]"
            />
            <div className="relative p-3 sm:p-4">
              <div className="cp-dots" role="img" aria-label="A clip drawn as 1,000 dots, one dot for each real view">
                {dots.map((d) => {
                  const on = ROWS - 1 - d.row < litRows;
                  return <i key={d.key} className={on ? (d.arrow ? "on p" : "on") : ""} />;
                })}
              </div>
            </div>
            <div className="mt-3 text-center font-mono text-[12px] tracking-[0.04em] text-white/65">
              1 dot = 1 real view
            </div>
          </div>

          <div className="order-2 text-center lg:order-3 lg:text-left">
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/65">
              {rate != null ? "Live bounty rate" : "Bounty rate"}
            </div>
            <div className="mt-2 font-mono text-[20px]">
              {rate != null ? `$${rate.toFixed(2)} per 1,000 views` : "Set by each brand"}
            </div>
            <svg className="mx-auto my-2 hidden h-[26px] w-[120px] lg:mx-0 lg:block" viewBox="0 0 120 26" aria-hidden="true">
              <path d="M2 13h108" stroke="rgba(255,255,255,.5)" strokeWidth="2" strokeDasharray="3 5" />
              <path d="M106 6l8 7-8 7" stroke="#fff" strokeWidth="2" fill="none" />
            </svg>
            <div
              key={landed ? "in" : "out"}
              className={`mt-2 whitespace-nowrap font-mono text-[44px] font-semibold tracking-[-0.04em] transition-opacity duration-300 lg:mt-0 lg:text-[46px] ${
                landed ? "cp-pop text-[#FFB8D9] opacity-100" : "text-[#FFB8D9] opacity-25"
              }`}
            >
              ₦1,458.06
            </div>
            <div className="mt-1 text-[19px] font-bold text-white/70 sm:text-[20px]">
              A real payout: $1 landed in 17 seconds
            </div>
            {ngnRate && (
              <div className="mt-2 font-mono text-[12px] text-white/55">
                Today $1 = ₦{Number(ngnRate).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
