# Quickstart: Validating Furnace Bars in Inventory + Market

Validation guide for the implement step. Contracts:
[contracts/bar-sales.md](./contracts/bar-sales.md),
[contracts/market-bars-ui.md](./contracts/market-bars-ui.md). Data shapes:
[data-model.md](./data-model.md).

## Prerequisites

- Node + npm on the machine (`npm install` if `node_modules` is absent —
  npm, NOT pnpm).
- Branch `031-furnace-market-bars` checked out in the main checkout, fresh off
  `origin/main` (`git fetch --all --prune` first).
- Dev server: start it **detached** per the owner rule (WMI `Win32_Process
  Create`, log to `%TEMP%\it-dev.log`) — it must survive the session. URL:
  `http://localhost:5173/`.

## Local gates (no test runs — owner policy; tests are CI-only)

```sh
npm run typecheck   # must be green
npm run lint        # must be green
```

Unit tests for the new reducer run in GitHub Actions (CI) after push —
`tests/unit/mining/sell-bars.test.ts` cases per `contracts/bar-sales.md` §4.

## Manual scenarios (dev server; verify via DOM/state, screenshots are a last resort)

Seed bars fast: the Settings/admin panel grants resources (`adminGrant`), or
queue a smelt batch on the Furnace and wait one batch duration (copper: 60 s
at speedFactor 1).

### US1 — Market bars selling (P1)

1. Hold bars of ≥ 2 types (admin grant or smelt).
2. Market → Bars tab: rows = one per `content.bars` entry (9 today), each
   showing held, flat price, Sell.
3. Per-type Sell on one type: credits rise by exactly `held × sellPrice`,
   that type reads 0 held; other types and the Ores tab listing untouched.
4. Sell everything: all bar holdings zero, credits gain Σ(held × price).
5. With nothing held: every Sell control disabled; pressing Sell-everything
   state is a no-op (credits unchanged).
6. Wait one market tick: bar prices do NOT change (FR-007).

### US2 — Inventory visibility (P2)

1. With bars held, open Inventory: a Bars section lists each held type with
   name + amount (FR-001).
2. Carried X / capacity figures unchanged by bars (FR-002) — compare against
   the same state with bars sold.
3. With no bars held: no Bars section; ore listing identical to before.

### US3 — Furnace cleanup (P3, after US1)

1. Furnace screen: NO sell-all control anywhere (FR-008).
2. Queue + running batch: progress, recipe list, and the passive held-bars
   display behave exactly as before.

### Regression (SC-006)

- Ores tab: prices tick, per-ore Sell, Sell everything — identical results to
  before this feature.
- Save round-trip: reload the page with bars held — holdings preserved
  exactly, no migration warnings (FR-010, SC-005).