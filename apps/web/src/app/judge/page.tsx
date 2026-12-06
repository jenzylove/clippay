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
  const [termsSet, setTermsSet] = useState(false);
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

  return (
    <div className="min-h-screen bg-white text-[#0D0E11]">
      <TopNav />
      <main className="mx-auto max-w-[880px] px-6 py-10 sm:px-10">
        <p className="text-[12.5px] font-semibold text-[#E63946]">For judges</p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[42px]">
          Be the brand. Then be the clipper.
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#525866]">
          Brands pay for short clips that mention them. Our agent checks every clip live and pays the clipper in their own currency.
          Play both sides in about a minute.
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          <Step n="1" who="Brand sets the terms" partner="Altana">
            The budget stays in the brand&apos;s wallet. The agent gets a key with a daily limit and an end date. ClipPay never holds the money.
          </Step>
          <Step n="2" who="Clipper posts a clip" partner="Self">
            A passport scan proves one real person, so nobody farms the bonus with ten wallets.
          </Step>
          <Step n="3" who="Agent checks and pays" partner="Textile">
            It reads the views live, then swaps dollars into naira, rupiah, real or peso and pays in seconds.
          </Step>
        </div>

        {/* 1. Brand */}
        <section className="mt-10 rounded-2xl border border-[#E6E8EE] p-5 sm:p-6">
          <Eyebrow n="1" text="You are the brand" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input label="Brand" value={brandName} onChange={(v) => { setBrandName(v); setTermsSet(false); }} disabled={termsSet} />
            <Input label="Clips must mention" value={brandWord} onChange={(v) => { setBrandWord(v); setTermsSet(false); }} disabled={termsSet} />
          </div>
          <p className="mt-3 text-[14px] text-[#525866]">Pays $1 per approved clip for this test.</p>

          {brand && (
            <ul className="mt-4 space-y-1.5 rounded-xl bg-[#F8F9FB] p-4 text-[13.5px]">
              <Fact>
                Budget sitting in the brand wallet: <b>${brand.balanceUsdt?.toFixed(2) ?? "?"} USD₮</b>
              </Fact>
              {brand.dailyCapUsdt !== null && (
                <Fact>
                  The agent can spend at most <b>${brand.dailyCapUsdt} a day</b>, only on {brand.allowedContracts} approved contracts
                </Fact>
              )}
              <Fact>
                Its key stops working on <b>{new Date(brand.keyExpiresAt).toLocaleDateString(undefined, { day: "numeric", month: "long" })}</b>,
                and the brand can switch it off any time
              </Fact>
              <li className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[13px]">
                <a href={brand.grantTx} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                  Key given <ExternalLink className="h-3 w-3" />
                </a>
                <a href={brand.revokeTx} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                  An old key switched off <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          )}

          {termsSet ? (
            <button type="button" onClick={() => { setTermsSet(false); setResult(null); setCheat(null); }} className="mt-4 text-[13.5px] font-semibold underline">
              Change the terms
            </button>
          ) : (
            <button
              type="button"
              disabled={brandName.trim().length < 2 || word.length < 2}
              onClick={() => {
                setTermsSet(true);
                setTimeout(() => document.getElementById("clipper")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
              }}
              className="mt-5 w-full rounded-full bg-[#0D0E11] px-6 py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
            >
              Post this bounty
            </button>
          )}
        </section>

        {/* 2. Clipper */}
        {termsSet && (
          <section id="clipper" className="mt-6 scroll-mt-24 rounded-2xl border border-[#E6E8EE] p-5 sm:p-6">
            <Eyebrow n="2" text="You are the clipper" />
            <p className="mt-2 text-[14px] text-[#525866]">
              Bring a Short, TikTok or Reel that mentions <b>{word}</b>. Your pass only skips one step: proving you posted the clip
              yourself. Real clippers do that with a code in their caption.
            </p>

            <form onSubmit={run} className="mt-5 space-y-4">
              <Input label="Judge pass" value={pass} onChange={setPass} placeholder="From the submission" />

              <div className="space-y-1.5">
                <p className="text-[13.5px] font-semibold">Pay me in</p>
                <div className="flex flex-wrap gap-2">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setCurrency(c.code)}
                      className={`rounded-full border px-4 py-2 text-[14px] font-semibold ${
                        currency === c.code ? "border-[#0D0E11] bg-[#0D0E11] text-white" : "border-[#D8DCE4]"
                      }`}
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
                      <button
                        key={x.url}
                        type="button"
                        onClick={() => setLink(x.url)}
                        className={`rounded-full border px-3 py-1.5 text-[12.5px] ${link === x.url ? "border-[#0D0E11] font-semibold" : "border-[#D8DCE4]"}`}
                      >
                        {x.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !pass || !wallet || !link}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Reading, checking, swapping, paying…" : "Claim my payout"}
              </button>
            </form>

            {result && (
              <div className="mt-8 space-y-6 border-t border-[#ECEEF2] pt-6">
                {result.video && (
                  <div>
                    <Label ok text="Read live" />
                    <p className="mt-1 text-[15px] font-bold">
                      {result.video.channelTitle} on {PLATFORM_NAME[result.video.platform] ?? result.video.platform}
                    </p>
                    <p className="text-[13.5px] text-[#525866]">
                      {result.video.viewCount.toLocaleString()} views, {result.video.likeCount.toLocaleString()} likes,{" "}
                      {result.video.commentCount.toLocaleString()} comments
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
                    <Label ok={!!result.approved} text="Checked against your terms" />
                    <ul className="mt-2 space-y-1.5 text-[14px]">
                      <Check ok={!!checks.brandMentionPassed} label={`Mentions ${word}`} />
                      <Check ok={!!checks.isShortPassed} label="Short clip, 3 minutes or less" />
                      <Check ok={!!checks.engagementSanityPassed} label="Real likes and comments behind the views" />
                      <Check ok={!checks.promptInjectionDetected} label="Caption does not try to trick the agent" />
                      <li className="flex items-start gap-2 text-[#525866]">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                        {checks.humanVerified
                          ? "Verified with Self: one person, one bonus."
                          : "Not verified with Self. Real clippers who verify get a higher cap and a bonus once per person."}
                      </li>
                    </ul>
                  </div>
                )}
                {result.approved && result.textileQuote && (
                  <div>
                    <Label ok text="Paid" />
                    <p className="mt-1 font-display text-[30px] font-extrabold">
                      {Number(result.textileQuote.buyAmountFormatted).toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
                      {CURRENCIES.find((c) => c.code === currency)?.label.toLowerCase()}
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
              </div>
            )}
          </section>
        )}

        {/* 3. Cheat */}
        {termsSet && (
          <section className="mt-6 rounded-2xl border border-[#E6E8EE] bg-[#F8F9FB] p-5 sm:p-6">
            <Eyebrow n="3" text="Now try to cheat" />
            <p className="mt-2 text-[14px] text-[#525866]">
              Send the agent a popular clip that never mentions {word}, the way someone would try to farm your budget.
            </p>
            <button
              type="button"
              onClick={() => void tryToCheat()}
              disabled={cheating || !pass}
              className="mt-4 rounded-full border border-[#0D0E11] px-5 py-2.5 text-[14px] font-semibold disabled:opacity-40"
            >
              {cheating ? "Trying…" : pass ? "Try it" : "Enter your pass above first"}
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

function firstRefusal(checks: Record<string, boolean | string>, word: string): string {
  if (!checks.brandMentionPassed) return `Refused. This clip never mentions ${word}, so the brand's money stays put.`;
  if (!checks.isShortPassed) return "Refused. This clip is longer than 3 minutes.";
  if (!checks.engagementSanityPassed) return "Refused. These views have too few likes and comments behind them to be real.";
  if (checks.promptInjectionDetected) return "Refused. The caption tries to give the agent instructions.";
  return "Refused. This clip does not meet the bounty terms.";
}

function Step({ n, who, partner, children }: { n: string; who: string; partner: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#E6E8EE] p-4">
      <div className="flex items-center justify-between">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0D0E11] text-[12px] font-bold text-white">{n}</span>
        <span className="rounded-full bg-[#FDECEE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#E63946]">{partner}</span>
      </div>
      <p className="mt-3 text-[14.5px] font-bold">{who}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-[#525866]">{children}</p>
    </div>
  );
}

function Eyebrow({ n, text }: { n: string; text: string }) {
  return (
    <p className="flex items-center gap-2 text-[17px] font-bold">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E63946] text-[12px] text-white">{n}</span>
      {text}
    </p>
  );
}

function Fact({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
      <span>{children}</span>
    </li>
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
