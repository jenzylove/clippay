/**
 * One tagged transaction sent directly by the agent wallet (0xEBCd…28da), so the hackathon checker sees the issued
 * attribution tag on a tx whose sender is the agent wallet. Zero value, to the dead address (the wallet itself is a 7702 smart wallet and rejects unknown calldata): it moves no money, only pays gas.
 * Run from packages/core: DOTENV_CONFIG_PATH=../../.env npx tsx scripts/tagged-hello.ts
 */
import "dotenv/config";
import { createPublicClient, createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { toDataSuffix } from "@celo/attribution-tags";

const TAG = process.env.CELO_ATTRIBUTION_TAG?.trim() || "celo_434d1c26804d";
const account = privateKeyToAccount(process.env.ALTANA_ADMIN_PRIVATE_KEY!.trim() as Hex);
const transport = http(process.env.CELO_RPC_URL || "https://forno.celo.org");
const wallet = createWalletClient({ account, chain: celo, transport });
const pub = createPublicClient({ chain: celo, transport });

const data = toDataSuffix(TAG) as Hex;
const hash = await wallet.sendTransaction({ to: "0x000000000000000000000000000000000000dEaD", value: 0n, data } as never);
const receipt = await pub.waitForTransactionReceipt({ hash });
console.log(JSON.stringify({ from: account.address, tag: TAG, hash, status: receipt.status, block: receipt.blockNumber.toString() }));
