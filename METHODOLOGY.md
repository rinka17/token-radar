# Methodology

## Universe and labels

The board contains all 40 slugs in the house watchlist. It adds up to 158 expansion records where both `gecko_id` and `symbol` are null. Expansion excludes the snapshot's Bridge, Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked BTC and CEX categories; names containing the whole words `wrapped`, `staked` or `staking`; names ending in a version marker; and names beginning with the listed exchange prefixes. These tests use only snapshot fields.

Expansion ranks by `TVL × clamp(1 + change_7d / 100, 0.5, 1.5)`. Missing `change_7d` contributes 0%. Higher objective wins; ties use older `listed_at` first, then slug ascending. Keep the first 158. The snapshot does not contain `parentProtocol`, so a low-confidence expansion row is not proof of independence or token absence. The watchlist is labelled high-confidence relative to this screen, not as proof that no token exists.

## Value proxy

Peers are snapshot records with either token identifier, positive TVL and a non-null market cap. Each peer contributes `mcap_usd / tvl_usd`; ratios are clipped to the pooled 5th and 95th percentile. Category mapping yields DeFi, L1/L2, Game/Social, Infrastructure, RWA/Stablecoin, or an explicit Other group. Use the group's median when it has at least five peers; otherwise fall back to the pooled median. Every row displays its cohort, sample count, fallback status and multiple.

For each candidate:

```text
weekly_factor   = clamp(1 + change_7d / 100, 0.5, 1.5)  # missing: 1
maturity_factor = 1 + 0.10 × min(tracked_days / 365, 3) # missing date: 1
implied_value   = round(TVL × peer_median × weekly_factor × maturity_factor)
```

The result is capped at $100 trillion for the board contract. `listed_at` measures DefiLlama tracked age, not product age or time without a token. This is a static comparison scenario: coefficients are uncalibrated, and no probability, FDV, revenue valuation or price target is implied.

## Expansion transparency

The 158 expansion rows are chosen from available fields only: token identifiers, category, name, TVL, seven-day change and tracked date. TVL × bounded momentum is the selection objective; tracked age and slug are deterministic tie-breaks. No social, GitHub, liquidity or parent-link information is inferred.

## Farm routes

An entry in `lib/official-routes.ts` holds a first-party URL listed in DefiLlama's protocol directory and the check date. On 2026-11-28, each pinned URL resolved to a public HTTPS host and returned an HTTPS HEAD response below 400. This verified route availability, not rewards, contract safety or campaign eligibility. Rows without a pinned route stay `monitor-only`; their steps specify zero spend, what evidence to seek, lookalike-link checks and when a separately funded wallet could be considered after terms and contracts are verified. The runtime has no network access and never asks the reader to connect or deposit based on an unverified URL.

## Completeness

All input files were SHA-256 and size checked against the official `kit.json`; `input/snapshot.json` is 247,940 bytes with SHA-256 `42a71213519479f3a180cc5010cbbf6bd18a2447fa0ad29e4c5122b6c9184393`.
