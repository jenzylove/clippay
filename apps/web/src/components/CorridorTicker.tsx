"use client";

import { RefreshCw } from "lucide-react";
import type { CorridorRate } from "@/lib/api";

interface Props {
  corridors: CorridorRate[];
  loading: boolean;
  onRefresh: () => void;
}

export function CorridorTicker({ corridors, loading, onRefresh }: Props) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live Textile FX v2 Corridors (Celo Mainnet 42220)
          </h2>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Rates
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {corridors.map((c) => (
          <div
            key={c.currency}
            className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">{c.currency}</span>
              <span className="text-[10px] font-medium uppercase text-slate-400">
                {c.region}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {c.available && c.indicativeRatePerUsdt ? (
                <span className="font-mono text-emerald-400">
                  1 USD₮ ≈ {c.indicativeRatePerUsdt}
                </span>
              ) : (
                <span className="text-amber-400/90">Live RFQ on claim</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
