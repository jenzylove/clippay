"use client";

import {
  ArrowRight,
  Coins,
  ExternalLink,
  Fingerprint,
  Lock,
  ShieldCheck,
  Youtube,
} from "lucide-react";

const CONTRAST_CARDS = [
  {
    problem: "30-Day Payouts & 9% FX Loss",
    solution: "6-Second Textile FX Settlement",
    detail:
      "Traditional clipping agencies hold USD for weeks and lose up to 9% on cross-border wires. ClipPay locks a 60s Textile FX firm RFQ and settles USD₮ straight into cNGN, IDRX, wBRL, wARS, or wCOP.",
    tag: "Track 1 · Textile FX",
    accent: "text-[#35D07F]",
  },
  {
    problem: "Burner Bot Farms & Stolen Links",
    solution: "Self Agent ID + Ownership Tag",
    detail:
      "Anyone can copy someone else's viral Short or spin up 50 bots. ClipPay gates every claim with Self Agent ID (18+, Sybil=1), $0.02 USDC x402 anti-spam, and live clippay:<id> YouTube description checks.",
    tag: "Track 3 · Self + x402",
    accent: "text-[#FCFF52]",
  },
  {
    problem: "Unbounded AI Wallet Custody",
    solution: "Altana KeyStore Spend Caps",
    detail:
      "Handing a raw private key to an AI agent risks total treasury drain via prompt injection. ClipPay executes under a scoped Altana session key with rolling daily caps, contract allowlists, and a 1-tx kill switch.",
    tag: "Track 4 · Altana SDK",
    accent: "text-sky-400",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Human & x402 Gate",
    protocol: "Self Agent ID · api.x402.celo.org",
    icon: Fingerprint,
    description:
      "Clipper signs the request with Self Agent ID (ZK proof of unique human, 18+, Sybil=1). Tier 1 clippers pay $0.02 USDC via x402; Tier 2 ERC-8004 creators get automatic fee waivers.",
  },
  {
    step: "02",
    title: "Live YouTube Audit",
    protocol: "YouTube Data API v3",
    icon: Youtube,
    description:
      "Fetches real view counts, likes, comments, and description live. Verifies clippay:<agentId> ownership, brand tag, organic engagement ratio, prompt-injection safety, and unpaid view delta.",
  },
  {
    step: "03",
    title: "On-Chain Cap Check",
    protocol: "Altana KeyStore Session",
    icon: Lock,
    description:
      "Payout runs strictly through the brand's non-custodial Altana Smart Wallet session key. Over-cap amounts or non-allowlisted contracts revert deterministically before funds can move.",
  },
  {
    step: "04",
    title: "Local Swap & Rep",
    protocol: "Textile FX · ERC-8004 · ERC-8021",
    icon: Coins,
    description:
      "Batches USD₮ approve + LimitOrderReactor swap + local stablecoin transfer to the clipper wallet, then writes ERC-8004 Reputation feedback tagged with ERC-8021 builder code celo_7acee0d9c819.",
  },
];

const PROTOCOL_STACK = [
  {
    track: "Track 1 · Stablecoin Corridors",
    name: "Textile FX v2 RFQ",
    contractLabel: "LimitOrderReactor",
    address: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3",
    proofSummary: "Live $1 USD₮ → 1,456.13 cNGN & 18,511.45 IDRX settled atomically.",
  },
  {
    track: "Track 3 · Verified Agent Payments",
    name: "Self Agent ID + Celo x402",
    contractLabel: "Self Agent #266 · x402 Mainnet",
    address: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
    proofSummary: "403 bot block, live $0.02 USDC x402 tx, and Tier 2 waiver verified.",
  },
  {
    track: "Track 4 · Smart Agentic Wallets",
    name: "Altana Smart Wallet",
    contractLabel: "Non-Custodial Vault",
    address: "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da",
    proofSummary: "Live KeyStore grant, $500 over-cap block, and 1-tx revoke on-chain.",
  },
  {
    track: "Core Mandatory · Identity & Tags",
    name: "ERC-8004 & ERC-8021",
    contractLabel: "IdentityRegistry",
    address: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
    proofSummary: "3 agents (#10261, #10262, #10265), 98/100 rep tx, 5 ERC-8021 txs.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-6 lg:px-8">
      {/* Problem -> Solution Contrast */}
      <div>
        <div className="max-w-2xl">
          <div className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FCFF52]">
            Why ClipPay Exists
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            One closed autonomous loop. Zero middlemen.
          </h2>
          <p className="mt-3 text-base text-zinc-400">
            Brands fund one non-custodial vault with hard rules. Clippers bring a YouTube Short link
            and walk away with local cash in seconds.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {CONTRAST_CARDS.map((card) => (
            <div
              key={card.problem}
              className="group relative flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6 transition hover:border-white/20"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-mono font-semibold ${card.accent}`}>{card.tag}</span>
                  <ShieldCheck className="h-4 w-4 text-zinc-600 transition group-hover:text-zinc-300" />
                </div>
                <div className="mt-5 space-y-1">
                  <div className="text-xs font-medium text-rose-400/90 line-through decoration-rose-500/50">
                    {card.problem}
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">{card.solution}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{card.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4-Step Autonomous Architecture */}
      <div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-[#35D07F]">
              How It Works
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              From YouTube URL to local stablecoin in 4 verifiable steps
            </h2>
          </div>
          <a
            href="#studio"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#FCFF52] hover:underline"
          >
            Test it live below <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#0F151E] to-[#090D12] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-white/15">{item.step}</span>
                  <div className="rounded-xl border border-white/10 bg-[#05070A] p-2.5 text-[#FCFF52]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="font-display mt-5 text-lg font-bold text-white">{item.title}</h3>
                <div className="mt-1 font-mono text-[11px] font-medium text-[#35D07F]">
                  {item.protocol}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-zinc-400">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sponsor Track & Mainnet Contract Matrix */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0B0F14]/90 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-2 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Celo Devs × Loops House · Agents Open for Business
            </div>
            <h3 className="font-display mt-1 text-2xl font-bold text-white">
              Verified Celo Mainnet Protocol Stack
            </h3>
          </div>
          <span className="font-mono text-xs text-[#35D07F]">
            Chain ID 42220 · 100% Live Contracts
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROTOCOL_STACK.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#05070A] p-4"
            >
              <div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {item.track}
                </div>
                <div className="font-display mt-1 text-base font-bold text-white">{item.name}</div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.proofSummary}</p>
              </div>
              <a
                href={`https://celoscan.io/address/${item.address}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-zinc-300 transition hover:border-[#FCFF52]/40 hover:text-[#FCFF52]"
              >
                <span className="truncate">{item.contractLabel}</span>
                <ExternalLink className="ml-2 h-3 w-3 shrink-0" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
