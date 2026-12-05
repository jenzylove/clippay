import crypto from "node:crypto";
import type { Call } from "@altananetwork/sdk";
import {
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getBuilderCode, getTokenDecimals, toAtomicUnits } from "./celo.js";
import {
  CELO_MAINNET_CHAIN_ID,
  CELO_TOKENS,
  LOCAL_CORRIDOR_SYMBOLS,
  PROTOCOL_CONTRACTS,
  TEXTILE_CONFIG,
  type SupportedLocalCurrency,
} from "./constants.js";

export interface TextileCorridorRate {
  currency: SupportedLocalCurrency;
  name: string;
  region: string;
  tokenAddress: Address;
  corridor: string;
  indicativeRatePerUsdt: string | null;
  minSellUsdt: string | null;
  maxSellUsdt: string | null;
  available: boolean;
  source: "textile_fx_v2_live";
  error?: string;
}

export interface TextileFirmQuote {
  quoteId: string;
  claimToken: string | null;
  corridor: string;
  sellToken: Address;
  buyToken: Address;
  sellAmountAtomic: string;
  buyAmountAtomic: string;
  buyAmountFormatted: string;
  effectiveRate: string;
  expiresAtUnix: number;
  approvalTx: {
    to: Address;
    data: Hex;
    value: bigint;
  } | null;
  tx: {
    to: Address;
    data: Hex;
    value: bigint;
  };
  spender: Address;
  raw: Record<string, unknown>;
}

function getTextileBaseUrl(): string {
  return (process.env.TEXTILE_API_URL || TEXTILE_CONFIG.API_BASE_URL).replace(/\/+$/, "");
}

function getTextileAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(extra ?? {}),
  };
  const apiKey = process.env.TEXTILE_API_KEY?.trim();
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return headers;
}

/**
 * Fetches live published RFQ price ladders from Textile FX v2 (`GET /v2/rfq/levels?chainId=42220`)
 * across all 6 Celo Mainnet local stablecoin corridors.
 * Never returns fabricated/hardcoded exchange rates.
 */
export async function fetchLiveTextileCorridorRates(): Promise<TextileCorridorRate[]> {
  const baseUrl = getTextileBaseUrl();
  const usdtAddr = CELO_TOKENS.USDT.address.toLowerCase();

  type LivePair = {
    sellToken: string;
    buyToken: string;
    sellDecimals: number;
    buyDecimals: number;
    minSellAmount?: string;
    maxSellAmount?: string;
    levels?: Array<{ sellAmount: string; buyAmount: string }>;
  };

  const pairMap = new Map<string, LivePair>();
  let fetchError: string | undefined;

  try {
    const res = await fetch(`${baseUrl}/rfq/levels?chainId=${CELO_MAINNET_CHAIN_ID}`, {
      headers: getTextileAuthHeaders(),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: { pairs?: LivePair[] } };
      for (const pair of json.data?.pairs ?? []) {
        if (pair.sellToken.toLowerCase() === usdtAddr) {
          pairMap.set(pair.buyToken.toLowerCase(), pair);
        }
      }
    } else {
      fetchError = `Textile FX levels HTTP ${res.status}`;
    }
  } catch (err) {
    fetchError = err instanceof Error ? err.message : "Textile FX levels unreachable";
  }

  return LOCAL_CORRIDOR_SYMBOLS.map((currency): TextileCorridorRate => {
    const token = CELO_TOKENS[currency];
    const corridor = `USDT-${currency}`;
    const pair = pairMap.get(token.address.toLowerCase());

    if (!pair || !pair.levels || pair.levels.length === 0) {
      return {
        currency,
        name: token.name,
        region: token.region,
        tokenAddress: token.address,
        corridor,
        indicativeRatePerUsdt: null,
        minSellUsdt: null,
        maxSellUsdt: null,
        available: false,
        source: "textile_fx_v2_live",
        error: fetchError ?? "No active maker level currently published on this corridor",
      };
    }

    const top = pair.levels[0];
    const sellNum = Number(formatUnits(BigInt(top.sellAmount), pair.sellDecimals));
    const buyNum = Number(formatUnits(BigInt(top.buyAmount), pair.buyDecimals));
    const rate = sellNum > 0 ? buyNum / sellNum : 0;

    return {
      currency,
      name: token.name,
      region: token.region,
      tokenAddress: token.address,
      corridor,
      indicativeRatePerUsdt:
        rate > 0 ? (rate >= 100 ? rate.toFixed(2) : rate.toFixed(4)) : null,
      minSellUsdt: pair.minSellAmount
        ? Number(formatUnits(BigInt(pair.minSellAmount), pair.sellDecimals)).toFixed(2)
        : null,
      maxSellUsdt: pair.maxSellAmount
        ? Number(formatUnits(BigInt(pair.maxSellAmount), pair.sellDecimals)).toFixed(2)
        : null,
      available: rate > 0,
      source: "textile_fx_v2_live",
    };
  });
}

