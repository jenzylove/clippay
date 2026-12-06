"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { apiFetch, type LocalCurrency } from "@/lib/api";
import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";

const CURRENCIES: Array<{ code: LocalCurrency; label: string }> = [
  { code: "cNGN", label: "Naira" },
  { code: "IDRX", label: "Rupiah" },
  { code: "wBRL", label: "Real" },
  { code: "wARS", label: "Peso" },
];

// Real public Shorts that already mention Celo, so a judge can try without posting
const CELO_EXAMPLES = [
  { title: "What is Celo?", url: "https://www.youtube.com/shorts/mkpTmbkRv4A" },
  { title: "Send USDT straight to MiniPay", url: "https://www.youtube.com/shorts/DCmZMSHim-Y" },
  { title: "Why Celo? Hear it from the community", url: "https://www.youtube.com/shorts/WW5Sx41bTJs" },
];

const PLATFORM_NAME: Record<string, string> = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", x: "X" };

interface Brand {
  walletAddress: string;
  balanceUsdt: number | null;
  dailyCapUsdt: number | null;
  allowedContracts: number;
  keyExpiresAt: string;
  judgeBudgetLeftUsdt: number | null;
  grantTx: string;
  revokeTx: string;
}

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
  evaluation?: { checks: Record<string, boolean | string> };
  textileQuote?: { buyAmountFormatted: string };
  transactions?: { textileSettlementCeloscanUrl: string };
  submission?: { settledInMs?: number };
}

