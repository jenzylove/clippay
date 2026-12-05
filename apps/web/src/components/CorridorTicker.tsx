"use client";

import { RefreshCw, TrendingUp } from "lucide-react";
import type { CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
  loading: boolean;
  onRefresh: () => void;
}

const REGION_CODES: Record<string, string> = {
  cNGN: "NG",
  IDRX: "ID",
  wBRL: "BR",
  wARS: "AR",
  wMXN: "MX",
  wCOP: "CO",
};

export function CorridorTicker({ corridors, loading, onRefresh }: Props) {
  return (
    <section id="corridors" className="border-b border-white/[0.08] bg-[#080B10]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#35D07F] shadow-[0_0_10px_#35D07F]" />
            <TrendingUp className="h-4 w-4 text-[#FCFF52]" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-300">
              Live Textile FX v2 Liquidity Corridors · Celo Mainnet
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-xs font-medium text-zinc-300 transition hover:border-[#FCFF52]/40 hover:text-[#FCFF52] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Refreshing..." : "Refresh Live Rates"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(corridors.length > 0 ? corridors : PLACEHOLDER_SKELETONS).map((c) => (
            <div
              key={c.currency}
              className="group rounded-2xl border border-white/[0.08] bg-[#0D1219] px-4 py-3.5 transition hover:border-[#35D07F]/40"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-400">
                    {REGION_CODES[c.currency] ?? "FX"}
                  </span>
                  <span className="font-display text-sm font-bold text-white">{c.currency}</span>
                </div>
                <span className="text-[10px] font-medium text-zinc-500">{c.region}</span>
              </div>
              <div className="mt-2 font-mono text-xs">
                {c.available && c.indicativeRatePerUsdt ? (
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] text-zinc-500">1 USD₮</span>
                    <span className="font-semibold text-[#35D07F]">
                      {c.indicativeRatePerUsdt}
                    </span>
                  </div>
                ) : (
                  <span className="text-[11px] text-amber-300/80">On-demand RFQ</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const PLACEHOLDER_SKELETONS: CorridorRate[] = [
  { currency: "cNGN", name: "Nigerian Naira", region: "Nigeria", tokenAddress: "", corridor: "USDT-cNGN", indicativeRatePerUsdt: null, available: false },
  { currency: "IDRX", name: "Indonesian Rupiah", region: "Indonesia", tokenAddress: "", corridor: "USDT-IDRX", indicativeRatePerUsdt: null, available: false },
  { currency: "wBRL", name: "Brazilian Real", region: "Brazil", tokenAddress: "", corridor: "USDT-wBRL", indicativeRatePerUsdt: null, available: false },
  { currency: "wARS", name: "Argentine Peso", region: "Argentina", tokenAddress: "", corridor: "USDT-wARS", indicativeRatePerUsdt: null, available: false },
  { currency: "wMXN", name: "Mexican Peso", region: "Mexico", tokenAddress: "", corridor: "USDT-wMXN", indicativeRatePerUsdt: null, available: false },
  { currency: "wCOP", name: "Colombian Peso", region: "Colombia", tokenAddress: "", corridor: "USDT-wCOP", indicativeRatePerUsdt: null, available: false },
];
