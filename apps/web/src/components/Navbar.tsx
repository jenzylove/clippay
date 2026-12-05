"use client";

import { ArrowUpRight, Github, Radio } from "lucide-react";
import type { HealthResponse } from "@/lib/api";

interface Props {
  health: HealthResponse | null;
  apiOffline: boolean;
  onJumpToStudio: (tab?: "claim" | "launch" | "lab") => void;
}

export function Navbar({ health, apiOffline, onJumpToStudio }: Props) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#05070A]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <a href="#top" className="group flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#FCFF52]/40 bg-[#FCFF52]/10 transition group-hover:border-[#FCFF52] group-hover:bg-[#FCFF52]/20">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M5 6.5C5 5.67157 5.67157 5 6.5 5H13.5L19 10.5V17.5C19 18.3284 18.3284 19 17.5 19H6.5C5.67157 19 5 18.3284 5 17.5V6.5Z"
                stroke="#FCFF52"
                strokeWidth="1.8"
              />
              <path d="M10 9.5L15 12.25L10 15V9.5Z" fill="#35D07F" />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Clip<span className="text-[#FCFF52]">Pay</span>
            </span>
            <span className="ml-2 hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 sm:inline-block">
              Celo 42220
            </span>
          </div>
        </a>

        {/* Nav Links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-400 md:flex">
          <a href="#corridors" className="transition hover:text-white">
            Corridors
          </a>
          <a href="#how-it-works" className="transition hover:text-white">
            How It Works
          </a>
          <a
            href="#studio"
            onClick={() => onJumpToStudio("claim")}
            className="transition hover:text-white"
          >
            Live Studio
          </a>
          <a
            href="#studio"
            onClick={() => onJumpToStudio("lab")}
            className="transition hover:text-white"
          >
            Guardrail Lab
          </a>
          <a href="#proofs" className="transition hover:text-white">
            On-Chain Proofs
          </a>
        </nav>

        {/* Right Status & CTA */}
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-[#0B0F14] px-3 py-1.5 font-mono text-[11px] text-zinc-300 lg:flex">
            <Radio
              className={`h-3 w-3 ${
                health?.rpcHealthy
                  ? "text-[#35D07F] animate-pulse"
                  : apiOffline
                    ? "text-rose-400"
                    : "text-amber-400"
              }`}
            />
            <span>
              {health?.rpcHealthy && health.blockNumber
                ? `Block #${Number(health.blockNumber).toLocaleString()}`
                : apiOffline
                  ? "API Offline"
                  : "Syncing Celo..."}
            </span>
          </div>

          <a
            href="https://github.com/jenzylove/clippay"
            target="_blank"
            rel="noreferrer"
            aria-label="ClipPay GitHub Repository"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-white/25 hover:text-white"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => onJumpToStudio("claim")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCFF52] px-3.5 py-2 text-xs font-bold text-[#05070A] shadow-[0_0_24px_rgba(252,255,82,0.2)] transition hover:bg-[#e9ec3e] sm:text-sm"
          >
            Open Studio
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
