import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { LogoMark } from "@/components/Logo";

interface Props {
  builderCode?: string;
}

export function SiteFooter({ builderCode }: Props) {
  return (
    <footer className="relative overflow-hidden border-t border-[#DFE2F7] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 pb-10 pt-14 sm:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <LogoMark size={28} />
              <span className="font-display text-base font-black tracking-[-0.015em] text-[#0D0F2E]">
                ClipPay
              </span>
            </div>
            <p className="max-w-sm text-[14px] leading-relaxed text-[#4A4F78]">
              Clipping bounties for Shorts, TikTok and Reels, paid to clippers
              worldwide in their own currency on Celo.
            </p>
          </div>

          <div className="space-y-2.5 md:col-span-3">
            <div className="text-[12px] font-semibold text-[#6A6F98]">Product</div>
            <ul className="space-y-2 text-[14px] text-[#2C3160]">
              <li>
                <Link href="/studio" className="transition hover:text-[#1C34FF]">
                  Open bounties
                </Link>
              </li>
              <li>
                <Link href="/studio?tab=launch" className="transition hover:text-[#1C34FF]">
                  Post a bounty
                </Link>
              </li>
              <li>
                <Link href="/judge" className="transition hover:text-[#1C34FF]">
                  For judges
                </Link>
              </li>
              <li>
                <Link href="/#calculator" className="transition hover:text-[#1C34FF]">
                  Earnings calculator
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 md:col-span-4">
            <div className="text-[12px] font-semibold text-[#6A6F98]">Verification</div>
            <ul className="space-y-2 text-[14px] text-[#2C3160]">
              <li>
                <Link href="/proof" className="transition hover:text-[#1C34FF]">
                  Every payout on chain
                </Link>
              </li>
              <li>
                <a
                  href="/.well-known/agent.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-[#1C34FF]"
                >
                  Agent discovery card <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/jenzylove/clippay"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-[#1C34FF]"
                >
                  GitHub repository <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#DFE2F7] pt-6 text-[12.5px] text-[#6A6F98] sm:flex-row">
          <span>© 2026 ClipPay. Paid live on Celo mainnet</span>
          <span className="font-mono text-[11.5px]">
            {builderCode ? `Attribution ${builderCode}` : "Celo Mainnet"}
          </span>
        </div>

        {/* Subtle architectural background wordmark */}
        <div
          aria-hidden="true"
          className="font-display pointer-events-none select-none pt-6 text-center text-[18vw] font-black leading-[0.82] tracking-[-0.015em] text-[#1C34FF]/[0.07] sm:text-[170px]"
        >
          ClipPay
        </div>
      </div>
    </footer>
  );
}
