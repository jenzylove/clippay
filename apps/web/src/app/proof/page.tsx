"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, ExternalLink, Terminal } from "lucide-react";
import { apiFetch, type HealthResponse, type ProofItem } from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";

const MAINNET_CONTRACTS = [
  {
    name: "Altana Smart Wallet Vault",
    track: "Track 4 · Altana",
    address: "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da",
  },
  {
    name: "Textile FX LimitOrderReactor",
    track: "Track 1 · Textile FX",
    address: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3",
  },
  {
    name: "Self Agent Registry (Agent #266)",
    track: "Track 3 · Self Agent ID",
    address: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
  },
  {
    name: "ERC-8004 IdentityRegistry (#10261, #10262, #10265)",
    track: "Core Mandatory",
    address: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
  },
  {
    name: "ERC-8004 ReputationRegistry (98/100 live feedback)",
    track: "Core + Track 3",
    address: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63",
  },
];

const PROOF_NAMES: Record<string, string> = {
  x402_settlement: "x402 payment",
  textile_fx_payout: "Textile FX payout",
  altana_session_grant: "Altana key given",
  altana_session_revoke: "Altana key switched off",
  altana_cap_revert: "Altana limit held",
  erc8004_register: "Agent identity",
  brand_funding: "Brand funding",
  agent_data_purchase: "Agent bought view data",
};

export default function ProofPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [proofs, setProofs] = useState<ProofItem[]>([]);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const [h, p] = await Promise.all([
        apiFetch<HealthResponse>("/api/health"),
        apiFetch<{ proofs: ProofItem[] }>("/api/proofs"),
      ]);
      setHealth(h);
      setProofs(p.proofs);
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function copyCmd() {
    void navigator.clipboard?.writeText("npm run verify:proofs");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="min-h-screen bg-white text-[#0D0F2E]">
      <TopNav />

      <main className="mx-auto max-w-[1280px] px-6 py-14 sm:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-[#DFE2F7] pb-10 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-[36px] font-black tracking-[-0.015em] text-[#0D0F2E] sm:text-[46px]">
              Every payout, on chain.
            </h1>
            <p className="mt-2 max-w-2xl text-[16px] text-[#4A4F78]">
              Every payout, x402 verification fee, ERC-8004 identity, reputation write, and Altana
              session rule settled live on Celo Mainnet (42220).
            </p>
          </div>

          <button
            type="button"
            onClick={copyCmd}
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#C9CDF0] bg-white px-4 py-2 font-mono text-[12.5px] text-[#0D0F2E] transition hover:border-[#0D0F2E]"
          >
            <Terminal className="h-3.5 w-3.5 text-[#D4146F]" />
            <span>npm run verify:proofs</span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#D4146F]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#6A6F98]" />
            )}
          </button>
        </div>

        {/* Live Telemetry Row */}
        <div className="grid gap-6 border-b border-[#DFE2F7] py-8 font-mono text-[13px] sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-[#6A6F98]">Network</div>
            <div className="mt-1 font-semibold text-[#0D0F2E]">
              Celo Mainnet{" "}
              {health?.blockNumber ? `#${Number(health.blockNumber).toLocaleString()}` : "(42220)"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6A6F98]">ERC-8021 Builder Code</div>
            <div className="mt-1 font-semibold text-[#D4146F]">
              {health?.builderCode || "celo_7acee0d9c819"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6A6F98]">ERC-8004 Agent IDs</div>
            <div className="mt-1 font-semibold text-[#0D0F2E]">#10261 · #10262 · #10265</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6A6F98]">Altana Vault Balance</div>
            <div className="mt-1 font-semibold text-[#0D0F2E]">
              {health?.altana.usdtBalance
                ? `${Number(health.altana.usdtBalance).toFixed(2)} USD₮ / ${Number(health.altana.usdcBalance ?? 0).toFixed(2)} USDC`
                : "Live on Celo"}
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <section className="py-12">
          <h2 className="font-display text-[22px] font-black tracking-[-0.015em] text-[#0D0F2E]">
            Verified mainnet transactions ({proofs.length})
          </h2>

          <div className="mt-6 divide-y divide-[#DFE2F7] border-y border-[#DFE2F7]">
            {proofs.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11px] font-semibold uppercase text-[#1C34FF]">
                      {PROOF_NAMES[p.category] ?? "On chain proof"}
                    </span>
                    <span className="text-[14.5px] font-semibold text-[#0D0F2E]">{p.label}</span>
                  </div>
                  {p.txHash && (
                    <div className="mt-1 truncate font-mono text-[12px] text-[#6A6F98]">
                      {p.txHash}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  {p.erc8021Verified && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#D4146F]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ERC-8021
                    </span>
                  )}
                  {p.celoscanUrl ? (
                    <a
                      href={p.celoscanUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[12.5px] font-semibold text-[#0D0F2E] underline decoration-[#C9CDF0] underline-offset-4 transition hover:text-[#1C34FF] hover:decoration-[#1C34FF]"
                    >
                      Celoscan <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="font-mono text-[12px] text-[#6A6F98]">Guarded</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Contracts Directory */}
        <section className="py-6">
          <h2 className="font-display text-[22px] font-black tracking-[-0.015em] text-[#0D0F2E]">
            Live Celo Mainnet contracts
          </h2>
          <div className="mt-6 divide-y divide-[#DFE2F7] border-y border-[#DFE2F7]">
            {MAINNET_CONTRACTS.map((c) => (
              <div
                key={c.address}
                className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-[14.5px] font-semibold text-[#0D0F2E]">{c.name}</div>
                  <div className="font-mono text-[12px] text-[#6A6F98]">{c.track}</div>
                </div>
                <a
                  href={`https://celoscan.io/address/${c.address}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-[#0D0F2E] hover:text-[#1C34FF]"
                >
                  {c.address} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter builderCode={health?.builderCode} />
    </div>
  );
}
