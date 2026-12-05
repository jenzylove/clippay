import type { Call } from "@altananetwork/sdk";
import {
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getTokenDecimals, toAtomicUnits } from "./celo.js";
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
  available: boolean;
  source: "textile_fx_v2_live";
  error?: string;
}

export interface TextileFirmQuote {
  quoteId: string;
  corridor: string;
  sellToken: Address;
  buyToken: Address;
  sellAmountAtomic: string;
  buyAmountAtomic: string;
  buyAmountFormatted: string;
  effectiveRate: string;
  expiresAtUnix: number;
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

function getTextileAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const apiKey = process.env.TEXTILE_API_KEY?.trim();
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return headers;
}

/**
 * Fetches live indicative rates from Textile FX v2 across all 6 Celo Mainnet local stablecoin corridors.
 * Never returns fabricated/hardcoded exchange rates — if a corridor is temporarily unquoted, reports `available: false`.
 */
export async function fetchLiveTextileCorridorRates(): Promise<TextileCorridorRate[]> {
  const baseUrl = getTextileBaseUrl();

  // Attempt live v2 public rates endpoint first
  let liveLadderMap = new Map<string, string>();
  try {
    const res = await fetch(`${baseUrl}/rates?chainId=${CELO_MAINNET_CHAIN_ID}`, {
      headers: getTextileAuthHeaders(),
    });
    if (res.ok) {
      const json = (await res.json()) as Record<string, unknown>;
      const entries = Array.isArray(json)
        ? json
        : Array.isArray(json.rates)
          ? json.rates
          : Array.isArray(json.corridors)
            ? json.corridors
            : [];

      for (const entry of entries as Array<Record<string, unknown>>) {
        const pair = String(entry.corridor ?? entry.pair ?? entry.symbol ?? "").toUpperCase();
        const rawRate = entry.rate ?? entry.price ?? entry.mid ?? entry.bid ?? entry.ask;
        if (pair && rawRate !== undefined && rawRate !== null) {
          liveLadderMap.set(pair, formatRayOrDecimalRate(String(rawRate)));
        }
      }
    }
  } catch {
    // Handled per-corridor below
  }

  return Promise.all(
    LOCAL_CORRIDOR_SYMBOLS.map(async (currency): Promise<TextileCorridorRate> => {
      const token = CELO_TOKENS[currency];
      const corridor = `USDT-${currency}`;
      const reverseCorridor = `${currency}-USDT`;

      const direct = liveLadderMap.get(corridor.toUpperCase());
      if (direct) {
        return {
          currency,
          name: token.name,
          region: token.region,
          tokenAddress: token.address,
          corridor,
          indicativeRatePerUsdt: direct,
          available: true,
          source: "textile_fx_v2_live",
        };
      }

      const inverse = liveLadderMap.get(reverseCorridor.toUpperCase());
      if (inverse && Number(inverse) > 0) {
        return {
          currency,
          name: token.name,
          region: token.region,
          tokenAddress: token.address,
          corridor,
          indicativeRatePerUsdt: (1 / Number(inverse)).toFixed(4),
          available: true,
          source: "textile_fx_v2_live",
        };
      }

      // Per-corridor live ladder fallback query
      try {
        const ladderRes = await fetch(
          `${baseUrl}/rates/${encodeURIComponent(corridor)}?chainId=${CELO_MAINNET_CHAIN_ID}`,
          { headers: getTextileAuthHeaders() }
        );
        if (ladderRes.ok) {
          const data = (await ladderRes.json()) as Record<string, unknown>;
          const rawRate = data.rate ?? data.price ?? data.mid ?? data.bestBid ?? data.bestAsk;
          if (rawRate !== undefined && rawRate !== null) {
            return {
              currency,
              name: token.name,
              region: token.region,
              tokenAddress: token.address,
              corridor,
              indicativeRatePerUsdt: formatRayOrDecimalRate(String(rawRate)),
              available: true,
              source: "textile_fx_v2_live",
            };
          }
        }
      } catch (err) {
        return {
          currency,
          name: token.name,
          region: token.region,
          tokenAddress: token.address,
          corridor,
          indicativeRatePerUsdt: null,
          available: false,
          source: "textile_fx_v2_live",
          error: err instanceof Error ? err.message : "Live Textile FX rate unavailable",
        };
      }

      return {
        currency,
        name: token.name,
        region: token.region,
        tokenAddress: token.address,
        corridor,
        indicativeRatePerUsdt: null,
        available: false,
        source: "textile_fx_v2_live",
        error: "No live indicative quote currently published on this corridor",
      };
    })
  );
}

