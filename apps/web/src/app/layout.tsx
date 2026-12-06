import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipPay: every view pays you",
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
          href="https://fonts.googleapis.com/css2?family=Red+Hat+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&f[]=switzer@400,500,600,700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Chivo+Mono:wght@500;600&family=Chivo:wght@600;800&text=%E2%82%A6"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-[#0D0F2E] antialiased selection:bg-[#FFB8D9] selection:text-[#0D0F2E]">
        {children}
      </body>
    </html>
  );
}
