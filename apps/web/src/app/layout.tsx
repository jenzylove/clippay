import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipPay — Autonomous YouTube Shorts Clipping & Instant Local-Currency Payouts on Celo",
  description:
    "Verify YouTube Shorts ownership and live views with Self Agent ID + x402, enforce on-chain Altana spend caps, and settle creators instantly in cNGN, IDRX, wBRL, wARS, wMXN, and wCOP via Textile FX on Celo Mainnet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#05070A] font-sans text-zinc-100 antialiased selection:bg-[#FCFF52]/30 selection:text-[#FCFF52]">
        {children}
      </body>
    </html>
  );
}
