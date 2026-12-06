# ClipPay

**Brands post a bounty for short videos. Clippers paste a YouTube Short, TikTok or Instagram Reel, and an agent on Celo reads the live views, pays for that data itself, and pays the clipper in their own currency.**

- Live app: https://clippay-jet.vercel.app
- Open bounty: https://clippay-jet.vercel.app/studio
- Public proof page: https://clippay-jet.vercel.app/proof

Built for Celo Devs × Loops House, **Agents Open for Business**, entering **Stablecoin Corridors (Textile FX)**, **Altana Agentic Wallets** and **Self Agent ID**.

---

## The job it does

Clipping campaigns pay per 1,000 views, usually in dollars through a platform, so a clipper in Lagos, Jakarta or São Paulo still has to cash out and convert, and the brand hands its budget to the platform. ClipPay keeps the budget in the brand's own Altana vault on Celo and lets an agent pay each clipper the moment a Short earns it, in cNGN, IDRX, wBRL, wARS or wCOP.

## Try it yourself in two minutes

| Do this | You will see |
| :--- | :--- |
| Open the [studio](https://clippay-jet.vercel.app/studio) in MiniPay (the wallet fills itself) or enter any Celo wallet | Your code, made from your wallet |
| Add the code and `@celo` to the caption of any YouTube Short, TikTok or Reel you posted (on TikTok or Instagram the bio works too) | Nothing yet: only the account owner can do this, which is the proof |
| Optional: press **Verify with Self** and scan your passport once in the Self app | "Verified human with Self": higher cap and the bonus on any account |
| Paste the link and press Preview | The live check: your code, length, real views, Self status. For TikTok and Reels, the Celoscan link of the half cent the agent paid to read it |
| Press pay | $1 swapped into cNGN, IDRX, wBRL, wARS or wCOP and sent to your wallet, with the Celoscan link |

## What is new for each partner

| Partner | What it does in ClipPay | Where |
| :--- | :--- | :--- |
| **Textile FX** | Every payout is a firm USD₮ quote swapped into cNGN, IDRX, wBRL, wARS or wCOP inside the payout transaction | `packages/core/src/textile.ts`, `apps/api/src/index.ts` (claim) |
| **Altana** | The agent pays only through a session key with a daily cap, an allowlist and an expiry; the key that paid was revoked on chain and its next call refused | `packages/core/src/altana.ts`, `packages/core/scripts/altana-revoke-proof.ts` |
| **Self Agent ID** | Clippers verify once, linked to their payout wallet. The bonus and the higher cap ($3 vs $1.50 a Short) are once per **human**: the agent reads the human nullifier on chain, so one person's wallets and channels share one bonus | `packages/core/src/humanTier.ts` |
| **x402 (usebuy)** | The agent buys its own TikTok and Instagram view data per read (about half a cent each) | `packages/core/src/paidData.ts`, `packages/core/src/socialVideo.ts` |
| **MiniPay** | Inside MiniPay the claim page reads the wallet itself | `apps/web/src/components/ClaimPayoutTab.tsx` |

## How a payout works

1. **The clipper enters their Celo wallet** and gets a code made from it, for example `clippay-a8a32d43f0`.
2. **They add the code and the campaign tag (`@celo`) to the description** of any Short on their channel, or post a new one, then paste the link.
3. **The agent reads the clip live** (YouTube Data API for Shorts; TikTok and Instagram through usebuy, paid per read over x402) and checks:
   - the code matches the payout wallet, so nobody can claim a Short they do not own
   - it is a Short (3 minutes or less)
   - the channel's age and subscriber count, read live, for the one time bonus
   - the views have real engagement behind them
   - the description is not trying to give the agent instructions
4. **It works out the pay:**
   - a one time $1 bonus: once per Self verified person on any account, or, without Self, once per YouTube channel that is at least 30 days old with 25 or more subscribers
   - a cap of $3 a clip for Self verified clippers and $1.50 for everyone else
   - a Short posted after the campaign opened earns all its views; an older Short earns only the views it gains after its first claim
   - $2 per 1,000 of those views, capped at $3 per Short and by what is left in the budget; earnings wait until they reach $1, the Textile FX minimum
5. **It pays in one transaction:** a live 60 second Textile FX firm quote, then `approve + Textile swap + transfer to the clipper`, signed only by the Altana session key, with the ERC-8021 attribution tag.
6. **The receipt is saved** to a durable ledger, and the Short is locked to that wallet so it is never paid to anyone else and its views are never paid twice.

## Why the sponsors are needed

| Partner | What it does here |
| :--- | :--- |
| **Textile FX** | Turns the brand's USD₮ into the clipper's local stablecoin at a firm quote, inside the payout transaction. Without it the clipper gets dollars they then have to sell. |
| **Altana** | The agent holds only a session key: a daily USD₮ cap, an allowlist (USD₮, Permit2, the Textile reactor, the six local stablecoins) and an expiry. The brand can revoke it in one transaction. The most a bug or a bad prompt can ever cost is the daily cap. |
| **ERC-8004** | The ClipPay agents are registered on the Celo identity registry. |
| **ERC-8021** | Every payout carries the builder code `celo_7acee0d9c819`. |

## The live campaign

| | |
| :--- | :--- |
| Brand | ClipPay (funded from the ClipPay vault) |
| Ask | Any Short on your channel, with `@celo` and your code in the description |
| Pay | A one time $1 per established channel (30+ days, 25+ subscribers), then $2 per 1,000 new views |
| Cap | $3 per Short, $10 budget, $10 a day on the session key |
| Vault | [`0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da`](https://celoscan.io/address/0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da) |

## On chain record

Payouts to clippers appear on the proof page as they happen, each with a Celoscan link.

Setup and test transactions (made by the team before the campaign opened):

| What | Transaction |
| :--- | :--- |
| Test payout: $1 USD₮ to 1,456.13 cNGN, sent to our own wallet | [`0x55d315c4…`](https://celoscan.io/tx/0x55d315c436ecd45ef2a5e5504b3673ba3af6945e1c0de021b7d0831ad00035c7) |
| Test payout: $1 USD₮ to 18,511.45 IDRX, sent to our own wallet | [`0x2d5eca8e…`](https://celoscan.io/tx/0x2d5eca8ee88617d03fc22a622bd3e56a8d2f8a6e4f1b8f2d5495140ce468181b) |
| Altana session key granted ($10 a day cap, allowlist, 7 day expiry) | [`0x88afd91c…`](https://celoscan.io/tx/0x88afd91c179c83616417579aee03281d1985f71721ffd005c7e69a42b14d35ee) |
| Altana revoke of that same key; its next call was refused ("key hash 0xcb3c… is unknown") | [`0x8fe7f1fa…`](https://celoscan.io/tx/0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f) |
| Fresh session key for the live campaign ($10 a day cap, allowlist, 14 day expiry) | [`0xab0615fa…`](https://celoscan.io/tx/0xab0615fafc2844917820fb23af31d4483543de56865274a4b121734269853f4a) |
| ERC-8004 verifier agent #10262 registered | [`0x7598713a…`](https://celoscan.io/tx/0x7598713a8c3431f68c110c6d01bf119306ccf3819fb4ecb36ac7897fe11e0912) |
| ERC-8004 agent #10265 registered | [`0x95724055…`](https://celoscan.io/tx/0x95724055f1b07eeb7d833a703cc250bf4d39fcc1ffe248f25b408212ebdbf67c) |

The Altana SDK adds the attribution tag to `execute` calls (the payouts) but not to grant and revoke transactions.

## Safety

- **Brand only actions** (launch, revoke, the guardrail probe) need the brand key; they sign mainnet transactions.
- **The guardrail probe** always asks for at least $1,000 to the burn address, far above any cap, so it can never move money.
- **One payout at a time:** every write runs under a store wide lock on the ledger, and the receipt is saved before anything else runs.
- **Fails closed:** a missing session key, a stale quote or a revoked key means no payout, never a partial one.

## Run it

```bash
npm install
cp .env.example .env        # fill in keys
npm test                    # 24 tests: payout math, ownership, injection, API guards
npm run build
npm run dev                 # API on :4000, web on :3000
```

Altana proof (revoke the paying key, show it refused, grant a new one), from `packages/core`:

```bash
npx tsx scripts/altana-revoke-proof.ts <output-file>
```

## Layout

- `packages/core`: YouTube checks and payout math, Textile FX RFQ, Altana sessions, ERC-8004, durable ledger
- `apps/api`: Hono API (claim, preview, campaigns, proofs)
- `apps/web`: Next.js site, studio and proof page
