"use client";

import { ExternalLink, Github, Terminal } from "lucide-react";

interface Props {
  builderCode: string;
}

export function Footer({ builderCode }: Props) {
  return (
    <footer className="mt-20 border-t border-white/[0.08] bg-[#040608]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FCFF52]/40 bg-[#FCFF52]/10">
                <span className="font-display text-sm font-bold text-[#FCFF52]">C</span>
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Clip<span className="text-[#FCFF52]">Pay</span>
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
              Autonomous YouTube Shorts clipping verification & instant local-currency creator
              payouts on Celo Mainnet (`42220`). Zero mocks, zero hardcoded rates, every claim
              backed by Celoscan proofs.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0F14] px-3 py-2 font-mono text-xs text-zinc-300">
              <Terminal className="h-3.5 w-3.5 text-[#35D07F]" />
              <span>ERC-8021:</span>
              <span className="text-[#FCFF52]">{builderCode || "celo_7acee0d9c819"}</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="space-y-3 md:col-span-3">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <a href="#corridors" className="transition hover:text-white">
                  Live FX Corridors
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#studio" className="transition hover:text-white">
                  Payout & Campaign Studio
                </a>
              </li>
              <li>
                <a href="#proofs" className="transition hover:text-white">
                  Mainnet Proof Ledger
                </a>
              </li>
            </ul>
          </div>

          {/* Verified Celo Mainnet Contracts */}
          <div className="space-y-3 md:col-span-4">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Verified Celo Mainnet Contracts
            </h4>
            <ul className="space-y-2 font-mono text-xs text-zinc-400">
              <li>
                <a
                  href="https://celoscan.io/address/0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#FCFF52]"
                >
                  Altana Vault · 0xEBCd...28da <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://celoscan.io/address/0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#FCFF52]"
                >
                  Textile Reactor · 0xa9AA...35b3 <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://celoscan.io/address/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#FCFF52]"
                >
                  ERC-8004 Identity · 0x8004...a432 <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://celoscan.io/address/0x8004BAa17C55a88189AE136b182e5fdA19dE9b63"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-[#FCFF52]"
                >
                  ERC-8004 Reputation · 0x8004...9b63 <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-6 text-xs text-zinc-500 sm:flex-row">
          <div>
            Built for <span className="text-zinc-300">Celo Devs × Loops House</span> — Agents Open
            for Business (2026)
          </div>
          <a
            href="https://github.com/jenzylove/clippay"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-zinc-300 transition hover:text-[#FCFF52]"
          >
            <Github className="h-3.5 w-3.5" />
            github.com/jenzylove/clippay
          </a>
        </div>
      </div>
    </footer>
  );
}
