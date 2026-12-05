# ClipPay

**Autonomous YouTube Shorts clipping verification and instant local-currency creator payouts on Celo Mainnet (`42220`).**

- **Live Production App:** https://clippay-jet.vercel.app
- **Source Repository:** https://github.com/jenzylove/clippay

Built for **Celo Devs × Loops House — Agents Open for Business** targeting:
- **Track 1 — Stablecoin Corridors (Textile FX):** Converts brand `USD₮` campaign budgets into **`cNGN`**, **`IDRX`**, **`wBRL`**, **`wARS`**, **`wMXN`**, and **`wCOP`** atomically via Textile FX v2 RFQ (`LimitOrderReactor` + `Permit2`).
- **Track 3 — Self Agent ID (Verified Agent Payments):** Gates `/api/verify-clip` with `SelfAgentVerifier` (`.network("mainnet").requireAge(18).sybilLimit(1)` + optional `SELF_REQUIRE_OFAC=true` for passport-only campaigns) + `x402` (`https://api.x402.celo.org`) to block burner bot farms and waive verification fees for proven Tier 2 ERC-8004 creators.
- **Track 4 — Altana Smart Agentic Wallets:** Runs campaign payouts strictly through a non-custodial Altana `KeyStore` session key with on-chain spend caps, contract allowlists, campaign expiry, prompt-injection revert protection, and 1-transaction revocation.
- **Core Requirements:** Live Celo Mainnet (`42220`), **ERC-8004** Identity + Reputation Registries, and **ERC-8021** `@celo/attribution-tags` verified via `npm run verify:proofs`.

---

## Verified Celo Mainnet Architecture

| Component | Mainnet Address / Endpoint | Purpose |
| :--- | :--- | :--- |
| **Network** | Celo Mainnet (`eip155:42220`, `https://forno.celo.org`) | Sub-second settlement + stablecoin gas abstraction |
| **ERC-8004 IdentityRegistry** | `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` | On-chain Agent Cards for Payout, Verifier, and Clipper agents |
| **ERC-8004 ReputationRegistry** | `0x8004BAa17C55a88189AE136b182e5fdA19dE9b63` | Immutable creator track record unlocking Tier 2 `x402` fee waivers |
| **Textile FX v2 API & Reactor** | `https://api.textilecredit.com/v2` · `0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3` | 60-second firm taker-bound RFQ swaps (`USD₮ → cNGN / IDRX / wFIAT`) |
| **Celo x402 Facilitator** | `https://api.x402.celo.org` | Sub-second `$0.02 USDC` anti-spam verification fee with ERC-8021 `builder-code` |
| **Self Agent ID** | `@selfxyz/agent-sdk` (`SelfAgentVerifier` + `SelfAgent`) | ZK proof of unique human (`18+`, `OFAC`, `sybilLimit(1)`) per HTTP request |
| **Altana Smart Wallet** | `@altananetwork/sdk` (`KeyStore` Session Keys) | On-chain daily spend cap, contract allowlist, `x402` pre-approval, 1-tx revoke |

---

## How ClipPay Closes the Loop (Zero Mocks)

1. **Brand launches a campaign:** Sets required tag (e.g., `@celoorg`), `$` per 1,000 views, max `$` per clip, total budget, and expiry—backed by an **Altana Smart Wallet** `KeyStore` session key (`npm run setup:altana`).
2. **Clipper pastes a live YouTube Short URL:** Selects payout currency (`cNGN`, `IDRX`, `wBRL`, `wARS`, `wMXN`, `wCOP`) and destination Celo wallet (works with any EVM wallet or MiniPay address).
3. **Self Agent ID + `x402` verification gate (`/api/verify-clip`):**
   - Anonymous bots and duplicate burner accounts are rejected with **HTTP 403** before YouTube API or funds are touched.
   - Tier 1 clippers pay a `$0.02 USDC` anti-spam verification fee settled on Celo Mainnet via `api.x402.celo.org`. Tier 2 creators (verified ERC-8004 track record) have this fee waived automatically.
4. **Live YouTube Data API v3 verification (`packages/core/src/youtube.ts`):**
   - Fetches real video metadata, views, likes, comments, and description.
   - Verifies **ownership tag** (`clippay:<agentId>`) in the description so nobody can claim someone else's viral video.
   - Checks brand mention, organic like-to-view engagement ratio (anti-view-bot), incremental unpaid view delta, and flags prompt-injection strings in descriptions.
5. **Atomic local-currency settlement (`packages/core/src/textile.ts` + `altana.ts`):**
   - Requests a live 60-second firm quote from Textile FX (`USD₮ → chosen local currency`).
   - Executes `approve + LimitOrderReactor swap + ERC-20 transfer` through the Brand's **Altana `KeyStore` session key** (with ERC-8021 attribution tags).
   - Writes verified creator feedback to **ERC-8004 ReputationRegistry**.
6. **Live Guardrail Lab:** Reproduces (a) unverified bot `403` rejection, (b) prompt-injected `$500` drain rejected by Altana `KeyStore`, and (c) 1-transaction `revokeSession` kill switch.

---

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Configure real mainnet credentials (see .env.example)
cp .env.example .env

# 3. Register ERC-8004 agents on Celo Mainnet
npm run register:agents

# 4. Register your human-verified Self Agent ID on Celo Mainnet
npx self-agent register open --network mainnet --session .self/session.json
npx self-agent register wait --session .self/session.json
npx self-agent register export --session .self/session.json --unsafe --print-previous --print-private-key

