import "dotenv/config";
import crypto from "node:crypto";
import {
  auditTxAttribution,
  ClipPayDatabase,
  getBuilderCode,
  setupAltanaCampaignSession,
  type Hex,
} from "../packages/core/src/index.js";

/**
 * Provisions a non-custodial Altana Smart Wallet on Celo Mainnet (42220) and grants
 * a tightly scoped KeyStore session key for the ClipPay Payout Agent:
 *  - Rolling daily USD₮ spend cap + USDC x402 cap + native CELO relay headroom
 *  - Contract allowlist restricted to Textile FX LimitOrderReactor, Permit2, and supported tokens
 *  - Pre-approved x402 Permit2 & EIP-3009 checkers in the same intent
 *
 * Usage:
 *   npm run setup:altana
 */
async function main() {
  const adminKey = process.env.BRAND_ADMIN_PRIVATE_KEY?.trim() as Hex | undefined;
  const agentKey = process.env.AGENT_SESSION_PRIVATE_KEY?.trim() as Hex | undefined;

  if (!adminKey || !agentKey) {
    throw new Error(
      "Set BRAND_ADMIN_PRIVATE_KEY and AGENT_SESSION_PRIVATE_KEY in .env before running setup:altana."
    );
  }

  const dailyCapUsdt = Number(process.env.ALTANA_DAILY_CAP_USDT || "15");
  const maxPerClipUsdt = Number(process.env.ALTANA_MAX_PER_CLIP_USDT || "5");
  const expiryDays = Number(process.env.ALTANA_SESSION_EXPIRY_DAYS || "7");

  console.log("=== ClipPay Altana Smart Agentic Wallet Setup (Celo Mainnet 42220) ===");
  console.log(`Daily Spend Cap: $${dailyCapUsdt} USD₮ | Max/Clip: $${maxPerClipUsdt} | Expiry: ${expiryDays}d`);
  console.log(`ERC-8021 Attribution Code: ${getBuilderCode()}`);

  const setup = await setupAltanaCampaignSession({
    adminPrivateKey: adminKey,
    agentSessionPrivateKey: agentKey,
    dailyCapUsdt,
    maxPerClipUsdt,
    expiryDays,
  });

  const erc8021Verified = setup.txHash
    ? (await auditTxAttribution(setup.txHash)).verified
    : false;

  const db = new ClipPayDatabase();
  db.recordProof({
    id: `prf_${crypto.randomUUID().slice(0, 8)}`,
    category: "altana_session_grant",
    label: `Altana KeyStore session granted (cap $${dailyCapUsdt} USD₮/day, ${expiryDays}d expiry)`,
    txHash: setup.txHash ?? null,
    celoscanUrl: setup.celoscanUrl,
    erc8021Verified,
    detailsJson: JSON.stringify({
      walletAddress: setup.walletAddress,
      keyHash: setup.grantResult.keyHash,
      keyId: setup.grantResult.keyId,
      expiry: setup.session.expiry,
    }),
  });
  db.close();

  console.log("\nSUCCESS! Add these lines to your .env:\n");
  console.log(`ALTANA_WALLET_ADDRESS=${setup.walletAddress}`);
  console.log(`ALTANA_SESSION_JSON='${JSON.stringify(setup.serializedSession)}'`);
  if (setup.celoscanUrl) {
    console.log(`\nGrant Tx: ${setup.celoscanUrl} (ERC-8021: ${erc8021Verified})`);
  }
  console.log(`\nFund ${setup.walletAddress} with Celo Mainnet USD₮ + USDC to run live payouts.`);
}

main().catch((err) => {
  console.error("Altana setup failed:", err);
  process.exit(1);
});
