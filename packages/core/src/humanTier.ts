import { createPublicClient, http, parseAbi } from "viem";
import { celo } from "viem/chains";
import { requestRegistration } from "@selfxyz/agent-sdk";
import { getCeloRpcUrl } from "./celo.js";

/**
 * Self Agent ID as an upgrade tier for clippers.
 *
 * A clipper links a Self agent to their payout wallet by scanning their passport once in the Self app.
 * Every agent a person registers carries the same human nullifier on chain, so ClipPay can give the
 * bonus and the higher cap once per HUMAN, no matter how many wallets or channels that person uses.
 */

const SELF_API = process.env.SELF_AGENT_API_BASE?.trim() || "https://agent-api.self.xyz";
const SELF_REGISTRY = "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944" as const; // Celo mainnet
const REGISTRY_ABI = parseAbi(["function getHumanNullifier(uint256 agentId) view returns (uint256)"]);

export interface ClipperHuman {
  verified: boolean;
  agentId: number | null;
  /** Same value for every agent of the same person; null when not verified */
  humanNullifier: string | null;
}

export async function getClipperHuman(wallet: string): Promise<ClipperHuman> {
  const none: ClipperHuman = { verified: false, agentId: null, humanNullifier: null };
  const res = await fetch(`${SELF_API}/api/agent/agents/42220/${wallet}`, {
    headers: { Accept: "application/json" },
  }).catch(() => null);
  if (!res || !res.ok) return none;
  const body = (await res.json().catch(() => null)) as {
    agents?: Array<{ agentId: number; isVerified?: boolean; hasHumanProof?: boolean; isProofFresh?: boolean }>;
  } | null;
  const agent = body?.agents?.find((a) => a.isVerified && a.hasHumanProof && a.isProofFresh);
  if (!agent) return none;

  const client = createPublicClient({ chain: celo, transport: http(getCeloRpcUrl()) });
  const nullifier = await client
    .readContract({ address: SELF_REGISTRY, abi: REGISTRY_ABI, functionName: "getHumanNullifier", args: [BigInt(agent.agentId)] })
    .catch(() => 0n);
  if (!nullifier) return none;
  return { verified: true, agentId: agent.agentId, humanNullifier: nullifier.toString() };
}

/** Starts a Self registration linked to the clipper's payout wallet; the clipper opens the link in the Self app. */
export async function startClipperVerification(wallet: string): Promise<{ deepLink: string; scanUrl: string; expiresAt: string }> {
  const session = await requestRegistration({
    mode: "linked",
    network: "mainnet",
    humanAddress: wallet,
    disclosures: { minimumAge: 18 },
  });
  return { deepLink: session.deepLink, scanUrl: session.scanUrl, expiresAt: session.expiresAt };
}
