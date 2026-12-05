import {
  decodeEventLog,
  keccak256,
  parseAbi,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import {
  auditTxAttribution,
  createAttributedWalletClient,
  createCeloPublicClient,
  getCeloscanTxUrl,
  type CeloPublicClient,
} from "./celo.js";
import { PROTOCOL_CONTRACTS, X402_CONFIG } from "./constants.js";

export const ERC8004_IDENTITY_ABI = parseAbi([
  "function register(string agentURI) external returns (uint256 agentId)",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "function balanceOf(address owner) external view returns (uint256)",
  "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)",
]);

export const ERC8004_REPUTATION_ABI = parseAbi([
  "function giveFeedback(uint256 agentId, int128 value, uint8 valueDecimals, string tag1, string tag2, string endpoint, string feedbackURI, bytes32 feedbackHash) external",
  "event NewFeedback(uint256 indexed agentId, address indexed clientAddress, uint64 feedbackIndex, int128 value, uint8 valueDecimals, string indexed indexedTag1, string tag1, string tag2, string endpoint, string feedbackURI, bytes32 feedbackHash)",
]);

export interface AgentCardDocument {
  type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1";
  name: string;
  description: string;
  image?: string;
  services: Array<{
    name: string;
    endpoint: string;
    version?: string;
  }>;
  supportedTrust?: string[];
  active: boolean;
}

export function encodeAgentCardDataUri(card: AgentCardDocument): string {
  const json = JSON.stringify(card);
  const base64 = Buffer.from(json, "utf8").toString("base64");
  return `data:application/json;base64,${base64}`;
}

export interface RegisteredAgentResult {
  agentId: bigint;
  txHash: Hex;
  celoscanUrl: string;
  ownerAddress: Address;
  agentURI: string;
  erc8021Verified: boolean;
}

/**
 * Registers an AI agent on Celo Mainnet's ERC-8004 IdentityRegistry (0x8004A169...)
 * with ERC-8021 attribution tags attached.
 */
export async function registerErc8004Identity(params: {
  privateKey: Hex;
  card: AgentCardDocument;
}): Promise<RegisteredAgentResult> {
  const publicClient = createCeloPublicClient();
  const walletClient = createAttributedWalletClient(params.privateKey);
  const agentURI = encodeAgentCardDataUri(params.card);

  const txHash = await walletClient.writeContract({
    address: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
    abi: ERC8004_IDENTITY_ABI,
    functionName: "register",
    args: [agentURI],
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`ERC-8004 register() reverted in tx ${txHash}`);
  }

  let agentId = 0n;
  let ownerAddress: Address | null = null;
  for (const log of receipt.logs) {
    if (
      log.address.toLowerCase() !==
      PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY.toLowerCase()
    ) {
      continue;
    }
    try {
      const parsed = decodeEventLog({
        abi: ERC8004_IDENTITY_ABI,
        data: log.data,
        topics: log.topics as [Hex, ...Hex[]],
      });
      if (parsed.eventName === "Transfer") {
        agentId = parsed.args.tokenId;
        ownerAddress = parsed.args.to;
        break;
      }
    } catch {
      // Ignore unrelated logs
    }
  }

  if (agentId === 0n) {
    throw new Error(`Registered ERC-8004 agent in tx ${txHash}, but could not parse Transfer tokenId.`);
  }

  if (!ownerAddress) {
    ownerAddress = await publicClient.readContract<Address>({
      address: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
      abi: ERC8004_IDENTITY_ABI,
      functionName: "ownerOf",
      args: [agentId],
    });
  }

  const attribution = await auditTxAttribution(txHash, publicClient);

  return {
    agentId,
    txHash,
    celoscanUrl: getCeloscanTxUrl(txHash),
    ownerAddress,
    agentURI,
    erc8021Verified: attribution.verified,
  };
}

export async function verifyErc8004AgentOnChain(
  agentId: bigint,
  client: CeloPublicClient = createCeloPublicClient()
): Promise<{ exists: boolean; owner: Address | null; tokenURI: string | null }> {
  try {
    const [owner, tokenURI] = await Promise.all([
      client.readContract<Address>({
        address: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
        abi: ERC8004_IDENTITY_ABI,
        functionName: "ownerOf",
        args: [agentId],
      }),
      client.readContract<string>({
        address: PROTOCOL_CONTRACTS.ERC8004_IDENTITY_REGISTRY,
        abi: ERC8004_IDENTITY_ABI,
        functionName: "tokenURI",
        args: [agentId],
      }),
    ]);
    return { exists: true, owner, tokenURI };
  } catch {
    return { exists: false, owner: null, tokenURI: null };
  }
}

/**
 * Records a verified clip-payout reputation attestation on Celo Mainnet's ERC-8004 ReputationRegistry.
 */
export async function recordCreatorReputationOnChain(params: {
  privateKey: Hex;
  targetAgentId: bigint;
  score: number; // e.g. 95 out of 100
  tag1: string;
  tag2: string;
  endpoint: string;
  feedbackEvidence: Record<string, unknown>;
}): Promise<{ txHash: Hex; celoscanUrl: string; erc8021Verified: boolean }> {
  const publicClient = createCeloPublicClient();
  const walletClient = createAttributedWalletClient(params.privateKey);

  const feedbackJson = JSON.stringify(params.feedbackEvidence);
  const feedbackURI = `data:application/json;base64,${Buffer.from(
    feedbackJson,
    "utf8"
  ).toString("base64")}`;
  const feedbackHash = keccak256(toBytes(feedbackJson));

  const txHash = await walletClient.writeContract({
    address: PROTOCOL_CONTRACTS.ERC8004_REPUTATION_REGISTRY,
    abi: ERC8004_REPUTATION_ABI,
    functionName: "giveFeedback",
    args: [
      params.targetAgentId,
      BigInt(Math.round(params.score * 100)),
      2,
      params.tag1,
      params.tag2,
      params.endpoint,
      feedbackURI,
      feedbackHash,
    ],
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`ERC-8004 giveFeedback() reverted in tx ${txHash}`);
  }

  const attribution = await auditTxAttribution(txHash, publicClient);
  return {
    txHash,
    celoscanUrl: getCeloscanTxUrl(txHash),
    erc8021Verified: attribution.verified,
  };
}

/**
 * Checks whether a creator qualifies for Tier 2 ($0.02 x402 verification fee waiver)
 * by combining on-chain ERC-8004 identity verification with verified paid clip history.
 */
export async function evaluateCreatorTier(params: {
  agentId: bigint;
  localVerifiedPaidCount: number;
  selfVerifiedOnChain?: boolean;
  client?: CeloPublicClient;
}): Promise<{
  tier: 1 | 2;
  feeWaived: boolean;
  erc8004Registered: boolean;
  verifiedClipsCount: number;
}> {
  const onChain = await verifyErc8004AgentOnChain(
    params.agentId,
    params.client ?? createCeloPublicClient()
  );
  const erc8004Registered = onChain.exists || Boolean(params.selfVerifiedOnChain);
  const feeWaived =
    erc8004Registered &&
    params.localVerifiedPaidCount >= X402_CONFIG.TIER2_MIN_REPUTATION_FEEDBACK;

  return {
    tier: feeWaived ? 2 : 1,
    feeWaived,
    erc8004Registered,
    verifiedClipsCount: params.localVerifiedPaidCount,
  };
}
