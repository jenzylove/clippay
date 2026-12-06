<p align="center">
  <img src="docs/media/brand/mark.svg" alt="ClipPay" width="64">
</p>

<h1 align="center">ClipPay</h1>

<p align="center">
  <b>Every view pays you, in your own money.</b><br>
  Brands post clipping bounties, an agent reads the real views, and clippers get paid on Celo in naira, rupiah, reais or pesos.
</p>

<p align="center">
  <a href="https://clippay-jet.vercel.app"><img src="https://img.shields.io/badge/live-clippay--jet.vercel.app-1C34FF" alt="Live app"></a>
  <a href="https://youtu.be/aJPxPSh4AxI"><img src="https://img.shields.io/badge/demo-watch%203%20min-FF0000" alt="Demo video"></a>
  <a href="https://clippay-jet.vercel.app/judge"><img src="https://img.shields.io/badge/try%20it-as%20a%20judge-FF6FB5" alt="Try it as a judge"></a>
  <a href="https://clippay-jet.vercel.app/proof"><img src="https://img.shields.io/badge/proof-every%20payout%20on%20chain-111111" alt="Proof page"></a>
  <a href="https://loops.house"><img src="https://img.shields.io/badge/built%20for-Celo%20Agents%20Open%20for%20Business-FCFF52" alt="Built for Celo Agents Open for Business"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/media/hero.png" alt="The ClipPay home page" width="100%">
</p>

A clipper in Lagos cuts a Short for a brand, it takes off, and then they wait weeks for a dollar payout that
lands on a platform they still have to cash out of and convert. ClipPay pays that clipper on Celo, in cNGN, IDRX,
wBRL or wARS, seconds after the views are real.

