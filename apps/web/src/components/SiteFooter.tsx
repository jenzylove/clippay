import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoMark } from "@/components/Logo";

interface Props {
  builderCode?: string;
}

const USE = [
  { href: "/studio", label: "Open bounties" },
  { href: "/studio?tab=claim", label: "Claim a payout" },
  { href: "/studio?tab=launch", label: "Post a bounty" },
  { href: "/#calculator", label: "What your views earn" },
];

export function SiteFooter({ builderCode }: Props) {
  return (
    <footer className="border-t border-[#DFE2F7] bg-[#F7F8FF]">
      <div className="mx-auto max-w-[1280px] px-6 py-14 sm:px-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LogoMark size={28} />
              <span className="font-display text-[19px] font-bold text-[#0D0F2E]">ClipPay</span>
            </Link>
            <p className="mt-4 max-w-[340px] text-[15px] leading-relaxed text-[#4A4F78]">
              Every view pays you. Clip for a brand on Shorts, TikTok, Reels or X and get paid in naira, rupiah, real or peso.
            </p>
            <Link
              href="/judge"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#1C34FF] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#0D0F2E]"
            >
              Try it as a judge <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <nav>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[#6A6F98]">Use ClipPay</p>
            <ul className="mt-4 space-y-3 text-[15px] text-[#0D0F2E]">
              {USE.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition hover:text-[#1C34FF]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[#6A6F98]">Check our work</p>
            <ul className="mt-4 space-y-3 text-[15px] text-[#0D0F2E]">
              <li>
                <Link href="/proof" className="transition hover:text-[#1C34FF]">
                  Every payout on Celo
                </Link>
              </li>
              <li>
                <a href="https://github.com/jenzylove/clippay" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition hover:text-[#1C34FF]">
                  Source code <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a href="/.well-known/agent.json" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 transition hover:text-[#1C34FF]">
                  Agent card for other agents <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[#DFE2F7] pt-6 text-[13px] text-[#6A6F98] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 ClipPay. Paid live on Celo.</span>
          <Link href="/proof" className="transition hover:text-[#1C34FF]">
            Every payout carries our Celo builder code{builderCode ? ` ${builderCode}` : ""}
          </Link>
        </div>
      </div>
    </footer>
  );
}
