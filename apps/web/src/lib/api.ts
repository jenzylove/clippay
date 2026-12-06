export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "";

export type LocalCurrency = "cNGN" | "IDRX" | "wBRL" | "wARS" | "wMXN" | "wCOP";

export interface HealthResponse {
  ok: boolean;
  chainId: number;
  network: string;
  rpcHealthy: boolean;
  blockNumber: string | null;
  builderCode: string;
  contracts: Record<string, string>;
  erc8004: {
    payoutAgentId: string | null;
    verifierAgentId: string | null;
    clipperAgentId: string | null;
  };
  altana: {
    configured: boolean;
    walletAddress: string | null;
    usdtBalance: string | null;
    usdcBalance: string | null;
    sessionExpiry: number | null;
  };
  integrations: {
    youtubeApiConfigured: boolean;
    x402ApiKeyConfigured: boolean;
    textileApiKeyConfigured: boolean;
    selfClipperKeyConfigured: boolean;
  };
}

export interface CorridorRate {
  currency: LocalCurrency;
  name: string;
  region: string;
  tokenAddress: string;
  corridor: string;
  indicativeRatePerUsdt: string | null;
  available: boolean;
  error?: string;
}

export interface Campaign {
  id: string;
  title: string;
  brandName: string;
  sourceVideoUrl: string;
  requiredTag: string;
  ratePer1kUsdt: number;
  maxPerClipUsdt: number;
  totalBudgetUsdt: number;
  spentUsdt: number;
  altanaWalletAddress: string;
  altanaSessionId: string;
  sessionStatus: "active" | "revoked" | "expired" | "awaiting_funds";
  expiryUnix: number;
  allowPreExistingVideo: boolean;
  createdAt: string;
  postBonusUsdt?: number;
  minChannelAgeDays?: number;
  minChannelSubscribers?: number;
  unverifiedMaxPerClipUsdt?: number;
  funderWallet?: string;
  fundingTxHash?: string;
}

export interface Submission {
  id: string;
  campaignId: string;
  videoId: string;
  videoUrl: string;
  videoTitle: string;
  channelTitle: string;
  thumbnailUrl: string;
  clipperAgentId: string;
  clipperWallet: string;
  payoutCurrency: LocalCurrency;
  settledInMs?: number;
  verifiedViews: number;
  paidDeltaViews: number;
  payoutUsdt: number;
  payoutLocalFormatted: string;
  status: "paid" | "rejected" | "reverted_by_altana";
  rejectionReason: string | null;
  x402FeeWaived: boolean;
  x402TxHash: string | null;
  textileTxHash: string | null;
  erc8004TxHash: string | null;
  erc8021Verified: boolean;
  createdAt: string;
}

export interface ProofItem {
  id: string;
  category: string;
  label: string;
  txHash: string | null;
  celoscanUrl: string | null;
  erc8021Verified: boolean;
  detailsJson: string;
  createdAt: string;
}

export const BRAND_KEY_STORAGE = "clippay_brand_key";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const brandKey =
    typeof window !== "undefined" ? window.localStorage.getItem(BRAND_KEY_STORAGE) : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(brandKey ? { "x-clippay-admin": brandKey } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === "string" ? data.error : "Something went wrong. Please try again.";
    const err = new Error(msg) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}
