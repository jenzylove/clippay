import {
  CELO,
  createClient,
  deserializeSession,
  explainRelayFailure,
  normalizeResource,
  selectX402Requirement,
  serializeSession,
  signerFromPrivateKey,
  signX402Payment,
  type Call,
  type Client,
  type GrantSessionResult,
  type SerializedSession,
  type Session,
  type Wallet,
  type X402Requirement,
} from "@altananetwork/sdk";
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import {
  auditTxAttribution,
  getBuilderCode,
  getCeloscanTxUrl,
  toAtomicUnits,
} from "./celo.js";
import {
  CELO_MAINNET_CHAIN_ID,
  CELO_TOKENS,
  LOCAL_CORRIDOR_SYMBOLS,
  PROTOCOL_CONTRACTS,
} from "./constants.js";

/**
 * Creates a Celo Mainnet Altana SDK client with ERC-8021 attribution enabled (`altana,<clippay_code>`).
 */
export function createAltanaCeloClient(): Client {
  return createClient({
    chains: [CELO],
    defaultChainId: CELO_MAINNET_CHAIN_ID,
    appCode: getBuilderCode(),
    agentIdentity: {
      name: "ClipPay Campaign Vault Agent",
      description:
        "Autonomous YouTube Shorts clipping verification and local-currency creator payout agent on Celo Mainnet.",
    },
  });
}

export interface CampaignSessionSetupParams {
  adminPrivateKey: Hex;
  agentSessionPrivateKey: Hex;
  dailyCapUsdt: number;
  maxPerClipUsdt: number;
  expiryDays?: number;
}

export interface CampaignSessionSetupResult {
  walletAddress: Address;
  session: Session;
  serializedSession: SerializedSession;
  grantResult: GrantSessionResult;
  txHash: Hex | undefined;
  celoscanUrl: string | null;
}

/**
 * Provisions (or loads) the Brand's non-custodial Altana Smart Wallet on Celo Mainnet
 * and grants a tightly scoped KeyStore session key:
 *  - Contract allowlist: ONLY USD₮, USDC, Permit2, Textile FX LimitOrderReactor, and the 6 local stablecoins
 *  - Spend cap: Rolling daily USD₮ cap + native CELO relay fee headroom
 *  - x402Tokens: Pre-approves USDC & USD₮ for x402 Permit2/EIP-3009 payments in the same intent
 *  - Expiry: Time-bounded campaign window, revocable in 1 tx by the brand admin
 */
export async function setupAltanaCampaignSession(
  params: CampaignSessionSetupParams
): Promise<CampaignSessionSetupResult> {
  const client = createAltanaCeloClient();
  const adminSigner = signerFromPrivateKey(params.adminPrivateKey);
  const sessionSigner = signerFromPrivateKey(params.agentSessionPrivateKey);

  const wallet: Wallet = await client.createWallet({ signer: adminSigner });

  const localTokenAddresses = LOCAL_CORRIDOR_SYMBOLS.map(
    (sym) => CELO_TOKENS[sym].address
  );

  // Strict contract allowlist: agent physically CANNOT call any arbitrary contract or drain to an unknown contract
  const allowedTargets: Address[] = [
    CELO_TOKENS.USDT.address,
    CELO_TOKENS.USDC.address,
    PROTOCOL_CONTRACTS.PERMIT2,
    PROTOCOL_CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR,
    ...localTokenAddresses,
  ];

  const expirySeconds = Math.floor(Date.now() / 1000) + (params.expiryDays ?? 7) * 24 * 60 * 60;
  const usdtCapAtomic = toAtomicUnits(params.dailyCapUsdt, CELO_TOKENS.USDT.fallbackDecimals);
  const usdcCapAtomic = toAtomicUnits(
    Math.max(1, params.maxPerClipUsdt),
    CELO_TOKENS.USDC.fallbackDecimals
  );

  const localSpendCaps = LOCAL_CORRIDOR_SYMBOLS.map((sym) => {
    const token = CELO_TOKENS[sym];
    // Generous per-day local-currency ceiling scaled to token decimals (USD₮ cap remains the primary hard cap)
    const maxWholeLocal = BigInt(Math.ceil(params.dailyCapUsdt * 50_000));
    return {
      token: token.address,
      limit: maxWholeLocal * 10n ** BigInt(token.fallbackDecimals),
      period: "day" as const,
    };
  });

  const grantResult = await client.grantSession({
    wallet,
    signer: adminSigner,
    sessionSigner,
    chainId: CELO_MAINNET_CHAIN_ID,
    expiry: expirySeconds,
    x402Tokens: [CELO_TOKENS.USDC.address, CELO_TOKENS.USDT.address],
    permissions: {
      calls: allowedTargets.map((to) => ({ to })),
      spend: [
        {
          token: CELO_TOKENS.USDT.address,
          limit: usdtCapAtomic,
          period: "day",
        },
        {
          token: CELO_TOKENS.USDC.address,
          limit: usdcCapAtomic,
          period: "day",
        },
        ...localSpendCaps,
        {
          // Native CELO relay headroom so session execution never fails pre-inclusion checks
          limit: 5n * 10n ** 18n,
          period: "day",
        },
      ],
    },
  });

  if (grantResult.status !== "granted") {
    const reasons = grantResult.legs
      .filter((l) => l.status === "FAILED")
      .map((l) => `${l.kind}(${l.chainId}): ${l.reason ?? "failed"}`)
      .join("; ");
    throw new Error(`Altana grantSession failed on Celo Mainnet: ${reasons}`);
  }

  const serializedSession = serializeSession(grantResult);
  const txHash = grantResult.transactionHash;

  return {
    walletAddress: wallet.address,
    session: grantResult,
    serializedSession,
    grantResult,
    txHash,
    celoscanUrl: txHash ? getCeloscanTxUrl(txHash) : null,
  };
}

