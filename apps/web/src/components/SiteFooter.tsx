import Link from "next/link";
import { ExternalLink } from "lucide-react";

interface Props {
  builderCode?: string;
}

export function SiteFooter({ builderCode }: Props) {
  return (
    <footer className="relative overflow-hidden border-t border-[#ECEEF2] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 pb-10 pt-14 sm:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#0D0E11]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E63946]" />
              </span>
              <span className="font-display text-base font-bold tracking-[-0.03em] text-[#0D0E11]">
                ClipPay
              </span>
            </div>
            <p className="max-w-sm text-[14px] leading-relaxed text-[#5C6270]">
              Autonomous YouTube Shorts clipping &amp; instant local-currency payouts for creators
              and clippers worldwide.
            </p>
          </div>

          <div className="space-y-2.5 md:col-span-3">
            <div className="text-[12px] font-semibold text-[#8A919F]">Product</div>
            <ul className="space-y-2 text-[14px] text-[#374151]">
              <li>
                <Link href="/studio" className="transition hover:text-[#E63946]">
                  Open bounties
                </Link>
              </li>
              <li>
                <Link href="/studio?tab=launch" className="transition hover:text-[#E63946]">
                  Post a bounty
                </Link>
              </li>
              <li>
                <Link href="/#calculator" className="transition hover:text-[#E63946]">
                  Earnings calculator
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 md:col-span-4">
            <div className="text-[12px] font-semibold text-[#8A919F]">Verification</div>
            <ul className="space-y-2 text-[14px] text-[#374151]">
              <li>
                <Link href="/proof" className="transition hover:text-[#E63946]">
                  On-chain proof ledger
                </Link>
              </li>
              <li>
                <a
                  href="/.well-known/agent.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-[#E63946]"
                >
                  Agent discovery card <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/jenzylove/clippay"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-[#E63946]"
                >
                  GitHub repository <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#F1F3F6] pt-6 text-[12.5px] text-[#7A8191] sm:flex-row">
          <span>© 2026 ClipPay · Settled live on Celo Mainnet</span>
          <span className="font-mono text-[11.5px]">
            {builderCode ? `Attribution ${builderCode}` : "Celo Mainnet"}
          </span>
        </div>

        {/* Subtle architectural background wordmark */}
        <div
          aria-hidden="true"
          className="font-display pointer-events-none select-none pt-6 text-center text-[18vw] font-extrabold leading-[0.82] tracking-[-0.06em] text-[#0D0E11]/[0.035] sm:text-[150px]"
        >
          ClipPay
        </div>
      </div>
    </footer>
  );
}
