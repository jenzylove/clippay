export const CELO_MAINNET_CHAIN_ID = 42220 as const;
export const CELO_MAINNET_RPC_DEFAULT = "https://forno.celo.org";
export const CELOSCAN_BASE_URL = "https://celoscan.io";

/**
 * Verified Celo Mainnet (42220) token contract addresses.
 * Decimals are read dynamically on-chain via viem (fallbackDecimals used only for display defaults).
 */
export const CELO_TOKENS = {
  USDT: {
    symbol: "USDT",
    displaySymbol: "USD₮",
    name: "Tether USD",
    address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e" as `0x${string}`,
    fallbackDecimals: 6,
    region: "Global",
    flag: "US",
  },
  USDC: {
    symbol: "USDC",
    displaySymbol: "USDC",
    name: "USD Coin",
    address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C" as `0x${string}`,
    fallbackDecimals: 6,
    region: "Global",
    flag: "US",
  },
  cNGN: {
    symbol: "cNGN",
    displaySymbol: "cNGN",
    name: "Nigerian Naira",
    address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f" as `0x${string}`,
    fallbackDecimals: 6,
    region: "Nigeria",
    flag: "NG",
  },
  IDRX: {
    symbol: "IDRX",
    displaySymbol: "IDRX",
    name: "Indonesian Rupiah",
    address: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22" as `0x${string}`,
    fallbackDecimals: 2,
    region: "Indonesia",
    flag: "ID",
  },
  wBRL: {
    symbol: "wBRL",
    displaySymbol: "wBRL",
    name: "Brazilian Real",
    address: "0xd76f5faf6888e24d9f04bf92a0c8b921fe4390e0" as `0x${string}`,
    fallbackDecimals: 18,
    region: "Brazil",
    flag: "BR",
  },
  wARS: {
    symbol: "wARS",
    displaySymbol: "wARS",
    name: "Argentine Peso",
    address: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D" as `0x${string}`,
    fallbackDecimals: 18,
    region: "Argentina",
    flag: "AR",
  },
  wMXN: {
    symbol: "wMXN",
    displaySymbol: "wMXN",
    name: "Mexican Peso",
    address: "0x337E7456B420bD3481e7FA61fA9850343d610d34" as `0x${string}`,
    fallbackDecimals: 18,
    region: "Mexico",
    flag: "MX",
  },
  wCOP: {
    symbol: "wCOP",
    displaySymbol: "wCOP",
    name: "Colombian Peso",
    address: "0x8a1D45e102e886510e891d2Ec656a708991e2D76" as `0x${string}`,
    fallbackDecimals: 18,
    region: "Colombia",
    flag: "CO",
  },
} as const;

export type SupportedLocalCurrency = "cNGN" | "IDRX" | "wBRL" | "wARS" | "wMXN" | "wCOP";

export const LOCAL_CORRIDOR_SYMBOLS: readonly SupportedLocalCurrency[] = [
  "cNGN",
  "IDRX",
  "wBRL",
  "wARS",
  "wMXN",
  "wCOP",
] as const;

/**
 * Verified Celo Mainnet (42220) Protocol Contracts
 */
export const PROTOCOL_CONTRACTS = {
  TEXTILE_LIMIT_ORDER_REACTOR: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3" as `0x${string}`,
  PERMIT2: "0x000000000022D473030F116dDEE9F6B43aC78BA3" as `0x${string}`,
  ERC8004_IDENTITY_REGISTRY: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432" as `0x${string}`,
  ERC8004_REPUTATION_REGISTRY: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63" as `0x${string}`,
} as const;

export const X402_CONFIG = {
  MAINNET_FACILITATOR_URL: "https://api.x402.celo.org",
  MAINNET_NETWORK: "eip155:42220" as const,
  /** $0.02 USDC anti-spam verification fee for unranked Tier 1 clippers (6 decimals) */
  ANTI_SPAM_FEE_USDC_ATOMIC: "20000",
  ANTI_SPAM_FEE_USD: 0.02,
  /** Verified clippers with >= 1 confirmed ERC-8004 feedback unlock Tier 2 fee waiver */
  TIER2_MIN_REPUTATION_FEEDBACK: 1,
} as const;

export const TEXTILE_CONFIG = {
  API_BASE_URL: "https://api.textilecredit.com/v2",
} as const;
