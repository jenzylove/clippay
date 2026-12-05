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
        "Autonomous YouTube Shorts clipping marketplace and instant local-currency creator payout agent on Celo Mainnet.",
      homepage: baseUrl,
      chainId: CELO_MAINNET_CHAIN_ID,
      network: "celo-mainnet",
      builderCode: getBuilderCode(),
      identities: {
        registry: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
        reputationRegistry: PROTOCOL_CONTRACTS.ERC8004_REPUTATION_REGISTRY,
        payoutAgentId: process.env.ERC8004_PAYOUT_AGENT_ID || "10261",
        verifierAgentId: process.env.ERC8004_VERIFIER_AGENT_ID || "10262",
        creatorAgentId: process.env.ERC8004_CLIPPER_CANONICAL_ID || "10265",
        selfAgentId: "266",
      },
      payments: {
        protocol: "x402",
        facilitator: "https://api.x402.celo.org",
        verificationFeeUsd: "0.02",
        feeWaiverPolicy:
          "Waived automatically for Tier 2 creators with verified ERC-8004 track record.",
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
        "erc-8004-reputation-attestation",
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
