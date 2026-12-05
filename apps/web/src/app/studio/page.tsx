"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ExternalLink, Plus, RefreshCw, ShieldCheck } from "lucide-react";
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

type StudioTab = "bounties" | "claim" | "launch" | "lab";

function StudioContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as StudioTab | null;
  const campaignParam = searchParams.get("campaign");

  const [tab, setTab] = useState<StudioTab>(
    tabParam && ["bounties", "claim", "launch", "lab"].includes(tabParam)
      ? tabParam
      : campaignParam
        ? "claim"
        : "bounties"
  );
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(campaignParam);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRate[]>([]);
  const [corridorsLoading, setCorridorsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [apiOffline, setApiOffline] = useState(false);

  useEffect(() => {
    if (tabParam && ["bounties", "claim", "launch", "lab"].includes(tabParam)) {
      setTab(tabParam);
    }
    if (campaignParam) {
      setSelectedCampaignId(campaignParam);
      if (!tabParam) setTab("claim");
    }
  }, [tabParam, campaignParam]);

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
  const activeCampaigns = campaigns.filter((c) => c.sessionStatus === "active");

  function handleSelectBountyToClip(id: string) {
    setSelectedCampaignId(id);
    setTab("claim");
  }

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
              Browse open clipping bounties, claim instant local payouts, or fund a capped creator
              vault.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TabPill active={tab === "bounties"} onClick={() => setTab("bounties")}>
              Open bounties ({activeCampaigns.length})
            </TabPill>
            <TabPill active={tab === "claim"} onClick={() => setTab("claim")}>
              Claim payout
            </TabPill>
            <TabPill active={tab === "launch"} onClick={() => setTab("launch")}>
              Post a bounty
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
          {tab === "bounties" && (
            <OpenBountiesBoard
              campaigns={campaigns}
              onClip={handleSelectBountyToClip}
              onPostBounty={() => setTab("launch")}
            />
          )}
          {tab === "claim" && (
            <ClaimPayoutTab
              campaigns={campaigns}
              initialCampaignId={selectedCampaignId}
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

function OpenBountiesBoard({
  campaigns,
  onClip,
  onPostBounty,
}: {
  campaigns: Campaign[];
  onClip: (campaignId: string) => void;
  onPostBounty: () => void;
}) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#E63946]">
            Live clipping marketplace
          </p>
          <h2 className="mt-1.5 font-display text-[26px] font-extrabold tracking-[-0.03em] text-[#0D0E11]">
            Pick a video, cut a Short, get paid per 1,000 views.
          </h2>
        </div>
        <button
          type="button"
          onClick={onPostBounty}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#D8DCE4] bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0D0E11] transition hover:border-[#0D0E11] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Request clippers for your video
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="rounded-3xl border border-[#ECEEF2] bg-[#F7F8FA] p-10 text-center">
          <p className="font-display text-[20px] font-bold text-[#0D0E11]">
            No active bounties right now
          </p>
          <p className="mt-2 text-[14.5px] text-[#525866]">
            Creators and brands can fund a capped clipping bounty in seconds.
          </p>
          <button
            type="button"
            onClick={onPostBounty}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#E63946] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#d32f3d]"
          >
            Post the first bounty
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#ECEEF2] border-y border-[#ECEEF2]">
          {campaigns.map((camp, idx) => {
            const remaining = Math.max(0, camp.totalBudgetUsdt - camp.spentUsdt);
            const pctUsed =
              camp.totalBudgetUsdt > 0
                ? Math.min(100, Math.round((camp.spentUsdt / camp.totalBudgetUsdt) * 100))
                : 0;
            const isActive = camp.sessionStatus === "active";

            return (
              <motion.div
                key={camp.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="flex flex-col justify-between gap-6 py-7 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wide text-[#525866]">
                      {camp.brandName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                        isActive
                          ? "bg-[#ECFDF3] text-[#15803D]"
                          : "bg-[#FEF2F2] text-[#991B1B]"
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {isActive ? "Vault funded & active" : camp.sessionStatus}
                    </span>
                    <span className="rounded-full bg-[#F7F8FA] px-2.5 py-0.5 font-mono text-[11.5px] text-[#525866]">
                      Tag: {camp.requiredTag}
                    </span>
                  </div>

                  <h3 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[#0D0E11]">
                    {camp.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] text-[#525866]">
                    <span>
                      Pays{" "}
                      <strong className="font-mono font-semibold text-[#15803D]">
                        ${camp.ratePer1kUsdt.toFixed(2)}
                      </strong>{" "}
                      per 1,000 views
                    </span>
                    <span>
                      Max{" "}
                      <strong className="font-mono font-semibold text-[#0D0E11]">
                        ${camp.maxPerClipUsdt.toFixed(2)}
                      </strong>{" "}
                      per Short
                    </span>
                    <a
                      href={camp.sourceVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0D0E11] underline underline-offset-4 hover:text-[#E63946]"
                    >
                      Watch source video
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {/* Remaining budget progress */}
                  <div className="max-w-md pt-1">
                    <div className="flex items-center justify-between text-[12px] text-[#6B7280]">
                      <span>Remaining budget</span>
                      <span className="font-mono font-semibold text-[#0D0E11]">
                        ${remaining.toFixed(2)} / ${camp.totalBudgetUsdt.toFixed(2)} USD₮
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2]">
                      <div
                        className="h-full rounded-full bg-[#15803D] transition-all"
                        style={{ width: `${Math.max(4, 100 - pctUsed)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <button
                    type="button"
                    disabled={!isActive}
                    onClick={() => onClip(camp.id)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#E63946] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_10px_24px_rgba(230,57,70,0.2)] transition hover:bg-[#d32f3d] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Clip this & claim
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-[14px] text-[#525866]">
          Loading ClipPay Studio...
        </div>
      }
    >
      <StudioContent />
    </Suspense>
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
