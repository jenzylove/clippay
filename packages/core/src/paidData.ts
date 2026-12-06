import crypto from "node:crypto";
import { privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";

/**
 * The agent's paid data reads (TikTok, Instagram, X) through the usebuy gateway, paid per call over x402 v1
 * from a small dedicated data budget wallet. Each read costs about half a cent.
 */

const TRANSFER_WITH_AUTHORIZATION_TYPES = {
  TransferWithAuthorization: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "validAfter", type: "uint256" },
    { name: "validBefore", type: "uint256" },
    { name: "nonce", type: "bytes32" },
  ],
} as const;

interface V1Requirement {
  scheme: string;
  network: string;
  maxAmountRequired: string;
  payTo: Hex;
  asset: Hex;
  maxTimeoutSeconds: number;
  extra?: { name?: string; version?: string };
}

const CELO_USDC = "0xcebA9300f2b948710d2653dD7B07f33A8B32118C".toLowerCase();

export async function paidGatewayCall<T = unknown>(url: string, body: unknown): Promise<{ data: T; paidAtomic: string }> {
  try {
    return await paidGatewayCallOnce<T>(url, body);
  } catch (err) {
    // The provider sometimes fails a read without taking the payment; try once more with a fresh authorization
    const msg = err instanceof Error ? err.message : "";
    if (/"paymentSettled":false/.test(msg) && /"retryable":true/.test(msg)) return paidGatewayCallOnce<T>(url, body);
    throw err;
  }
}

async function paidGatewayCallOnce<T>(url: string, body: unknown): Promise<{ data: T; paidAtomic: string }> {
  const key = process.env.DATA_WALLET_PRIVATE_KEY?.trim() as Hex | undefined;
  if (!key) throw new Error("DATA_WALLET_PRIVATE_KEY is not set");
  const account = privateKeyToAccount(key);
  const init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };

  const first = await fetch(url, init);
  if (first.status !== 402) {
    if (!first.ok) throw new Error(`gateway ${first.status}`);
    return { data: (await first.json()) as T, paidAtomic: "0" };
  }
  const challenge = (await first.json()) as { x402Version?: number; accepts?: V1Requirement[] };
  const req = (challenge.accepts ?? []).find((a) => a.network === "celo" && a.asset.toLowerCase() === CELO_USDC);
  // Price ceiling: a read costs well under a cent, so refuse anything above 1 cent (USDC has 6 decimals)
  if (req && BigInt(req.maxAmountRequired) > 10_000n) throw new Error("The data price is higher than expected, so the agent did not pay.");
  if (!req || !req.extra?.name || !req.extra?.version) throw new Error("gateway offered no payable Celo USDC option");

  const now = Math.floor(Date.now() / 1000);
  const authorization = {
    from: account.address,
    to: req.payTo,
    value: req.maxAmountRequired,
    validAfter: "0",
    validBefore: String(now + Math.max(req.maxTimeoutSeconds, 30)),
    nonce: `0x${crypto.randomBytes(32).toString("hex")}` as Hex,
  };
  const signature = await account.signTypedData({
    domain: { name: req.extra.name, version: req.extra.version, chainId: 42220, verifyingContract: req.asset },
    types: TRANSFER_WITH_AUTHORIZATION_TYPES,
    primaryType: "TransferWithAuthorization",
    message: {
      from: authorization.from,
      to: authorization.to,
      value: BigInt(authorization.value),
      validAfter: 0n,
      validBefore: BigInt(authorization.validBefore),
      nonce: authorization.nonce,
    },
  });
  const header = Buffer.from(
    JSON.stringify({
      x402Version: challenge.x402Version ?? 1,
      scheme: req.scheme,
      network: req.network,
      payload: { signature, authorization },
    })
  ).toString("base64");

  const paid = await fetch(url, { ...init, headers: { ...init.headers, "X-PAYMENT": header } });
  if (!paid.ok) throw new Error(`gateway ${paid.status}: ${(await paid.text()).slice(0, 300)}`);
  return { data: (await paid.json()) as T, paidAtomic: req.maxAmountRequired };
}