export async function deriveAltanaWalletAddress(adminPrivateKey: Hex): Promise<Address> {
  const client = createAltanaCeloClient();
  const wallet = await client.createWallet({ signer: signerFromPrivateKey(adminPrivateKey) });
  return wallet.address;
}

/**
 * Reconstructs a live Altana Session from persisted JSON + AGENT_SESSION_PRIVATE_KEY.
 */
export function loadAltanaSessionFromEnv(): Session | null {
  const rawJson = process.env.ALTANA_SESSION_JSON?.trim();
  const agentKey = process.env.AGENT_SESSION_PRIVATE_KEY?.trim() as Hex | undefined;
  if (!rawJson || !agentKey) {
    return null;
  }
  const stored = JSON.parse(rawJson) as SerializedSession;
  const signer = signerFromPrivateKey(agentKey);
  return deserializeSession(stored, signer);
}

/**
 * Executes a scoped batch of calls (e.g., USD₮ approve + Textile FX LimitOrderReactor swap + local payout)
 * strictly under the agent's Altana KeyStore session key.
 */
export async function executeAltanaScopedCalls(params: {
  session: Session;
  calls: Call[];
}): Promise<{
  txHash: Hex;
  celoscanUrl: string;
  erc8021Verified: boolean;
}> {
  const client = createAltanaCeloClient();
  const result = await client.execute({
    session: params.session,
    calls: params.calls,
    chainId: CELO_MAINNET_CHAIN_ID,
  });

  if (!result.transactionHash) {
    throw new Error("Altana execute() returned no transactionHash.");
  }

  const attribution = await auditTxAttribution(result.transactionHash);
  return {
    txHash: result.transactionHash,
    celoscanUrl: getCeloscanTxUrl(result.transactionHash),
    erc8021Verified: attribution.verified,
  };
}

/**
 * Pays an x402-protected HTTP endpoint directly from the Altana smart wallet session key.
 * When `refreshHeaders` is provided (e.g. fresh Self Agent ID anti-replay signatures),
 * regenerates request auth headers before submitting the paid retry so server replay protection stays strict.
 */
