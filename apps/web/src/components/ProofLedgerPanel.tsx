"use client";

import { CheckCircle2, ExternalLink, Terminal } from "lucide-react";
import type { ProofItem } from "@/lib/api";

interface Props {
  builderCode: string;
  proofs: ProofItem[];
}

export function ProofLedgerPanel({ builderCode, proofs }: Props) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">
            Celo Mainnet Verification & Proof Ledger
          </h3>
          <p className="text-xs text-slate-400">
            Every live transaction is tagged with ERC-8021 builder code{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
              {builderCode || "loading..."}
            </code>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          npm run verify:proofs
        </div>
      </div>

      {proofs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-5 text-xs text-slate-400">
          No live mainnet proofs recorded yet. Run{" "}
          <code className="text-emerald-300">npm run register:agents</code>,{" "}
          <code className="text-emerald-300">npm run setup:altana</code>, or trigger a live payout /
          guardrail test above to populate verifiable Celoscan hashes here.
        </div>
      ) : (
        <div className="space-y-2">
          {proofs.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                    {p.category}
                  </span>
                  <span className="truncate font-medium text-slate-100">{p.label}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {new Date(p.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-3">
                {p.erc8021Verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> ERC-8021
                  </span>
                )}
                {p.celoscanUrl && (
                  <a
                    href={p.celoscanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-emerald-400 hover:underline"
                  >
                    Celoscan <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
