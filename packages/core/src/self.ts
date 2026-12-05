import {
  HEADERS,
  SelfAgent,
  SelfAgentVerifier,
  type VerificationResult,
} from "@selfxyz/agent-sdk";
import { getCeloRpcUrl } from "./celo.js";

/**
 * Builds the Celo Mainnet Self Agent ID verifier enforcing:
 *  - Human owner age >= 18 (ZK proof)
 *  - OFAC sanctions screening passed (ZK proof)
 *  - Sybil limit = 1 agent per unique human (kills burner clipper farms)
 *  - Per-agent rate limiting
 */
export function createClipPaySelfVerifier(): SelfAgentVerifier {
  return SelfAgentVerifier.create()
    .network("mainnet")
    .rpc(getCeloRpcUrl())
    .requireAge(18)
    .requireOFAC()
    .sybilLimit(1)
    .rateLimit({ perMinute: 15, perHour: 120 })
    .build();
}

/**
 * Verifies raw HTTP request headers + exact raw body bytes against Celo Mainnet Self Agent ID registry.
 */
export async function verifyIncomingSelfAgentRequest(params: {
  verifier: SelfAgentVerifier;
  headers: Headers;
  method: string;
  url: string;
  rawBody: string;
}): Promise<VerificationResult> {
  const signature = params.headers.get(HEADERS.SIGNATURE) ?? "";
  const timestamp = params.headers.get(HEADERS.TIMESTAMP) ?? "";
  const keytype = params.headers.get("x-self-agent-keytype") ?? undefined;
  const agentKey = params.headers.get("x-self-agent-key") ?? undefined;

  if (!signature || !timestamp) {
    return {
      valid: false,
      agentAddress: "0x0000000000000000000000000000000000000000",
      agentKey: "0x0000000000000000000000000000000000000000000000000000000000000000",
      agentId: 0n,
      agentCount: 0n,
      nullifier: 0n,
      error: `Missing required Self Agent ID headers (${HEADERS.SIGNATURE}, ${HEADERS.TIMESTAMP}). Unverified bots are blocked.`,
    };
  }

  return params.verifier.verify({
    signature,
    timestamp,
    method: params.method,
    url: params.url,
    body: params.rawBody,
    keytype,
    agentKey,
  });
}

/**
 * Creates a mainnet SelfAgent client from CLIPPER_SELF_AGENT_PRIVATE_KEY
 * (exported via `npx self-agent register export --network mainnet`).
 */
export function createClipperSelfAgent(
  privateKey: string = process.env.CLIPPER_SELF_AGENT_PRIVATE_KEY ?? ""
): SelfAgent {
  if (!privateKey) {
    throw new Error(
      "CLIPPER_SELF_AGENT_PRIVATE_KEY is required. Register on Celo Mainnet via `npx self-agent register open --network mainnet`."
    );
  }
  return new SelfAgent({
    privateKey,
    network: "mainnet",
    rpcUrl: getCeloRpcUrl(),
  });
}
