import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  auditTxAttribution,
  buildTextilePayoutBatchCalls,
  CELO_TOKENS,
  ClipPayDatabase,
  createAttributedWalletClient,
  createCeloPublicClient,
  deriveAltanaWalletAddress,
  erc20Abi,
  executeAltanaScopedCalls,
  getAddressFromPrivateKey,
  getBuilderCode,
  getNativeCeloBalance,
  getTokenBalance,
  loadAltanaSessionFromEnv,
  parseAbi,
  PROTOCOL_CONTRACTS,
  registerErc8004Identity,
  requestRegistration,
  requestTextileFirmQuote,
  setupAltanaCampaignSession,
  submitTextileRfqTxHash,
  testAltanaCapOrAllowlistRejection,
  type Address,
  type Hex,
  type SupportedLocalCurrency,
} from "../packages/core/src/index.js";

const CELO_ERC20_ADDRESS = "0x471EcE3750Da237f93B8E339c536989b8978a438" as Address;
const UNISWAP_V3_ROUTER02 = "0x5615CDAb10dc425a742d643d949a7F474C01abc4" as Address;
const SWAP_ROUTER02_ABI = parseAbi([
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) external payable returns (uint256 amountOut)",
]);

async function swapCeloToTokenOnUniV3(params: {
  adminKey: Hex;
  adminAddr: Address;
  tokenOut: Address;
  tokenOutSymbol: string;
  targetUsdAmount: number;
  recipient: Address;
}): Promise<{ txHash: Hex; amountOutRaw: bigint }> {
  const pub = createCeloPublicClient();
  const wallet = createAttributedWalletClient(params.adminKey);
  const feeTiers = [3000, 500, 10000, 100] as const;

  // Approve router once for up to 120 CELO (exact allowance)
  const approveTx = await wallet.writeContract({
    address: CELO_ERC20_ADDRESS,
    abi: erc20Abi,
    functionName: "approve",
    args: [UNISWAP_V3_ROUTER02, 120n * 10n ** 18n],
  });
  await pub.waitForTransactionReceipt({ hash: approveTx });

  // Probe 1 CELO across fee tiers to find deepest live pool & live CELO/USD price
  let bestFee: number | null = null;
  let bestOutFor1Celo = 0n;
  for (const fee of feeTiers) {
    try {
      const sim = await pub.simulateContract({
        account: params.adminAddr,
        address: UNISWAP_V3_ROUTER02,
        abi: SWAP_ROUTER02_ABI,
        functionName: "exactInputSingle",
        args: [
          {
            tokenIn: CELO_ERC20_ADDRESS,
            tokenOut: params.tokenOut,
            fee,
            recipient: params.recipient,
            amountIn: 1n * 10n ** 18n,
            amountOutMinimum: 0n,
            sqrtPriceLimitX96: 0n,
          },
        ],
      });
      const out = BigInt(sim.result as bigint);
      if (out > bestOutFor1Celo) {
        bestOutFor1Celo = out;
        bestFee = fee;
      }
    } catch {
      // Pool fee tier does not exist or has no liquidity
    }
  }

  if (bestFee === null || bestOutFor1Celo === 0n) {
    throw new Error(`No liquid Uniswap V3 CELO -> ${params.tokenOutSymbol} pool found on Celo Mainnet.`);
  }

  // Calculate exact CELO needed for targetUsdAmount (+3% buffer), capped at 100 CELO max safety
  const pricePerCeloUsd = Number(bestOutFor1Celo) / 1e6;
  const celoNeeded = Math.min(100, (params.targetUsdAmount / pricePerCeloUsd) * 1.03);
  const amountInWei = BigInt(Math.ceil(celoNeeded * 1e6)) * 10n ** 12n;
  const minOutAtomic = BigInt(Math.floor(params.targetUsdAmount * 0.92 * 1e6));

  console.log(
    `Swapping ${celoNeeded.toFixed(2)} CELO (~$${params.targetUsdAmount.toFixed(2)}) -> ${params.tokenOutSymbol} (fee tier ${bestFee}, 1 CELO ≈ $${pricePerCeloUsd.toFixed(4)})...`
  );

  const txHash = await wallet.writeContract({
    address: UNISWAP_V3_ROUTER02,
    abi: SWAP_ROUTER02_ABI,
    functionName: "exactInputSingle",
    args: [
      {
        tokenIn: CELO_ERC20_ADDRESS,
        tokenOut: params.tokenOut,
        fee: bestFee,
        recipient: params.recipient,
        amountIn: amountInWei,
        amountOutMinimum: minOutAtomic,
        sqrtPriceLimitX96: 0n,
      },
    ],
  });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return { txHash, amountOutRaw: minOutAtomic };
}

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

