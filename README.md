# ClipPay

**Autonomous YouTube Shorts clipping verification and instant local-currency creator payouts on Celo Mainnet (`42220`).**

Built for **Celo Devs × Loops House — Agents Open for Business** targeting:
- **Track 1 — Stablecoin Corridors (Textile FX):** Converts brand `USD₮` campaign budgets into **`cNGN`**, **`IDRX`**, **`wBRL`**, **`wARS`**, **`wMXN`**, and **`wCOP`** atomically via Textile FX v2 RFQ (`LimitOrderReactor` + `Permit2`).
- **Track 3 — Self Agent ID (Verified Agent Payments):** Gates `/api/verify-clip` with `SelfAgentVerifier` (`.network("mainnet").requireAge(18).requireOFAC().sybilLimit(1)`) + `x402` (`https://api.x402.celo.org`) to block burner bot farms and waive verification fees for proven Tier 2 ERC-8004 creators.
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

## On-Chain Mainnet Proof Ledger

Run `npm run verify:proofs` after executing live mainnet transactions to auto-generate the verified Celoscan table below.