export default function JudgePage() {
  const [brandName, setBrandName] = useState("Celo");
  const [brandWord, setBrandWord] = useState("Celo");
  type Stage = "intro" | "brand" | "posted" | "clipper" | "cheat";
  const [stage, setStage] = useState<Stage>("intro");
  const [passFromLink, setPassFromLink] = useState(false);
  function go(next: Stage) {
    setStage(next);
    if (next === "brand") { setResult(null); setCheat(null); }
    setTimeout(() => document.getElementById(next === "cheat" ? "cheat" : "stage")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  const [brand, setBrand] = useState<Brand | null>(null);

  const [pass, setPass] = useState("");
  const [wallet, setWallet] = useState("");
  const [inMiniPay, setInMiniPay] = useState(false);
  const [currency, setCurrency] = useState<LocalCurrency>("cNGN");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

  const [cheat, setCheat] = useState<{ refused: boolean; clip: { title?: string; viewCount?: number } | null } | null>(null);
  const [cheatError, setCheatError] = useState<string | null>(null);
  const [cheating, setCheating] = useState(false);

  useEffect(() => {
    apiFetch<Brand>("/api/judge/brand").then(setBrand).catch(() => undefined);
    const fromLink = new URLSearchParams(window.location.search).get("pass");
    if (fromLink) { setPass(fromLink.toUpperCase()); setPassFromLink(true); }
    const eth = (window as unknown as { ethereum?: { isMiniPay?: boolean; request: (a: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth?.isMiniPay) return;
    setInMiniPay(true);
    eth.request({ method: "eth_requestAccounts" }).then((a) => a?.[0] && setWallet(a[0])).catch(() => undefined);
  }, []);

  const word = brandWord.trim();
  const isCelo = /celo/i.test(word);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const r = await apiFetch<RunResult>("/api/judge/try", {
        method: "POST",
        body: JSON.stringify({ pass, brandWord: word, videoUrl: link.trim(), clipperWallet: wallet.trim(), payoutCurrency: currency }),
      });
      setResult(r);
    } catch (err) {
      const payload = (err as { payload?: RunResult }).payload;
      setResult(payload && (payload.video || payload.evaluation) ? payload : { error: err instanceof Error ? err.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function tryToCheat() {
    setCheating(true);
    setCheat(null);
    setCheatError(null);
    try {
      setCheat(await apiFetch("/api/judge/cheat", { method: "POST", body: JSON.stringify({ pass, brandWord: word }) }));
    } catch (err) {
      setCheatError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setCheating(false);
    }
  }

  const checks = result?.evaluation?.checks ?? {};
  const refusedLine = result?.evaluation && !result.approved ? firstRefusal(checks, word) : null;

  const pct = brand?.dailyCapUsdt ?? 10;
  return (
    <div className="min-h-screen bg-white text-[#0D0F2E]">
      <TopNav />
      <main className="mx-auto max-w-[760px] px-5 pb-16 pt-12 sm:px-10 sm:pt-16">
        {/* Intro */}
        <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#1C34FF]">For judges, about a minute</p>
        <h1 className="mt-3 font-display cp-raw text-[46px] font-black leading-[0.92] tracking-[-0.02em] sm:text-[64px]">
          Brands pay for views. Clippers get paid in their own money.
        </h1>
        <ul className="mt-9 border-b-[3px] border-[#0D0F2E]">
          <Bullet n={1} tag="Live views">Reads every clip on YouTube, TikTok, Reels and X, and buys the TikTok, Reels and X data itself over x402 on buy</Bullet>
          <Bullet n={2} tag="Textile FX">Swaps dollars into naira, rupiah, real or peso at the live rate</Bullet>
          <Bullet n={3} tag="Altana">Pays from a brand key with a ${pct} a day limit. ClipPay never holds the money</Bullet>
          <Bullet n={4} tag="Self">Only people a passport scan proves are real get paid, with one daily limit per person across all their wallets</Bullet>
        </ul>

        {stage === "intro" && (
          <button type="button" onClick={() => go("brand")} className="mt-9 w-full rounded-full bg-[#1C34FF] px-8 pb-3.5 pt-3 text-[19px] font-black text-white transition hover:bg-[#1428D6] sm:w-auto">
            Start as the brand
          </button>
        )}

        {/* 1. Brand */}
        {stage === "brand" && (
          <section id="stage" className="mt-10 scroll-mt-24">
            <Eyebrow n="1" text="You are the brand" />
            <p className="mt-2 text-[14px] text-[#4A4F78]">Say who you are and the word every paid clip must mention.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Brand" value={brandName} onChange={setBrandName} />
              <Input label="Clips must mention" value={brandWord} onChange={setBrandWord} />
            </div>
            <button
              type="button"
              disabled={brandName.trim().length < 2 || word.length < 2}
              onClick={() => go("posted")}
              className="mt-5 w-full rounded-full bg-[#1C34FF] px-6 pb-3.5 pt-3 text-[18px] font-black text-white transition hover:bg-[#1428D6] disabled:opacity-40"
            >
              Post this bounty
            </button>
          </section>
        )}

        {/* Posted bounty card, stays on screen for the rest of the flow */}
        {stage !== "intro" && stage !== "brand" && (
          <section className="mt-10 rounded-[28px] bg-[#1C34FF] p-6 text-white sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-white/70">Your test bounty is set</p>
                <p className="mt-1 font-display text-[34px] font-black leading-none">{brandName}</p>
              </div>
              <button type="button" onClick={() => go("brand")} className="text-[12.5px] text-white/70 underline">
                Edit
              </button>
            </div>
            <ul className="mt-4 space-y-1.5 text-[16px] text-white/85">
              <li>Pays <b className="text-white">$1</b> for each clip that mentions <b className="text-white">{word}</b></li>
              <li>Paid from a key that can spend at most <b className="text-white">${pct} a day</b>{brand ? `, until ${new Date(brand.keyExpiresAt).toLocaleDateString(undefined, { day: "numeric", month: "long" })}` : ""}</li>
              <li>You can switch the key off any time{brand ? <> (<a className="underline" href={brand.revokeTx} target="_blank" rel="noreferrer">see one switched off</a>)</> : null}</li>
            </ul>
            <p className="mt-3 text-[12px] text-white/70">For this test, ClipPay&apos;s demo wallet plays your brand wallet, so you spend nothing.</p>
            {stage === "posted" && (
              <button type="button" onClick={() => go("clipper")} className="mt-6 w-full rounded-full bg-white px-6 pb-3.5 pt-3 text-[18px] font-black text-[#1C34FF] transition hover:bg-[#FFB8D9]">
                Now be the clipper
              </button>
            )}
          </section>
        )}

        {/* 2. Clipper */}
        {(stage === "clipper" || stage === "cheat") && (
          <section id="stage" className="mt-8 scroll-mt-24">
            <Eyebrow n="2" text="You are the clipper" />
            <p className="mt-2 text-[14px] text-[#4A4F78]">
              Bring a Short, TikTok, Reel or X video post that mentions <b>{word}</b>. Real clippers also prove the clip is theirs with a code in
              the caption; your judge pass skips only that step.
            </p>

            <form onSubmit={run} className="mt-5 space-y-4">
              {!passFromLink && <Input label="Judge pass" value={pass} onChange={setPass} placeholder="From the submission" />}

              <div className="space-y-1.5">
                <p className="text-[15px] font-bold">Pay me in</p>
                <div className="flex flex-wrap gap-2">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setCurrency(c.code)}
                      className={`rounded-full border px-4 py-2 text-[14px] font-semibold ${currency === c.code ? "border-[#1C34FF] bg-[#1C34FF] text-white" : "border-[#C9CDF0]"}`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {inMiniPay ? (
                <p className="rounded-xl border border-[#FFD1E6] bg-[#FFF0F7] px-4 py-3 text-[13.5px]">
                  Paying your MiniPay wallet <span className="font-mono">{wallet ? `${wallet.slice(0, 6)}…${wallet.slice(-4)}` : "…"}</span>
                </p>
              ) : (
                <Input label="Your Celo wallet" value={wallet} onChange={setWallet} placeholder="0x… (MiniPay or any Celo wallet)" mono />
              )}

              <Input label={`A clip that mentions ${word}`} value={link} onChange={setLink} placeholder="youtube.com/shorts/…, tiktok.com/…, instagram.com/reel/…" />
              {isCelo && (
                <div className="space-y-1.5">
                  <p className="text-[12.5px] text-[#6A6F98]">No clip handy? Tap a real one that mentions Celo:</p>
                  <div className="flex flex-wrap gap-2">
                    {CELO_EXAMPLES.map((x) => (
                      <button key={x.url} type="button" onClick={() => setLink(x.url)} className={`rounded-full border px-3 py-1.5 text-[12.5px] ${link === x.url ? "border-[#0D0F2E] font-semibold" : "border-[#C9CDF0]"}`}>
                        {x.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button type="submit" disabled={busy || !pass || !wallet || !link} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C34FF] px-6 pb-3.5 pt-3 text-[18px] font-black text-white transition hover:bg-[#1428D6] disabled:opacity-40">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Reading, checking, swapping, paying…" : "Claim my payout"}
              </button>
            </form>

            {result && (
              <div className="mt-8 space-y-6 border-t border-[#DFE2F7] pt-6">
                {result.video && (
                  <div>
                    <Label ok text="Read live" />
                    <p className="mt-1 text-[15px] font-bold">{result.video.channelTitle} on {PLATFORM_NAME[result.video.platform] ?? result.video.platform}</p>
                    <p className="text-[13.5px] text-[#4A4F78]">
                      {result.video.viewCount.toLocaleString()} views, {result.video.likeCount.toLocaleString()} likes, {result.video.commentCount.toLocaleString()} comments
                    </p>
                    {result.video.dataPayment?.txHash && (
                      <a href={`https://celoscan.io/tx/${result.video.dataPayment.txHash}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] underline">
                        The agent paid ${result.video.dataPayment.usd} for this data itself <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
                {result.evaluation && (
                  <div>
                    <Label ok={!!result.approved} text={`Checked against ${brandName}'s terms`} />
                    <ul className="mt-2 space-y-1.5 text-[14px]">
                      <Check ok={!!checks.brandMentionPassed} label={`Mentions ${word}`} />
                      <Check ok={!!checks.isShortPassed} label="Short clip, 3 minutes or less" />
                      <Check ok={!!checks.engagementSanityPassed} label="Real likes and comments behind the views" />
                      <Check ok={!checks.promptInjectionDetected} label="Caption does not try to trick the agent" />
                      <li className="flex items-start gap-2 text-[#4A4F78]">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                        {checks.humanVerified ? "Verified with Self: one real person, one daily limit across all their wallets." : "Not verified with Self. Real bounties refuse this wallet until its owner verifies; your judge pass skips that step so you can try it."}
                      </li>
                    </ul>
                  </div>
                )}
                {result.approved && result.textileQuote && (
                  <div>
                    <Label ok text="Paid" />
                    <p className="mt-1 font-mono text-[34px] font-semibold tracking-[-0.03em] text-[#D4146F]">
                      {Number(result.textileQuote.buyAmountFormatted).toLocaleString(undefined, { maximumFractionDigits: 2 })} {CURRENCIES.find((c) => c.code === currency)?.label.toLowerCase()}
                    </p>
                    <p className="text-[13.5px] text-[#4A4F78]">
                      From {brandName}&apos;s $1, swapped at the live rate
                      {result.submission?.settledInMs ? ` and in your wallet ${Math.round(result.submission.settledInMs / 1000)} seconds after you tapped` : ""}.
                    </p>
                    {result.transactions && (
                      <a href={result.transactions.textileSettlementCeloscanUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] underline">
                        See the payment on Celoscan <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
                {refusedLine && <p className="text-[14.5px] font-semibold text-[#8A1A4A]">{refusedLine}</p>}
                {!result.evaluation && result.error && <p className="text-[14.5px] text-[#8A1A4A]">{result.error}</p>}
                {result.evaluation && stage === "clipper" && (
                  <button type="button" onClick={() => go("cheat")} className="w-full rounded-full border-2 border-[#1C34FF] px-6 pb-3.5 pt-3 text-[18px] font-black text-[#1C34FF]">
                    Now try to cheat
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* 3. Cheat */}
        {stage === "cheat" && (
          <section id="cheat" className="mt-8 scroll-mt-24 border-t border-[#DFE2F7] pt-8">
            <Eyebrow n="3" text="Now try to cheat" />
            <p className="mt-2 text-[14px] text-[#4A4F78]">Send the agent a popular clip that never mentions {word}, the way someone would try to farm {brandName}&apos;s budget.</p>
            <button type="button" onClick={() => void tryToCheat()} disabled={cheating || !pass} className="mt-4 rounded-full bg-[#1C34FF] px-6 pb-3 pt-2.5 text-[17px] font-black text-white disabled:opacity-40">
              {cheating ? "Trying…" : "Send it"}
            </button>
            {cheat && (
              <p className={`mt-3 text-[14.5px] font-semibold ${cheat.refused ? "text-[#D4146F]" : "text-[#8A1A4A]"}`}>
                {cheat.refused
                  ? `Refused. ${cheat.clip?.title ? `The clip ${cheat.clip.title.replace(/"/g, "")}` : "That clip"} has ${cheat.clip?.viewCount?.toLocaleString() ?? "lots of"} views but never mentions ${word}, so ${brandName}'s money stays put.`
                  : `That clip happens to mention ${word}, so it would count. Try a rarer brand word.`}
              </p>
            )}
            {cheatError && <p className="mt-3 text-[14px] text-[#8A1A4A]">{cheatError}</p>}
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Bullet({ n, tag, children }: { n: number; tag: string; children: React.ReactNode }) {
  return (
    <li className="border-t-[3px] border-[#0D0F2E] py-5">
      <span aria-hidden="true" className="mb-3 grid w-max grid-cols-4 gap-[3px]">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={`h-1.5 w-1.5 rounded-full ${i < n ? "bg-[#1C34FF]" : "bg-[#D6DAF5]"}`} />
        ))}
      </span>
      <span className="block font-display text-[26px] font-black leading-[0.95]">{tag}</span>
      <span className="mt-1.5 block text-[16px] leading-snug text-[#4A4F78]">{children}</span>
    </li>
  );
}

function firstRefusal(checks: Record<string, boolean | string>, word: string): string {
  if (!checks.brandMentionPassed) return `Refused. This clip never mentions ${word}, so the brand's money stays put.`;
  if (!checks.isShortPassed) return "Refused. This clip is longer than 3 minutes.";
  if (!checks.engagementSanityPassed) return "Refused. These views have too few likes and comments behind them to be real.";
  if (checks.promptInjectionDetected) return "Refused. The caption tries to give the agent instructions.";
  return "Refused. This clip does not meet the bounty terms.";
}

function Eyebrow({ n, text }: { n: string; text: string }) {
  return (
    <p className="flex items-center gap-2.5 font-display text-[26px] font-black">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1C34FF] font-mono text-[13px] text-white">{n}</span>
      {text}
    </p>
  );
}

function Label({ ok, text }: { ok: boolean; text: string }) {
  return <p className={`text-[12.5px] font-semibold ${ok ? "text-[#D4146F]" : "text-[#8A1A4A]"}`}>{text}</p>;
}

function Check({ ok, label }: { ok?: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? <CheckCircle2 className="h-4 w-4 text-[#D4146F]" /> : <XCircle className="h-4 w-4 text-[#8A1A4A]" />}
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
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[15px] font-bold">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[#C9CDF0] bg-white px-4 py-3 text-[14.5px] outline-none placeholder:text-white/70 focus:border-[#0D0F2E] disabled:bg-[#F4F5FF] ${mono ? "font-mono" : ""}`}
      />
    </label>
  );
}