async function main() {
  const pub = createCeloPublicClient();
  const db = new ClipPayDatabase();

  const adminKey = process.env.BRAND_ADMIN_PRIVATE_KEY?.trim() as Hex | undefined;
  const sessionKey = process.env.AGENT_SESSION_PRIVATE_KEY?.trim() as Hex | undefined;
  if (!adminKey || !sessionKey) {
    throw new Error("BRAND_ADMIN_PRIVATE_KEY and AGENT_SESSION_PRIVATE_KEY are required in .env");
  }

  const adminAddr = getAddressFromPrivateKey(adminKey);
  const altanaAddr = await deriveAltanaWalletAddress(adminKey);

  // ---------------------------------------------------------------------------
  // 1. Verify Live Mainnet Balances
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 1: Live Celo Mainnet Wallet Balances ===");
  const [celoBal, usdtBal, usdcBal] = await Promise.all([
    getNativeCeloBalance(adminAddr, pub),
    getTokenBalance(CELO_TOKENS.USDT.address, adminAddr, pub),
    getTokenBalance(CELO_TOKENS.USDC.address, adminAddr, pub),
  ]);
  console.log(`Wallet / Altana Vault: ${altanaAddr}`);
  console.log(`CELO=${celoBal.formatted} | USD₮=${usdtBal.formatted} | USDC=${usdcBal.formatted}`);
  console.log(`ERC-8021 Builder Code: ${getBuilderCode()}`);

  // ---------------------------------------------------------------------------
  // 2. Register ERC-8004 Agents (Mandatory)
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 2: ERC-8004 Mainnet Registration ===");
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "https://clippay.celo.app";

  if (!process.env.ERC8004_PAYOUT_AGENT_ID?.trim()) {
    const payoutAgent = await registerErc8004Identity({
      privateKey: adminKey,
      card: {
        type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
        name: "ClipPay Payout Agent",
        description:
          "Autonomous YouTube Shorts clipping payout agent on Celo Mainnet. Enforces Altana KeyStore spend caps and settles verified creators in cNGN, IDRX, wBRL, wARS, wMXN, and wCOP via Textile FX.",
        services: [
          { name: "clippay-claim-api", endpoint: `${baseUrl}/api/claim`, version: "1.0.0" },
          { name: "clippay-corridors", endpoint: `${baseUrl}/api/corridors`, version: "1.0.0" },
        ],
        supportedTrust: ["reputation", "self-agent-id", "altana-keystore"],
        active: true,
      },
    });
    upsertEnvVar("ERC8004_PAYOUT_AGENT_ID", payoutAgent.agentId.toString());
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "erc8004_register",
      label: `ERC-8004 Payout Agent #${payoutAgent.agentId.toString()} registered`,
      txHash: payoutAgent.txHash,
      celoscanUrl: payoutAgent.celoscanUrl,
      erc8021Verified: payoutAgent.erc8021Verified,
      detailsJson: JSON.stringify({ role: "payout_agent", agentId: payoutAgent.agentId.toString() }),
    });
    console.log(`Payout Agent #${payoutAgent.agentId} -> ${payoutAgent.celoscanUrl} (ERC-8021=${payoutAgent.erc8021Verified})`);
  } else {
    console.log(`Payout Agent already registered: #${process.env.ERC8004_PAYOUT_AGENT_ID}`);
  }

  if (!process.env.ERC8004_VERIFIER_AGENT_ID?.trim()) {
    const verifierAgent = await registerErc8004Identity({
      privateKey: adminKey,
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
    upsertEnvVar("ERC8004_VERIFIER_AGENT_ID", verifierAgent.agentId.toString());
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "erc8004_register",
      label: `ERC-8004 Verifier Agent #${verifierAgent.agentId.toString()} registered`,
      txHash: verifierAgent.txHash,
      celoscanUrl: verifierAgent.celoscanUrl,
      erc8021Verified: verifierAgent.erc8021Verified,
      detailsJson: JSON.stringify({ role: "verifier_agent", agentId: verifierAgent.agentId.toString() }),
    });
    console.log(`Verifier Agent #${verifierAgent.agentId} -> ${verifierAgent.celoscanUrl} (ERC-8021=${verifierAgent.erc8021Verified})`);
  } else {
    console.log(`Verifier Agent already registered: #${process.env.ERC8004_VERIFIER_AGENT_ID}`);
  }

  // ---------------------------------------------------------------------------
  // 3. Provision Altana Smart Wallet & Scoped KeyStore Session Key (Track 4)
  //    Uses a dedicated fresh nonce=0 Altana Admin Key funded from Brand EOA
  //    so EIP-7702 account delegation always matches nonce=0 cleanly.
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 3: Altana Smart Agentic Wallet KeyStore Session ===");
  let altanaSession = loadAltanaSessionFromEnv();
  let altanaAdminKey = process.env.ALTANA_ADMIN_PRIVATE_KEY?.trim() as Hex | undefined;

  if (!altanaSession) {
    if (!altanaAdminKey) {
      altanaAdminKey = `0x${crypto.randomBytes(32).toString("hex")}` as Hex;
      upsertEnvVar("ALTANA_ADMIN_PRIVATE_KEY", altanaAdminKey);
    }

    const freshAltanaAddr = await deriveAltanaWalletAddress(altanaAdminKey);
    const freshCelo = await getNativeCeloBalance(freshAltanaAddr, pub);

    if (Number(freshCelo.formatted) < 30) {
      const topupCelo = Math.ceil(35 - Number(freshCelo.formatted));
      console.log(`Funding dedicated Altana Smart Wallet ${freshAltanaAddr} with ${topupCelo} CELO...`);
      const fundClient = createAttributedWalletClient(adminKey);
      const fundHash = await fundClient.sendTransaction({
        to: freshAltanaAddr,
        value: BigInt(topupCelo) * 10n ** 18n,
      });
      await pub.waitForTransactionReceipt({ hash: fundHash });
      console.log(`Funded ${topupCelo} CELO -> https://celoscan.io/tx/${fundHash}`);
    }

    const setup = await setupAltanaCampaignSession({
      adminPrivateKey: altanaAdminKey,
      agentSessionPrivateKey: sessionKey,
      dailyCapUsdt: 10,
      maxPerClipUsdt: 3,
      expiryDays: 7,
    });
    altanaSession = setup.session;
    upsertEnvVar("ALTANA_WALLET_ADDRESS", setup.walletAddress);
    upsertEnvVar("ALTANA_SESSION_JSON", JSON.stringify(setup.serializedSession));

    const erc8021Ok = setup.txHash ? (await auditTxAttribution(setup.txHash)).verified : false;
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "altana_session_grant",
      label: "Altana KeyStore session granted ($10/day cap, strict Textile+x402 allowlist, 7d expiry)",
      txHash: setup.txHash ?? null,
      celoscanUrl: setup.celoscanUrl,
      erc8021Verified: erc8021Ok,
      detailsJson: JSON.stringify({
        walletAddress: setup.walletAddress,
        keyHash: setup.grantResult.keyHash,
        keyId: setup.grantResult.keyId,
      }),
    });
    console.log(`Altana Session GRANTED -> ${setup.celoscanUrl ?? "confirmed"} (ERC-8021=${erc8021Ok})`);
  } else {
    console.log(`Altana Session already active for ${altanaSession.walletAddress}`);
  }

  // ---------------------------------------------------------------------------
  // 4. Live Altana Over-Cap Prompt-Injection Guardrail Proof (Track 4)
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 4: Live Altana $500 Over-Cap Guardrail Proof ===");
  const guardrail = await testAltanaCapOrAllowlistRejection({
    session: altanaSession,
    attemptedUsdtAmount: 500,
    attackerAddress: "0x000000000000000000000000000000000000dEaD",
  });
  console.log(`Blocked On-Chain=${guardrail.blockedOnChain} | Reason=${guardrail.reason}`);
  if (guardrail.blockedOnChain) {
    db.recordProof({
      id: `prf_${crypto.randomUUID().slice(0, 8)}`,
      category: "altana_cap_revert",
      label: "Altana KeyStore blocked prompt-injected $500 USD₮ drain on Celo Mainnet",
      txHash: null,
      celoscanUrl: null,
      erc8021Verified: false,
      detailsJson: JSON.stringify(guardrail),
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Fund Altana Vault with USD₮ + USDC (swap small slice of CELO if needed)
  //    Then execute LIVE Textile FX + Altana Local-Currency Payouts (Tracks 1 + 4)
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 5: Live Stablecoin Funding & Textile FX Local Payouts via Altana ===");
  let altanaUsdtBal = await getTokenBalance(
    CELO_TOKENS.USDT.address,
    altanaSession.walletAddress,
    pub
  );
  let altanaUsdcBal = await getTokenBalance(
    CELO_TOKENS.USDC.address,
    altanaSession.walletAddress,
    pub
  );

  if (Number(altanaUsdtBal.formatted) < 3.0) {
    const swapRes = await swapCeloToTokenOnUniV3({
      adminKey,
      adminAddr,
      tokenOut: CELO_TOKENS.USDT.address,
      tokenOutSymbol: "USD₮",
      targetUsdAmount: 4.5,
      recipient: altanaSession.walletAddress,
    });
    console.log(`Funded Altana Vault with USD₮ -> https://celoscan.io/tx/${swapRes.txHash}`);
    altanaUsdtBal = await getTokenBalance(CELO_TOKENS.USDT.address, altanaSession.walletAddress, pub);
  }

  if (Number(altanaUsdcBal.formatted) < 0.25) {
    const swapRes = await swapCeloToTokenOnUniV3({
      adminKey,
      adminAddr,
      tokenOut: CELO_TOKENS.USDC.address,
      tokenOutSymbol: "USDC",
      targetUsdAmount: 0.5,
      recipient: altanaSession.walletAddress,
    });
    console.log(`Funded Altana Vault with USDC -> https://celoscan.io/tx/${swapRes.txHash}`);
    altanaUsdcBal = await getTokenBalance(CELO_TOKENS.USDC.address, altanaSession.walletAddress, pub);
  }

  console.log(
    `Altana Vault Stablecoins: USD₮=${altanaUsdtBal.formatted} | USDC=${altanaUsdcBal.formatted}`
  );

  const recipient = (process.env.X402_PAY_TO?.trim() || adminAddr) as Address;
  const existingTextileProofs = db
    .listProofs()
    .filter((p) => p.category === "textile_fx_payout");

  const corridorsToProve: SupportedLocalCurrency[] = ["cNGN", "IDRX"];
  for (const targetCurrency of corridorsToProve) {
    const alreadyDone = existingTextileProofs.some((p) => p.label.includes(targetCurrency));
    if (alreadyDone) {
      console.log(`Textile FX ${targetCurrency} payout already proven in ledger.`);
      continue;
    }

    const currentUsdt = await getTokenBalance(
      CELO_TOKENS.USDT.address,
      altanaSession.walletAddress,
      pub
    );
    if (Number(currentUsdt.formatted) < 1.1) {
      console.log(`Skipping ${targetCurrency}: USD₮ balance ${currentUsdt.formatted} < 1.10`);
      continue;
    }

    try {
      const quote = await requestTextileFirmQuote({
        payoutUsdt: 1.0,
        targetCurrency,
        takerAddress: altanaSession.walletAddress,
        takerPrivateKeyForKeylessProof: (altanaAdminKey || adminKey) as Hex,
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
      console.log(
        `LIVE ${targetCurrency} PAYOUT SETTLED -> ${settlement.celoscanUrl} (ERC-8021=${settlement.erc8021Verified})`
      );
    } catch (fxErr) {
      console.error(`Textile FX ${targetCurrency} live swap error:`, fxErr);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Open Self Agent ID Mainnet QR Registration Session (Track 3)
  // ---------------------------------------------------------------------------
  console.log("\n=== STEP 6: Self Agent ID Mainnet QR Registration ===");
  if (process.env.CLIPPER_SELF_AGENT_PRIVATE_KEY?.trim()) {
    console.log("CLIPPER_SELF_AGENT_PRIVATE_KEY already configured in .env!");
    db.close();
    return;
  }

  const selfReg = await requestRegistration({
    mode: "wallet-free",
    network: "mainnet",
    disclosures: { minimumAge: 18, ofac: true },
  });

  // Persist session metadata immediately so nothing is lost on network blips
  fs.mkdirSync(path.resolve(".self"), { recursive: true });
  fs.writeFileSync(
    path.resolve(".self/bootstrap-session.json"),
    JSON.stringify(
      {
        sessionToken: selfReg.sessionToken,
        agentAddress: selfReg.agentAddress,
        scanUrl: selfReg.scanUrl,
        deepLink: selfReg.deepLink,
        expiresAt: selfReg.expiresAt,
      },
      null,
      2
    ),
    "utf8"
  );

  // Download PNG QR image for direct display
  const qrOutPath =
    process.env.SELF_QR_OUT_PATH ||
    path.resolve("data/self_agent_qr.png");
  fs.mkdirSync(path.dirname(qrOutPath), { recursive: true });
  try {
    const qrRes = await fetch(selfReg.scanUrl);
    if (qrRes.ok) {
      const buf = Buffer.from(await qrRes.arrayBuffer());
      fs.writeFileSync(qrOutPath, buf);
      console.log(`QR_PNG_SAVED: ${qrOutPath}`);
    }
  } catch {
    // URL still printed below
  }

  console.log(`SELF_SCAN_URL: ${selfReg.scanUrl}`);
  console.log(`SELF_DEEP_LINK: ${selfReg.deepLink}`);
  console.log(`SELF_AGENT_ADDRESS: ${selfReg.agentAddress}`);
  console.log(`SELF_EXPIRES_AT: ${selfReg.expiresAt}`);
  console.log("WAITING_FOR_MOBILE_SCAN...");

  let completed: Awaited<ReturnType<typeof selfReg.waitForCompletion>> | null = null;
  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      completed = await selfReg.waitForCompletion({
        timeoutMs: 15 * 60 * 1000,
        pollIntervalMs: 4000,
      });
      break;
    } catch (pollErr) {
      const msg = pollErr instanceof Error ? pollErr.message : String(pollErr);
      if (msg.toLowerCase().includes("expired")) {
        throw pollErr;
      }
      console.warn(`Transient Self poll error (attempt ${attempt}/20): ${msg}. Retrying in 5s...`);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  if (!completed) {
    throw new Error("Self Agent ID registration polling did not complete.");
  }

  let exportedKey = "";
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      exportedKey = await selfReg.exportKey();
      break;
    } catch (expErr) {
      if (attempt === 5) throw expErr;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  upsertEnvVar("CLIPPER_SELF_AGENT_PRIVATE_KEY", exportedKey);
  upsertEnvVar("ERC8004_CLIPPER_AGENT_ID", String(completed.agentId));

  db.recordProof({
    id: `prf_${crypto.randomUUID().slice(0, 8)}`,
    category: "erc8004_register",
    label: `Self Agent ID human-verified Clipper Agent #${completed.agentId} registered on Celo Mainnet`,
    txHash: null,
    celoscanUrl: null,
    erc8021Verified: false,
    detailsJson: JSON.stringify({
      agentId: completed.agentId,
      agentAddress: completed.agentAddress,
      disclosures: { minimumAge: 18, ofac: true },
    }),
  });

  console.log(`SELF_REGISTRATION_COMPLETE: agentId=${completed.agentId} address=${completed.agentAddress}`);
  db.close();
}

main().catch((err) => {
  console.error("Bootstrap error:", err);
  process.exit(1);
});
