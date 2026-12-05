"use client";

import { useState } from "react";
import { Check, CheckCircle2, Copy, ExternalLink, Terminal } from "lucide-react";
import type { ProofItem } from "@/lib/api";

interface Props {
  builderCode: string;
  proofs: ProofItem[];
}

export function ProofLedgerPanel({ builderCode, proofs }: Props) {
  const [copied, setCopied] = useState(false);

  function copyVerifyCmd() {
    void navigator.clipboard?.writeText("npm run verify:proofs");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section id="proofs" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-[#35D07F]">
              Evidence-First Verification · Celo Mainnet 42220
            </div>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-white sm:text-3xl">
              Live On-Chain Proof Ledger
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Every claim is backed by a real Celoscan transaction hash tagged with ERC-8021 builder
              code{" "}
              <code className="rounded-md border border-white/10 bg-[#05070A] px-2 py-0.5 font-mono text-xs text-[#FCFF52]">
                {builderCode || "celo_7acee0d9c819"}
              </code>
            </p>
          </div>

          <button
            type="button"
            onClick={copyVerifyCmd}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#05070A] px-3.5 py-2 font-mono text-xs text-zinc-300 transition hover:border-[#FCFF52]/40 hover:text-white"
          >
            <Terminal className="h-3.5 w-3.5 text-[#35D07F]" />
            <span>npm run verify:proofs</span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#35D07F]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-zinc-500" />
            )}
          </button>
        </div>

        {proofs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/12 bg-[#05070A]/60 p-6 text-sm text-zinc-400">
            Loading live Celo Mainnet proof ledger...
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#05070A]">
            {proofs.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs transition hover:bg-white/[0.02]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#FCFF52]">
                      {p.category}
                    </span>
                    <span className="font-medium text-zinc-100">{p.label}</span>
                  </div>
                  {p.txHash && (
                    <div className="mt-1 font-mono text-[11px] text-zinc-500">
                      {p.txHash}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {p.erc8021Verified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#35D07F]/30 bg-[#35D07F]/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#35D07F]">
                      <CheckCircle2 className="h-3 w-3" /> ERC-8021
                    </span>
                  )}
                  {p.celoscanUrl ? (
                    <a
                      href={p.celoscanUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-200 transition hover:border-[#FCFF52]/40 hover:text-[#FCFF52]"
                    >
                      Celoscan <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="font-mono text-[11px] text-zinc-500">Reverted / Guarded</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
