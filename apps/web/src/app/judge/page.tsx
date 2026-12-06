"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, XCircle } from "lucide-react";
import { apiFetch, type LocalCurrency } from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";

const CURRENCIES: Array<{ code: LocalCurrency; label: string }> = [
  { code: "cNGN", label: "Nigerian naira (cNGN)" },
  { code: "IDRX", label: "Indonesian rupiah (IDRX)" },
  { code: "wBRL", label: "Brazilian real (wBRL)" },
  { code: "wARS", label: "Argentine peso (wARS)" },
];

interface RunResult {
  approved?: boolean;
  error?: string;
  video?: {
    platform: string;
    channelTitle: string;
    title: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    durationSeconds: number | null;
    dataPayment: { usd: string; txHash: string | null } | null;
  };
  evaluation?: {
    reasons: string[];
    checks: Record<string, boolean>;
  };
  textileQuote?: { buyAmountFormatted: string; effectiveRate: string; corridor: string };
  transactions?: { textileSettlementCeloscanUrl: string };
  submission?: { settledInMs?: number };
}

export default function JudgePage() {
  const [pass, setPass] = useState("");
  const [wallet, setWallet] = useState("");
  const [inMiniPay, setInMiniPay] = useState(false);
  const [currency, setCurrency] = useState<LocalCurrency>("cNGN");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [cheat, setCheat] = useState<string | null>(null);
  const [cheating, setCheating] = useState(false);

  useEffect(() => {
    const eth = (window as unknown as { ethereum?: { isMiniPay?: boolean; request: (a: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth?.isMiniPay) return;
    setInMiniPay(true);
    eth.request({ method: "eth_requestAccounts" }).then((a) => a?.[0] && setWallet(a[0])).catch(() => undefined);
  }, []);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    setCheat(null);
    try {
      const r = await apiFetch<RunResult>("/api/judge/try", {
        method: "POST",
        body: JSON.stringify({ pass, videoUrl: link.trim(), clipperWallet: wallet.trim(), payoutCurrency: currency }),
      });
      setResult(r);
    } catch (err) {
      const payload = (err as { payload?: RunResult }).payload;
      setResult(payload && (payload.video || payload.evaluation) ? payload : { error: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  async function tryToCheat() {
    setCheating(true);
    const stranger = `0x${Array.from({ length: 40 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}`;
    try {
      await apiFetch("/api/claim", {
        method: "POST",
        body: JSON.stringify({ campaignId: "camp_clippay_launch", videoUrl: link.trim(), clipperWallet: stranger, payoutCurrency: "cNGN" }),
      });
      setCheat("Unexpected: the claim went through.");
    } catch (err) {
      setCheat(err instanceof Error ? err.message : "Refused.");
    } finally {
      setCheating(false);
    }
  }

  const checks = result?.evaluation?.checks ?? {};
  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <TopNav />
      <main className="mx-auto max-w-[880px] px-6 py-12 sm:px-10">
        <p className="text-[12.5px] font-semibold text-[#E63946]">For judges</p>
        <h1 className="mt-1 font-display text-[34px] font-extrabold tracking-[-0.04em] sm:text-[42px]">
          Get paid by the agent in one minute
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#525866]">
          ClipPay pays clippers in their own currency for the real views their short videos get. You do not need to post
          anything: paste any public YouTube Short, TikTok or Instagram Reel. The agent reads it live (paying for the data itself
          when it comes from TikTok or Instagram), runs every check, then swaps $1 into your currency on Celo and sends it to your
          wallet through its capped Altana key.
        </p>
        <p className="mt-2 text-[13.5px] text-[#6B7280]">
          Your pass replaces one check only: proving you own the clip. Real clippers prove that with a code made from their wallet,
          in their caption.
        </p>

        <form onSubmit={run} className="mt-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Your judge pass" value={pass} onChange={setPass} placeholder="From the submission" />
            <div className="space-y-1.5">
              <label className="text-[13.5px] font-semibold">Pay me in</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as LocalCurrency)}
                className="w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14.5px] outline-none focus:border-[#0D0E11]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {inMiniPay ? (
            <p className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 font-mono text-[13.5px]">
              Paying to your MiniPay wallet {wallet ? `${wallet.slice(0, 6)}…${wallet.slice(-4)}` : "…"}
            </p>
          ) : (
            <Input label="Your Celo wallet" value={wallet} onChange={setWallet} placeholder="0x… (MiniPay or any Celo wallet)" mono />
          )}
          <Input
            label="Any public Short, TikTok or Reel (3 minutes or less)"
            value={link}
            onChange={setLink}
            placeholder="youtube.com/shorts/…, tiktok.com/@…/video/…, instagram.com/reel/…"
          />
          <button
            type="submit"
            disabled={busy || !pass || !wallet || !link}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Reading the clip, checking it, swapping and paying…" : "Run it"}
          </button>
        </form>

        {result && (
          <section className="mt-10 space-y-6 border-t border-[#ECEEF2] pt-8">
            {result.video && (
              <div>
                <p className="text-[12px] font-semibold text-[#15803D]">1. Read live</p>
                <p className="mt-1 text-[15px] font-bold">
                  {result.video.channelTitle} on {result.video.platform}
                </p>
                <p className="text-[13.5px] text-[#525866]">
                  {result.video.viewCount.toLocaleString()} views, {result.video.likeCount.toLocaleString()} likes,{" "}
                  {result.video.commentCount.toLocaleString()} comments
                  {result.video.durationSeconds ? `, ${Math.round(result.video.durationSeconds)} seconds long` : ""}
                </p>
                {result.video.dataPayment?.txHash && (
                  <a
                    href={`https://celoscan.io/tx/${result.video.dataPayment.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[13px] text-[#0D0E11] underline"
                  >
                    The agent paid ${result.video.dataPayment.usd} over x402 for this read <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
            {result.evaluation && (
              <div>
                <p className="text-[12px] font-semibold text-[#15803D]">2. Checked</p>
                <ul className="mt-2 space-y-1.5 text-[14px]">
                  <Check ok={checks.isShortPassed} label="Short enough to count (3 minutes or less)" />
                  <Check ok={checks.engagementSanityPassed} label="Views have real likes and comments behind them" />
                  <Check ok={!checks.promptInjectionDetected} label="Caption does not try to give the agent instructions" />
                </ul>
              </div>
            )}
            {result.approved && result.textileQuote && (
              <div>
                <p className="text-[12px] font-semibold text-[#15803D]">3. Paid</p>
                <p className="mt-1 font-display text-[28px] font-extrabold">
                  {result.textileQuote.buyAmountFormatted} {currency}
                </p>
                <p className="text-[13.5px] text-[#525866]">
                  $1 USD₮ swapped at the live Textile FX rate and sent to your wallet
                  {result.submission?.settledInMs ? `, ${Math.round(result.submission.settledInMs / 1000)} seconds after you pressed Run` : ""}.
                </p>
                {result.transactions && (
                  <a
                    href={result.transactions.textileSettlementCeloscanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[13px] underline"
                  >
                    See the payment on Celoscan <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
            {!result.approved && result.error && <p className="text-[14px] text-[#991B1B]">{result.error}</p>}

            {result.video && (
              <div className="rounded-xl border border-[#E6E8EE] bg-[#F8F9FB] p-5">
                <p className="text-[14px] font-semibold">Now try to cheat</p>
                <p className="mt-1 text-[13.5px] text-[#525866]">
                  Claim this same clip on the real bounty for a stranger&apos;s wallet, the way someone would try to steal a
                  creator&apos;s views.
                </p>
                <button
                  type="button"
                  onClick={() => void tryToCheat()}
                  disabled={cheating}
                  className="mt-3 rounded-full border border-[#0D0E11] px-4 py-2 text-[13px] font-semibold disabled:opacity-50"
                >
                  {cheating ? "Trying…" : "Try it"}
                </button>
                {cheat && <p className="mt-3 text-[13.5px] text-[#991B1B]">Refused: {cheat}</p>}
              </div>
            )}
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Check({ ok, label }: { ok?: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? <CheckCircle2 className="h-4 w-4 text-[#15803D]" /> : <XCircle className="h-4 w-4 text-[#E63946]" />}
      {label}
    </li>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13.5px] font-semibold">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14.5px] outline-none placeholder:text-[#9CA3AF] focus:border-[#0D0E11] ${mono ? "font-mono" : ""}`}
      />
    </div>
  );
}
