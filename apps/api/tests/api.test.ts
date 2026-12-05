import { describe, expect, it } from "vitest";
import app from "../src/index.js";

describe("ClipPay Hono API (Self Agent ID + x402 + Guardrails)", () => {
  it("blocks unverified bot submissions to /api/verify-clip with HTTP 403", async () => {
    const res = await app.fetch(
      new Request("http://localhost:4000/api/verify-clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: "camp_demo",
          videoUrl: "https://www.youtube.com/shorts/dQw4w9WgXcQ",
          clipperWallet: "0x000000000000000000000000000000000000dEaD",
          payoutCurrency: "cNGN",
        }),
      })
    );

    expect(res.status).toBe(403);
    const json = (await res.json()) as { code?: string; error?: string };
    expect(json.code).toBe("SELF_UNVERIFIED_AGENT");
    expect(json.error).toContain("Self Agent ID");
  });

  it("returns ERC-8021 builder code and canonical Celo Mainnet contracts from /api/proofs", async () => {
    const res = await app.fetch(new Request("http://localhost:4000/api/proofs"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      builderCode: string;
      contracts: Record<string, string>;
      proofs: unknown[];
    };
    expect(json.builderCode).toMatch(/^celo_[a-f0-9]+$/);
    expect(json.contracts.ERC8004_IDENTITY_REGISTRY).toBe(
      "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432"
    );
    expect(json.contracts.TEXTILE_LIMIT_ORDER_REACTOR).toBe(
      "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3"
    );
    expect(Array.isArray(json.proofs)).toBe(true);
  });

  it("rejects malformed campaign creation payloads with HTTP 400", async () => {
    const res = await app.fetch(
      new Request("http://localhost:4000/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "x" }),
      })
    );
    expect(res.status).toBe(400);
  });
});
