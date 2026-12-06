import {
  codeFromHostname,
  codeFromRepo,
  toDataSuffix,
  verifyTx,
  withAttribution,
  type DecodedSuffix,
} from "@celo/attribution-tags";
import {
  createPublicClient,
  createWalletClient,
  erc20Abi,
  formatEther,
  formatUnits,
  http,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import {
  CELO_MAINNET_RPC_DEFAULT,
  CELOSCAN_BASE_URL,
  CELO_TOKENS,
} from "./constants.js";

export { encodeFunctionData, erc20Abi, parseAbi } from "viem";

const decimalsCache = new Map<string, number>();

export function getCeloRpcUrl(): string {
  return process.env.CELO_RPC_URL || CELO_MAINNET_RPC_DEFAULT;
}

/**
 * Deterministic ERC-8021 attribution builder code derived from the public GitHub repo
 * (or APP_HOSTNAME override). Used on both direct viem txs, Altana intents, and x402 headers.
 */
export function getBuilderCode(): string {
  // The attribution tag the hackathon issued at enrollment wins over any derived code
  const issued = process.env.CELO_ATTRIBUTION_TAG?.trim();
  if (issued) return issued;
  const host = process.env.APP_HOSTNAME?.trim();
  if (host) {
    return codeFromHostname(host);
  }
  return codeFromRepo("jenzylove/clippay");
}

export function getBuilderDataSuffix(): Hex {
  return toDataSuffix(getBuilderCode()) as Hex;
}

export function getCeloscanTxUrl(txHash: string): string {
  return `${CELOSCAN_BASE_URL}/tx/${txHash}`;
}

export function getCeloscanAddressUrl(address: string): string {
  return `${CELOSCAN_BASE_URL}/address/${address}`;
}

export interface CeloPublicClient {
  getBlockNumber: () => Promise<bigint>;
  getBalance: (args: { address: Address }) => Promise<bigint>;
  readContract: <T = unknown>(args: Record<string, unknown>) => Promise<T>;
  simulateContract: (args: Record<string, unknown>) => Promise<{ result: unknown }>;
  getTransaction: (args: { hash: Hex }) => Promise<{ input?: string; to?: string | null } | null>;
  getTransactionReceipt: (args: { hash: Hex }) => Promise<{
    status: string;
    logs: readonly { address: Address; topics: readonly Hex[]; data: Hex }[];
  }>;
  waitForTransactionReceipt: (args: { hash: Hex }) => Promise<{
    status: string;
    logs: readonly { address: Address; topics: readonly Hex[]; data: Hex }[];
  }>;
  getLogs: (args: Record<string, unknown>) => Promise<
    Array<{ transactionHash: Hex | null; args: { from?: Address; to?: Address; value?: bigint } }>
  >;
}

export function createCeloPublicClient(): CeloPublicClient {
  return createPublicClient({
    chain: celo,
    transport: http(getCeloRpcUrl()),
  }) as unknown as CeloPublicClient;
}

export interface AttributedWalletClient {
  sendTransaction: (args: Record<string, unknown>) => Promise<Hex>;
  writeContract: (args: Record<string, unknown>) => Promise<Hex>;
}

export function createAttributedWalletClient(privateKey: Hex): AttributedWalletClient {
  const account = privateKeyToAccount(privateKey);
  const code = getBuilderCode();
  const baseClient = createWalletClient({
    account,
    chain: celo,
    transport: http(getCeloRpcUrl()),
  });
  return baseClient.extend(withAttribution(code)) as unknown as AttributedWalletClient;
}

/**
 * Dynamically reads ERC-20 decimals from Celo Mainnet and caches in-process.
 */
export async function getTokenDecimals(
  tokenAddress: Address,
  client: CeloPublicClient = createCeloPublicClient()
): Promise<number> {
  const key = tokenAddress.toLowerCase();
  const cached = decimalsCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const known = Object.values(CELO_TOKENS).find(
    (t) => t.address.toLowerCase() === key
  );

  try {
    const dec = await client.readContract({
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "decimals",
    });
    const numeric = Number(dec);
    decimalsCache.set(key, numeric);
    return numeric;
  } catch {
    if (known) {
      return known.fallbackDecimals;
    }
    throw new Error(`Unable to read decimals() for token ${tokenAddress} on Celo Mainnet`);
  }
}

export async function getTokenBalance(
  tokenAddress: Address,
  owner: Address,
  client: CeloPublicClient = createCeloPublicClient()
): Promise<{ raw: bigint; decimals: number; formatted: string }> {
  const [raw, decimals] = await Promise.all([
    client.readContract<bigint>({
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [owner],
    }),
    getTokenDecimals(tokenAddress, client),
  ]);

  return {
    raw,
    decimals,
    formatted: formatUnits(raw, decimals),
  };
}

export function getAddressFromPrivateKey(privateKey: Hex): Address {
  return privateKeyToAccount(privateKey).address;
}

export async function getNativeCeloBalance(
  owner: Address,
  client: CeloPublicClient = createCeloPublicClient()
): Promise<{ raw: bigint; formatted: string }> {
  const raw = await client.getBalance({ address: owner });
  return { raw, formatted: formatEther(raw) };
}

export function toAtomicUnits(amount: string | number, decimals: number): bigint {
  const str = typeof amount === "number" ? amount.toFixed(Math.min(decimals, 8)) : amount;
  return parseUnits(str, decimals);
}

/**
 * Verifies on-chain ERC-8021 attribution suffix for a Celo Mainnet transaction hash
 * (supports both standard txs and Altana Orchestrator relayed intents).
 */
export async function auditTxAttribution(
  txHash: Hex,
  client: CeloPublicClient = createCeloPublicClient()
): Promise<{ verified: boolean; decoded: DecodedSuffix | null }> {
  const decoded = await verifyTx({
    client: client as Parameters<typeof verifyTx>[0]["client"],
    hash: txHash,
  });

  if (!decoded || decoded.codes.length === 0) {
    return { verified: false, decoded: null };
  }

  return { verified: true, decoded };
}
