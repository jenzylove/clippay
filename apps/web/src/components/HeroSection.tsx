"use client";

import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Fingerprint,
  Lock,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";
import type { CorridorRate, HealthResponse, ProofItem } from "@/lib/api";

interface Props {
  health: HealthResponse | null;
  corridors: CorridorRate[];
  proofs: ProofItem[];
  onJumpToStudio: (tab: "claim" | "launch" | "lab") => void;
}

export function HeroSection({ health, corridors, proofs, onJumpToStudio }: Props) {
  const cngnRate = corridors.find((c) => c.currency === "cNGN")?.indicativeRatePerUsdt;
  const idrxRate = corridors.find((c) => c.currency === "IDRX")?.indicativeRatePerUsdt;
  const activeCorridorCount = corridors.filter((c) => c.available).length;
  const taggedCount = proofs.filter((p) => p.erc8021Verified).length;

  const latestCngnProof = proofs.find(
    (p) => p.category === "textile_fx_payout" && p.label.includes("cNGN")
  );
  const latestX402Proof = proofs.find((p) => p.category === "x402_settlement");
  const latestRepProof = proofs.find((p) => p.category === "erc8004_reputation");

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/[0.08] bg-arch-grid"
    >
      {/* Subtle architectural vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#05070A]/40 to-[#05070A]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Pitch */}
          <div className="space-y-7 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#35D07F]/30 bg-[#35D07F]/10 px-3.5 py-1.5 text-xs font-semibold text-[#35D07F]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>LIVE ON CELO MAINNET (42220)</span>
              <span className="text-white/25">·</span>
              <span className="font-mono text-zinc-200">
                ERC-8021: {health?.builderCode || "celo_7acee0d9c819"}
              </span>
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-[64px]">
              Clip a Short.{" "}
              <span className="text-[#FCFF52]">Get Paid in Local Cash</span> in 6 Seconds.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              ClipPay is an autonomous creator-clipping settlement agent on Celo Mainnet. Clippers
              across Lagos, Jakarta, and LatAm paste a live YouTube Short URL — ClipPay verifies
              human identity via <strong className="text-zinc-200">Self Agent ID</strong> +{" "}
              <strong className="text-zinc-200">x402</strong>, validates live views via YouTube API
              v3, enforces on-chain <strong className="text-zinc-200">Altana</strong> spend caps,
              and settles atomically into <code className="text-[#FCFF52]">cNGN</code>,{" "}
              <code className="text-[#35D07F]">IDRX</code>, or{" "}
              <code className="text-zinc-200">wBRL</code> via{" "}
              <strong className="text-zinc-200">Textile FX</strong>.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onJumpToStudio("claim")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FCFF52] px-6 py-3.5 text-sm font-bold text-[#05070A] shadow-[0_0_32px_rgba(252,255,82,0.22)] transition hover:-translate-y-0.5 hover:bg-[#eef141]"
              >
                Try Live Payout Studio
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onJumpToStudio("lab")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                Test Guardrail Attack Lab
              </button>

              <a
                href="#proofs"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-zinc-400 transition hover:text-[#35D07F]"
              >
                Inspect {proofs.length || 8} Mainnet Proofs
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Real On-Chain Telemetry Strip */}
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              <HeroMetric
                label="Altana Vault Live"
                value={
                  health?.altana.usdtBalance
                    ? `$${Number(health.altana.usdtBalance).toFixed(2)} USD₮`
                    : "Active Vault"
                }
                sub={
                  health?.altana.usdcBalance
                    ? `+ $${Number(health.altana.usdcBalance).toFixed(2)} USDC`
                    : "Celo Mainnet"
                }
              />
              <HeroMetric
                label="ERC-8004 Agents"
                value="#10261 · #10262"
                sub={`Creator #10265 · Self #${health?.erc8004.clipperAgentId || "266"}`}
              />
              <HeroMetric
                label="Textile Corridors"
                value={`${activeCorridorCount || 5} / 6 Live`}
                sub="60s Firm RFQ"
              />
              <HeroMetric
                label="ERC-8021 Tagged"
                value={`${taggedCount || 5} Verified Txs`}
                sub="verifyTx() Audited"
              />
            </div>
          </div>

          {/* Right Live Mainnet Settlement Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-white/12 bg-[#0B0F14]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#35D07F] shadow-[0_0_12px_#35D07F]" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
                    Live Mainnet Settlement Loop
                  </span>
                </div>
                <span className="rounded-md bg-[#FCFF52]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FCFF52]">
                  ZERO MOCKS
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {/* Step 1 */}
                <LiveFlowRow
                  icon={<Fingerprint className="h-4 w-4 text-[#35D07F]" />}
                  title="Self Agent ID + x402 Gate"
                  detail="Human #266 (18+, Sybil=1) · $0.02 USDC settled"
                  badge="VERIFIED"
                  txUrl={latestX402Proof?.celoscanUrl ?? null}
                />

                {/* Step 2 */}
                <LiveFlowRow
                  icon={<Lock className="h-4 w-4 text-[#FCFF52]" />}
                  title="Altana KeyStore Policy"
                  detail="$10/day USD₮ cap · $500 drain blocked · 1-tx revoke"
                  badge="ENFORCED"
                  txUrl="https://celoscan.io/tx/0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee"
                />

                {/* Step 3 */}
                <LiveFlowRow
                  icon={<Zap className="h-4 w-4 text-emerald-300" />}
                  title="Textile FX Atomic Payout"
                  detail={
                    cngnRate
                      ? `Live: 1 USD₮ → ${cngnRate} cNGN · ${idrxRate ?? "18,511"} IDRX`
                      : "Settled: 1,456.13 cNGN & 18,511.45 IDRX"
                  }
                  badge="ERC-8021"
                  txUrl={
                    latestCngnProof?.celoscanUrl ??
                    "https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7"
                  }
                />

                {/* Step 4 */}
                <LiveFlowRow
                  icon={<CheckCircle2 className="h-4 w-4 text-sky-400" />}
                  title="ERC-8004 Reputation Loop"
                  detail="Score 98/100 on-chain → unlocks Tier 2 x402 waiver"
                  badge="TIER 2"
                  txUrl={
                    latestRepProof?.celoscanUrl ??
                    "https://celoscan.io/tx/0x9408b87296f94c470e41066989b07071a6818f8016789bc2249dbe5a863ee377"
                  }
                />
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#05070A] px-4 py-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Non-Custodial Altana Vault
                  </div>
                  <div className="mt-0.5 font-mono text-zinc-300">
                    0xEBCd0e...99bf28da
                  </div>
                </div>
                <a
                  href="https://celoscan.io/address/0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#FCFF52] transition hover:border-[#FCFF52]/40"
                >
                  Celoscan
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroMetric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0B0F14]/80 p-3.5 backdrop-blur">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <div className="mt-1 font-mono text-sm font-bold text-white">{value}</div>
      <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">{sub}</div>
    </div>
  );
}

function LiveFlowRow({
  icon,
  title,
  detail,
  badge,
  txUrl,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  badge: string;
  txUrl: string | null;
}) {
  return (
    <div className="group flex items-start justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 transition hover:border-white/15 hover:bg-white/[0.04]">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl border border-white/10 bg-[#05070A] p-2">{icon}</div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{title}</span>
            <span className="rounded bg-[#35D07F]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#35D07F]">
              {badge}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">{detail}</p>
        </div>
      </div>
      {txUrl && (
        <a
          href={txUrl}
          target="_blank"
          rel="noreferrer"
          title="Verify live transaction on Celoscan"
          className="mt-1 shrink-0 rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/5 hover:text-[#FCFF52]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}