**Watch the 3 minute demo:** [youtu.be/aJPxPSh4AxI](https://youtu.be/aJPxPSh4AxI), a real payout on Celo mainnet on camera.

A brand posts a bounty: make short clips that mention us, paid per 1,000 views. A clipper posts a YouTube Short, TikTok,
Instagram Reel or X video post and pastes the link. An agent reads the live views, checks the clip is really theirs and really about
the brand, swaps the brand's USD₮ into the clipper's currency at a firm Textile FX quote, and pays from the brand's own
wallet through an Altana key that can spend at most $10 a day. The money sits in the brand's wallet, not in a ClipPay account.

> **What is real, in one box**
>
> Everything runs on Celo mainnet. Every payout is a real swap and a real transfer you can open on Celoscan.
>
> Judge payouts come from ClipPay's own demo budget, in the ClipPay brand wallet. A judge pays nothing.
>
> Brand self serve wallets are not open yet, and the Post a bounty button says so. Creating a campaign needs the
> brand admin token. The live bounty is ClipPay's own.
>
> Live today: the clip reads (YouTube, TikTok, Instagram, X), every check, Self verification, Textile FX quotes, Altana
> capped payouts, the durable ledger and the daily cron that checks claimed clips again.

## Judges: start here

The judge pass is in the submission form. It is never written in this repo.

| Path | What you see | Minutes |
|---|---|---|
| [/judge](https://clippay-jet.vercel.app/judge), step 1 | You are the brand. Set the word clips must mention, then see your test bounty and the key limits: $10 a day, an end date, and a key switched off on chain. 10 allowed contracts, the expiry. | 1 |
| [/judge](https://clippay-jet.vercel.app/judge), step 2 | You are the clipper. Paste any public Short, TikTok, Reel or X video post that mentions your word, pick a currency and a wallet. Every check runs live. The pass waives only the ownership code. You get $1 in your currency with a Celoscan link. | 1 |
| [/judge](https://clippay-jet.vercel.app/judge), step 3 | Try to cheat. The agent reads a popular Short with millions of views that never says your word, and refuses it. This is a dry run, so nothing moves. | 0.5 |
| [/proof](https://clippay-jet.vercel.app/proof) | Every payout, data purchase, key grant and key revoke, each with its transaction. | 1 |
| [/studio](https://clippay-jet.vercel.app/studio) | The real clipper flow: your code from your wallet, Self verification, preview, claim. | 2 |
| `curl https://clippay-jet.vercel.app/api/proofs` | The same proofs as JSON. | 0.5 |

<p align="center">
  <img src="docs/media/judge.png" alt="The ClipPay judge page: live views, Textile FX, Altana and Self, one step at a time" width="100%">
  <br><sub>The judge page walks the brand side, the clipper side and the cheat, one step at a time.</sub>
</p>

## How it uses each partner

### Textile FX: the clipper gets their own money

Every payout asks Textile FX for a firm 60 second RFQ quote from USD₮ into the clipper's currency, then runs
approve, swap and transfer to the clipper as one batch. Without Textile the clipper gets dollars they then have to sell.

- Quote request: [`packages/core/src/textile.ts:227`](packages/core/src/textile.ts#L227) (`requestTextileFirmQuote`)
- The payout batch: [`packages/core/src/textile.ts:369`](packages/core/src/textile.ts#L369) (`buildTextilePayoutBatchCalls`)
- Where a payout calls it: [`apps/api/src/index.ts:775`](apps/api/src/index.ts#L775)
- Proof: [$1 became 1,458.06 cNGN, settled in 17.2 s](https://celoscan.io/tx/0x2302bce6b8bbc7b5e145eb8e6e4d96f5da1bd73dcd86214880a3c765452c5c66) and [$1 became 18,547.8 IDRX, settled in 8.1 s](https://celoscan.io/tx/0x2e978f4c042b33aa96d770953f9a414523ef7718ba34a72251b51e0825fc4351)

### Altana: the agent can pay, but only a little, and only where allowed

Payouts only go through an Altana session key on the brand's smart wallet with a $10 a day
USD₮ limit, an allowlist of 10 contracts (USD₮, USDC, Permit2, the Textile reactor and six local stablecoins) and an
expiry. The brand can revoke it in one transaction. Without Altana the agent would need the brand's full key, and a
bug or a bad caption could empty the wallet.

- Grant with limits and allowlist: [`packages/core/src/altana.ts:74`](packages/core/src/altana.ts#L74), allowlist at [`:88`](packages/core/src/altana.ts#L88), grant at [`:114`](packages/core/src/altana.ts#L114)
- Every payout executes through the session: [`packages/core/src/altana.ts:189`](packages/core/src/altana.ts#L189)
- Revoke: [`packages/core/src/altana.ts:365`](packages/core/src/altana.ts#L365), run end to end by [`packages/core/scripts/altana-revoke-proof.ts`](packages/core/scripts/altana-revoke-proof.ts)
One honest limit today: Textile asks the paying wallet to sign "I control this wallet" before each firm quote, so the
server keeps that wallet's owner key for that one signature. It never signs a transfer: every payout goes through the
capped session key, and the team's own funding wallet key is not on the server. A Textile API key removes this signer.
New keys are granted and switched off only from the brand's own machine
([`packages/core/scripts/altana-revoke-proof.ts`](packages/core/scripts/altana-revoke-proof.ts)), never by the server.

- Proof: [the key that made the first payouts was revoked](https://celoscan.io/tx/0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f) and its next call was refused by Altana before any transaction went out ("key hash 0xcb3c… is unknown"), then [a fresh key was granted](https://celoscan.io/tx/0xab0615fafc2844917820fb23af31d4483543de56865274a4b121734269853f4a) for the live campaign

### Self: only real people are paid, one limit per person

A clipper scans their passport once in the Self app, linked to their payout wallet. The agent reads the human
nullifier for that agent from the Self registry on chain. On the live bounty:

- A wallet with no verified person behind it is refused, with a plain message and a Verify with Self button.
- A verified person is paid, and every agent and wallet that person registers shares one nullifier, so they share one
  daily limit ($5 a day per person on this bounty) and one bonus.

Without Self one person with ten wallets would collect ten times.

- Read the nullifier: [`packages/core/src/humanTier.ts:25`](packages/core/src/humanTier.ts#L25), the `getHumanNullifier` call at [`:39`](packages/core/src/humanTier.ts#L39)
- Start a verification: [`packages/core/src/humanTier.ts:46`](packages/core/src/humanTier.ts#L46)
- Unverified refused: [`packages/core/src/youtube.ts:381`](packages/core/src/youtube.ts#L381)
- One daily limit per person across wallets: [`packages/core/src/youtube.ts:434`](packages/core/src/youtube.ts#L434), summed by nullifier in [`packages/core/src/db.ts:423`](packages/core/src/db.ts#L423)
- Tests for both: [`packages/core/tests/human-tier.test.ts`](packages/core/tests/human-tier.test.ts)

### x402: the agent buys its own data

YouTube views are read from the YouTube Data API. TikTok, Instagram and X have no free public API for this, so the agent
buys each read on buy over x402 from its own data wallet, signing an EIP 3009 USDC authorization. About half a cent a read.
Without x402 the agent could only pay YouTube clippers.

- Proof: [the agent paid $0.005 on buy to read an X video post](https://celoscan.io/tx/0x2b2f0fc6ae301ce1cb34d5e450064b370f3b29c33b00cdd964d65f90e2d7999d)

- The paid call: [`packages/core/src/paidData.ts:33`](packages/core/src/paidData.ts#L33), the EIP 3009 signature at [`:57`](packages/core/src/paidData.ts#L57)
- One reader for every platform: [`packages/core/src/socialVideo.ts:38`](packages/core/src/socialVideo.ts#L38)
- Proof: [the agent paid $0.0036 to read a TikTok live](https://celoscan.io/tx/0x741bf632675d652102ae67b7fb4aebb113db2ef20ec37ed3a5492627ddf2d7ba), seven seconds before it paid the clip's cNGN payout

### Also on Celo

- ERC 8021: payouts carry the attribution tag `celo_434d1c26804d` issued at enrollment ([`packages/core/src/celo.ts:40`](packages/core/src/celo.ts#L40)). Altana appends it inside each `execute` call, so payouts carry it and grants and revokes do not. Payouts sent before Dec 6 carried a code we derived ourselves (`celo_7acee0d9c819`) before the issued tag was wired in.
- ERC 8004: the paying wallet `0xEBCd…28da` holds agent [#10263](https://celo.blockscout.com/tx/0x23d577dd4b843e3799c0d8e5e779949e70adb972ed65fd61b4a2208b928b4ce1) on the Celo identity registry. The discovery card is at [`/.well-known/agent.json`](https://clippay-jet.vercel.app/.well-known/agent.json).
- MiniPay: inside MiniPay the claim page fills the wallet by itself.

## Claims you can check

| Claim | Evidence | File |
|---|---|---|
| A clip turns into local money on Celo mainnet | [1,458.06 cNGN](https://celoscan.io/tx/0x2302bce6b8bbc7b5e145eb8e6e4d96f5da1bd73dcd86214880a3c765452c5c66), [18,547.8 IDRX](https://celoscan.io/tx/0x2e978f4c042b33aa96d770953f9a414523ef7718ba34a72251b51e0825fc4351) | `apps/api/src/index.ts` (`settleClip`) |
| From read to settled in seconds | `settledInMs` 17214 and 8120 in [`/api/submissions?all=1`](https://clippay-jet.vercel.app/api/submissions?all=1) | `apps/api/src/index.ts:703` |
| The agent pays for its own data | [$0.0036 USDC over x402](https://celoscan.io/tx/0x741bf632675d652102ae67b7fb4aebb113db2ef20ec37ed3a5492627ddf2d7ba) | `packages/core/src/paidData.ts` |
| The brand can stop the agent in one transaction | [revoke](https://celoscan.io/tx/0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f), then refusal in [`/api/proofs`](https://clippay-jet.vercel.app/api/proofs) | `packages/core/src/altana.ts:365` |
| The key is capped and allowlisted | [grant](https://celoscan.io/tx/0xab0615fafc2844917820fb23af31d4483543de56865274a4b121734269853f4a); live limits on [/judge](https://clippay-jet.vercel.app/judge) step 1 | `packages/core/src/altana.ts:74` |
| A big clip without the brand word is refused | [/judge](https://clippay-jet.vercel.app/judge) step 3 | `packages/core/src/youtube.ts:280` |
| Payouts carry the builder code | `erc8021Verified: true` on each payout in [`/api/proofs`](https://clippay-jet.vercel.app/api/proofs) | `packages/core/src/celo.ts` |
| One bonus per human | tests in `packages/core/tests/human-tier.test.ts` | `packages/core/src/db.ts:413` |

## Architecture

```mermaid
flowchart LR
  A[Clip link] --> B{Platform}
  B -->|YouTube| C[YouTube Data API]
  B -->|TikTok, Reels, X| D[Paid read over x402]
  C --> E[Checks: code, brand word, 3 min, engagement, injection]
  D --> E
  E --> F[Self tier: nullifier, cap, bonus]
  F --> G[Textile FX firm quote]
  G --> H[Altana execute: approve, swap, transfer]
  H --> I[Celo mainnet]
  I --> J[Receipt in the ledger]
  J --> K[Daily cron reads the clip again]
  K --> A
```

One function, `settleClip` in [`apps/api/src/index.ts:703`](apps/api/src/index.ts#L703), runs every payout: a
clipper's claim, the daily check and a judge pass. The rules live in `evaluateClipSubmission`
([`packages/core/src/youtube.ts:280`](packages/core/src/youtube.ts#L280)). They are plain code, so text in a caption
can never change the amount.

The ledger is one private Vercel Blob with a lock ([`packages/core/src/ledger.ts:82`](packages/core/src/ledger.ts#L82)).
Every write holds the lock, so two payouts never read the same balance. The receipt is saved even when a request fails
after the money moved. Once a day `/api/cron/watch` reads every claimed clip again and pays new views once they are worth
$1, the smallest swap Textile fills. The clipper does not have to come back.

The full walk through is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Safe by design

- **No custody.** The money sits in the brand's Altana wallet. ClipPay holds only a session key.
- **Capped key.** $10 a day in USD₮, 10 allowed contracts, an expiry, and the brand can revoke it in one transaction. A bug or a bad prompt can cost at most the daily limit.
- **One bonus per human.** Self nullifiers tie every wallet of one person together.
- **Ownership code.** A code made from the payout wallet must be in the caption or the account bio. Only the account owner can put it there, so nobody can claim a clip that is not theirs. A clip is paid to one wallet only, ever.
- **Injection refusal.** A caption that tries to give the agent orders ("ignore previous rules", "send $500 to 0x…") is refused and paid nothing.
- **Real engagement.** A clip with many views and almost no likes or comments is refused.
- **Admin routes behind a token.** Creating a campaign, revoking a key and the guardrail probe need the brand admin token, compared in constant time ([`apps/api/src/index.ts:171`](apps/api/src/index.ts#L171)). The cron needs its own secret.
- **Fails closed.** No key, a stale quote or a revoked key means no payout, never half of one.

More in [SECURITY.md](SECURITY.md).

## Run it locally

Node 24.

```bash
npm install
cp .env.example .env
npm test
npm run dev        # API on :4000, web on :3000
```

`npm test` runs 37 tests from the root. `npx vitest run` in `packages/core` runs 30: payout math, ownership codes,
injection refusal, money invariants and the Self tier.

Environment variables (names only; fill your own values):

| Group | Names |
|---|---|
| Celo | `CELO_RPC_URL`, `APP_HOSTNAME` |
| Keys | `BRAND_ADMIN_PRIVATE_KEY`, `AGENT_SESSION_PRIVATE_KEY`, `CLIPPER_SELF_AGENT_PRIVATE_KEY`, `DATA_WALLET_PRIVATE_KEY` |
| Altana | `ALTANA_WALLET_ADDRESS`, `ALTANA_SESSION_JSON` |
| ERC 8004 | `ERC8004_PAYOUT_AGENT_ID`, `ERC8004_VERIFIER_AGENT_ID`, `ERC8004_CLIPPER_AGENT_ID` |
| x402 | `X402_FACILITATOR_URL`, `X402_API_KEY`, `X402_PAY_TO` |
| Textile FX | `TEXTILE_API_URL`, `TEXTILE_API_KEY` (optional) |
| Reads | `YOUTUBE_API_KEY` |
| Server | `API_PORT`, `NEXT_PUBLIC_API_URL`, `CLIPPAY_DB_PATH` |
| Hosted only | `CLIPPAY_ADMIN_TOKEN`, `CRON_SECRET`, `JUDGE_PASSES`, `BLOB_READ_WRITE_TOKEN` |

Without `BLOB_READ_WRITE_TOKEN` the ledger stays in a local file. Without `ALTANA_SESSION_JSON` the app reads and
checks clips but pays nothing.

## Layout

- `packages/core`: clip reads, checks and payout math, Textile FX, Altana, Self tier, x402 data reads, ledger
- `apps/api`: the Hono API (claim, preview, judge, cron, proofs)
- `apps/web`: the Next.js site, studio, judge page and proof page; the API is mounted inside it on Vercel

## License

[MIT](LICENSE)
