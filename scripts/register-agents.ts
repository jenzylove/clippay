import "dotenv/config";
import crypto from "node:crypto";
import {
  ClipPayDatabase,
  getBuilderCode,
  PROTOCOL_CONTRACTS,
  registerErc8004Identity,
  type Hex,
} from "../packages/core/src/index.js";

/**
 * Registers both ClipPay autonomous agents on Celo Mainnet's ERC-8004 IdentityRegistry
 * (0x8004A169FB4a3325136EB29fA0ceB6D2e539a432) with ERC-8021 attribution tags.
 *
 * Usage:
 *   npm run register:agents
 */
async function main() {
  const payoutKey = (process.env.BRAND_ADMIN_PRIVATE_KEY ||
    process.env.AGENT_SESSION_PRIVATE_KEY) as Hex | undefined;
  if (!payoutKey) {
    throw new Error(
      "Set BRAND_ADMIN_PRIVATE_KEY (or AGENT_SESSION_PRIVATE_KEY) in .env funded with ~0.05 CELO on Celo Mainnet."
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "https://clippay.celo.app";
  const db = new ClipPayDatabase();

  console.log("=== ClipPay ERC-8004 Mainnet Agent Registration ===");
  console.log("IdentityRegistry:", PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY);
  console.log("ERC-8021 Builder Code:", getBuilderCode());

  const payoutAgent = await registerErc8004Identity({
    privateKey: payoutKey,
    card: {
      type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
      name: "ClipPay Payout Agent",
      description:
        "Autonomous YouTube Shorts clipping payout agent on Celo Mainnet. Operates strictly inside Altana KeyStore caps and settles verified creators in cNGN, IDRX, wBRL, wARS, wMXN, and wCOP via Textile FX.",
      services: [
        { name: "clippay-claim-api", endpoint: `${baseUrl}/api/claim`, version: "1.0.0" },
        { name: "clippay-corridors", endpoint: `${baseUrl}/api/corridors`, version: "1.0.0" },
      ],
      supportedTrust: ["reputation", "self-agent-id", "altana-keystore"],
      active: true,
    },
  });

  db.recordProof({
    id: `prf_${crypto.randomUUID().slice(0, 8)}`,
    category: "erc8004_register",
    label: `ERC-8004 Payout Agent #${payoutAgent.agentId.toString()} registered on Celo Mainnet`,
    txHash: payoutAgent.txHash,
    celoscanUrl: payoutAgent.celoscanUrl,
    erc8021Verified: payoutAgent.erc8021Verified,
    detailsJson: JSON.stringify({
      role: "payout_agent",
      agentId: payoutAgent.agentId.toString(),
      owner: payoutAgent.ownerAddress,
    }),
  });

  const verifierAgent = await registerErc8004Identity({
    privateKey: payoutKey,
    card: {
      type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
      name: "ClipPay Verification Service Agent",
      description:
        "Self Agent ID (18+, OFAC, Sybil=1) and x402-gated YouTube Shorts verification service on Celo Mainnet.",
      services: [
        { name: "x402-verify-clip", endpoint: `${baseUrl}/api/verify-clip`, version: "1.0.0" },
      ],
      supportedTrust: ["self-agent-id", "x402", "reputation"],
      active: true,
    },
  });

  db.recordProof({
    id: `prf_${crypto.randomUUID().slice(0, 8)}`,
    category: "erc8004_register",
    label: `ERC-8004 Verifier Agent #${verifierAgent.agentId.toString()} registered on Celo Mainnet`,
    txHash: verifierAgent.txHash,
    celoscanUrl: verifierAgent.celoscanUrl,
    erc8021Verified: verifierAgent.erc8021Verified,
    detailsJson: JSON.stringify({
      role: "verifier_agent",
      agentId: verifierAgent.agentId.toString(),
      owner: verifierAgent.ownerAddress,
    }),
  });

  db.close();

  console.log("\nSUCCESS! Add these to your .env:\n");
  console.log(`ERC8004_PAYOUT_AGENT_ID=${payoutAgent.agentId.toString()}`);
  console.log(`ERC8004_VERIFIER_AGENT_ID=${verifierAgent.agentId.toString()}`);
  console.log("\nCeloscan Proofs:");
  console.log(`  Payout Agent:   ${payoutAgent.celoscanUrl} (ERC-8021: ${payoutAgent.erc8021Verified})`);
  console.log(`  Verifier Agent: ${verifierAgent.celoscanUrl} (ERC-8021: ${verifierAgent.erc8021Verified})`);
  console.log("\nNext step — register your human-verified Clipper Self Agent ID:");
  console.log("  npx self-agent register open --network mainnet --session .self/session.json");
  console.log("  npx self-agent register wait --session .self/session.json");
  console.log("  npx self-agent register export --session .self/session.json --unsafe --print-previous --print-private-key");
}

main().catch((err) => {
  console.error("Registration failed:", err);
  process.exit(1);
});
