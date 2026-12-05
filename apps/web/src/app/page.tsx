"use client";

import { useCallback, useEffect, useState } from "react";
import { Film, Rocket, ShieldAlert } from "lucide-react";
import {
  apiFetch,
  type Campaign,
  type CorridorRate,
  type HealthResponse,
  type ProofItem,
  type Submission,
} from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { CorridorTicker } from "@/components/CorridorTicker";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { ClaimPayoutTab } from "@/components/ClaimPayoutTab";
import { LaunchCampaignTab } from "@/components/LaunchCampaignTab";
import { GuardrailLabTab } from "@/components/GuardrailLabTab";
import { ProofLedgerPanel } from "@/components/ProofLedgerPanel";
import { Footer } from "@/components/Footer";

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

  function jumpToStudio(nextTab?: ActiveTab) {
    if (nextTab) setTab(nextTab);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-[#05070A] text-zinc-100">
      {/* Sticky Top Navbar */}
      <Navbar health={health} apiOffline={apiOffline} onJumpToStudio={jumpToStudio} />

      {/* Flagship Editorial Hero + Live Settlement Visualizer */}
      <HeroSection
        health={health}
        corridors={corridors}
        proofs={proofs}
        onJumpToStudio={(t) => jumpToStudio(t)}
      />

      {/* Live Textile FX v2 Liquidity Ribbon */}
      <CorridorTicker
        corridors={corridors}
        loading={corridorsLoading}
        onRefresh={() => void loadCorridors()}
      />

      {/* Problem/Solution Contrast, 4-Step Pipeline & Protocol Track Matrix */}
      <HowItWorksSection />

      {/* Interactive Live Studio Section */}
      <section
        id="studio"
        className="border-y border-white/[0.08] bg-gradient-to-b from-[#080C12] to-[#05070A] py-20"
      >
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FCFF52]">
                Interactive Mainnet Console
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                ClipPay Live Studio
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-400">
                Every action below hits live Celo Mainnet (`42220`), YouTube Data API v3, Textile
                FX v2, Self Agent ID, and Altana KeyStore — zero simulated endpoints.
              </p>
            </div>

            {/* Segmented Control */}
            <nav className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0B0F14] p-1.5">
              <TabButton
                active={tab === "claim"}
                onClick={() => setTab("claim")}
                icon={<Film className="h-4 w-4" />}
                label="Claim Payout"
              />
              <TabButton
                active={tab === "launch"}
                onClick={() => setTab("launch")}
                icon={<Rocket className="h-4 w-4" />}
                label={`Brand Vault (${campaigns.length})`}
              />
              <TabButton
                active={tab === "lab"}
                onClick={() => setTab("lab")}
                icon={<ShieldAlert className="h-4 w-4" />}
                label="Guardrail Lab"
              />
            </nav>
          </div>

          {apiOffline && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
              ClipPay API is temporarily unreachable. Refresh the page or check{" "}
              <code className="font-mono text-white">/api/health</code>.
            </div>
          )}

          <div>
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
          </div>

          {submissions.length > 0 && (
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0F14] p-6">
              <h3 className="font-display mb-4 text-lg font-bold text-white">
                Recent Verified Clip Claims
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="pb-3 pr-4">Video</th>
                      <th className="pb-3 pr-4">Agent ID</th>
                      <th className="pb-3 pr-4">Delta Views</th>
                      <th className="pb-3 pr-4">Local Payout</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {submissions.map((s) => (
                      <tr key={s.id} className="text-zinc-200">
                        <td className="py-3 pr-4 font-medium">{s.videoTitle}</td>
                        <td className="py-3 pr-4 font-mono text-[#35D07F]">#{s.clipperAgentId}</td>
                        <td className="py-3 pr-4 font-mono">{s.paidDeltaViews.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono font-semibold text-[#FCFF52]">
                          {s.payoutLocalFormatted}
                        </td>
                        <td className="py-3 font-mono uppercase">{s.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Verified On-Chain Proof Ledger */}
      <ProofLedgerPanel builderCode={health?.builderCode ?? ""} proofs={proofs} />

      {/* Grounded Architectural Footer */}
      <Footer builderCode={health?.builderCode ?? ""} />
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
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
        active
          ? "bg-[#FCFF52] text-[#05070A] shadow-[0_0_20px_rgba(252,255,82,0.18)]"
          : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