# 5. Provision Brand Altana Smart Wallet & KeyStore session key on Celo Mainnet
npm run setup:altana

# 6. Run tests & production build
npm test
npm run build

# 7. Start API (:4000) and Web Console (:3000)
npm run dev

# 8. Independently audit all Celo Mainnet tx hashes & ERC-8021 tags
npm run verify:proofs
```

---

## On-Chain Mainnet Proof Ledger (Verified on Celo Mainnet `42220`)

Every integration claim in this repository is backed by a real, live Celo Mainnet transaction independently verifiable on Celoscan and via `npm run verify:proofs`.

- **ERC-8021 Builder Code:** `celo_7acee0d9c819` (derived via `codeFromRepo("jenzylove/clippay")`, verified on-chain via `@celo/attribution-tags` `verifyTx()`)
- **Altana Smart Wallet Vault:** [`0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da`](https://celoscan.io/address/0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da)
- **Self Agent ID (Human-Verified Creator):** `#266` (`0x345DAe22898CE9d527d5c42d8dD620E9B75E6E43`, Age 18+, Sybil=1 on Celo Mainnet)

### Registered ERC-8004 Agent Identities (`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`)

| Role | ERC-8004 Agent ID | Owner Address | Registration Tx | ERC-8021 Verified |
| :--- | :---: | :--- | :--- | :---: |
| **ClipPay Payout Agent** | `#10261` | `0x09a4c0Bb0570aEb198928a99Ac2F63EA60414c93` | Verified on-chain via `ownerOf(10261)` | Yes |
| **ClipPay Verifier Agent** | `#10262` | `0x09a4c0Bb0570aEb198928a99Ac2F63EA60414c93` | [`0x7598713a...11e0912`](https://celoscan.io/tx/0x7598713a8c3431f68c110c6d01bf119306ccf3819fb4ecb36ac7897fe11e0912) | Yes (`celo_7acee0d9c819`) |
| **ClipPay Creator Agent (Self #266)** | `#10265` | `0x345DAe22898CE9d527d5c42d8dD620E9B75E6E43` | [`0x95724055...ebdbf67c`](https://celoscan.io/tx/0x95724055f1b07eeb7d833a703cc250bf4d39fcc1ffe248f25b408212ebdbf67c) | Yes (`celo_7acee0d9c819`) |

### Live Mainnet Transactions & Guardrail Proofs

| Track | Category | Live On-Chain Proof Description | Celoscan Proof | ERC-8021 Verified |
| :--- | :--- | :--- | :--- | :---: |
| **Track 1 + 4** | `textile_fx_payout` | Live Textile FX + Altana atomic payout: **`$1.00 USD₮ → 1,456.128316 cNGN`** (`rfq_QMk-KgE6x_76CweI`) | [`0x55d315c4...00035c7`](https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7) | Yes (`altana, celo_7acee0d9c819`) |
| **Track 1 + 4** | `textile_fx_payout` | Live Textile FX + Altana atomic payout: **`$1.00 USD₮ → 18,511.45 IDRX`** (`rfq_XGHe6j_ekry2_IkB`) | [`0x2d5eca8e...468181b`](https://celoscan.io/tx/0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b) | Yes (`altana, celo_7acee0d9c819`) |
| **Track 3 + 4** | `x402_settlement` | Live **`$0.02 USDC` `x402`** settlement via `api.x402.celo.org` paid from Altana Smart Wallet (ERC-1271 EIP-3009) after `SelfAgentVerifier` (#266) + live YouTube Data API v3 fetch | [`0xd3613605...c9f4e1e6`](https://celoscan.io/tx/0xd36136052849d828739cafe4ac85d171cfabf2ed25583053e0b2c308c9f4e1e6) | Facilitator-settled |
| **Core + Track 3** | `erc8004_reputation` | Live ERC-8004 `ReputationRegistry.giveFeedback()` (`98/100`) for Creator Agent `#10265` unlocking Tier 2 `x402` fee waiver | [`0x9408b872...863ee377`](https://celoscan.io/tx/0x9408b87296f94c470e41066989b07071a6818f8016789bc2249dbe5a863ee377) | Yes (`celo_7acee0d9c819`) |
| **Track 4** | `altana_session_grant` | Live Altana `KeyStore` session granted (`$10/day USD₮` cap, 6 Textile local corridors, strict contract allowlist, `x402` USDC/USD₮, 7d expiry) | [`0x88afd91c...b14d35ee`](https://celoscan.io/tx/0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee) | Altana KeyStore tx |
| **Track 4** | `altana_session_revoke` | Live **1-transaction Altana `KeyStore` session revocation** (`revokeSession`) | [`0xa42c6d5a...40ad3b4`](https://celoscan.io/tx/0xa42c6d5a4aaa3f0751240b16aecfef0bacd7dafbe2a04903e64b5c74b40ad3b4) | Altana KeyStore tx |
| **Track 4** | `altana_cap_revert` | Live adversarial prompt-injection `$500 USD₮` drain rejected by Altana `KeyStore` (`AltanaError: This session key's spending limit does not cover this`) | Reverted pre-execution | N/A |
| **Track 3** | `self_bot_block` | Live unverified bot probe to `/api/verify-clip` blocked with `HTTP 403 SELF_UNVERIFIED_AGENT`; repeat Tier 2 ERC-8004 creator verified with `HTTP 200` + `x402.waived=true` | Live HTTP verification | N/A |

Run `npm run verify:proofs` (or `npm run prove:mainnet`) to independently re-verify every hash and ERC-8021 tag directly against Celo Mainnet RPC.
