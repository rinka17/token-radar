# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/rinka17/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![reward](https://make.fun/badge/token-radar-01/rinka17/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

An offline research dashboard for early token-launch signals. It covers the full 40-protocol house watchlist plus 158 rule-selected expansion candidates from the sealed snapshot. It does not predict an issuance or financial return.

## Run

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=/path/to/token-radar-01-kit/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

The program writes `board.json`, `dashboard/`, `screenshots/` and `dossier.json`. The dashboard is static and makes no runtime network calls.

## Method and limits

See [METHODOLOGY.md](METHODOLOGY.md) for the candidate rule, category peer medians, formula, uncertainty labels and farm-plan policy. The implied value is a transparent peer market-cap proxy, not a token forecast or FDV. Every candidate outside the house watchlist is marked low confidence because the snapshot omits parent-protocol links.

The source snapshot is dated 2026-11-14. **kit.json hash verification passed: every distributed file's path, byte size and SHA-256 matched the official manifest; the snapshot SHA-256 is `42a71213519479f3a180cc5010cbbf6bd18a2447fa0ad29e4c5122b6c9184393`.** The manifest's `dataset_sha256: null` is expected for this competition's fixed snapshot input.

## Reproducibility

Uses Node.js 22.18+ and only Node built-ins. The program reads the provided snapshot and writes deterministic JSON and static page data.