/**
 * Formats Textile FX RAY-scaled (1e27) or decimal string rates into human-readable decimal strings.
 */
export function formatRayOrDecimalRate(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{20,}$/.test(trimmed)) {
    // RAY 1e27 integer string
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
 * Requests a live 60-second taker-bound firm RFQ quote from Textile FX v2 (`POST /v2/rfq/request`)
 * to convert USD₮ into the clipper's chosen local stablecoin (`cNGN`, `IDRX`, `wBRL`, `wARS`, `wMXN`, `wCOP`).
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
    corridor,
    sellToken,
    buyToken,
    sellAmount: sellAmountAtomic,
    taker: params.takerAddress,
  };

  // Keyless fallback: attach EIP-191 takerProof when TEXTILE_API_KEY is not configured
  if (!process.env.TEXTILE_API_KEY?.trim() && params.takerPrivateKeyForKeylessProof) {
    const account = privateKeyToAccount(params.takerPrivateKeyForKeylessProof);
    const timestamp = Math.floor(Date.now() / 1000);
    const message = `TextileFX:${CELO_MAINNET_CHAIN_ID}:${corridor}:${sellAmountAtomic}:${params.takerAddress}:${timestamp}`;
    body.takerProof = {
      timestamp,
      signature: await account.signMessage({ message }),
    };
  }

  const res = await fetch(`${baseUrl}/rfq/request`, {
    method: "POST",
    headers: getTextileAuthHeaders(),
    body: JSON.stringify(body),
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    throw new Error(
      `Textile FX RFQ request failed (${res.status}): ${JSON.stringify(payload).slice(0, 300)}`
    );
  }

  if (payload.status === "no_quote" || payload.error === "no_quote") {
    throw new Error(
      `Textile FX returned no_quote for ${params.payoutUsdt} USD₮ -> ${params.targetCurrency}. Makers cannot fill this exact size right now.`
    );
  }

  const txObj = (payload.transaction ?? payload.tx ?? payload.calldata) as
    | Record<string, unknown>
    | undefined;

  const to = (txObj?.to ??
    payload.to ??
    PROTOCOL_CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR) as Address;
  const data = (txObj?.data ?? payload.data ?? payload.calldata) as Hex | undefined;
  if (!data || !data.startsWith("0x")) {
    throw new Error(
      `Textile FX RFQ response did not include executable LimitOrderReactor calldata: ${JSON.stringify(payload).slice(0, 300)}`
    );
  }

  const buyAmountAtomic = String(
    payload.buyAmount ?? payload.outputAmount ?? payload.amountOut ?? "0"
  );
  const buyAmountFormatted = formatUnits(BigInt(buyAmountAtomic), buyDecimals);
  const effectiveRate =
    params.payoutUsdt > 0
      ? (Number(buyAmountFormatted) / params.payoutUsdt).toFixed(4)
      : "0";

  const expiresAtUnix = Number(
    payload.expiresAt ?? payload.deadline ?? Math.floor(Date.now() / 1000) + 60
  );

  const spender = (payload.allowanceTarget ??
    payload.spender ??
    PROTOCOL_CONTRACTS.PERMIT2) as Address;

  return {
    quoteId: String(payload.quoteId ?? payload.id ?? `rfq_${Date.now()}`),
    corridor,
    sellToken,
    buyToken,
    sellAmountAtomic,
    buyAmountAtomic,
    buyAmountFormatted,
    effectiveRate,
    expiresAtUnix,
    tx: {
      to,
      data,
      value: BigInt(String(txObj?.value ?? payload.value ?? "0")),
    },
    spender,
    raw: payload,
  };
}

/**
 * Builds the atomic Altana Smart Wallet call batch:
 *  1) Approve USD₮ to the Textile FX spender (Permit2 / LimitOrderReactor)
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
    throw new Error(`Textile FX firm quote ${quote.quoteId} has expired (60s window elapsed).`);
  }

  const sellAmount = BigInt(quote.sellAmountAtomic);
  const buyAmount = BigInt(quote.buyAmountAtomic);

  const approveCall: Call = {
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
