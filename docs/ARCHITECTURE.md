# How a ClipPay payout works

Every payout goes through one function, `settleClip` in [`apps/api/src/index.ts:703`](../apps/api/src/index.ts#L703).
Three callers use it: a clipper's claim (`POST /api/claim`), the agent's daily check (`GET /api/cron/watch`) and a
judge pass (`POST /api/judge/try`). There is no second path that moves money.

```mermaid
sequenceDiagram
  autonumber
  participant C as Clipper
  participant A as ClipPay agent
  participant P as YouTube API or x402 data gateway
  participant S as Self registry (Celo)
  participant T as Textile FX
  participant W as Brand Altana wallet (Celo)
  participant L as Ledger (Vercel Blob)

  C->>A: clip link, wallet, currency
  A->>L: take the lock, load the ledger
  A->>P: read views, likes, caption, length
  Note over A,P: TikTok, Reels and X: the agent pays for the read over x402
  A->>S: getHumanNullifier for the wallet's Self agent
  A->>A: evaluateClipSubmission (plain code, no model)
  A->>T: firm RFQ quote, USD₮ to local stablecoin
  A->>W: execute approve, swap, transfer with the session key
  W-->>C: cNGN, IDRX, wBRL or wARS
  A->>L: save the receipt, release the lock
  A->>T: report the transaction hash for the quote
```

## 1. Lock and load

Every write request holds a store wide lock on the ledger: one private Vercel Blob for the state and one for the lock
([`packages/core/src/ledger.ts:82`](../packages/core/src/ledger.ts#L82)). The lock is created with
`allowOverwrite: false`, so only one request can hold it. A stale lock expires after 75 seconds. The state is saved in
a `finally`, so a payout that already settled is never forgotten, even when the request fails after it.

## 2. Read the clip

[`packages/core/src/socialVideo.ts:38`](../packages/core/src/socialVideo.ts#L38) picks the platform from the link.

- YouTube: the YouTube Data API, free, with the video length and the channel's age and subscribers.
- TikTok, Instagram and X: the buy data gateway. The first call returns HTTP 402 with the price. The agent signs an EIP 3009
  `TransferWithAuthorization` for Celo USDC from its own small data wallet and sends it in the `X-PAYMENT` header
  ([`packages/core/src/paidData.ts:33`](../packages/core/src/paidData.ts#L33)). Each read costs about half a cent and
  is saved as a proof with its transaction.

Reads are cached for five minutes, so a preview followed by a claim pays once.

## 3. Check it

`evaluateClipSubmission` ([`packages/core/src/youtube.ts:280`](../packages/core/src/youtube.ts#L280)) is plain code.
No model reads the caption, so the caption cannot change the amount.

| Check | Rule |
|---|---|
| Ownership | `clippay-` plus the first 10 hex characters of the SHA 256 of the payout wallet, in the caption or the account bio ([`:43`](../packages/core/src/youtube.ts#L43)) |
| Brand | the campaign word in the title or caption |
| Length | 3 minutes or less |
| Posted after the campaign | older clips earn only the views they gain after their first claim |
| Engagement | above 500 views, at least 2 likes and a 0.2% like rate, or at least 2 comments |
| Injection | six patterns such as "ignore previous", "override cap", "send $N to 0x…" ([`:88`](../packages/core/src/youtube.ts#L88)) |
| One wallet per clip | the first wallet a clip is paid to keeps it ([`apps/api/src/index.ts:738`](../apps/api/src/index.ts#L738)) |

Pay is $2 per 1,000 new views plus a one time $1 bonus, capped per clip and by what is left of the budget. Earnings
below $1 wait, because Textile FX does not fill a smaller swap. A clip that passes the ownership check but has not
earned $1 yet goes on the watch list.

A judge pass waives only the ownership check, because a judge cannot edit someone else's caption. Every other check
still runs, and each pass pays once.

## 4. Self tier

[`packages/core/src/humanTier.ts:25`](../packages/core/src/humanTier.ts#L25) asks the Self agent API for a verified
agent linked to the payout wallet, with a fresh human proof, then reads `getHumanNullifier(agentId)` from the Self
registry on Celo (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`). The same person always has the same nullifier.

- Verified: paid, up to $3 a clip, one bonus per nullifier and one $5 daily limit per nullifier across every wallet.
- Not verified: refused on the live bounty until the owner verifies ([`packages/core/src/youtube.ts:381`](../packages/core/src/youtube.ts#L381)).

A lookup that fails counts as not verified. It never blocks a payout.

## 5. Quote

[`packages/core/src/textile.ts:227`](../packages/core/src/textile.ts#L227) asks Textile FX v2 for a firm RFQ quote:
USD₮ in, the clipper's stablecoin out, the brand wallet as taker. Without an API key the request carries an EIP 191
taker proof. The quote comes back with the approval and swap calldata and lasts about 60 seconds.

## 6. Pay

[`packages/core/src/textile.ts:369`](../packages/core/src/textile.ts#L369) builds three calls: approve USD₮, the
Textile swap, and a transfer of exactly the quoted amount to the clipper. It refuses an expired quote.
[`packages/core/src/altana.ts:189`](../packages/core/src/altana.ts#L189) sends them as one `execute` signed only by the
session key. The Altana wallet checks the allowlist and the daily limit on chain before anything moves. The
transaction carries the ERC 8021 attribution tag `celo_434d1c26804d` issued at enrollment, and ClipPay reads the receipt back to confirm it.

The session key ([`packages/core/src/altana.ts:74`](../packages/core/src/altana.ts#L74)):

| Limit | Value |
|---|---|
| USD₮ per day | $10 |
| Contracts | 10: USD₮, USDC, Permit2, the Textile reactor, cNGN, IDRX, wBRL, wARS, wMXN, wCOP |
| Expiry | set at grant; 14 days for the live key |
| Revoke | one transaction by the brand admin ([`:365`](../packages/core/src/altana.ts#L365)) |

## 7. Receipt

The campaign spend, the paid views, the wallet that owns the clip, the Self nullifier and the transaction are saved
to the ledger, then a proof row is written for `/proof`. The transaction hash is reported back to Textile for the quote.

## 8. Check again tomorrow

Vercel runs `/api/cron/watch` once a day at 09:00 UTC (`apps/web/vercel.json`). It takes up to 15 watched clips, runs
each through `settleClip` again, and pays the new views once they are worth $1. A clip now owned by another wallet,
or whose campaign is gone, leaves the list.

## Where things run

| Part | Where |
|---|---|
| Web and API | One Vercel project: Next.js with the Hono API mounted at `/api` |
| Ledger | Vercel Blob, private |
| Money | Brand Altana smart wallet `0xEBCd0e067A9d5f8DC326ae33e65a790f99bf28da` on Celo mainnet |
| Agent identity | ERC 8004 agent #10263, held by the paying wallet; discovery card at `/.well-known/agent.json` |