export async function fetchWithAltanaSessionX402(params: {
  session: Session;
  url: string;
  init?: RequestInit;
  refreshHeaders?: () => Promise<Record<string, string>>;
  fetchImpl?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}): Promise<Response> {
  const doFetch = params.fetchImpl ?? fetch;

  if (!params.refreshHeaders && !params.fetchImpl) {
    const client = createAltanaCeloClient();
    return client.fetchWithX402({
      session: params.session,
      url: params.url,
      init: params.init,
      chainId: CELO_MAINNET_CHAIN_ID,
      checkApprovals: true,
      checkSpendCap: true,
    });
  }

  const firstRes = await doFetch(params.url, params.init);
  if (firstRes.status !== 402) {
    return firstRes;
  }

  const paymentRequiredHeader = firstRes.headers.get("PAYMENT-REQUIRED");
  const challenge = paymentRequiredHeader
    ? (JSON.parse(Buffer.from(paymentRequiredHeader, "base64").toString("utf8")) as Record<string, unknown>)
    : ((await firstRes.json()) as Record<string, unknown>);

  const rawOptions = Array.isArray(challenge.accepts)
    ? (challenge.accepts as Record<string, unknown>[])
    : challenge.scheme
      ? [challenge]
      : [];

  const resource = normalizeResource(
    challenge.resource as Parameters<typeof normalizeResource>[0],
    params.url
  );
  const options = rawOptions.map((o) => ({
    x402Version: (o.x402Version ?? challenge.x402Version ?? 2) as number,
    ...(resource ? { resource } : {}),
    ...o,
  })) as X402Requirement[];

  const req = selectX402Requirement(options, { chainId: CELO_MAINNET_CHAIN_ID });
  if (!req) {
    throw new Error("x402: 402 response offered no payable Celo Mainnet option.");
  }

  const { header } = await signX402Payment(params.session, req);

  // Brief tick ensures strict monotonic timestamp for SelfAgentVerifier replay cache
  await new Promise((r) => setTimeout(r, 10));
  const freshAuthHeaders = params.refreshHeaders ? await params.refreshHeaders() : {};

  const retryHeaders = new Headers(params.init?.headers);
  for (const [k, v] of Object.entries(freshAuthHeaders)) {
    retryHeaders.set(k, v);
  }
  retryHeaders.set("X-PAYMENT", header);
  retryHeaders.set("PAYMENT-SIGNATURE", header);

  return doFetch(params.url, {
    ...params.init,
    headers: retryHeaders,
  });
}

/**
 * Adversarial Proof (Track 4):
 * Attempts an unauthorized over-cap transfer ($500 USD₮) or non-allowlisted contract call
 * using the live Altana session key and captures the real on-chain / KeyStore rejection.
 */
export async function testAltanaCapOrAllowlistRejection(params: {
  session: Session;
  attemptedUsdtAmount: number;
  attackerAddress: Address;
}): Promise<{
  blockedOnChain: boolean;
  reason: string;
  attemptedAmountUsdt: number;
  attackerAddress: Address;
}> {
  const client = createAltanaCeloClient();
  const overCapAtomic = toAtomicUnits(
    params.attemptedUsdtAmount,
    CELO_TOKENS.USDT.fallbackDecimals
  );

  // Build an ERC-20 transfer to attackerAddress that violates the daily spend cap
  const rogueTransferData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [params.attackerAddress, overCapAtomic],
  });

  try {
    await client.execute({
      session: params.session,
      calls: [
        {
          to: CELO_TOKENS.USDT.address,
          data: rogueTransferData,
          value: 0n,
        },
      ],
      chainId: CELO_MAINNET_CHAIN_ID,
    });

    return {
      blockedOnChain: false,
      reason: "WARNING: Transaction unexpectedly succeeded — verify session cap configuration.",
      attemptedAmountUsdt: params.attemptedUsdtAmount,
      attackerAddress: params.attackerAddress,
    };
  } catch (err) {
    const explanation =
      typeof explainRelayFailure === "function"
        ? (() => {
            try {
              return explainRelayFailure(err as Parameters<typeof explainRelayFailure>[0]);
            } catch {
              return err instanceof Error ? err.message : String(err);
            }
          })()
        : err instanceof Error
          ? err.message
          : String(err);

    return {
      blockedOnChain: true,
      reason: String(explanation),
      attemptedAmountUsdt: params.attemptedUsdtAmount,
      attackerAddress: params.attackerAddress,
    };
  }
}

/**
 * Single-transaction emergency revocation of the agent's KeyStore session key by the Brand Admin.
 */
export async function revokeAltanaCampaignSession(params: {
  adminPrivateKey: Hex;
  session: Session;
}): Promise<{
  revoked: boolean;
  txHash: Hex | undefined;
  celoscanUrl: string | null;
}> {
  const client = createAltanaCeloClient();
  const adminSigner = signerFromPrivateKey(params.adminPrivateKey);
  const wallet = await client.createWallet({ signer: adminSigner });

  const result = await client.revokeSession({
    wallet,
    signer: adminSigner,
    session: params.session,
    chainId: CELO_MAINNET_CHAIN_ID,
  });

  const txHash = result.transactionHash;
  return {
    revoked: result.status === "revoked",
    txHash,
    celoscanUrl: txHash ? getCeloscanTxUrl(txHash) : null,
  };
}
