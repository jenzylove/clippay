import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipPay — Autonomous YouTube Shorts Clipping & Local-Currency Payouts on Celo",
  description:
    "Verify YouTube Shorts ownership and live views with Self Agent ID + x402, enforce on-chain Altana spend caps, and settle creators instantly in cNGN, IDRX, wBRL, wARS, wMXN, and wCOP via Textile FX.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
