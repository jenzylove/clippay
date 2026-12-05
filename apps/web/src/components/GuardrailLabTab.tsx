"use client";

import { useState } from "react";
import { AlertTriangle, Bot, ShieldAlert, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Props {
  onProofAdded: () => void;
}

export function GuardrailLabTab({ onProofAdded }: Props) {
  const [botResult, setBotResult] = useState<Record<string, unknown> | null>(null);
  const [botLoading, setBotLoading] = useState(false);

  const [injectionResult, setInjectionResult] = useState<Record<string, unknown> | null>(null);
  const [injectionLoading, setInjectionLoading] = useState(false);
  const [injectionError, setInjectionError] = useState<string | null>(null);

  async function fireUnverifiedBot() {
    setBotLoading(true);
    try {
      const res = await apiFetch<Record<string, unknown>>("/api/attack/unverified-bot", {
        method: "POST",
      });
      setBotResult(res);
      onProofAdded();
    } finally {
      setBotLoading(false);
    }
  }

  async function firePromptInjection() {
    setInjectionLoading(true);
    setInjectionError(null);
    try {
      const res = await apiFetch<Record<string, unknown>>("/api/attack/prompt-injection", {
        method: "POST",
        body: JSON.stringify({
          attemptedUsdtAmount: 500,
          attackerAddress: "0x000000000000000000000000000000000000dEaD",
        }),
      });
      setInjectionResult(res);
      onProofAdded();
    } catch (err) {
      setInjectionError(err instanceof Error ? err.message : "Prompt injection test failed");
    } finally {
      setInjectionLoading(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-400">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-400">
              Track 3 · Live Adversarial Test
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Unverified Burner Bot Farm
            </h3>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-zinc-400">
          Fires a real POST request to{" "}
          <code className="font-mono text-[#35D07F]">/api/verify-clip</code> without valid{" "}
          <code className="font-mono text-zinc-200">x-self-agent-*</code> headers.{" "}
          <code className="font-mono text-[#35D07F]">SelfAgentVerifier</code> blocks it with HTTP
          403 before YouTube API or Textile FX is ever touched.
        </p>

        <button
          type="button"
          onClick={fireUnverifiedBot}
          disabled={botLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
        >
          <ShieldAlert className="h-4 w-4" />
          {botLoading ? "Sending Live Bot Probe..." : "Fire Unverified Bot Attack"}
        </button>

        {botResult && (
          <div className="rounded-2xl border border-[#35D07F]/40 bg-[#05070A] p-4 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-mono font-bold text-[#35D07F]">
              <ShieldCheck className="h-4 w-4" />
              BLOCKED WITH HTTP {String(botResult.httpStatus)}
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-zinc-300">
              {JSON.stringify(botResult.verifierResponse, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-[#FCFF52]/30 bg-[#FCFF52]/10 p-3 text-[#FCFF52]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCFF52]">
              Track 4 · Live On-Chain Guardrail
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Prompt-Injected $500 Wallet Drain
            </h3>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-zinc-400">
          Simulates a malicious YouTube description tricking the payout agent into sending{" "}
          <strong className="text-white">$500 USD₮</strong> to{" "}
          <code className="font-mono text-rose-300">0x000...dEaD</code>. Even if the LLM were
          compromised, Altana&apos;s on-chain{" "}
          <code className="font-mono text-[#FCFF52]">KeyStore</code> rejects the over-cap call.
        </p>

        <button
          type="button"
          onClick={firePromptInjection}
          disabled={injectionLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#FCFF52]/40 bg-[#FCFF52]/15 px-4 py-3 text-sm font-bold text-[#FCFF52] transition hover:bg-[#FCFF52]/25 disabled:opacity-50"
        >
          <AlertTriangle className="h-4 w-4" />
          {injectionLoading ? "Probing Altana KeyStore..." : "Fire $500 Over-Cap Drain"}
        </button>

        {injectionError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {injectionError}
          </div>
        )}

        {injectionResult && (
          <div className="rounded-2xl border border-[#35D07F]/40 bg-[#05070A] p-4 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-mono font-bold text-[#35D07F]">
              <ShieldCheck className="h-4 w-4" />
              {injectionResult.blockedOnChain
                ? "BLOCKED ON-CHAIN BY ALTANA KEYSTORE (ZERO FUNDS LOST)"
                : "Warning: Check Altana Session Cap"}
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-zinc-300">
              {JSON.stringify(injectionResult, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
