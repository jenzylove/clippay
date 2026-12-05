# ClipPay — Celo Mainnet Submission Checklist

- **Network:** Celo Mainnet (`chainId: 42220`)
- **Live Production URL:** https://clippay-jet.vercel.app
- **Agent Discovery Card:** https://clippay-jet.vercel.app/.well-known/agent.json
- **Public Repository:** https://github.com/jenzylove/clippay
- **ERC-8021 Builder Code:** `celo_7acee0d9c819`

## Core Mandatory Requirements
- [x] Live on Celo Mainnet (`42220`)
- [x] ERC-8004 Identity Registry (`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`):
  - Payout Agent `#10261`
  - Verifier Agent `#10262` — [Celoscan Tx](https://celoscan.io/tx/0x7598713a8c3431f68c110c6d01bf119306ccf3819fb4ecb36ac7897fe11e0912)
  - Creator Agent `#10265` — [Celoscan Tx](https://celoscan.io/tx/0x95724055f1b07eeb7d833a703cc250bf4d39fcc1ffe248f25b408212ebdbf67c)
- [x] ERC-8004 Reputation Registry (`0x8004BAa17C55a88189AE136b182e5fdA19dE9b63`):
  - `giveFeedback(10265, 98.00)` — [Celoscan Tx](https://celoscan.io/tx/0x9408b87296f94c470e41066989b07071a6818f8016789bc2249dbe5a863ee377)
- [x] ERC-8021 Attribution Tags (`@celo/attribution-tags`, `celo_7acee0d9c819`) verified on-chain.

## Target Tracks
- [x] **Track 1 — Textile FX Stablecoin Corridors ($2,000):**
  - Live Textile FX v2 RFQ quotes across 6 local corridors (`cNGN`, `IDRX`, `wBRL`, `wARS`, `wMXN`, `wCOP`)
  - Live `$1.00 USD₮ → 1,456.13 cNGN` settlement: [Celoscan Tx](https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7)
  - Live `$1.00 USD₮ → 18,511.45 IDRX` settlement: [Celoscan Tx](https://celoscan.io/tx/0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b)
- [x] **Track 3 — Self Agent ID + `x402` ($1,000):**
  - Human-verified Self Agent ID `#266` (`0x345DAe22898CE9d527d5c42d8dD620E9B75E6E43`)
  - Unverified bot blocked (`HTTP 403 SELF_UNVERIFIED_AGENT`)
  - Live `$0.02 USDC` `x402` settlement via `https://api.x402.celo.org`: [Celoscan Tx](https://celoscan.io/tx/0xd36136052849d828739cafe4ac85d171cfabf2ed25583053e0b2c308c9f4e1e6)
  - Live Tier 2 ERC-8004 fee waiver (`feeWaived=true` without `X-PAYMENT` header)
- [x] **Track 4 — Altana Smart Agentic Wallets ($1,000):**
  - Non-custodial Brand Campaign Vault (`0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da`)
  - Multi-corridor KeyStore session grant: [Celoscan Tx](https://celoscan.io/tx/0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee)
  - 1-Tx session revocation: [Celoscan Tx](https://celoscan.io/tx/0xa42c6d5a4aaa3f0751240b16aecfef0bacd7dafbe2a04903e64b5c74b40ad3b4)
  - Prompt-injection `$500` over-cap drain blocked on-chain by Altana KeyStore.

## Pre-Submission Verification
- [x] All unit, API, and money-invariant tests pass (`npm test`)
- [x] Clean monorepo build (`npm run build`)
- [x] Production deployment verified (`200 OK` on `/`, `/studio`, `/proof`, `/.well-known/agent.json`, `/api/health`, `/api/corridors`, `/api/proofs`)
