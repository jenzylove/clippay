import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipPay — Cut a Short. Get paid today.",
  description:
    "Paste your YouTube Short link. ClipPay verifies real human views on Celo Mainnet and settles straight to Naira (cNGN), Rupiah (IDRX), or Reais (wBRL) in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-[#0D0E11] antialiased selection:bg-[#E63946]/15 selection:text-[#0D0E11]">
        {children}
      </body>
    </html>
  );
}
