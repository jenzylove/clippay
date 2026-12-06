"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Props {
  rightSlot?: React.ReactNode;
}

export function TopNav({ rightSlot }: Props) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-[#ECEEF2] bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-6 sm:px-10">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="relative flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#0D0E11] transition-transform duration-200 group-hover:scale-105">
            <span className="h-2 w-2 rounded-full bg-[#E63946] shadow-[0_0_8px_rgba(230,57,70,0.8)]" />
          </span>
          <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#0D0E11]">
            ClipPay
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-[14px] font-medium text-[#5C6270] md:flex">
          <Link href="/#calculator" className="transition hover:text-[#0D0E11]">
            Earnings
          </Link>
          <Link href="/#how-it-works" className="transition hover:text-[#0D0E11]">
            How it works
          </Link>
          <Link
            href="/studio"
            className={`transition hover:text-[#0D0E11] ${
              pathname === "/studio" ? "font-semibold text-[#0D0E11]" : ""
            }`}
          >
            Bounties &amp; studio
          </Link>
          <Link
            href="/proof"
            className={`transition hover:text-[#0D0E11] ${
              pathname === "/proof" ? "font-semibold text-[#0D0E11]" : ""
            }`}
          >
            Proof
          </Link>
          <Link
            href="/judge"
            className={`transition hover:text-[#0D0E11] ${
              pathname === "/judge" ? "font-semibold text-[#0D0E11]" : ""
            }`}
          >
            For judges
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {rightSlot}
          <Link
            href="/studio?tab=launch"
            className="hidden rounded-full border border-[#D8DCE4] px-4 py-2 text-[13.5px] font-semibold text-[#0D0E11] transition hover:border-[#0D0E11] sm:inline-block"
          >
            Post a bounty
          </Link>
          <Link
            href="/studio"
            className="rounded-full bg-[#0D0E11] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#E63946]"
          >
            Start clipping
          </Link>
        </div>
      </div>
    </header>
  );
}
