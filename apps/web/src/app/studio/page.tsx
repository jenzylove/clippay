"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  apiFetch,
  type Campaign,
  type CorridorRate,
  type HealthResponse,
  type Submission,
} from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { ClaimPayoutTab } from "@/components/ClaimPayoutTab";
import { LaunchCampaignTab } from "@/components/LaunchCampaignTab";
import { GuardrailLabTab } from "@/components/GuardrailLabTab";
import { SiteFooter } from "@/components/SiteFooter";

type StudioTab = "claim" | "launch" | "lab";

export default function StudioPage() {
  const [tab, setTab] = useState<StudioTab>("claim");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRate[]>([]);
  const [corridorsLoading, setCorridorsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [apiOffline, setApiOffline] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setApiOffline(false);
      const [h, campRes, subRes] = await Promise.all([
        apiFetch<HealthResponse>("/api/health"),
        apiFetch<{ campaigns: Campaign[] }>("/api/campaigns"),
        apiFetch<{ submissions: Submission[] }>("/api/submissions"),
      ]);
      setHealth(h);
      setCampaigns(campRes.campaigns);
      setSubmissions(subRes.submissions);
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
      // Handled gracefully
    } finally {
      setCorridorsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    void loadCorridors();
  }, [loadAll, loadCorridors]);

  const liveRates = corridors.filter((c) => c.available && c.indicativeRatePerUsdt);

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <TopNav
        rightSlot={
          health?.rpcHealthy && health.blockNumber ? (
            <span className="hidden font-mono text-[12px] text-[#5C6270] sm:inline">
              Block #{Number(health.blockNumber).toLocaleString()}
            </span>
          ) : null
        }
      />

      <main className="mx-auto max-w-[1280px] px-6 py-12 sm:px-10">
        {/* Studio Header & Hairline Tabs */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#ECEEF2] pb-8 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-[34px] font-extrabold tracking-[-0.04em] text-[#0D0E11] sm:text-[42px]">
              ClipPay Studio
            </h1>
            <p className="mt-1.5 text-[15.5px] text-[#525866]">
              Verify live YouTube Shorts, manage non-custodial Altana vaults, or fire live attack
              probes on Celo Mainnet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TabPill active={tab === "claim"} onClick={() => setTab("claim")}>
              Claim payout
            </TabPill>
            <TabPill active={tab === "launch"} onClick={() => setTab("launch")}>
              Brand vault ({campaigns.length})
            </TabPill>
            <TabPill active={tab === "lab"} onClick={() => setTab("lab")}>
              Guardrail lab
            </TabPill>
          </div>
        </div>

        {/* Live Single-Line Rates & Vault Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF2] py-4 font-mono text-[12.5px] text-[#525866]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span>
              Vault{" "}
              <strong className="font-semibold text-[#0D0E11]">
                {health?.altana.usdtBalance
                  ? `$${Number(health.altana.usdtBalance).toFixed(2)} USD₮`
                  : "Active"}
              </strong>
            </span>
            {liveRates.map((r) => (
              <span key={r.currency}>
                {r.currency}{" "}
                <strong className="font-semibold text-[#15803D]">
                  {r.indicativeRatePerUsdt}
                </strong>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadCorridors()}
            disabled={corridorsLoading}
            className="inline-flex items-center gap-1.5 text-[12px] text-[#525866] transition hover:text-[#0D0E11] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${corridorsLoading ? "animate-spin" : ""}`} />
            Refresh rates
          </button>
        </div>

        {apiOffline && (
          <div className="mt-6 border-l-2 border-[#E63946] bg-[#FEF2F2] px-4 py-3 text-[14px] text-[#991B1B]">
            ClipPay API is temporarily unreachable. Refresh the page or check{" "}
            <code className="font-mono">/api/health</code>.
          </div>
        )}

        {/* Active Studio Workspace */}
        <div className="py-10">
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

        {/* Recent Claims Hairline Table */}
        {submissions.length > 0 && (
          <section className="border-t border-[#ECEEF2] pt-10">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.025em] text-[#0D0E11]">
              Recent verified claims
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#ECEEF2] font-mono text-[11px] text-[#7A8191]">
                  <tr>
                    <th className="pb-3 pr-4">Video</th>
                    <th className="pb-3 pr-4">Creator</th>
                    <th className="pb-3 pr-4">Delta views</th>
                    <th className="pb-3 pr-4">Local payout</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F6]">
                  {submissions.map((s) => (
                    <tr key={s.id} className="text-[#0D0E11]">
                      <td className="py-3 pr-4 font-medium">{s.videoTitle}</td>
                      <td className="py-3 pr-4 font-mono text-[#15803D]">#{s.clipperAgentId}</td>
                      <td className="py-3 pr-4 font-mono">{s.paidDeltaViews.toLocaleString()}</td>
                      <td className="py-3 pr-4 font-mono font-semibold text-[#0D0E11]">
                        {s.payoutLocalFormatted}
                      </td>
                      <td className="py-3 font-mono text-[12px] uppercase text-[#525866]">
                        {s.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <SiteFooter builderCode={health?.builderCode} />
    </div>
  );
}

function TabPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-5 py-2 text-[13.5px] font-semibold transition ${
        active
          ? "bg-[#0D0E11] text-white"
          : "border border-[#D8DCE4] bg-white text-[#525866] hover:border-[#0D0E11] hover:text-[#0D0E11]"
      }`}
    >
      {children}
    </button>
  );
}