/**
 * Formats Textile FX RAY-scaled (1e27) or decimal string rates into human-readable decimal strings.
 */
export function formatRayOrDecimalRate(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{20,}$/.test(trimmed)) {
    const asBig = BigInt(trimmed);
    const whole = asBig / 10n ** 27n;
    const frac = (asBig % 10n ** 27n).toString().padStart(27, "0").slice(0, 6);
    return `${whole}.${frac}`.replace(/\.?0+$/, "");
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return trimmed;
  }
  return num >= 100 ? num.toFixed(2) : num.toFixed(4);
}

/**
 * Builds Textile FX v2's canonical EIP-191 `takerProof` message per OpenAPI spec
 * (valid for 5 minutes; allows keyless firm RFQ requests directly from any wallet).
 */
export async function buildTextileEip191TakerProof(params: {
  takerAddress: Address;
  takerPrivateKey: Hex;
  chainId?: number;
}): Promise<{
  scheme: "eip191";
  nonce: Hex;
  issuedAt: number;
  signature: Hex;
}> {
  const chainId = params.chainId ?? CELO_MAINNET_CHAIN_ID;
  const nonce = `0x${crypto.randomBytes(32).toString("hex")}` as Hex;
  const issuedAt = Date.now();
  const message = [
    "Textile Taker Control",
    "Version: 1",
    "",
    "Sign to prove you control this wallet so Textile can request a firm",
    "quote for it. This does not approve any transfer, trade or allowance.",
    "",
    `Wallet: ${params.takerAddress.toLowerCase()}`,
    `Chain: ${chainId}`,
    `Nonce: ${nonce.toLowerCase()}`,
    `Issued at: ${issuedAt}`,
  ].join("\n");

  const account = privateKeyToAccount(params.takerPrivateKey);
  const signature = await account.signMessage({ message });

  return {
    scheme: "eip191",
    nonce,
    issuedAt,
    signature,
  };
}

/**
 * Requests a live 60-second taker-bound firm RFQ quote from Textile FX v2 (`POST /v2/rfq/request`)
 * to convert USD₮ into the clipper's chosen local stablecoin (`cNGN`, `IDRX`, `wBRL`, `wARS`, `wMXN`, `wCOP`).
 * Note: Textile FX enforces a $1.00 USD₮ corridor notional floor on Celo Mainnet.
 */
