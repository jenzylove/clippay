"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/Logo";

interface Props {
  rightSlot?: React.ReactNode;
  /** "cobalt" sits on the blue hero; "light" is the white app pages. */
  tone?: "cobalt" | "light";
}

export function TopNav({ rightSlot, tone = "light" }: Props) {
  const pathname = usePathname();
  const onBlue = tone === "cobalt";

  const linkBase = onBlue ? "text-white/70 hover:text-white" : "text-[#4A4F78] hover:text-[#0D0F2E]";
  const linkOn = onBlue ? "text-white" : "text-[#0D0F2E]";

  const link = (href: string, label: string) => (
    <Link
      href={href}
      className={`transition ${linkBase} ${pathname === href ? `${linkOn} font-extrabold` : ""}`}
    >
      {label}
    </Link>
  );

  return (
    <header
      className={`sticky top-0 z-50 ${
        onBlue ? "bg-[#1C34FF]" : "border-b border-[#DFE2F7] bg-white/90 backdrop-blur-xl"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1296px] items-center justify-between gap-4 px-5 sm:px-10">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="transition-transform duration-200 group-hover:scale-105">
            <LogoMark size={34} tone={onBlue ? "light" : "dark"} />
          </span>
          <span
            className={`font-display text-[27px] font-black leading-none tracking-[-0.01em] ${
              onBlue ? "text-white" : "text-[#0D0F2E]"
            }`}
          >
            ClipPay
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-[17px] font-bold md:flex">
          {link("/#calculator", "Earnings")}
          {link("/#how-it-works", "How it works")}
          {link("/studio", "Bounties and studio")}
          {link("/proof", "Proof")}
        </nav>

        <div className="flex items-center gap-4 sm:gap-5">
          {rightSlot}
          <Link
            href="/judge"
            className={`text-[17px] font-extrabold underline decoration-2 underline-offset-[6px] transition ${
              onBlue
                ? "text-white decoration-white/35 hover:decoration-white"
                : "text-[#0D0F2E] decoration-[#C9CDF0] hover:decoration-[#1C34FF]"
            }`}
          >
            For judges
          </Link>
          <Link
            href="/studio"
            className={`hidden rounded-full px-5 pb-2.5 pt-2 text-[17px] font-black transition sm:inline-block ${
              onBlue ? "bg-white text-[#1C34FF] hover:bg-[#FFB8D9]" : "bg-[#1C34FF] text-white hover:bg-[#1428D6]"
            }`}
          >
            Start clipping
          </Link>
        </div>
      </div>
    </header>
  );
}
