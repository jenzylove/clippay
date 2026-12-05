# ClipPay — Product Requirements Document (PRD)

## 1. Problem Statement
Millions of independent video editors ("clippers") in Lagos, Jakarta, São Paulo, Buenos Aires, Mexico City, and Bogotá cut long-form podcasts, streams, and product launches into viral YouTube Shorts. Today, creator-clipping programs suffer from three broken primitives:
1. **30-day payout delays & 8–12% FX wire fees:** Brands pay in USD while clippers live in NGN, IDR, BRL, ARS, MXN, or COP.
2. **Sybil & bot-farm abuse:** Open clipping bounties get flooded with duplicate submissions, stolen video links, and botted view spikes.
3. **Custodial treasury risk:** Handing an autonomous payout agent an uncapped private key exposes the entire brand campaign budget to prompt injection or bugs.

## 2. Solution — ClipPay
**ClipPay** is an autonomous YouTube Shorts clipping marketplace and local-currency payout engine running live on **Celo Mainnet (`42220`)**:
- **For Clippers:** Browse open clipping bounties, cut a Short, include your ownership tag (`clippay:<agentId>`), paste the YouTube Short link, and receive local currency (`cNGN`, `IDRX`, `wBRL`, `wARS`, `wMXN`, `wCOP`) in ~6 seconds via **Textile FX v2** firm RFQ quotes.
- **For Creators & Brands:** Fund a non-custodial **Altana Smart Wallet** campaign vault (`0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da`) with an on-chain **KeyStore session key** that enforces strict per-clip and daily USD₮ caps, contract allowlists, and 1-transaction revocation.
- **For Verification & Anti-Spam:** Every `/api/verify-clip` request is gated by **Self Agent ID** (18+, `sybilLimit(1)`, replay protection) plus a `$0.02 USDC` **`x402`** anti-spam fee via `https://api.x402.celo.org` — automatically waived for Tier 2 creators who have built verified **ERC-8004** reputation.

## 3. Core User Flows
1. **Browse & Clip (`/` → `/studio?tab=bounties`):** Clipper explores live bounties, checks real-time local earnings in the payout calculator, clicks **Clip this & claim**, and previews live YouTube Data API v3 view counts.
2. **Autonomous Verify & Settle (`/studio?tab=claim` → `/api/claim`):**
   - Verifier authenticates Self Agent ID (`#266`), settles `$0.02 USDC` `x402` (or waives for Tier 2 ERC-8004 `#10265`).
   - Fetches live YouTube Data API v3 statistics and runs deterministic checks (ownership tag, brand tag, publish date, organic engagement ratio, prompt-injection scan, incremental delta views).
   - Requests a 60s firm **Textile FX v2** RFQ quote (`USD₮ → local stablecoin`).
   - Executes an atomic approve + swap + transfer strictly through the **Altana KeyStore** scoped session key.
   - Writes an **ERC-8004** reputation attestation with **ERC-8021** builder attribution (`celo_7acee0d9c819`).
3. **Post a Bounty & Manage Vault (`/studio?tab=launch`):** Brand creates a bounty with rate per 1,000 views, max per clip, and total USD₮ budget, and can revoke the Altana session in 1 transaction at any time.
4. **Live Adversarial Lab & On-Chain Proof (`/studio?tab=lab`, `/proof`):** Judges can trigger live unverified-bot blocks and over-cap prompt-injection probes and inspect every Celoscan transaction hash.

## 4. Non-Functional Requirements
- **Zero mocks:** All YouTube stats, Textile FX rates, `x402` settlements, Altana session caps, Self Agent ID checks, and ERC-8004 writes run live against Celo Mainnet (`42220`).
- **Deterministic money math:** Payouts are computed purely from verified view deltas and bounded by `min(maxPerClipUsdt, remainingBudget)`. Untrusted text never touches payout arithmetic.
- **Agent Discoverability:** Machine-readable discovery card served at `/.well-known/agent.json`.
