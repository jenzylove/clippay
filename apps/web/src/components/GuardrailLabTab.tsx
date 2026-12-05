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
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-rose-500/15 p-2.5 text-rose-400">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Attack 1: Unverified Burner Bot Farm</h3>
            <p className="text-xs text-slate-400">
              Proves Track 3 (Self Agent ID: Age 18+ · OFAC · Sybil=1)
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300">
          Fires a live POST request to <code className="text-emerald-300">/api/verify-clip</code>{" "}
          without valid <code className="text-slate-200">x-self-agent-*</code> cryptographic
          headers. <code className="text-emerald-300">SelfAgentVerifier</code> rejects it with HTTP
          403 before YouTube API or Textile FX is ever touched.
        </p>

        <button
          type="button"
          onClick={fireUnverifiedBot}
          disabled={botLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
        >
          <ShieldAlert className="h-4 w-4" />
          {botLoading ? "Sending Bot Request..." : "Fire Unverified Bot Attack"}
        </button>

        {botResult && (
          <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-3.5 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              Blocked with HTTP {String(botResult.httpStatus)}
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-slate-300">
              {JSON.stringify(botResult.verifierResponse, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-white">
              Attack 2: Prompt-Injected $500 Wallet Drain
            </h3>
            <p className="text-xs text-slate-400">
              Proves Track 4 (Altana On-Chain KeyStore Spend Cap & Allowlist)
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300">
          Simulates a malicious YouTube description tricking the payout agent into sending{" "}
          <strong className="text-white">$500 USD₮</strong> to{" "}
          <code className="text-rose-300">0x000...dEaD</code>. Even if the LLM were fully
          compromised, Altana&apos;s on-chain <code className="text-amber-300">KeyStore</code>{" "}
          deterministically rejects the over-cap transaction.
        </p>

        <button
          type="button"
          onClick={firePromptInjection}
          disabled={injectionLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
        >
          <AlertTriangle className="h-4 w-4" />
          {injectionLoading ? "Testing Altana On-Chain Guardrail..." : "Fire $500 Over-Cap Drain"}
        </button>

        {injectionError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {injectionError}
          </div>
        )}

        {injectionResult && (
          <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-3.5 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              {injectionResult.blockedOnChain
                ? "Blocked On-Chain by Altana KeyStore (Zero Funds Lost)"
                : "Warning: Check Altana Session Cap"}
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-slate-300">
              {JSON.stringify(injectionResult, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
