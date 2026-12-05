"use client";

import Link from "next/link";
import type { CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
  clipperAgentId: string | null;
}

const WAVEFORM_BARS = [
  { h: 38, done: true },
  { h: 76, done: true },
  { h: 52, done: true },
  { h: 92, done: true },
  { h: 64, done: true },
  { h: 84, done: true },
  { h: 46, done: true },
  { h: 74, done: true },
  { h: 56, done: false },
  { h: 40, done: false },
  { h: 68, done: false },
  { h: 34, done: false },
];

export function HeroPlayhead({ corridors, clipperAgentId }: Props) {
  const cngn = corridors.find((c) => c.currency === "cNGN")?.indicativeRatePerUsdt;
  const liveRates = corridors.filter((c) => c.available && c.indicativeRatePerUsdt);

  return (
    <section className="border-b border-[#ECEEF2] bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-col justify-between px-6 pb-10 pt-14 sm:px-10 sm:pt-20">
        <div className="grid items-center gap-14 pb-16 lg:grid-cols-12 lg:gap-10 lg:pb-20">
          {/* Left Copy Column — restrained, crisp, zero jargon */}
          <div className="lg:col-span-5">
            <h1 className="font-display text-[48px] font-extrabold leading-[1.02] tracking-[-0.045em] text-[#0D0E11] sm:text-[62px] lg:text-[66px]">
              <span className="relative inline-block pr-3.5">
                Cut a Short
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 right-0.5 top-2 w-[4px] rounded-full bg-[#E63946]"
                />
              </span>
              <br />
              Get paid today.
            </h1>

            <p className="mt-6 max-w-[440px] text-[17.5px] leading-[1.6] text-[#525866]">
              Paste your YouTube Short link. We verify real views and pay straight to your wallet in
              Naira, Rupiah, or Reais in seconds.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href="/studio"
                className="rounded-full bg-[#E63946] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_28px_rgba(230,57,70,0.22)] transition hover:-translate-y-0.5 hover:bg-[#d32f3d]"
              >
                Claim a payout
              </Link>
              <Link
                href="/proof"
                className="border-b-[1.5px] border-[#0D0E11] pb-0.5 text-[15px] font-semibold text-[#0D0E11] transition hover:border-[#E63946] hover:text-[#E63946]"
              >
                See live proof
              </Link>
            </div>
          </div>

          {/* Right Signature Visual — 9:16 Vertical Short with side chips BESIDE (never overlapping text) */}
          <div className="relative flex items-center justify-center lg:col-span-7">
            {/* Concentrated ambient glow strictly behind the composed object */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(230,57,70,0.12),rgba(22,163,74,0.08)_55%,transparent_72%)] blur-2xl"
            />

            <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
              {/* Left Side Chip (completely beside the phone) */}
              <div className="order-2 w-full max-w-[205px] rounded-[18px] border border-[#E6E8EE] bg-white px-4 py-3.5 shadow-[0_18px_40px_rgba(13,14,17,0.06)] sm:order-1 sm:-translate-y-24">
                <div className="text-[11px] font-semibold text-[#6B7280]">Verified human</div>
                <div className="font-display mt-1 text-[19px] font-bold tracking-[-0.03em] text-[#0D0E11]">
                  Creator #{clipperAgentId || "266"}
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#6B7280]">
                  1 person · 0 bots
                </div>
              </div>

              {/* Center 9:16 Vertical Short Frame */}
              <div className="order-1 relative z-10 flex h-[438px] w-[252px] shrink-0 flex-col justify-between rounded-[34px] bg-gradient-to-b from-[#171920] to-[#0B0C10] p-4 text-white shadow-[0_34px_72px_rgba(13,14,17,0.22)] ring-1 ring-black/10 sm:order-2">
                <div className="flex items-center justify-between font-mono text-[11px] text-white/70">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-white">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#E63946]" />
                    00:14:08
                  </span>
                  <span>SHORTS</span>
                </div>

                <div className="relative my-3.5 flex flex-1 flex-col justify-end overflow-hidden rounded-[20px] bg-[#14171F] p-4">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_32%,rgba(230,57,70,0.28),transparent_54%),radial-gradient(circle_at_30%_78%,rgba(22,163,74,0.22),transparent_56%)]"
                  />
                  <div className="absolute left-1/2 top-[43%] flex h-[50px] w-[50px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
                    <span className="ml-1 border-y-[8px] border-l-[13px] border-y-transparent border-l-white" />
                  </div>
                  <div className="relative z-10">
                    <div className="text-[13px] font-semibold leading-snug text-white">
                      Celo Builder Highlight
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#86EFAC]">
                      Live YouTube views checked
                    </div>
                  </div>
                </div>

                {/* Animated Waveform Scrubber */}
                <div className="relative flex h-9 items-center gap-[3px] rounded-[10px] bg-white/[0.07] px-2 py-1.5">
                  {WAVEFORM_BARS.map((b, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${b.h}%` }}
                      className={`flex-1 rounded-[2px] ${
                        b.done ? "bg-[#16A34A]" : "bg-white/25"
                      }`}
                    />
                  ))}
                  <span
                    aria-hidden="true"
                    className="animate-playhead absolute -bottom-1 -top-1 w-[2.5px] rounded-full bg-[#E63946] shadow-[0_0_12px_rgba(230,57,70,0.85)]"
                  />
                </div>
              </div>

              {/* Right Side Payout Chip (completely beside the phone, zero overlap) */}
              <div className="animate-payout-chip order-3 w-full max-w-[248px] shrink-0 rounded-[18px] border border-[#16A34A]/25 bg-white px-4 py-3.5 shadow-[0_18px_40px_rgba(13,14,17,0.06)] sm:translate-y-24">
                <div className="text-[11px] font-semibold text-[#6B7280]">Settled on Celo</div>
                <div className="font-display mt-1 whitespace-nowrap text-[18px] font-bold tracking-[-0.03em] text-[#15803D]">
                  ₦{cngn ? Number(cngn).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "1,456.13"} cNGN
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#6B7280]">
                  6s · Cap enforced
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Quiet Live Rates Strip — single hairline, zero boxes */}
        <div className="flex flex-col justify-between gap-3 border-t border-[#ECEEF2] pt-5 text-[13px] text-[#6B7280] md:flex-row md:items-center">
          <span>Live local payouts from $1.00 USD₮</span>
          <div className="flex flex-wrap gap-x-7 gap-y-1.5 font-mono text-[12.5px] text-[#1F2430]">
            {liveRates.length > 0 ? (
              liveRates.map((r) => (
                <span key={r.currency}>
                  {r.currency}{" "}
                  <strong className="font-semibold text-[#15803D]">
                    {r.indicativeRatePerUsdt}
                  </strong>
                </span>
              ))
            ) : (
              <span>Fetching live Textile FX rates from Celo Mainnet...</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
