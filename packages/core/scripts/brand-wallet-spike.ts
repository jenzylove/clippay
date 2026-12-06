import "dotenv/config";
import { createWalletClient, encodeFunctionData, erc20Abi, http, publicActions } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { createHeadlessPasskey, signerFromPrivateKey } from "@altananetwork/sdk";
import { CELO_TOKENS, CELO_MAINNET_CHAIN_ID, createAltanaCeloClient } from "../src/index.js";

/**
 * Spike: can a brand keep its budget in its OWN passkey Altana wallet, grant the ClipPay agent a capped key
 * with fees paid in USD₮, and can the agent then pay out of it?
 * Uses a headless passkey, which signs exactly like the browser passkey.
 */
const USDT = CELO_TOKENS.USDT.address;
const FUND = 1_150_000n; // 1.15 USD₮

async function main() {
  const client = createAltanaCeloClient();
  const passkey = createHeadlessPasskey();
  const brand = await client.createWallet({ signer: passkey });
  console.log("brand wallet", brand.address);
  // Never fund a wallet whose only key lives in memory: refuse unless the passkey can be persisted.
  if (!process.env.ALLOW_EPHEMERAL_BRAND_WALLET) {
    throw new Error("Refusing to fund a wallet whose passkey is not persisted. Persist the credential first.");
  }

  const vault = privateKeyToAccount(process.env.ALTANA_ADMIN_PRIVATE_KEY as `0x${string}`);
  const vc = createWalletClient({ account: vault, chain: celo, transport: http(process.env.CELO_RPC_URL || "https://forno.celo.org") }).extend(publicActions);
  const fundHash = await vc.writeContract({ address: USDT, abi: erc20Abi, functionName: "transfer", args: [brand.address, FUND] });
  await vc.waitForTransactionReceipt({ hash: fundHash });
  console.log("funded brand with 1.15 USDT", fundHash);

  const agentKey = generatePrivateKey();
  const permissions = {
    calls: [{ to: USDT }],
    spend: [{ token: USDT, limit: FUND, period: "day" as const }],
  };
  try {
    const quote = await client.quoteGrantSession({ wallet: brand, signer: passkey, chainId: CELO_MAINNET_CHAIN_ID, permissions, expiry: Math.floor(Date.now() / 1000) + 86400, register: false, feeToken: USDT } as never);
    console.log("grant quote", JSON.stringify(quote, (_k, v) => (typeof v === "bigint" ? v.toString() : v)).slice(0, 600));
  } catch (e) {
    console.log("quote failed:", e instanceof Error ? e.message.split("\n")[0] : e);
  }

  const session = await client.grantSession({
    wallet: brand,
    signer: passkey,
    sessionSigner: signerFromPrivateKey(agentKey),
    chainId: CELO_MAINNET_CHAIN_ID,
    expiry: Math.floor(Date.now() / 1000) + 86400,
    permissions,
    register: false,
    feeToken: USDT,
  } as never);
  console.log("grant", (session as { status?: string }).status, (session as { transactionHash?: string }).transactionHash);

  const bal = await vc.readContract({ address: USDT, abi: erc20Abi, functionName: "balanceOf", args: [brand.address] });
  console.log("brand USDT after grant", Number(bal) / 1e6);

  const pay = (bal * 9n) / 10n;
  const res = await client.execute({
    session,
    chainId: CELO_MAINNET_CHAIN_ID,
    calls: [{ to: USDT, value: 0n, data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [vault.address, pay] }) }],
  });
  console.log("agent paid", Number(pay) / 1e6, "USDT out of the brand wallet:", res.transactionHash);
  const after = await vc.readContract({ address: USDT, abi: erc20Abi, functionName: "balanceOf", args: [brand.address] });
  console.log("brand USDT left", Number(after) / 1e6);
}

main().catch((e) => {
  console.error("SPIKE FAILED:", e instanceof Error ? e.message.split("\n").slice(0, 3).join(" | ") : e);
  process.exit(1);
});
