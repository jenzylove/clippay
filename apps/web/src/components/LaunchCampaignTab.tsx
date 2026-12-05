"use client";

import { useState } from "react";
import { Lock, PlusCircle, ShieldOff } from "lucide-react";
import { apiFetch, type Campaign } from "@/lib/api";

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
        `Campaign "${res.campaign.title}" is live!${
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
          ? `1-Tx Altana KeyStore revocation confirmed!${res.txHash ? ` Tx: ${res.txHash}` : ""}`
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
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-6"
      >
        <div>
          <h3 className="text-lg font-semibold text-white">Launch Clipping Campaign</h3>
          <p className="mt-1 text-sm text-slate-400">
            Configure payout rules backed by your non-custodial Altana Smart Wallet session cap on
            Celo Mainnet.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <InputField
            label="Campaign Title"
            placeholder="Podcast Episode #12 Clips"
            value={title}
            onChange={setTitle}
            required
          />
          <InputField
            label="Brand / Creator Name"
            placeholder="Celo Builders"
            value={brandName}
            onChange={setBrandName}
            required
          />
        </div>

        <InputField
          label="Source YouTube Video / Channel URL"
          placeholder="https://www.youtube.com/watch?v=..."
          value={sourceVideoUrl}
          onChange={setSourceVideoUrl}
          required
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <InputField
            label="Required Mention / Tag"
            placeholder="@celoorg"
            value={requiredTag}
            onChange={setRequiredTag}
            required
          />
          <InputField
            label="Rate per 1,000 Views ($ USD₮)"
            type="number"
            step="0.1"
            value={ratePer1kUsdt}
            onChange={setRatePer1kUsdt}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <InputField
            label="Max $ / Clip"
            type="number"
            step="0.1"
            value={maxPerClipUsdt}
            onChange={setMaxPerClipUsdt}
            required
          />
          <InputField
            label="Total Budget ($)"
            type="number"
            step="1"
            value={totalBudgetUsdt}
            onChange={setTotalBudgetUsdt}
            required
          />
          <InputField
            label="Session Expiry (Days)"
            type="number"
            value={expiryDays}
            onChange={setExpiryDays}
            required
          />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allowPreExistingVideo}
              onChange={(e) => setAllowPreExistingVideo(e.target.checked)}
              className="accent-emerald-500"
            />
            Allow existing YouTube Shorts (useful for verifying live channels immediately)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={mintNewAltanaSession}
              onChange={(e) => setMintNewAltanaSession(e.target.checked)}
              className="accent-emerald-500"
            />
            Grant a fresh on-chain Altana KeyStore session key right now (uses BRAND_ADMIN_PRIVATE_KEY)
          </label>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
        >
          <PlusCircle className="h-4 w-4" />
          {submitting ? "Creating Campaign..." : "Launch Campaign"}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-6">
        <h3 className="text-lg font-semibold text-white">Active Vault Policies & Kill Switches</h3>
        {campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-sm text-slate-400">
            No campaigns created yet. Launch one on the left to bind an Altana Smart Wallet session
            policy.
          </div>
        ) : (
          campaigns.map((c) => {
            const pct = Math.min(100, (c.spentUsdt / Math.max(0.01, c.totalBudgetUsdt)) * 100);
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-white">{c.title}</h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          c.sessionStatus === "active"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {c.sessionStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {c.brandName} · Tag: <code className="text-slate-200">{c.requiredTag}</code> ·{" "}
                      ${c.ratePer1kUsdt}/1k views · Max ${c.maxPerClipUsdt}/clip
                    </p>
                  </div>
                  {c.sessionStatus === "active" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(c.id)}
                      disabled={revokingId === c.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      {revokingId === c.id ? "Revoking..." : "1-Tx Revoke"}
                    </button>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3 text-emerald-400" />
                      Altana Spend Cap
                    </span>
                    <span className="font-mono text-slate-200">
                      ${c.spentUsdt.toFixed(2)} / ${c.totalBudgetUsdt.toFixed(2)} USD₮
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="text-[11px] font-mono text-slate-500 truncate">
                  Vault: {c.altanaWalletAddress}
                </div>
              </div>
            );
          })
        )}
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
    <div className="space-y-1">
      <label className="text-xs font-medium uppercase tracking-wide text-slate-300">{label}</label>
      <input
        type={type}
        step={step}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
      />
    </div>
  );
}
