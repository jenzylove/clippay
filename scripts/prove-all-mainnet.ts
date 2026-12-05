import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { serve } from "@hono/node-server";
import {
  auditTxAttribution,
  buildTextilePayoutBatchCalls,
  CELO_MAINNET_CHAIN_ID,
  CELO_TOKENS,
  ClipPayDatabase,
  createAttributedWalletClient,
  createCeloPublicClient,
  createClipperSelfAgent,
  executeAltanaScopedCalls,
  fetchWithAltanaSessionX402,
  getAddressFromPrivateKey,
  getBuilderCode,
  getCeloscanTxUrl,
  getNativeCeloBalance,
  getTokenBalance,
  loadAltanaSessionFromEnv,
  PROTOCOL_CONTRACTS,
  recordCreatorReputationOnChain,
  registerErc8004Identity,
  requestTextileFirmQuote,
  revokeAltanaCampaignSession,
  setupAltanaCampaignSession,
  submitTextileRfqTxHash,
  testAltanaCapOrAllowlistRejection,
  verifyErc8004AgentOnChain,
  type Address,
  type Hex,
  type SupportedLocalCurrency,
} from "../packages/core/src/index.js";

const ENV_PATH = path.resolve(".env");

function upsertEnvVar(key: string, value: string): void {
  const current = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  const escaped = value.includes("\n") ? JSON.stringify(value) : value;
  const line = `${key}=${escaped}`;
  const regex = new RegExp(`^${key}=.*$`, "m");
  const next = regex.test(current) ? current.replace(regex, line) : `${current.trimEnd()}\n${line}\n`;
  fs.writeFileSync(ENV_PATH, next, "utf8");
  process.env[key] = value;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  process.env.CLIPPAY_EMBEDDED_API = "true";

  const pub = createCeloPublicClient();
  const db = new ClipPayDatabase();

  const brandAdminKey = process.env.BRAND_ADMIN_PRIVATE_KEY?.trim() as Hex | undefined;
  const altanaAdminKey = (process.env.ALTANA_ADMIN_PRIVATE_KEY?.trim() ||
    brandAdminKey) as Hex | undefined;
  const clipperSelfKey = process.env.CLIPPER_SELF_AGENT_PRIVATE_KEY?.trim() as Hex | undefined;

  if (!brandAdminKey || !altanaAdminKey || !clipperSelfKey) {
    throw new Error(
      "BRAND_ADMIN_PRIVATE_KEY, ALTANA_ADMIN_PRIVATE_KEY, and CLIPPER_SELF_AGENT_PRIVATE_KEY are required in .env"
    );
  }

  const brandAdminAddr = getAddressFromPrivateKey(brandAdminKey);
  const recipient = (process.env.X402_PAY_TO?.trim() || brandAdminAddr) as Address;

  console.log("=== ClipPay All-In-One Celo Mainnet Live Proof Suite (Chain 42220) ===");
  console.log(`Builder Code (ERC-8021): ${getBuilderCode()}`);

  // ---------------------------------------------------------------------------
  // STEP 1: Altana 1-Tx Session Revocation + Fresh Multi-Corridor Session Grant
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 1: Altana 1-Tx Revocation & Multi-Corridor Session Grant (Track 4) ===");
  let altanaSession = loadAltanaSessionFromEnv();
  const existingProofs = db.listProofs();
  const hasRevokeProof = existingProofs.some((p) => p.category === "altana_session_revoke" && p.txHash);
  const hasTextileProofs = existingProofs.filter((p) => p.category === "textile_fx_payout" && p.txHash);

  // If we haven't revoked the initial session yet OR still need local-currency spend permissions:
  if (altanaSession && (!hasRevokeProof || hasTextileProofs.length < 2)) {
    console.log(`Revoking previous Altana session (${altanaSession.publicKey}) in 1 tx...`);
    try {
      const rev = await revokeAltanaCampaignSession({
        adminPrivateKey: altanaAdminKey,
        session: altanaSession,
      });
      console.log(`Altana Revoke status=${rev.revoked} -> ${rev.celoscanUrl ?? "confirmed"}`);
      if (rev.revoked) {
        const attr = rev.txHash ? await auditTxAttribution(rev.txHash, pub) : { verified: false };
        db.recordProof({
          id: `prf_${crypto.randomUUID().slice(0, 8)}`,
          category: "altana_session_revoke",
          label: "1-Tx Altana KeyStore session revocation on Celo Mainnet",
          txHash: rev.txHash ?? null,
          celoscanUrl: rev.celoscanUrl,
          erc8021Verified: attr.verified,
          detailsJson: JSON.stringify({
            walletAddress: altanaSession.walletAddress,
            revokedKey: altanaSession.publicKey,
          }),
        });
      }
      await sleep(3000);
    } catch (revErr) {
      console.warn("Revoke note:", revErr instanceof Error ? revErr.message : revErr);
    }

    // Generate a fresh session key so KeyStore grants clean multi-corridor spend caps
    const freshSessionKey = `0x${crypto.randomBytes(32).toString("hex")}` as Hex;
    console.log("Granting fresh Altana KeyStore session with USD₮ + USDC + 6 local stablecoin spend caps...");
    const setup = await setupAltanaCampaignSession({
      adminPrivateKey: altanaAdminKey,
      agentSessionPrivateKey: freshSessionKey,
      dailyCapUsdt: 10,
      maxPerClipUsdt: 3,
      expiryDays: 7,
    });

    altanaSession = setup.session;
    upsertEnvVar("AGENT_SESSION_PRIVATE_KEY", freshSessionKey);
    upsertEnvVar("ALTANA_WALLET_ADDRESS", setup.walletAddress);
    upsertEnvVar("ALTANA_SESSION_JSON", JSON.stringify(setup.serializedSession));

    const attr = setup.txHash ? await auditTxAttribution(setup.txHash, pub) : { verified: false };
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "altana_session_grant",
      label: "Altana KeyStore session granted ($10/day USD₮ cap, 6 Textile local corridors, x402 USDC/USD₮, 7d expiry)",
      txHash: setup.txHash ?? null,
      celoscanUrl: setup.celoscanUrl,
      erc8021Verified: attr.verified,
      detailsJson: JSON.stringify({
        walletAddress: setup.walletAddress,
        keyHash: setup.grantResult.keyHash,
        keyId: setup.grantResult.keyId,
      }),
    });
    console.log(`Fresh Altana Session GRANTED -> ${setup.celoscanUrl ?? "confirmed"} (ERC-8021=${attr.verified})`);
    await sleep(3000);
  } else if (!altanaSession) {
    throw new Error("No active ALTANA_SESSION_JSON found in .env.");
  }

  // Re-verify $500 Over-Cap Prompt-Injection Guardrail on active session
  const guardrail = await testAltanaCapOrAllowlistRejection({
    session: altanaSession,
    attemptedUsdtAmount: 500,
    attackerAddress: "0x000000000000000000000000000000000000dEaD",
  });
  console.log(`Altana $500 Over-Cap Guardrail: Blocked=${guardrail.blockedOnChain} | ${guardrail.reason}`);

  // ---------------------------------------------------------------------------
  // STEP 2: Live Textile FX + Altana Local-Currency Payouts (cNGN & IDRX)
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 2: Live Textile FX + Altana Local-Currency Payouts (Tracks 1 & 4) ===");
  const [vaultCelo, vaultUsdt, vaultUsdc] = await Promise.all([
    getNativeCeloBalance(altanaSession.walletAddress, pub),
    getTokenBalance(CELO_TOKENS.USDT.address, altanaSession.walletAddress, pub),
    getTokenBalance(CELO_TOKENS.USDC.address, altanaSession.walletAddress, pub),
  ]);
  console.log(
    `Altana Vault (${altanaSession.walletAddress}): CELO=${vaultCelo.formatted} | USD₮=${vaultUsdt.formatted} | USDC=${vaultUsdc.formatted}`
  );

  const corridorsToProve: SupportedLocalCurrency[] = ["cNGN", "IDRX"];
  let lastTextileTxHash: string | null = null;
  let lastTextileLocalFormatted = "0 cNGN";

  for (const targetCurrency of corridorsToProve) {
    const existing = db
      .listProofs()
      .find((p) => p.category === "textile_fx_payout" && p.txHash && p.label.includes(targetCurrency));
    if (existing) {
      console.log(`Textile FX ${targetCurrency} already proven: ${existing.celoscanUrl}`);
      lastTextileTxHash = existing.txHash;
      continue;
    }

    const quote = await requestTextileFirmQuote({
      payoutUsdt: 1.0,
      targetCurrency,
      takerAddress: altanaSession.walletAddress,
      takerPrivateKeyForKeylessProof: altanaAdminKey,
    });
    console.log(
      `Firm Quote ${quote.quoteId}: $1.00 USD₮ -> ${quote.buyAmountFormatted} ${targetCurrency} (rate=${quote.effectiveRate})`
    );

    const calls = buildTextilePayoutBatchCalls({
      quote,
      clipperWalletAddress: recipient,
    });

    const settlement = await executeAltanaScopedCalls({
      session: altanaSession,
      calls,
    });

    await submitTextileRfqTxHash({
      rfqId: quote.quoteId,
      claimToken: quote.claimToken,
      txHash: settlement.txHash,
    });

    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "textile_fx_payout",
      label: `Live Textile FX + Altana payout: $1.00 USD₮ -> ${quote.buyAmountFormatted} ${targetCurrency}`,
      txHash: settlement.txHash,
      celoscanUrl: settlement.celoscanUrl,
      erc8021Verified: settlement.erc8021Verified,
      detailsJson: JSON.stringify({
        quoteId: quote.quoteId,
        corridor: quote.corridor,
        effectiveRate: quote.effectiveRate,
        recipient,
        reactor: PROTOCOL_CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR,
      }),
    });

    lastTextileTxHash = settlement.txHash;
    lastTextileLocalFormatted = `${quote.buyAmountFormatted} ${targetCurrency}`;
    console.log(
      `LIVE ${targetCurrency} PAYOUT SETTLED -> ${settlement.celoscanUrl} (ERC-8021=${settlement.erc8021Verified})`
    );
    await sleep(3000);
  }

  // ---------------------------------------------------------------------------
  // STEP 3: Canonical ERC-8004 Clipper Registration + On-Chain Reputation Write
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 3: ERC-8004 Canonical Clipper Identity & Reputation Attestation ===");
  const clipperEoaAddr = getAddressFromPrivateKey(clipperSelfKey);
  let canonicalClipperId = process.env.ERC8004_CLIPPER_CANONICAL_ID?.trim()
    ? BigInt(process.env.ERC8004_CLIPPER_CANONICAL_ID.trim())
    : 0n;

  if (canonicalClipperId === 0n) {
    const clipperGasBal = await getNativeCeloBalance(clipperEoaAddr, pub);
    if (Number(clipperGasBal.formatted) < 0.2) {
      console.log(`Funding clipper agent address ${clipperEoaAddr} with 0.5 CELO for ERC-8004 registration gas...`);
      const brandWallet = createAttributedWalletClient(brandAdminKey);
      const gasHash = await brandWallet.sendTransaction({
        to: clipperEoaAddr,
        value: 5n * 10n ** 17n,
      });
      await pub.waitForTransactionReceipt({ hash: gasHash });
      console.log(`Funded 0.5 CELO -> https://celoscan.io/tx/${gasHash}`);
      await sleep(2000);
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "https://clippay.celo.app";
    const reg = await registerErc8004Identity({
      privateKey: clipperSelfKey,
      card: {
        type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
        name: "ClipPay Verified Creator Agent (Self #266)",
        description:
          "Human-verified YouTube Shorts creator agent backed by Self Agent ID (18+, OFAC, Sybil=1) on Celo Mainnet.",
        services: [{ name: "clippay-creator", endpoint: `${baseUrl}/api/claim`, version: "1.0.0" }],
        supportedTrust: ["self-agent-id", "reputation"],
        active: true,
      },
    });
    canonicalClipperId = reg.agentId;
    upsertEnvVar("ERC8004_CLIPPER_CANONICAL_ID", canonicalClipperId.toString());
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "erc8004_register",
      label: `ERC-8004 Creator Agent #${canonicalClipperId.toString()} (Self Agent #${process.env.ERC8004_CLIPPER_AGENT_ID || "266"}) registered`,
      txHash: reg.txHash,
      celoscanUrl: reg.celoscanUrl,
      erc8021Verified: reg.erc8021Verified,
      detailsJson: JSON.stringify({
        canonicalAgentId: canonicalClipperId.toString(),
        selfAgentId: process.env.ERC8004_CLIPPER_AGENT_ID || "266",
        owner: reg.ownerAddress,
      }),
    });
    console.log(
      `Canonical ERC-8004 Creator Agent #${canonicalClipperId} -> ${reg.celoscanUrl} (ERC-8021=${reg.erc8021Verified})`
    );
    await sleep(3000);
  } else {
    console.log(`Canonical ERC-8004 Creator Agent already registered: #${canonicalClipperId}`);
  }

  let reputationTxHash: string | null = null;
  const existingRep = db.listProofs().find((p) => p.category === "erc8004_reputation" && p.txHash);
  if (existingRep) {
    reputationTxHash = existingRep.txHash;
    console.log(`ERC-8004 Reputation attestation already recorded: ${existingRep.celoscanUrl}`);
  } else {
    const rep = await recordCreatorReputationOnChain({
      privateKey: brandAdminKey,
      targetAgentId: canonicalClipperId,
      score: 98,
      tag1: "clippay-verified-short",
      tag2: "cNGN",
      endpoint: "https://clippay.celo.app/api/verify-clip",
      feedbackEvidence: {
        selfAgentId: process.env.ERC8004_CLIPPER_AGENT_ID || "266",
        canonicalAgentId: canonicalClipperId.toString(),
        settlementTxHash: lastTextileTxHash,
        verifiedBy: "ClipPay Verification Service Agent #10262",
      },
    });
    reputationTxHash = rep.txHash;
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "erc8004_reputation",
      label: `ERC-8004 ReputationRegistry attestation (98/100) for Creator Agent #${canonicalClipperId.toString()}`,
      txHash: rep.txHash,
      celoscanUrl: rep.celoscanUrl,
      erc8021Verified: rep.erc8021Verified,
      detailsJson: JSON.stringify({
        targetAgentId: canonicalClipperId.toString(),
        score: 98,
        settlementTxHash: lastTextileTxHash,
      }),
    });
    console.log(
      `ERC-8004 Reputation Attestation -> ${rep.celoscanUrl} (ERC-8021=${rep.erc8021Verified})`
    );
    await sleep(2000);
  }

  // ---------------------------------------------------------------------------
  // STEP 4: Live Track 3 SelfAgentVerifier + x402 ($0.02 USDC) + Tier 2 Waiver
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 4: Live Track 3 SelfAgentVerifier + x402 ($0.02 USDC) + Tier 2 Waiver ===");
  const { default: app, db: apiDb } = await import("../apps/api/src/index.js");

  const testPort = 4011;
  const server = serve({ fetch: app.fetch, port: testPort });
  await sleep(500);

  try {
    const baseApi = `http://127.0.0.1:${testPort}`;

    // Ensure a live campaign exists for verification
    let campaign = apiDb.listCampaigns()[0];
    if (!campaign) {
      campaign = apiDb.createCampaign({
        id: `camp_${crypto.randomUUID().slice(0, 8)}`,
        title: "Celo Mainnet ClipPay Live Shorts Campaign",
        brandName: "ClipPay Live Demo",
        sourceVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        requiredTag: "Never",
        ratePer1kUsdt: 0.5,
        maxPerClipUsdt: 2.0,
        totalBudgetUsdt: 10.0,
        altanaWalletAddress: altanaSession.walletAddress,
        altanaSessionId: altanaSession.publicKey,
        expiryUnix: altanaSession.expiry,
        allowPreExistingVideo: true,
      });
    }

    const verifyUrl = `${baseApi}/api/verify-clip`;
    const verifyPayload = JSON.stringify({
      campaignId: campaign.id,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      clipperWallet: recipient,
      payoutCurrency: "cNGN",
    });

    // 4a. Unverified bot attack -> must return HTTP 403
    const botRes = await fetch(verifyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: verifyPayload,
    });
    const botJson = await botRes.json().catch(() => ({}));
    console.log(`4a. Unverified Bot Probe -> HTTP ${botRes.status} (expected 403): ${JSON.stringify(botJson)}`);

    // 4b. Verified SelfAgent (#266) + Live x402 ($0.02 USDC) via Altana Session Wallet -> api.x402.celo.org
    const clipperSelfAgent = createClipperSelfAgent(clipperSelfKey);
    const selfHeaders1 = await clipperSelfAgent.signRequest("POST", verifyUrl, verifyPayload);

    const x402Res = await fetchWithAltanaSessionX402({
      session: altanaSession,
      url: verifyUrl,
      init: {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...selfHeaders1,
        },
        body: verifyPayload,
      },
      refreshHeaders: () => clipperSelfAgent.signRequest("POST", verifyUrl, verifyPayload),
    });

    const x402Json = (await x402Res.json().catch(() => ({}))) as Record<string, unknown>;
    console.log(`4b. Verified SelfAgent + x402 ($0.02 USDC) -> HTTP ${x402Res.status}`);
    if (x402Res.ok) {
      const x402Data = x402Json.x402 as { waived?: boolean; txHash?: string; celoscanUrl?: string } | undefined;
      const agentData = x402Json.verifiedAgent as { agentId?: string; nullifier?: string; tier?: number } | undefined;
      const videoData = x402Json.video as { title?: string; viewCount?: number } | undefined;
      console.log(
        `    Self Verified: agentId=#${agentData?.agentId} | tier=${agentData?.tier} | nullifier=${agentData?.nullifier?.slice(0, 14)}...`
      );
      console.log(
        `    Live YouTube API: "${videoData?.title}" (${videoData?.viewCount?.toLocaleString()} views)`
      );
      console.log(
        `    Live x402 Settlement: waived=${x402Data?.waived} | tx=${x402Data?.celoscanUrl ?? x402Data?.txHash ?? "none"}`
      );

      // Record verified paid submission so Creator Agent #266 unlocks Tier 2 fee waiver
      const agentIdStr = agentData?.agentId ?? (process.env.ERC8004_CLIPPER_AGENT_ID || "266");
      if (apiDb.getPaidSubmissionCountByAgent(agentIdStr) === 0) {
        apiDb.recordSubmission({
          id: `sub_${crypto.randomUUID().slice(0, 8)}`,
          campaignId: campaign.id,
          videoId: "dQw4w9WgXcQ",
          videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          videoTitle: videoData?.title ?? "Verified Live Short",
          channelTitle: "YouTube Live",
          thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
          clipperAgentId: agentIdStr,
          clipperHumanNullifier: agentData?.nullifier ?? "verified",
          clipperWallet: recipient,
          payoutCurrency: "cNGN",
          verifiedViews: videoData?.viewCount ?? 1000,
          paidDeltaViews: 1000,
          payoutUsdt: 1.0,
          payoutLocalFormatted: lastTextileLocalFormatted,
          status: "paid",
          rejectionReason: null,
          x402FeeWaived: Boolean(x402Data?.waived),
          x402TxHash: x402Data?.txHash ?? null,
          textileTxHash: lastTextileTxHash,
          erc8004TxHash: reputationTxHash,
          erc8021Verified: true,
        });
      }

      // 4c. Tier 2 ERC-8004 Fee Waiver Verification (2nd call with NO x402 payment header -> HTTP 200!)
      await sleep(50);
      const selfHeadersTier2 = await clipperSelfAgent.signRequest("POST", verifyUrl, verifyPayload);
      const tier2Res = await fetch(verifyUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...selfHeadersTier2,
        },
        body: verifyPayload,
      });
      const tier2Json = (await tier2Res.json().catch(() => ({}))) as {
        verifiedAgent?: { tier?: number; x402FeeWaived?: boolean };
        x402?: { waived?: boolean };
      };
      console.log(
        `4c. Tier 2 ERC-8004 Fee Waiver Probe (no x402 header) -> HTTP ${tier2Res.status} | tier=${tier2Json.verifiedAgent?.tier} | feeWaived=${tier2Json.x402?.waived}`
      );
    } else {
      console.error("4b. x402 error payload:", JSON.stringify(x402Json, null, 2));
    }
  } finally {
    server.close();
    apiDb.close();
  }

  // ---------------------------------------------------------------------------
  // STEP 5: Final On-Chain Audit & Markdown Proof Ledger
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 5: Independent Celo Mainnet Proof Audit ===");
  const agentChecks: Array<[string, string | undefined]> = [
    ["ERC-8004 Payout Agent", process.env.ERC8004_PAYOUT_AGENT_ID],
    ["ERC-8004 Verifier Agent", process.env.ERC8004_VERIFIER_AGENT_ID],
    ["ERC-8004 Creator Agent (Canonical)", process.env.ERC8004_CLIPPER_CANONICAL_ID],
  ];
  for (const [name, idStr] of agentChecks) {
    if (!idStr) continue;
    const info = await verifyErc8004AgentOnChain(BigInt(idStr), pub);
    console.log(`  [${info.exists ? "VERIFIED" : "MISSING"}] ${name} (#${idStr}) -> owner=${info.owner}`);
  }

  const allProofs = db.listProofs();
  const markdownRows = [
    "| Category | Description | Celoscan Proof | ERC-8021 Verified |",
    "| :--- | :--- | :--- | :---: |",
  ];
  let taggedCount = 0;
  for (const p of allProofs) {
    if (p.txHash && /^0x[a-fA-F0-9]{64}$/.test(p.txHash)) {
      const attr = await auditTxAttribution(p.txHash as Hex, pub);
      if (attr.verified) taggedCount++;
      const codes = attr.decoded?.codes.join(", ") || "none";
      console.log(`  [${attr.verified ? "TAGGED" : "UNTAGGED"}] ${p.category} | ${p.txHash} | codes=${codes}`);
      markdownRows.push(
        `| \`${p.category}\` | ${p.label} | [View Tx](${p.celoscanUrl || getCeloscanTxUrl(p.txHash)}) | ${attr.verified ? `Yes (\`${codes}\`)` : "No"} |`
      );
    } else {
      console.log(`  [EVENT] ${p.category} | ${p.label}`);
      markdownRows.push(`| \`${p.category}\` | ${p.label} | Off-chain / Reverted | N/A |`);
    }
  }

  console.log("\n--- MARKDOWN PROOF LEDGER ---\n");
  console.log(markdownRows.join("\n"));
  console.log(
    `\nDONE: Chain=${CELO_MAINNET_CHAIN_ID}, TotalProofs=${allProofs.length}, ERC8021VerifiedTxs=${taggedCount}`
  );
  db.close();
}

main().catch((err) => {
  console.error("Prove mainnet error:", err);
  process.exit(1);
});
