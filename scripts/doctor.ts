import "dotenv/config";
import {
  CELO_TOKENS,
  createCeloPublicClient,
  deriveAltanaWalletAddress,
  fetchLiveTextileCorridorRates,
  fetchLiveYouTubeVideo,
  getAddressFromPrivateKey,
  getNativeCeloBalance,
  getTokenBalance,
  type Hex,
} from "../packages/core/src/index.js";

async function main() {
  const pub = createCeloPublicClient();
  const adminKey = process.env.BRAND_ADMIN_PRIVATE_KEY?.trim() as Hex | undefined;
  const sessionKey = process.env.AGENT_SESSION_PRIVATE_KEY?.trim() as Hex | undefined;

  if (!adminKey || !sessionKey) {
    throw new Error("BRAND_ADMIN_PRIVATE_KEY and AGENT_SESSION_PRIVATE_KEY must be set in .env");
  }

  const adminAddr = getAddressFromPrivateKey(adminKey);
  const sessionAddr = getAddressFromPrivateKey(sessionKey);
  const altanaAddr = await deriveAltanaWalletAddress(adminKey);

  console.log("=== 1. Wallets & Live Celo Mainnet Balances ===");
  for (const [label, addr] of [
    ["Brand Admin EOA", adminAddr],
    ["Agent Session EOA", sessionAddr],
    ["Altana Smart Wallet (deterministic)", altanaAddr],
  ] as const) {
    const [celoBal, usdt, usdc] = await Promise.all([
      getNativeCeloBalance(addr, pub),
      getTokenBalance(CELO_TOKENS.USDT.address, addr, pub),
      getTokenBalance(CELO_TOKENS.USDC.address, addr, pub),
    ]);
    console.log(
      `${label}: ${addr}\n  CELO=${celoBal.formatted} | USD₮=${usdt.formatted} | USDC=${usdc.formatted}`
    );
  }

  console.log("\n=== 2. YouTube Data API v3 Live Check ===");
  try {
    const v = await fetchLiveYouTubeVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    console.log(`OK: "${v.title}" (${v.viewCount.toLocaleString()} views, ${v.likeCount.toLocaleString()} likes)`);
  } catch (e) {
    console.log("ERROR:", e instanceof Error ? e.message : e);
  }

  console.log("\n=== 3. Celo x402 Facilitator Live Check ===");
  try {
    const res = await fetch("https://api.x402.celo.org/supported", {
      headers: { Authorization: `Bearer ${process.env.X402_API_KEY ?? ""}` },
    });
    console.log(`HTTP ${res.status}:`, (await res.text()).slice(0, 260));
  } catch (e) {
    console.log("ERROR:", e instanceof Error ? e.message : e);
  }

  console.log("\n=== 4. Textile FX v2 Live Corridors ===");
  const rates = await fetchLiveTextileCorridorRates();
  for (const r of rates) {
    console.log(`  ${r.corridor}: available=${r.available} rate=${r.indicativeRatePerUsdt ?? "n/a"} ${r.error ?? ""}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
