# ClipPay — Build Log

## Architecture & Milestones
1. **Core Protocol Layer (`packages/core`):**
   - Integrated Celo Mainnet (`42220`) public/wallet clients with `@celo/attribution-tags` (`ERC-8021` builder code `celo_7acee0d9c819`).
   - Built ERC-8004 `IdentityRegistry` & `ReputationRegistry` client (including `bytes32 feedbackHash` keccak256 evidence commitment).
   - Built `@altananetwork/sdk` KeyStore session provisioning, atomic batch execution, over-cap rejection probing, and 1-transaction revocation.
   - Built Textile FX v2 live corridor quotes, 60s firm RFQ execution, and `LimitOrderReactor` atomic payout batching.
   - Built `@selfxyz/agent-sdk` `SelfAgentVerifier` (mainnet, 18+, `sybilLimit(1)`, replay protection) and fresh-signature `x402` retry flow.
   - Built live YouTube Data API v3 verifier and deterministic payout engine with ownership tags, incremental view deltas, engagement sanity checks, and prompt-injection detection.

2. **Mainnet Proof Execution (`scripts/prove-all-mainnet.ts`):**
   - Registered ERC-8004 agents `#10261`, `#10262`, `#10265` on Celo Mainnet.
   - Executed live atomic Textile FX + Altana payouts in `cNGN` (`1,456.13 cNGN`) and `IDRX` (`18,511.45 IDRX`).
   - Settled live `$0.02 USDC` `x402` verification fee via `api.x402.celo.org` and verified Tier 2 ERC-8004 fee waiver.
   - Verified on-chain Altana KeyStore cap enforcement against `$500` over-cap drain and 1-tx revocation.

3. **Full-Stack Web & Marketplace (`apps/web` + `apps/api`):**
   - Mounted Hono API inside Next.js App Router (`/api/[...route]`) with serverless-safe proof hydration for single-project Vercel deployment.
   - Designed Concept A (**Playhead Daylight**) frontend with Framer Motion scroll/interactive animations, interactive multi-currency payout calculator, Open Bounties marketplace board, Claim Payout studio, Brand Vault launcher, Guardrail Lab, and On-Chain Proof ledger.
   - Published `/.well-known/agent.json` for Celo agent marketplace discovery.
   - Hardened write endpoints with sliding-window IP rate limiting, `Idempotency-Key` claim deduplication, sanitized global error handling, and money-invariant tests.
