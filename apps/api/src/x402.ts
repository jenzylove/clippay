import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import { decodePaymentSignatureHeader, encodePaymentRequiredHeader, encodePaymentResponseHeader } from "@x402/core/http";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import type { PaymentRequirements } from "@x402/core/types";
import { CELO_TOKENS, createCeloPublicClient, getBuilderCode, parseAbi, X402_CONFIG } from "@clippay/core";
import type { Context } from "hono";

let cachedUsdcEip712Name: string | null = null;

async function getUsdcEip712Name(): Promise<string> {
  if (cachedUsdcEip712Name) return cachedUsdcEip712Name;
  try {
    const client = createCeloPublicClient();
    const name = await client.readContract<string>({
      address: CELO_TOKENS.USDC.address,
      abi: parseAbi(["function name() view returns (string)"]),
      functionName: "name",
    });
    if (name && name.trim().length > 0) {
      cachedUsdcEip712Name = name.trim();
      return cachedUsdcEip712Name;
    }
  } catch {
    // Fallback to standard Circle FiatTokenV2_2 Celo USDC domain name
  }
  return "USDC";
}

export interface X402VerificationResult {
  paid: boolean;
  waived: boolean;
  txHash: string | null;
  payer: string | null;
  responseHeaders?: Record<string, string>;
  challengeStatus?: 402;
  challengeBody?: Record<string, unknown>;
}

/**
 * Configures Celo Mainnet's native x402 Facilitator client (`https://api.x402.celo.org`)
 * with Bearer X402_API_KEY auth for /verify and /settle.
 */
export function createCeloX402Server(): {
  facilitator: HTTPFacilitatorClient;
  resourceServer: x402ResourceServer;
} {
  const facilitatorUrl =
    process.env.X402_FACILITATOR_URL || X402_CONFIG.MAINNET_FACILITATOR_URL;
  const apiKey = process.env.X402_API_KEY?.trim();

  const facilitator = new HTTPFacilitatorClient({
    url: facilitatorUrl,
    createAuthHeaders: apiKey
      ? async () => {
          const headers = { Authorization: `Bearer ${apiKey}` };
          return {
            verify: headers,
            settle: headers,
            supported: headers,
          };
        }
      : undefined,
  });

  const resourceServer = new x402ResourceServer(facilitator).register(
    X402_CONFIG.MAINNET_NETWORK,
    new ExactEvmScheme()
  );

  return { facilitator, resourceServer };
}

/**
 * Builds an explicit Celo Mainnet x402 PaymentRequirements object ($0.02 USDC)
 * including the ERC-8021 `builder-code` extension so settlements preserve attribution.
 */
export function buildClipVerifyPaymentRequirements(
  payTo: string,
  usdcEip712Name: string = "USDC"
): PaymentRequirements {
  return {
    scheme: "exact",
    network: X402_CONFIG.MAINNET_NETWORK,
    asset: CELO_TOKENS.USDC.address,
    amount: X402_CONFIG.ANTI_SPAM_FEE_USDC_ATOMIC,
    payTo,
    maxTimeoutSeconds: 300,
    extra: {
      name: usdcEip712Name,
      version: "2",
      "builder-code": {
        code: getBuilderCode(),
      },
    },
  };
}

/**
 * Enforces HTTP 402 payment on `/api/verify-clip` via Celo Mainnet facilitator (`api.x402.celo.org`),
 * while automatically waiving the $0.02 USDC anti-spam fee for Tier 2 ERC-8004 verified creators.
 */
export async function enforceX402OrWaive(params: {
  c: Context;
  feeWaived: boolean;
  facilitator: HTTPFacilitatorClient;
}): Promise<X402VerificationResult> {
  if (params.feeWaived) {
    return {
      paid: true,
      waived: true,
      txHash: null,
      payer: null,
    };
  }

  const payTo = process.env.X402_PAY_TO?.trim() || process.env.ALTANA_WALLET_ADDRESS?.trim();
  if (!payTo) {
    throw new Error(
      "X402_PAY_TO (or ALTANA_WALLET_ADDRESS) must be configured to receive x402 anti-spam verification fees on Celo Mainnet."
    );
  }

  const usdcName = await getUsdcEip712Name();
  const requirements = buildClipVerifyPaymentRequirements(payTo, usdcName);
  const paymentHeader =
    params.c.req.header("PAYMENT-SIGNATURE") ??
    params.c.req.header("payment-signature") ??
    params.c.req.header("X-PAYMENT") ??
    params.c.req.header("x-payment");

  if (!paymentHeader) {
    const paymentRequiredPayload = {
      x402Version: 2,
      error: "Payment Required: $0.02 USDC anti-spam clip verification fee on Celo Mainnet (waived for Tier 2 ERC-8004 creators).",
      resource: {
        url: params.c.req.url,
        description: "ClipPay YouTube Shorts ownership, brand-rule & bot-view verification",
        mimeType: "application/json",
      },
      accepts: [requirements],
      extensions: {
        "builder-code": {
          code: getBuilderCode(),
        },
      },
    };

    return {
      paid: false,
      waived: false,
      txHash: null,
      payer: null,
      challengeStatus: 402,
      responseHeaders: {
        "PAYMENT-REQUIRED": encodePaymentRequiredHeader(
          paymentRequiredPayload as Parameters<typeof encodePaymentRequiredHeader>[0]
        ),
      },
      challengeBody: paymentRequiredPayload,
    };
  }

  const decodedPayload = decodePaymentSignatureHeader(paymentHeader);
  const verifyResult = await params.facilitator.verify(decodedPayload, requirements);
  if (!verifyResult.isValid) {
    return {
      paid: false,
      waived: false,
      txHash: null,
      payer: verifyResult.payer ?? null,
      challengeStatus: 402,
      challengeBody: {
        x402Version: 2,
        error: `x402 payment verification failed: ${verifyResult.invalidReason ?? "invalid signature"}`,
        accepts: [requirements],
      },
    };
  }

  const settleResult = await params.facilitator.settle(decodedPayload, requirements);
  if (!settleResult.success) {
    return {
      paid: false,
      waived: false,
      txHash: null,
      payer: settleResult.payer ?? null,
      challengeStatus: 402,
      challengeBody: {
        x402Version: 2,
        error: `x402 settlement failed on Celo Mainnet: ${settleResult.errorReason ?? settleResult.errorMessage ?? "unknown error"}`,
        accepts: [requirements],
      },
    };
  }

  return {
    paid: true,
    waived: false,
    txHash: settleResult.transaction ?? null,
    payer: settleResult.payer ?? null,
    responseHeaders: {
      "PAYMENT-RESPONSE": encodePaymentResponseHeader(settleResult),
    },
  };
}
