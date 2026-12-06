# Security

ClipPay moves real money on Celo mainnet. This page says what it protects, how, and what it does not cover.

## What is protected

**The brand's money.** It stays in the brand's Altana smart wallet, not in a ClipPay account. The payout agent has a session key that can spend at most $10 of USD₮ a day, can call only 10 contracts (USD₮,
USDC, Permit2, the Textile FX reactor and six local stablecoins) and expires. The wallet enforces these on chain, so a
bug in ClipPay or a hostile caption cannot go past them. The brand can revoke the key in one transaction; this was
done on mainnet and Altana refused the revoked key's next call before any transaction went out
([revoke](https://celoscan.io/tx/0x8fe7f1faf53daa0231affc57fb0d5f29c423880b3d356d4704887e581ca3d43f)).

**Who gets paid.** A clip pays only the wallet whose code is in its caption or account bio, and the first wallet a clip
is paid to keeps it. Views are paid once: each claim pays only views gained since the last one.

**The bonus.** The one time bonus is once per human, by Self nullifier, across all of that person's wallets and channels.

**The payout amount.** It is computed by plain code from the live view count. No model reads the caption. A caption
that tries to give the agent orders is refused and paid nothing. Clips with many views and almost no likes
are refused; comments alone do not count.

**The ledger.** Every write holds a store wide lock, so two payouts cannot spend the same budget. The receipt is saved
even if the request fails after the money moved.

**Brand routes.** Creating a campaign, revoking a key and the guardrail probe need the brand admin token, compared in
constant time. The daily cron needs its own secret. The guardrail probe always asks for at least $1,000 to the burn
address, so it can never move money.

**Errors.** The API returns plain messages, never stack traces or environment values. Keys live only in the host's
encrypted environment and are never committed.

## What is not covered

- No third party audit.
- A clipper can still post a clip that meets every rule and earn the bonus once. The caps keep that small.
- If Textile FX, Altana, Self or the data gateway is down, payouts wait. They fail closed and never pay half.
- The agent's data wallet holds a small USDC balance for paid reads. If its key leaked, that balance is what is at risk.

## Report a problem

Please do not open a public issue for a security problem. Use GitHub's private report:
[Report a vulnerability](https://github.com/jenzylove/clippay/security/advisories/new). Say what you found, how to
reproduce it and what it could cost. You will get a reply within three days. If it is real, it is fixed and you are
credited, if you want to be.

## Known limit

If the server itself were broken into, that owner key would expose the whole wallet, not just the daily limit.
That is why the wallet holds only the bounty budget.

One honest limit today: Textile asks the paying wallet to sign "I control this wallet" before each firm quote, so the
server keeps that wallet's owner key for that one signature. It never signs a transfer: every payout goes through the
capped session key, and the team's own funding wallet key is not on the server. A Textile API key removes this signer.
New keys are granted and switched off only from the brand's own machine
([`packages/core/scripts/altana-revoke-proof.ts`](packages/core/scripts/altana-revoke-proof.ts)), never by the server.