export async function requestTextileFirmQuote(params: {
  payoutUsdt: number;
  targetCurrency: SupportedLocalCurrency;
  takerAddress: Address;
  takerPrivateKeyForKeylessProof?: Hex;
}): Promise<TextileFirmQuote> {
  const baseUrl = getTextileBaseUrl();
  const sellToken = CELO_TOKENS.USDT.address;
  const buyToken = CELO_TOKENS[params.targetCurrency].address;
  const [sellDecimals, buyDecimals] = await Promise.all([
    getTokenDecimals(sellToken),
    getTokenDecimals(buyToken),
  ]);

  const sellAmountAtomic = toAtomicUnits(params.payoutUsdt, sellDecimals).toString();
  const corridor = `USDT-${params.targetCurrency}`;

  const body: Record<string, unknown> = {
    chainId: CELO_MAINNET_CHAIN_ID,
    sellToken,
    buyToken,
    sellAmount: sellAmountAtomic,
    taker: params.takerAddress,
  };

  if (process.env.TEXTILE_API_KEY?.trim()) {
    body.includeAttribution = true;
    body.builderCodes = [getBuilderCode()];
  } else if (params.takerPrivateKeyForKeylessProof) {
    body.takerProof = await buildTextileEip191TakerProof({
      takerAddress: params.takerAddress,
      takerPrivateKey: params.takerPrivateKeyForKeylessProof,
      chainId: CELO_MAINNET_CHAIN_ID,
    });
  }

  const res = await fetch(`${baseUrl}/rfq/request`, {
    method: "POST",
    headers: getTextileAuthHeaders({
      "Idempotency-Key": `clippay_${crypto.randomUUID()}`,
    }),
    body: JSON.stringify(body),
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const dataObj = (payload.data ?? payload) as Record<string, unknown>;

  if (!res.ok) {
    throw new Error(
      `Textile FX RFQ request failed (${res.status}): ${JSON.stringify(payload).slice(0, 350)}`
    );
  }

  if (dataObj.status === "no_quote" || payload.error === "no_quote") {
    throw new Error(
      `Textile FX returned no_quote (${String(dataObj.reason ?? "no_valid_quote")}) for $${params.payoutUsdt} USD₮ -> ${params.targetCurrency}.`
    );
  }

  const txs = (dataObj.transactions ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const swapTx = txs.swap ?? (dataObj.transaction as Record<string, unknown> | undefined);
  const approvalTxRaw = txs.approval;

  const swapData = (swapTx?.data ?? dataObj.data) as Hex | undefined;
  if (!swapData || !swapData.startsWith("0x")) {
    throw new Error(
      `Textile FX RFQ response missing swap calldata: ${JSON.stringify(dataObj).slice(0, 350)}`
    );
  }

  const quoteObj = (dataObj.quote ?? dataObj) as Record<string, unknown>;
  const buyAmountAtomic = String(
    quoteObj.buyAmount ?? dataObj.buyAmount ?? quoteObj.outputAmount ?? "0"
  );
  const buyAmountFormatted = formatUnits(BigInt(buyAmountAtomic), buyDecimals);
  const effectiveRate =
    params.payoutUsdt > 0
      ? (Number(buyAmountFormatted) / params.payoutUsdt).toFixed(4)
      : "0";

  const deadlineRaw = dataObj.settleBy ?? quoteObj.deadline ?? dataObj.expiresAt;
  const expiresAtUnix =
    typeof deadlineRaw === "string" && deadlineRaw.includes("T")
      ? Math.floor(Date.parse(deadlineRaw) / 1000)
      : Number(deadlineRaw || Math.floor(Date.now() / 1000) + 60);

  return {
    quoteId: String(dataObj.rfqId ?? dataObj.quoteId ?? `rfq_${Date.now()}`),
    claimToken: dataObj.claimToken ? String(dataObj.claimToken) : null,
    corridor,
    sellToken,
    buyToken,
    sellAmountAtomic,
    buyAmountAtomic,
    buyAmountFormatted,
    effectiveRate,
    expiresAtUnix,
    approvalTx:
      approvalTxRaw?.to && approvalTxRaw?.data
        ? {
            to: approvalTxRaw.to as Address,
            data: approvalTxRaw.data as Hex,
            value: BigInt(String(approvalTxRaw.value ?? "0")),
          }
        : null,
    tx: {
      to: (swapTx?.to ?? PROTOCOL_CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR) as Address,
      data: swapData,
      value: BigInt(String(swapTx?.value ?? "0")),
    },
    spender: (approvalTxRaw?.to ?? PROTOCOL_CONTRACTS.PERMIT2) as Address,
    raw: dataObj,
  };
}

/**
 * Reports a broadcasted swap transaction hash back to Textile FX v2 (`POST /v2/rfq/{id}/submit`).
 */
export async function submitTextileRfqTxHash(params: {
  rfqId: string;
  claimToken: string | null;
  txHash: Hex;
}): Promise<void> {
  const baseUrl = getTextileBaseUrl();
  const headers = getTextileAuthHeaders(
    params.claimToken ? { "X-Rfq-Claim": params.claimToken } : undefined
  );
  await fetch(`${baseUrl}/rfq/${encodeURIComponent(params.rfqId)}/submit`, {
    method: "POST",
    headers,
    body: JSON.stringify({ txHash: params.txHash }),
  }).catch(() => {
    // Non-fatal telemetry notification
  });
}

/**
 * Builds the atomic Altana Smart Wallet call batch:
 *  1) Approve USD₮ (uses Textile's exact approval calldata when provided, else standard approve)
 *  2) Execute the signed Textile FX LimitOrderReactor swap (USD₮ -> local stablecoin)
 *  3) Transfer the exact received local stablecoin directly to the clipper's wallet
 */
export function buildTextilePayoutBatchCalls(params: {
  quote: TextileFirmQuote;
  clipperWalletAddress: Address;
}): Call[] {
  const { quote, clipperWalletAddress } = params;
  const nowUnix = Math.floor(Date.now() / 1000);
  if (quote.expiresAtUnix <= nowUnix) {
    throw new Error(`Textile FX firm quote ${quote.quoteId} has expired.`);
  }

  const sellAmount = BigInt(quote.sellAmountAtomic);
  const buyAmount = BigInt(quote.buyAmountAtomic);

  const approveCall: Call = quote.approvalTx
    ? {
        to: quote.approvalTx.to,
        data: quote.approvalTx.data,
        value: quote.approvalTx.value,
      }
    : {
        to: quote.sellToken,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: "approve",
          args: [quote.spender, sellAmount],
        }),
        value: 0n,
      };

  const swapCall: Call = {
    to: quote.tx.to,
    data: quote.tx.data,
    value: quote.tx.value,
  };

  const calls: Call[] = [approveCall, swapCall];

  if (buyAmount > 0n) {
    const payoutTransferCall: Call = {
      to: quote.buyToken,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: "transfer",
        args: [clipperWalletAddress, buyAmount],
      }),
      value: 0n,
    };
    calls.push(payoutTransferCall);
  }

  return calls;
}
