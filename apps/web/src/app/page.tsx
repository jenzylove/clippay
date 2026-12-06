"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, type Campaign, type CorridorRate, type HealthResponse } from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { HeroPlayhead } from "@/components/HeroPlayhead";
import { PayoutCalculatorSection } from "@/components/PayoutCalculatorSection";
import { LandingSections } from "@/components/LandingSections";
import { ComparisonSection } from "@/components/ComparisonSection";
import { SiteFooter } from "@/components/SiteFooter";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRate[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [h, c, camps] = await Promise.all([
        apiFetch<HealthResponse>("/api/health"),
        apiFetch<{ corridors: CorridorRate[] }>("/api/corridors"),
        apiFetch<{ campaigns: Campaign[] }>("/api/campaigns"),
      ]);
      setHealth(h);
      setCorridors(c.corridors);
      setCampaigns(camps.campaigns);
    } catch {
      // Keep graceful UI defaults on transient network errors
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="min-h-screen bg-white text-[#0D0F2E]">
      <TopNav tone="cobalt" />
      <main>
        <HeroPlayhead corridors={corridors} campaigns={campaigns} />
        <PayoutCalculatorSection corridors={corridors} />
        <ComparisonSection />
        <LandingSections campaigns={campaigns} />
      </main>
      <SiteFooter builderCode={health?.builderCode} />
    </div>
  );
}
