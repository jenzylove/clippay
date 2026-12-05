"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, type CorridorRate, type HealthResponse, type ProofItem } from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { HeroPlayhead } from "@/components/HeroPlayhead";
import { LandingSections } from "@/components/LandingSections";
import { SiteFooter } from "@/components/SiteFooter";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRate[]>([]);
  const [proofs, setProofs] = useState<ProofItem[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [h, c, p] = await Promise.all([
        apiFetch<HealthResponse>("/api/health"),
        apiFetch<{ corridors: CorridorRate[] }>("/api/corridors"),
        apiFetch<{ proofs: ProofItem[] }>("/api/proofs"),
      ]);
      setHealth(h);
      setCorridors(c.corridors);
      setProofs(p.proofs);
    } catch {
      // Keep graceful defaults if a transient RPC call fails
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <TopNav />
      <main>
        <HeroPlayhead
          corridors={corridors}
          clipperAgentId={health?.erc8004.clipperAgentId ?? null}
        />
        <LandingSections health={health} corridors={corridors} proofs={proofs} />
      </main>
      <SiteFooter builderCode={health?.builderCode} />
    </div>
  );
}
