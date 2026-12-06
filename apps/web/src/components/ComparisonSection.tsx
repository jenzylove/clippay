"use client";

import { useEffect, useState } from "react";
import { apiFetch, type Submission } from "@/lib/api";

interface Row {
  label: string;
  cells: Array<{ text: string; source?: string }>;
}

const RIVALS = ["Whop Content Rewards", "Vyro", "ClipAffiliates"];

const ROWS: Row[] = [
  {
    label: "Fee taken from your earnings",
    cells: [
      { text: "7% to 10%", source: "https://contentrewards.com/faq" },
      { text: "Not published", source: "https://findclout.com/blog/vyro-pricing" },
      { text: "9%", source: "https://www.clipaffiliates.com/blog/whop-vs-vyro" },
    ],
  },
  {
    label: "When the money reaches you",
    cells: [
      { text: "About 10 day rounds, then up to 5 business days to a bank, $10 minimum", source: "https://www.clipspeed.ai/blog/whop-content-rewards-clipping-guide.html" },
      { text: "7 to 10 days after the campaign ends", source: "https://www.opus.pro/blog/vyro-vs-whop" },
      { text: "After a 72 hour review", source: "https://www.clipaffiliates.com/blog/whop-vs-vyro" },
    ],
  },
  {
    label: "Paid in",
    cells: [{ text: "US dollars" }, { text: "US dollars, Stripe or PayPal" }, { text: "Crypto" }],
  },
  {
    label: "Who holds the brand's budget",
    cells: [{ text: "The platform" }, { text: "The platform" }, { text: "The platform" }],
  },
];

export function ComparisonSection() {
  const [paid, setPaid] = useState<Submission[]>([]);

  useEffect(() => {
    apiFetch<{ submissions: Submission[] }>("/api/submissions?all=1")
      .then((r) => setPaid(r.submissions.filter((s) => s.status === "paid")))
      .catch(() => undefined);
  }, []);

  const timed = paid.map((s) => s.settledInMs).filter((n): n is number => typeof n === "number").sort((a, b) => a - b);
  const median = timed.length ? timed[Math.floor(timed.length / 2)] : null;

  const ours = [
    { text: "No platform fee. Textile's 0.02% FX fee is inside the rate." },
    {
      text:
        median !== null
          ? `${Math.round(median / 1000)} seconds from claim to wallet (median of ${timed.length} mainnet payout${timed.length === 1 ? "" : "s"} so far)`
          : "Measured on every payout and shown here once the first ones land",
    },
    { text: "Your own currency: naira, rupiah, reais or pesos" },
    { text: "The brand's own wallet. The agent only holds a capped key it can lose in one transaction." },
  ];

  return (
    <section className="border-b border-[#DFE2F7] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10">
        <h2 className="font-display text-[32px] font-black leading-[1.1] tracking-[-0.015em] text-[#0D0F2E] sm:text-[40px]">
          How ClipPay compares
        </h2>
        <p className="mt-3 max-w-2xl text-[16px] text-[#4A4F78]">
          Their numbers come from the linked pages. Ours are measured on real payouts and shown live, so this table can only get
          more honest.
        </p>
        {/* Phone: one topic at a time, ClipPay first */}
        <div className="mt-8 divide-y divide-[#DFE2F7] border-y border-[#DFE2F7] md:hidden">
          {[...ROWS.map((row, i) => ({ label: row.label, ours: ours[i]?.text, cells: row.cells })),
            { label: "Stopping clipping farms", ours: "One bonus per real person, checked with Self. Bought views refused. Every refusal is explained.", cells: RIVALS.map(() => ({ text: "Manual review", source: undefined as string | undefined })) },
          ].map((row) => (
            <div key={row.label} className="py-5">
              <p className="font-mono text-[11.5px] uppercase tracking-[0.1em] text-[#6A6F98]">{row.label}</p>
              <p className="mt-2 text-[15.5px] font-semibold text-[#1C34FF]">ClipPay: {row.ours}</p>
              <ul className="mt-2 space-y-1 text-[13.5px] text-[#4A4F78]">
                {row.cells.map((cell, j) => (
                  <li key={j}>
                    <span className="font-semibold text-[#0D0F2E]">{RIVALS[j]}:</span> {cell.text}
                    {cell.source && (
                      <a href={cell.source} target="_blank" rel="noreferrer" className="ml-1 text-[12px] underline">
                        source
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#DFE2F7] text-[12.5px] text-[#6A6F98]">
                <th className="py-3 pr-4 font-semibold" />
                <th className="py-3 pr-4 font-semibold text-[#1C34FF]">ClipPay</th>
                {RIVALS.map((r) => (
                  <th key={r} className="py-3 pr-4 font-semibold">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE2F7]">
              {ROWS.map((row, i) => (
                <tr key={row.label} className="align-top">
                  <td className="py-4 pr-4 font-semibold text-[#0D0F2E]">{row.label}</td>
                  <td className="py-4 pr-4 font-semibold text-[#1C34FF]">{ours[i]?.text}</td>
                  {row.cells.map((cell, j) => (
                    <td key={j} className="py-4 pr-4 text-[#4A4F78]">
                      {cell.text}
                      {cell.source && (
                        <a href={cell.source} target="_blank" rel="noreferrer" className="ml-1 text-[12px] text-[#6A6F98] underline">
                          source
                        </a>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="align-top">
                <td className="py-4 pr-4 font-semibold text-[#0D0F2E]">Stopping clipping farms</td>
                <td className="py-4 pr-4 font-semibold text-[#1C34FF]">
                  One bonus per real person, checked with Self. Bought views refused. Every refusal is explained.
                </td>
                <td className="py-4 pr-4 text-[#4A4F78]">Manual review</td>
                <td className="py-4 pr-4 text-[#4A4F78]">Manual review</td>
                <td className="py-4 pr-4 text-[#4A4F78]">Manual review</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
