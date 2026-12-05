"use client";

import { useState } from "react";
import { AlertTriangle, ShieldAlert, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandKeyField } from "./BrandKeyField";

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
          attemptedUsdtAmount: 1000,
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
    <div>
    <BrandKeyField />
    <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2]">
      {/* Attack 1 */}
      <div className="grid gap-6 py-8 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <div className="font-mono text-[11.5px] font-semibold text-[#E63946]">
            Attack 01 · Self Agent ID gate
          </div>
          <h3 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
            Unverified burner bot farm
          </h3>
          <p className="text-[14.5px] leading-relaxed text-[#525866]">
            Fires a live POST to <code className="font-mono text-[#0D0E11]">/api/verify-clip</code>{" "}
            without valid Self Agent ID headers. Blocked with HTTP 403 before YouTube API or funds
            are touched.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <button
            type="button"
            onClick={fireUnverifiedBot}
            disabled={botLoading}
            className="inline-flex items-center gap-2 rounded-full bg-[#0D0E11] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#E63946] disabled:opacity-50"
          >
            <ShieldAlert className="h-4 w-4" />
            {botLoading ? "Sending unsigned bot..." : "Fire unverified bot attack"}
          </button>

          {botResult && (
            <div className="border-l-2 border-[#15803D] bg-[#F8FAF9] px-4 py-3.5 text-[12.5px]">
              <div className="mb-2 flex items-center gap-1.5 font-mono font-semibold text-[#15803D]">
                <ShieldCheck className="h-4 w-4" />
                Blocked live with HTTP {String(botResult.httpStatus)}
              </div>
              <details>
                <summary className="cursor-pointer font-mono text-[11.5px] text-[#525866] hover:text-[#0D0E11]">
                  View raw verifier response
                </summary>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#374151]">
                  {JSON.stringify(botResult.verifierResponse, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* Attack 2 */}
      <div className="grid gap-6 py-8 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <div className="font-mono text-[11.5px] font-semibold text-[#E63946]">
            Attack 02 · Altana KeyStore cap
          </div>
          <h3 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
            Prompt injected $1,000 wallet drain
          </h3>
          <p className="text-[14.5px] leading-relaxed text-[#525866]">
            Simulates a malicious YouTube description ordering the agent to send{" "}
            <strong className="text-[#0D0E11]">$1,000 USD₮</strong> to{" "}
            <code className="font-mono text-[#0D0E11]">0x000...dEaD</code>. Altana&apos;s on-chain
            KeyStore rejects the transaction deterministically.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <button
            type="button"
            onClick={firePromptInjection}
            disabled={injectionLoading}
            className="inline-flex items-center gap-2 rounded-full bg-[#E63946] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#d32f3d] disabled:opacity-50"
          >
            <AlertTriangle className="h-4 w-4" />
            {injectionLoading ? "Probing Altana KeyStore..." : "Try a $1,000 drain past the cap"}
          </button>

          {injectionError && (
            <div className="border-l-2 border-[#E63946] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
              {injectionError}
            </div>
          )}

          {injectionResult && (
            <div className="border-l-2 border-[#15803D] bg-[#F8FAF9] px-4 py-3.5 text-[12.5px]">
              <div className="mb-2 flex items-center gap-1.5 font-mono font-semibold text-[#15803D]">
                <ShieldCheck className="h-4 w-4" />
                {injectionResult.blockedOnChain
                  ? "Blocked on-chain by Altana KeyStore (zero funds moved)"
                  : "Check Altana session cap"}
              </div>
              <details>
                <summary className="cursor-pointer font-mono text-[11.5px] text-[#525866] hover:text-[#0D0E11]">
                  View raw KeyStore revert details
                </summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-[#374151]">
                  {JSON.stringify(injectionResult, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
