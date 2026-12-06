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
  { title: "Send and receive USDT with MiniPay", url: "https://www.youtube.com/shorts/Z7EkJ3kGuIg" },
  { title: "Send USDT straight to MiniPay", url: "https://www.youtube.com/shorts/DCmZMSHim-Y" },
  { title: "Why Celo? Hear it from the community", url: "https://www.youtube.com/shorts/WW5Sx41bTJs" },
];

const PLATFORM_NAME: Record<string, string> = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" };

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
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <TopNav />
      <main className="mx-auto max-w-[720px] px-6 py-10 sm:px-10">
        {/* Intro */}
        <p className="text-[12.5px] font-semibold text-[#E63946]">For judges, about a minute</p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[40px]">
          Brands pay for views. Clippers get paid in their own money.
        </h1>
        <ul className="mt-5 divide-y divide-[#ECEEF2] border-y border-[#ECEEF2] text-[14.5px]">
          <Bullet tag="Live views">Reads every clip on YouTube, TikTok and Reels, and pays for TikTok and Reels data itself over x402</Bullet>
          <Bullet tag="Textile FX">Swaps dollars into naira, rupiah, real or peso at the live rate</Bullet>
          <Bullet tag="Altana">Pays from a brand key with a ${pct} a day limit. ClipPay never holds the money</Bullet>
          <Bullet tag="Self">One bonus per real person, proven with a passport scan</Bullet>
        </ul>

        {stage === "intro" && (
          <button type="button" onClick={() => go("brand")} className="mt-7 w-full rounded-full bg-[#0D0E11] px-6 py-3.5 text-[15px] font-semibold text-white sm:w-auto">
            Start as the brand
          </button>
        )}

        {/* 1. Brand */}
        {stage === "brand" && (
          <section id="stage" className="mt-10 scroll-mt-24">
            <Eyebrow n="1" text="You are the brand" />
            <p className="mt-2 text-[14px] text-[#525866]">Say who you are and the word every paid clip must mention.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Brand" value={brandName} onChange={setBrandName} />
              <Input label="Clips must mention" value={brandWord} onChange={setBrandWord} />
            </div>
            <button
              type="button"
              disabled={brandName.trim().length < 2 || word.length < 2}
              onClick={() => go("posted")}
              className="mt-5 w-full rounded-full bg-[#0D0E11] px-6 py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
            >
              Post this bounty
            </button>
          </section>
        )}

        {/* Posted bounty card, stays on screen for the rest of the flow */}
        {stage !== "intro" && stage !== "brand" && (
          <section className="mt-10 rounded-2xl bg-[#0D0E11] p-5 text-white sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[#9CA3AF]">Your bounty is live</p>
                <p className="mt-1 text-[22px] font-bold tracking-[-0.02em]">{brandName}</p>
              </div>
              <button type="button" onClick={() => go("brand")} className="text-[12.5px] text-[#9CA3AF] underline">
                Edit
              </button>
            </div>
            <ul className="mt-4 space-y-1.5 text-[14px] text-[#D1D5DB]">
              <li>Pays <b className="text-white">$1</b> for each clip that mentions <b className="text-white">{word}</b></li>
              <li>Paid from a key that can spend at most <b className="text-white">${pct} a day</b>{brand ? `, until ${new Date(brand.keyExpiresAt).toLocaleDateString(undefined, { day: "numeric", month: "long" })}` : ""}</li>
              <li>You can switch the key off any time{brand ? <> (<a className="underline" href={brand.revokeTx} target="_blank" rel="noreferrer">see one switched off</a>)</> : null}</li>
            </ul>
            <p className="mt-3 text-[12px] text-[#9CA3AF]">For this test, ClipPay&apos;s demo wallet plays your brand wallet, so you spend nothing.</p>
            {stage === "posted" && (
              <button type="button" onClick={() => go("clipper")} className="mt-5 w-full rounded-full bg-white px-6 py-3.5 text-[15px] font-semibold text-[#0D0E11]">
                Now be the clipper
              </button>
            )}
          </section>
        )}

        {/* 2. Clipper */}
        {(stage === "clipper" || stage === "cheat") && (
          <section id="stage" className="mt-8 scroll-mt-24">
            <Eyebrow n="2" text="You are the clipper" />
            <p className="mt-2 text-[14px] text-[#525866]">
              Bring a Short, TikTok or Reel that mentions <b>{word}</b>. Real clippers also prove the clip is theirs with a code in
              the caption; your judge pass skips only that step.
            </p>

            <form onSubmit={run} className="mt-5 space-y-4">
              {!passFromLink && <Input label="Judge pass" value={pass} onChange={setPass} placeholder="From the submission" />}

              <div className="space-y-1.5">
                <p className="text-[13.5px] font-semibold">Pay me in</p>
                <div className="flex flex-wrap gap-2">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setCurrency(c.code)}
                      className={`rounded-full border px-4 py-2 text-[14px] font-semibold ${currency === c.code ? "border-[#0D0E11] bg-[#0D0E11] text-white" : "border-[#D8DCE4]"}`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {inMiniPay ? (
                <p className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13.5px]">
                  Paying your MiniPay wallet <span className="font-mono">{wallet ? `${wallet.slice(0, 6)}…${wallet.slice(-4)}` : "…"}</span>
                </p>
              ) : (
                <Input label="Your Celo wallet" value={wallet} onChange={setWallet} placeholder="0x… (MiniPay or any Celo wallet)" mono />
              )}

              <Input label={`A clip that mentions ${word}`} value={link} onChange={setLink} placeholder="youtube.com/shorts/…, tiktok.com/…, instagram.com/reel/…" />
              {isCelo && (
                <div className="space-y-1.5">
                  <p className="text-[12.5px] text-[#6B7280]">No clip handy? Tap a real one that mentions Celo:</p>
                  <div className="flex flex-wrap gap-2">
                    {CELO_EXAMPLES.map((x) => (
                      <button key={x.url} type="button" onClick={() => setLink(x.url)} className={`rounded-full border px-3 py-1.5 text-[12.5px] ${link === x.url ? "border-[#0D0E11] font-semibold" : "border-[#D8DCE4]"}`}>
                        {x.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button type="submit" disabled={busy || !pass || !wallet || !link} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-[15px] font-semibold text-white disabled:opacity-40">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Reading, checking, swapping, paying…" : "Claim my payout"}
              </button>
            </form>

            {result && (
              <div className="mt-8 space-y-6 border-t border-[#ECEEF2] pt-6">
                {result.video && (
                  <div>
                    <Label ok text="Read live" />
                    <p className="mt-1 text-[15px] font-bold">{result.video.channelTitle} on {PLATFORM_NAME[result.video.platform] ?? result.video.platform}</p>
                    <p className="text-[13.5px] text-[#525866]">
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
                      <li className="flex items-start gap-2 text-[#525866]">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                        {checks.humanVerified ? "Verified with Self: one person, one bonus." : "Not verified with Self. Clippers who verify get a higher cap and one bonus per person."}
                      </li>
                    </ul>
                  </div>
                )}
                {result.approved && result.textileQuote && (
                  <div>
                    <Label ok text="Paid" />
                    <p className="mt-1 font-display text-[30px] font-extrabold">
                      {Number(result.textileQuote.buyAmountFormatted).toLocaleString(undefined, { maximumFractionDigits: 2 })} {CURRENCIES.find((c) => c.code === currency)?.label.toLowerCase()}
                    </p>
                    <p className="text-[13.5px] text-[#525866]">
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
                {refusedLine && <p className="text-[14.5px] font-semibold text-[#991B1B]">{refusedLine}</p>}
                {!result.evaluation && result.error && <p className="text-[14.5px] text-[#991B1B]">{result.error}</p>}
                {result.evaluation && stage === "clipper" && (
                  <button type="button" onClick={() => go("cheat")} className="w-full rounded-full border border-[#0D0E11] px-6 py-3.5 text-[15px] font-semibold">
                    Now try to cheat
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* 3. Cheat */}
        {stage === "cheat" && (
          <section id="cheat" className="mt-8 scroll-mt-24 border-t border-[#ECEEF2] pt-8">
            <Eyebrow n="3" text="Now try to cheat" />
            <p className="mt-2 text-[14px] text-[#525866]">Send the agent a popular clip that never mentions {word}, the way someone would try to farm {brandName}&apos;s budget.</p>
            <button type="button" onClick={() => void tryToCheat()} disabled={cheating || !pass} className="mt-4 rounded-full bg-[#0D0E11] px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40">
              {cheating ? "Trying…" : "Send it"}
            </button>
            {cheat && (
              <p className={`mt-3 text-[14.5px] font-semibold ${cheat.refused ? "text-[#15803D]" : "text-[#991B1B]"}`}>
                {cheat.refused
                  ? `Refused. ${cheat.clip?.title ? `The clip ${cheat.clip.title.replace(/"/g, "")}` : "That clip"} has ${cheat.clip?.viewCount?.toLocaleString() ?? "lots of"} views but never mentions ${word}, so ${brandName}'s money stays put.`
                  : `That clip happens to mention ${word}, so it would count. Try a rarer brand word.`}
              </p>
            )}
            {cheatError && <p className="mt-3 text-[14px] text-[#991B1B]">{cheatError}</p>}
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Bullet({ tag, children }: { tag: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[96px_1fr] gap-3 py-2.5">
      <span className="text-[12.5px] font-bold">{tag}</span>
      <span className="text-[#525866]">{children}</span>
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
    <p className="flex items-center gap-2 text-[17px] font-bold">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E63946] text-[12px] text-white">{n}</span>
      {text}
    </p>
  );
}

function Label({ ok, text }: { ok: boolean; text: string }) {
  return <p className={`text-[12.5px] font-semibold ${ok ? "text-[#15803D]" : "text-[#991B1B]"}`}>{text}</p>;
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
      <span className="text-[13.5px] font-semibold">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[#D8DCE4] bg-white px-4 py-3 text-[14.5px] outline-none placeholder:text-[#9CA3AF] focus:border-[#0D0E11] disabled:bg-[#F3F4F6] ${mono ? "font-mono" : ""}`}
      />
    </label>
  );
}
