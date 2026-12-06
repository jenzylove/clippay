import { NextResponse } from "next/server";
import { CELO_MAINNET_CHAIN_ID, PROTOCOL_CONTRACTS, getBuilderCode } from "@clippay/core";

export const runtime = "nodejs";

export function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://clippay-jet.vercel.app";

  return NextResponse.json(
    {
      schema: "erc-8004-agent-discovery-v1",
      name: "ClipPay",
      description:
        "Clipping bounties for Shorts, TikTok, Reels and X: the agent reads real views and pays Self verified clippers in their own currency on Celo.",
      homepage: baseUrl,
      chainId: CELO_MAINNET_CHAIN_ID,
      network: "celo-mainnet",
      builderCode: getBuilderCode(),
      identities: {
        registry: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
        reputationRegistry: PROTOCOL_CONTRACTS.ERC8004_REPUTATION_REGISTRY,
        agentId: "10263",
        agentWallet: "0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da",
        selfAgentId: "266",
      },
      payments: {
        protocol: "x402",
        role: "buyer: the agent pays per read on buy for TikTok, Instagram and X view data, with a 1 cent ceiling per read",
        settlementEngine: "Textile FX v2 RFQ (USD₮ -> cNGN, IDRX, wBRL, wARS, wMXN, wCOP)",
        vaultGuardrails: "Altana KeyStore non-custodial session keys with per-tx & daily caps",
      },
      endpoints: {
        health: `${baseUrl}/api/health`,
        corridors: `${baseUrl}/api/corridors`,
        campaigns: `${baseUrl}/api/campaigns`,
        verifyClip: `${baseUrl}/api/verify-clip`,
        claimPayout: `${baseUrl}/api/claim`,
        proofs: `${baseUrl}/api/proofs`,
      },
      capabilities: [
        "youtube-shorts-view-verification",
        "self-agent-id-sybil-resistance",
        "x402-micropayment-gating",
        "textile-fx-local-currency-settlement",
        "altana-session-key-spend-caps",
        "self-verified-one-person-daily-limit",
      ],
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
