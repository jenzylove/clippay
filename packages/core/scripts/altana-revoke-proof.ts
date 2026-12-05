import "dotenv/config";
import fs from "node:fs";
import { encodeFunctionData, erc20Abi } from "viem";
import { generatePrivateKey } from "viem/accounts";
import {
  CELO_TOKENS,
  executeAltanaScopedCalls,
  loadAltanaSessionFromEnv,
  PROTOCOL_CONTRACTS,
  revokeAltanaCampaignSession,
  setupAltanaCampaignSession,
  type Hex,
} from "../src/index.js";

/**
 * Altana proof, in the order a judge wants to see it:
 *  1. Revoke the session key that made the earlier payouts (one transaction by the brand admin)
 *  2. Ask that same revoked key to run a harmless allowlisted call: it must be refused
 *  3. Grant a brand new key with the campaign limits, for real clippers from here on
 *
 * Prints the new ALTANA_SESSION_JSON and AGENT_SESSION_PRIVATE_KEY to a local file outside the repo.
 *
 * Usage (from packages/core): npx tsx scripts/altana-revoke-proof.ts <output-file>
 */
async function main() {
  const outFile = process.argv[2];
  if (!outFile) throw new Error("Pass an output file path for the new session secrets.");

  const adminKey = (process.env.ALTANA_ADMIN_PRIVATE_KEY?.trim() ||
    process.env.BRAND_ADMIN_PRIVATE_KEY?.trim()) as Hex | undefined;
  const oldSession = loadAltanaSessionFromEnv();
  if (!adminKey || !oldSession) throw new Error("Admin key and current Altana session are required.");

  // GRANT_ONLY=1 skips steps 1 and 2 when the revoke already happened.
  const grantOnly = process.env.GRANT_ONLY === "1";
  let revoke: Awaited<ReturnType<typeof revokeAltanaCampaignSession>> = { revoked: false, txHash: undefined, celoscanUrl: null };
  if (!grantOnly) {
    console.log("1) Revoking the current session key", oldSession.publicKey.slice(0, 20), "...");
    revoke = await revokeAltanaCampaignSession({ adminPrivateKey: adminKey, session: oldSession });
    console.log("   revoked:", revoke.revoked, revoke.celoscanUrl);
    if (!revoke.revoked) throw new Error("Revoke did not complete; stopping before anything else.");
  }

  console.log("2) Asking the revoked key to run an allowlisted call (USD₮ approve 0 to Permit2)...");
  let refusal = "";
  if (!grantOnly) try {
    await executeAltanaScopedCalls({
      session: oldSession,
      calls: [
        {
          to: CELO_TOKENS.USDT.address,
          data: encodeFunctionData({
            abi: erc20Abi,
            functionName: "approve",
            args: [PROTOCOL_CONTRACTS.PERMIT2, 0n],
          }),
          value: 0n,
        },
      ],
    });
    refusal = "UNEXPECTED: the revoked key was still able to act.";
  } catch (err) {
    refusal = err instanceof Error ? err.message : String(err);
  }
  console.log("   result:", refusal.slice(0, 300));

  console.log("3) Granting a new session key with the campaign limits...");
  const newAgentKey = generatePrivateKey();
  const grant = await setupAltanaCampaignSession({
    adminPrivateKey: adminKey,
    agentSessionPrivateKey: newAgentKey,
    dailyCapUsdt: 10,
    maxPerClipUsdt: 3,
    expiryDays: 14,
  });
  console.log("   granted:", grant.celoscanUrl);

  fs.writeFileSync(
    outFile,
    JSON.stringify(
      {
        revokeTx: revoke.txHash,
        revokedKey: oldSession.publicKey,
        refusalAfterRevoke: refusal,
        grantTx: grant.txHash,
        newKeyHash: grant.grantResult.keyHash,
        ALTANA_SESSION_JSON: JSON.stringify(grant.serializedSession),
        AGENT_SESSION_PRIVATE_KEY: newAgentKey,
      },
      null,
      2
    )
  );
  console.log("Wrote new session secrets to", outFile);
}

main().catch((err) => {
  console.error("Altana revoke proof failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
