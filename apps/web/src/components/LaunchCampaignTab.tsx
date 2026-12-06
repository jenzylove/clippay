"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, Loader2, ShieldCheck, Wallet } from "lucide-react";
import { apiFetch, type Campaign } from "@/lib/api";
import { BrandKeyField } from "./BrandKeyField";

interface Props {
  campaigns: Campaign[];
  onChanged: () => void;
}

interface FundingRequest {
  campaign: Campaign;
  payTo: string;
  amountUsdt: number;
  exactAmountUsdt: string;
}

const RATE_CHOICES = [1, 2, 3, 5];
const CLIP_CAP_CHOICES = [3, 5, 10, 20];
const BUDGET_CHOICES = [10, 25, 50, 100];
const DAY_CHOICES = [7, 14, 30] as const;
const PENDING_KEY = "clippay_pending_bounty";
const DAILY_AGENT_CAP = 10;

export function LaunchCampaignTab({ campaigns, onChanged }: Props) {
  const [brandName, setBrandName] = useState("");
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [tag, setTag] = useState("");
  const [rate, setRate] = useState(2);
  const [clipCap, setClipCap] = useState(5);
  const [budget, setBudget] = useState(25);
  const [days, setDays] = useState<(typeof DAY_CHOICES)[number]>(14);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [request, setRequest] = useState<FundingRequest | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(PENDING_KEY);
    if (saved) {
      try {
        setRequest(JSON.parse(saved) as FundingRequest);
      } catch {
        window.localStorage.removeItem(PENDING_KEY);
      }
    }
  }, []);

  const summary = useMemo(() => {
    const views = Math.floor((budget / rate) * 1000);
    const fullShorts = Math.max(1, Math.floor(budget / clipCap));
    const viewsForFullPay = Math.ceil((clipCap / rate) * 1000);
    return { views, fullShorts, viewsForFullPay };
  }, [budget, rate, clipCap]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (clipCap > budget) {
      setError("The most one Short can earn cannot be more than the whole budget.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<FundingRequest>("/api/bounty-requests", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          brandName: brandName.trim(),
          link: link.trim(),
          requiredTag: tag.trim(),
          ratePer1kUsdt: rate,
          maxPerClipUsdt: clipCap,
          totalBudgetUsdt: budget,
          expiryDays: days,
        }),
      });
      setRequest(res);
      window.localStorage.setItem(PENDING_KEY, JSON.stringify(res));
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not create the bounty. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (request) {
    return (
      <FundingStep
        request={request}
        onFunded={onChanged}
        onStartOver={() => {
          window.localStorage.removeItem(PENDING_KEY);
          setRequest(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-16">
      <div className="grid gap-12 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-7 lg:col-span-7">
          <div>
            <h2 className="font-display text-[24px] font-black tracking-[-0.015em] text-[#0D0F2E]">
              Get Shorts made about you
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[#4A4F78]">
              Tell clippers what you want, set what you pay, and fund it from your own wallet. You only pay
              for real views, and the budget can never be overspent.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name or brand" value={brandName} onChange={setBrandName} placeholder="For example, Ada's Kitchen" />
            <Field label="Tag every Short must include" value={tag} onChange={setTag} placeholder="@yourbrand" />
          </div>
          <Field
            label="What should the Shorts be about?"
            value={title}
            onChange={setTitle}
            placeholder="For example, the best moments from my cooking videos"
          />
          <Field
            label="Link to your video, channel or site"
            value={link}
            onChange={setLink}
            placeholder="Paste a link"
            type="url"
          />

          <Choice label="You pay per 1,000 views" options={RATE_CHOICES} value={rate} onChange={setRate} format={(v) => `$${v}`} />
          <Choice label="Most one Short can earn" options={CLIP_CAP_CHOICES} value={clipCap} onChange={setClipCap} format={(v) => `$${v}`} />
          <Choice label="Total budget" options={BUDGET_CHOICES} value={budget} onChange={setBudget} format={(v) => `$${v}`} />
          <Choice
            label="Runs for"
            options={[...DAY_CHOICES]}
            value={days}
            onChange={(v) => setDays(v as (typeof DAY_CHOICES)[number])}
            format={(v) => `${v} days`}
          />

          {error && (
            <div className="border-l-2 border-[#1C34FF] bg-[#FCEFF4] px-4 py-3 text-[13.5px] text-[#8A1A4A]">{error}</div>
          )}

          <button
            type="submit"
            disabled
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C34FF] px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[#1428D6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Brand wallets are not open yet
          </button>
          <p className="text-center text-[13.5px] text-[#0D0F2E]">
            Want to try the brand side now?{" "}
            <a href="/judge" className="font-semibold text-[#1C34FF] underline">
              Post a test bounty on the judge page
            </a>
            .
          </p>
          <p className="text-center text-[12.5px] text-[#6A6F98]">
            Your budget stays in your own wallet. ClipPay only gets a capped key to pay clippers from it, and you can take
            that key back at any time.
          </p>
        </form>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-[#DFE2F7] bg-[#F4F5FF] p-6">
            <p className="text-[12px] font-semibold text-[#D4146F]">What ${budget} gets you</p>
            <p className="font-display text-[34px] font-black leading-none tracking-[-0.015em] text-[#0D0F2E]">
              {summary.views.toLocaleString()} views
            </p>
            <ul className="space-y-3 text-[14px] leading-relaxed text-[#2C3160]">
              <SummaryRow>
                Each Short earns ${rate} for every 1,000 new views, up to ${clipCap}. It reaches the full ${clipCap} at{" "}
                {summary.viewsForFullPay.toLocaleString()} views.
              </SummaryRow>
              <SummaryRow>
                At least {summary.fullShorts} {summary.fullShorts === 1 ? "Short" : "Shorts"} can earn the full amount before
                the budget runs out.
              </SummaryRow>
              <SummaryRow>Only views with real likes and comments count. Each Short is paid once per view.</SummaryRow>
              <SummaryRow>
                Clippers are paid in their own currency: naira, rupiah, reais or pesos. You pay in USD₮.
              </SummaryRow>
              <SummaryRow>
                The payout agent can never spend more than ${DAILY_AGENT_CAP} a day. That limit is set on chain, so not even
                a bug can go past it.
              </SummaryRow>
            </ul>
            <p className="border-t border-[#DFE2F7] pt-4 text-[12.5px] text-[#6A6F98]">
              Runs for {days} days. Money left over at the end can be sent back to the wallet you paid from.
            </p>
          </div>
        </aside>
      </div>

      <LiveBounties campaigns={campaigns} />

      <details className="rounded-xl border border-[#DFE2F7] px-5 py-4 text-[13.5px] text-[#4A4F78]">
        <summary className="cursor-pointer font-semibold text-[#0D0F2E]">For the ClipPay team</summary>
        <div className="mt-4">
          <BrandKeyField />
          <AdminPause campaigns={campaigns} onChanged={onChanged} />
        </div>
      </details>
    </div>
  );
}

function FundingStep({
  request,
  onFunded,
  onStartOver,
}: {
  request: FundingRequest;
  onFunded: () => void;
  onStartOver: () => void;
}) {
  const [status, setStatus] = useState<"waiting" | "checking" | "funded">(
    request.campaign.sessionStatus === "active" ? "funded" : "waiting"
  );
  const [fundingTx, setFundingTx] = useState<string | null>(request.campaign.fundingTxHash ?? null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const check = useCallback(async () => {
    setStatus((s) => (s === "funded" ? s : "checking"));
    try {
      const res = await apiFetch<{ funded: boolean; fundingTxHash?: string }>(
        `/api/bounty-requests/${request.campaign.id}/check`,
        { method: "POST" }
      );
      if (res.funded) {
        setStatus("funded");
        setFundingTx(res.fundingTxHash ?? null);
        setNote(null);
        onFunded();
      } else {
        setStatus("waiting");
        setNote("We have not seen your payment yet. It usually shows within a minute of sending.");
      }
    } catch (err) {
      setStatus("waiting");
      setNote(err instanceof Error ? err.message : "We could not check right now. Please try again.");
    }
  }, [request.campaign.id, onFunded]);

  useEffect(() => {
    if (status === "funded") return;
    const t = setInterval(() => void check(), 20_000);
    return () => clearInterval(t);
  }, [status, check]);

  const clipLink =
    typeof window !== "undefined" ? `${window.location.origin}/studio?tab=claim&campaign=${request.campaign.id}` : "";

  if (status === "funded") {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#D4146F]" />
        <h2 className="font-display text-[26px] font-black tracking-[-0.015em] text-[#0D0F2E]">Your bounty is live</h2>
        <p className="text-[15px] leading-relaxed text-[#4A4F78]">
          Clippers can now claim &ldquo;{request.campaign.title}&rdquo;. Share this link with creators you want to reach.
        </p>
        <CopyLine value={clipLink} />
        {fundingTx && (
          <a
            href={`https://celoscan.io/tx/${fundingTx}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0D0F2E] underline underline-offset-4"
          >
            See your payment on Celoscan <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <div>
          <button type="button" onClick={onStartOver} className="text-[13px] text-[#6A6F98] underline underline-offset-4">
            Post another bounty
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4">
      <div>
        <p className="text-[12px] font-semibold text-[#1C34FF]">Last step</p>
        <h2 className="mt-1 font-display text-[26px] font-black tracking-[-0.015em] text-[#0D0F2E]">
          Send ${request.amountUsdt} to start your bounty
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4A4F78]">
          Open MiniPay or any Celo wallet and send USD₮ on the Celo network. As soon as it arrives,
          &ldquo;{request.campaign.title}&rdquo; goes live.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-[13px] font-semibold text-[#0D0F2E]">1. Send exactly this amount</p>
        <CopyLine value={request.exactAmountUsdt} />
        <p className="text-[12.5px] text-[#6A6F98]">
          The few extra hundredths of a cent are how we know this payment is yours. Please send this exact amount.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-[13px] font-semibold text-[#0D0F2E]">2. To the ClipPay bounty wallet</p>
        <div className="flex items-center gap-3 rounded-xl border border-[#C9CDF0] bg-white px-4 py-3">
          <Wallet className="h-4 w-4 shrink-0 text-[#4A4F78]" />
          <span className="min-w-0 flex-1 break-all font-mono text-[13.5px] text-[#0D0F2E]">{request.payTo}</span>
          <button
            type="button"
            onClick={() => void navigator.clipboard?.writeText(request.payTo).then(() => setCopied(true))}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0D0F2E]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="text-[12.5px] text-[#6A6F98]">
          USD₮ on Celo only. You can leave this page open: we check for your payment every 20 seconds.
        </p>
      </div>

      {note && <p className="text-[13.5px] text-[#4A4F78]">{note}</p>}

      <button
        type="button"
        onClick={() => void check()}
        disabled={status === "checking"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C34FF] px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[#1428D6] disabled:opacity-50"
      >
        {status === "checking" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {status === "checking" ? "Looking for your payment…" : "I have sent it"}
      </button>
      <button type="button" onClick={onStartOver} className="block w-full text-center text-[13px] text-[#6A6F98] underline underline-offset-4">
        Start over
      </button>
    </div>
  );
}

function LiveBounties({ campaigns }: { campaigns: Campaign[] }) {
  const live = campaigns.filter((c) => c.sessionStatus === "active");
  if (live.length === 0) return null;
  return (
    <section>
      <h3 className="font-display text-[20px] font-black tracking-[-0.015em] text-[#0D0F2E]">Bounties running now</h3>
      <div className="mt-4 divide-y divide-[#DFE2F7] border-y border-[#DFE2F7]">
        {live.map((c) => {
          const pct = Math.min(100, (c.spentUsdt / Math.max(0.01, c.totalBudgetUsdt)) * 100);
          return (
            <div key={c.id} className="grid gap-3 py-5 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-7">
                <p className="text-[12.5px] font-semibold text-[#4A4F78]">{c.brandName}</p>
                <p className="font-display text-[16.5px] font-black text-[#0D0F2E]">{c.title}</p>
                <p className="mt-0.5 text-[13px] text-[#6A6F98]">
                  ${c.ratePer1kUsdt} per 1,000 views, up to ${c.maxPerClipUsdt} a Short
                </p>
              </div>
              <div className="sm:col-span-5">
                <div className="mb-1.5 flex justify-between text-[12.5px] text-[#4A4F78]">
                  <span>Paid to clippers</span>
                  <span className="font-semibold text-[#0D0F2E]">
                    ${c.spentUsdt.toFixed(2)} of ${c.totalBudgetUsdt.toFixed(0)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DFE2F7]">
                  <div className="h-full rounded-full bg-[#D4146F]" style={{ width: `${Math.max(3, pct)}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AdminPause({ campaigns, onChanged }: { campaigns: Campaign[]; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const live = campaigns.find((c) => c.sessionStatus === "active");
  if (!live) return null;
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-[#4A4F78]">
        Stops every payout at once by revoking the agent&apos;s spending key on chain. Clippers are refused until a new key
        is granted.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          try {
            const res = await apiFetch<{ revoked: boolean; celoscanUrl: string | null }>(
              `/api/campaigns/${live.id}/revoke`,
              { method: "POST" }
            );
            setMsg(res.revoked ? "All payouts are paused." : "The pause did not go through. Please try again.");
            onChanged();
          } catch (err) {
            setMsg(err instanceof Error ? err.message : "The pause did not go through. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
        className="rounded-full border border-[#1C34FF]/50 px-4 py-2 text-[13px] font-semibold text-[#1C34FF] transition hover:bg-[#1428D6] hover:text-white disabled:opacity-50"
      >
        {busy ? "Pausing…" : "Pause all payouts"}
      </button>
      {msg && <p className="text-[13px] text-[#0D0F2E]">{msg}</p>}
    </div>
  );
}

function SummaryRow({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Check className="mt-1 h-4 w-4 shrink-0 text-[#D4146F]" />
      <span>{children}</span>
    </li>
  );
}

function Choice<T extends number>({
  label,
  options,
  value,
  onChange,
  format,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  format: (v: T) => string;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[13.5px] font-semibold text-[#0D0F2E]">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={`rounded-full px-4 py-2 text-[14px] font-semibold transition ${
              o === value
                ? "bg-[#1C34FF] text-white"
                : "border border-[#C9CDF0] bg-white text-[#2C3160] hover:border-[#0D0F2E]"
            }`}
          >
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13.5px] font-semibold text-[#0D0F2E]">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#C9CDF0] bg-white px-4 py-3 text-[14.5px] text-[#0D0F2E] placeholder:text-[#9497BD] outline-none transition focus:border-[#0D0F2E]"
      />
    </div>
  );
}

function CopyLine({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#C9CDF0] bg-white px-4 py-3 text-left">
      <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-[#0D0F2E]">{value}</span>
      <button
        type="button"
        onClick={() => void navigator.clipboard?.writeText(value).then(() => setCopied(true))}
        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0D0F2E]"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
