import Link from "next/link";
import { ExternalLink } from "lucide-react";

interface Props {
  builderCode?: string;
}

export function SiteFooter({ builderCode }: Props) {
  return (
    <footer className="border-t border-[#ECEEF2] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-12 sm:px-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#0D0E11]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E63946]" />
              </span>
              <span className="font-display text-base font-bold tracking-[-0.03em] text-[#0D0E11]">
                ClipPay
              </span>
            </div>
            <p className="max-w-md text-[13.5px] text-[#5C6270]">
              Instant YouTube Shorts payouts in local currency on Celo Mainnet. Built for Celo Devs
              × Loops House.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[13.5px] font-medium text-[#5C6270]">
            <Link href="/studio" className="transition hover:text-[#0D0E11]">
              Live studio
            </Link>
            <Link href="/proof" className="transition hover:text-[#0D0E11]">
              On-chain proof
            </Link>
            <a
              href="https://github.com/jenzylove/clippay"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-[#0D0E11]"
            >
              GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://celoscan.io/address/0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-[#0D0E11]"
            >
              Altana Vault <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-[#F1F3F6] pt-6 font-mono text-[12px] text-[#7A8191] sm:flex-row">
          <span>Celo Mainnet (42220) · Textile FX · Self Agent ID · Altana</span>
          <span>ERC-8021 {builderCode || "celo_7acee0d9c819"}</span>
        </div>
      </div>
    </footer>
  );
}
