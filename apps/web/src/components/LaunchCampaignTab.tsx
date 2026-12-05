"use client";

import { useState } from "react";
import { Lock, PlusCircle, ShieldOff } from "lucide-react";
import { apiFetch, type Campaign } from "@/lib/api";
import { BrandKeyField } from "./BrandKeyField";

interface Props {
  campaigns: Campaign[];
  onChanged: () => void;
}

export function LaunchCampaignTab({ campaigns, onChanged }: Props) {
  const [title, setTitle] = useState("");
  const [brandName, setBrandName] = useState("");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [requiredTag, setRequiredTag] = useState("@celoorg");
  const [ratePer1kUsdt, setRatePer1kUsdt] = useState("1.5");
  const [maxPerClipUsdt, setMaxPerClipUsdt] = useState("5");
  const [totalBudgetUsdt, setTotalBudgetUsdt] = useState("25");
  const [expiryDays, setExpiryDays] = useState("7");
  const [allowPreExistingVideo, setAllowPreExistingVideo] = useState(true);
  const [mintNewAltanaSession, setMintNewAltanaSession] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ campaign: Campaign; grantTxHash: string | null }>(
        "/api/campaigns",
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            brandName: brandName.trim(),
            sourceVideoUrl: sourceVideoUrl.trim(),
            requiredTag: requiredTag.trim(),
            ratePer1kUsdt: Number(ratePer1kUsdt),
            maxPerClipUsdt: Number(maxPerClipUsdt),
            totalBudgetUsdt: Number(totalBudgetUsdt),
            expiryDays: Number(expiryDays),
            allowPreExistingVideo,
            mintNewAltanaSession,
          }),
        }
      );
      setMessage(
        `Campaign "${res.campaign.title}" is live.${
          res.grantTxHash ? ` Altana KeyStore tx: ${res.grantTxHash}` : ""
        }`
      );
      setTitle("");
      setBrandName("");
      setSourceVideoUrl("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to launch campaign");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(id: string) {
    setError(null);
    setMessage(null);
    setRevokingId(id);
    try {
      const res = await apiFetch<{ revoked: boolean; txHash: string | null }>(
        `/api/campaigns/${id}/revoke`,
        { method: "POST" }
      );
      setMessage(
        res.revoked
          ? `1-Tx Altana KeyStore revocation confirmed.${res.txHash ? ` Tx: ${res.txHash}` : ""}`
          : "Revocation did not confirm."
      );
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke Altana session");
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div>
    <BrandKeyField />
    <div className="grid gap-12 lg:grid-cols-12">
      <form onSubmit={handleCreate} className="space-y-5 lg:col-span-6">
        <div>
          <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
            Launch a clipping campaign
          </h2>
          <p className="mt-1 text-[14.5px] text-[#525866]">
            Set payout caps backed by your non-custodial Altana Smart Wallet on Celo Mainnet.
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <InputField
            label="Campaign title"
            placeholder="Podcast Episode #12 Clips"
            value={title}
            onChange={setTitle}
            required
          />
          <InputField
            label="Brand or creator"
            placeholder="Celo Builders"
            value={brandName}
            onChange={setBrandName}
            required
          />
        </div>

        <InputField
          label="Source YouTube video URL"
          placeholder="https://www.youtube.com/watch?v=..."
          value={sourceVideoUrl}
          onChange={setSourceVideoUrl}
          required
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <InputField
            label="Required mention"
            placeholder="@celoorg"
            value={requiredTag}
            onChange={setRequiredTag}
            required
          />
          <InputField
            label="Rate per 1,000 views ($)"
            type="number"
            step="0.1"
            value={ratePer1kUsdt}
            onChange={setRatePer1kUsdt}
            required
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          <InputField
            label="Max $ / clip"
            type="number"
            step="0.1"
            value={maxPerClipUsdt}
            onChange={setMaxPerClipUsdt}
            required
          />
          <InputField
            label="Total budget ($)"
            type="number"
            step="1"
            value={totalBudgetUsdt}
            onChange={setTotalBudgetUsdt}
            required
          />
          <InputField
            label="Expiry (days)"
            type="number"
            value={expiryDays}
            onChange={setExpiryDays}
            required
          />
        </div>

        <div className="space-y-2 border-y border-[#ECEEF2] py-3.5 text-[13px] text-[#374151]">
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={allowPreExistingVideo}
              onChange={(e) => setAllowPreExistingVideo(e.target.checked)}
              className="accent-[#0D0E11]"
            />
            Allow existing YouTube Shorts
          </label>
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={mintNewAltanaSession}
              onChange={(e) => setMintNewAltanaSession(e.target.checked)}
              className="accent-[#0D0E11]"
            />
            Grant a fresh on-chain Altana KeyStore session key now
          </label>
        </div>

        {error && (
          <div className="border-l-2 border-[#E63946] bg-[#FEF2F2] px-4 py-3 text-[13.5px] text-[#991B1B]">
            {error}
          </div>
        )}
        {message && (
          <div className="border-l-2 border-[#15803D] bg-[#F0FDF4] px-4 py-3 text-[13.5px] text-[#166534]">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D0E11] px-6 py-3.5 text-[14.5px] font-semibold text-white transition hover:bg-[#E63946] disabled:opacity-50"
        >
          <PlusCircle className="h-4 w-4" />
          {submitting ? "Creating campaign..." : "Create campaign"}
        </button>
      </form>

      <div className="border-t border-[#ECEEF2] pt-8 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0D0E11]">
          Active vaults & kill switches
        </h2>
        <p className="mt-1 text-[14.5px] text-[#525866]">
          Every campaign is capped by an on-chain Altana session key revocable in one transaction.
        </p>

        <div className="mt-6 divide-y divide-[#ECEEF2] border-y border-[#ECEEF2]">
          {campaigns.length === 0 ? (
            <p className="py-6 text-[14px] text-[#6B7280]">No campaigns created yet.</p>
          ) : (
            campaigns.map((c) => {
              const pct = Math.min(100, (c.spentUsdt / Math.max(0.01, c.totalBudgetUsdt)) * 100);
              return (
                <div key={c.id} className="space-y-3 py-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[16px] font-bold text-[#0D0E11]">
                          {c.title}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold uppercase ${
                            c.sessionStatus === "active" ? "text-[#15803D]" : "text-[#E63946]"
                          }`}
                        >
                          {c.sessionStatus}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#525866]">
                        {c.brandName} · {c.requiredTag} · ${c.ratePer1kUsdt}/1k views · max $
                        {c.maxPerClipUsdt}/clip
                      </p>
                    </div>
                    {c.sessionStatus === "active" && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(c.id)}
                        disabled={revokingId === c.id}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E63946]/40 px-3.5 py-1.5 font-mono text-[12px] font-semibold text-[#E63946] transition hover:bg-[#E63946] hover:text-white disabled:opacity-50"
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        {revokingId === c.id ? "Revoking..." : "1-Tx revoke"}
                      </button>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex justify-between text-[12.5px] text-[#525866]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-[#15803D]" />
                        Altana daily spend cap
                      </span>
                      <span className="font-mono font-semibold text-[#0D0E11]">
                        ${c.spentUsdt.toFixed(2)} / ${c.totalBudgetUsdt.toFixed(2)} USD₮
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2]">
                      <div
                        className="h-full rounded-full bg-[#15803D] transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="truncate font-mono text-[11.5px] text-[#7A8191]">
                    Vault {c.altanaWalletAddress}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  step,
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-semibold text-[#0D0E11]">{label}</label>
      <input
        type={type}
        step={step}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[#D8DCE4] bg-white px-3.5 py-2.5 text-[14px] text-[#0D0E11] placeholder:text-[#9CA3AF] outline-none transition focus:border-[#0D0E11]"
      />
    </div>
  );
}
