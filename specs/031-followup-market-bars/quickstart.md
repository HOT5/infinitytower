# Quickstart Validation: 031 Follow-up — Bars Display Scope + Market Full Width

Validation is owner-visual on the dev server (FR-007); automated DOM
regressions run in CI only (repo policy — never run Vitest locally).

## Prerequisites

- Branch `031-followup-market-bars` checked out with the change applied.
- `npm install` once if `node_modules` is missing.
- Dev server: the owner already runs it detached at **http://localhost:5173/**
  (owner rule: only the owner starts/stops the dev server; never start a second
  one, never touch the owner's terminals).

## Local quality gates (no tests)

```sh
npm run typecheck
npm run lint
```

Expected: both green.

## Visual checks (owner, dev server)

1. **Furnace** (SC-001): open the Furnace view. No "Bars" section anywhere —
   with and without bars held (use admin grant if convenient). Queue and
   Recipes sections look exactly as before.
2. **Inventory** (FR-002): the held-bars strip is still shown, unchanged.
3. **Market — Ores tab** (SC-002): tab strip, column header, and rows span the
   full screen-area width; left/right edge space equals the standard screen
   padding (≈20px), no wide empty bands.
4. **Market — Bars tab** (SC-002/SC-003): same full-width stretching; sell one
   bar type and Sell everything — same number of clicks as before.
5. **Scope guard** (SC-004): open Mine, Inventory, Furnace, Equipment, Shop,
   Research in sequence — none looks different from before.

## CI regression coverage

`tests/unit/ui/FurnaceScreen.test.tsx` (updated): asserts the passive bars
display is absent even when bars are held, and no sell controls exist on the
Furnace screen. Runs in GitHub Actions only.