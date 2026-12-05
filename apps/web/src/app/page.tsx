"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Film,
  Rocket,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  apiFetch,
  type Campaign,
  type CorridorRate,
  type HealthResponse,
  type ProofItem,
  type Submission,
} from "@/lib/api";
import { CorridorTicker } from "@/components/CorridorTicker";
import { ClaimPayoutTab } from "@/components/ClaimPayoutTab";
import { LaunchCampaignTab } from "@/components/LaunchCampaignTab";
import { GuardrailLabTab } from "@/components/GuardrailLabTab";
import { ProofLedgerPanel } from "@/components/ProofLedgerPanel";

type ActiveTab = "claim" | "launch" | "lab";

export default function HomePage() {
  const [tab, setTab] = useState<ActiveTab>("claim");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRate[]>([]);
  const [corridorsLoading, setCorridorsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [proofs, setProofs] = useState<ProofItem[]>([]);
  const [apiOffline, setApiOffline] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setApiOffline(false);
      const [h, campRes, subRes, proofRes] = await Promise.all([
        apiFetch<HealthResponse>("/api/health"),
        apiFetch<{ campaigns: Campaign[] }>("/api/campaigns"),
        apiFetch<{ submissions: Submission[] }>("/api/submissions"),
        apiFetch<{ proofs: ProofItem[] }>("/api/proofs"),
      ]);
      setHealth(h);
      setCampaigns(campRes.campaigns);
      setSubmissions(subRes.submissions);
      setProofs(proofRes.proofs);
    } catch {
      setApiOffline(true);
    }
  }, []);

  const loadCorridors = useCallback(async () => {
    setCorridorsLoading(true);
    try {
      const res = await apiFetch<{ corridors: CorridorRate[] }>("/api/corridors");
      setCorridors(res.corridors);
    } catch {
      // Handled by apiOffline banner
    } finally {
      setCorridorsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    void loadCorridors();
  }, [loadAll, loadCorridors]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/75 p-6 backdrop-blur md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Celo Mainnet (42220) · Textile FX · Self Agent ID · Altana · ERC-8004
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Clip<span className="text-emerald-400">Pay</span>
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Autonomous YouTube Shorts clipping payouts. Verify real ownership and views with Self
            Agent ID + x402, cap campaign risk on-chain via Altana, and pay creators instantly in
            Naira (<code className="text-slate-200">cNGN</code>), Rupiah (
            <code className="text-slate-200">IDRX</code>), or Reais (
            <code className="text-slate-200">wBRL</code>).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <StatusPill
            icon={<Activity className="h-3.5 w-3.5 text-emerald-400" />}
            label="Celo Mainnet"
            value={
              health?.rpcHealthy && health.blockNumber
                ? `Block #${Number(health.blockNumber).toLocaleString()}`
                : apiOffline
                  ? "API Offline"
                  : "Connecting..."
            }
          />
          <StatusPill
            icon={<Wallet className="h-3.5 w-3.5 text-amber-400" />}
            label="Altana Vault"
            value={
              health?.altana.usdtBalance
                ? `${Number(health.altana.usdtBalance).toFixed(2)} USD₮`
                : health?.altana.configured
                  ? "Configured"
                  : "Run setup:altana"
            }
          />
        </div>
      </header>

      {apiOffline && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          ClipPay API is not reachable at <code className="font-mono">http://localhost:4000</code>.
          Start both servers with <code className="font-mono text-white">npm run dev</code>.
        </div>
      )}

      {/* Live Textile FX Corridor Rates */}
      <CorridorTicker
        corridors={corridors}
        loading={corridorsLoading}
        onRefresh={() => void loadCorridors()}
      />

      {/* Primary Workflow Navigation */}
      <nav className="flex flex-wrap gap-2">
        <TabButton
          active={tab === "claim"}
          onClick={() => setTab("claim")}
          icon={<Film className="h-4 w-4" />}
          label="Claim Payout (Clipper)"
        />
        <TabButton
          active={tab === "launch"}
          onClick={() => setTab("launch")}
          icon={<Rocket className="h-4 w-4" />}
          label={`Launch Campaign (${campaigns.length})`}
        />
        <TabButton
          active={tab === "lab"}
          onClick={() => setTab("lab")}
          icon={<ShieldAlert className="h-4 w-4" />}
          label="Attack & Guardrail Lab"
        />
      </nav>

      {/* Active Tab */}
      <section>
        {tab === "claim" && (
          <ClaimPayoutTab
            campaigns={campaigns}
            clipperAgentId={health?.erc8004.clipperAgentId ?? null}
            onClaimCompleted={() => void loadAll()}
          />
        )}
        {tab === "launch" && (
          <LaunchCampaignTab campaigns={campaigns} onChanged={() => void loadAll()} />
        )}
        {tab === "lab" && <GuardrailLabTab onProofAdded={() => void loadAll()} />}
      </section>

      {/* Recent Verified Submissions */}
      {submissions.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="mb-3 text-base font-semibold text-white">Recent Verified Clip Claims</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="pb-2 pr-4">Video</th>
                  <th className="pb-2 pr-4">Agent ID</th>
                  <th className="pb-2 pr-4">Delta Views</th>
                  <th className="pb-2 pr-4">Local Payout</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {submissions.map((s) => (
                  <tr key={s.id} className="text-slate-200">
                    <td className="py-2.5 pr-4 font-medium">{s.videoTitle}</td>
                    <td className="py-2.5 pr-4 font-mono text-emerald-300">#{s.clipperAgentId}</td>
                    <td className="py-2.5 pr-4 font-mono">{s.paidDeltaViews.toLocaleString()}</td>
                    <td className="py-2.5 pr-4 font-mono text-amber-300">
                      {s.payoutLocalFormatted}
                    </td>
                    <td className="py-2.5 uppercase">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pinned On-Chain Mainnet Proof Ledger */}
      <ProofLedgerPanel builderCode={health?.builderCode ?? ""} proofs={proofs} />
    </main>
  );
}

function StatusPill({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 font-mono text-xs font-semibold text-white">{value}</div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20"
          : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
