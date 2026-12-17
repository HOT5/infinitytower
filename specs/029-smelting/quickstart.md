# Quickstart — validation guide (M-012 Smelting)

**Feature**: `029-smelting` | **Date**: 2026-12-17

Prerequisites: `npm install` (npm — NEVER pnpm; owner policy). Tests are
CI-only per owner policy: run them locally ONLY via CI; local gates are
typecheck + lint.

## Static gates (local)

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
```

Content validation runs at module load (`validateMiningContent`) — a content
typo throws in dev on import, so `npm run dev` booting cleanly IS the
validator smoke test (including the new SC-003 margin rule: nerf a bar price
below the ore band max and dev boot fails).

## Unit tests (CI — GitHub Actions on PR push)

New/updated tests, mapped to acceptance scenarios:

| Test file | Covers |
|---|---|
| `tests/unit/mining/furnace.test.ts` (new) | queueBatch accept/reject: unknown recipe, short stock, capacity full (FR-001/FR-006, US1 sc.1/3/5); completion at authored duration with simulated `nowMs` (US1 sc.2, SC-001); offline catch-up — queue 3 batches, jump `nowMs` past all durations, one pass credits all bars, none lost/duplicated (US1 sc.4, SC-002); clock regression no-op; bars never touch the backpack (FR-003) |
| `tests/unit/mining/sell-bars.test.ts` (new, or folded into furnace.test.ts) | sellBars credits + zeroes bars; zero bars → same-reference no-op; bars value strictly > input ore value per recipe (SC-003, US2 sc.1/3) |
| `tests/unit/mining/save-migration-v17.test.ts` (new) | the scenarios in [contracts/save-migration-v17.md §4](./contracts/save-migration-v17.md) (US1 sc.4 edge: corrupt furnace seeds defaults, SC-004 zero delta) |
| `tests/unit/content/mining-content.test.ts` (extend) | §4 validator invariants (data-model): unknown channel refs, non-positive qty/duration, ladder bounds, SC-003 margin rejection |
| `tests/unit/ui/FurnaceScreen.test.tsx` (new) | nav entry renders the screen; queue rows show progress + remaining; recipe affordability disables Queue; Sell all disabled at zero bars (FR-012, US2 sc.3, US3 sc.2) |
| `tests/unit/mining/economy.test.ts` (untouched) | sellAll/sellOre semantics unchanged — regression guard only |

## Manual scenarios (`npm run dev`)

1. **US1 queue → bars**: fresh game → Furnace nav entry; copper stock ≥ 10 →
   queue the copper recipe → ore consumed immediately, queue row shows a
   ~60 s progress bar; wait (or fast-forward via DevTools clock) → copper
   bars appear in the bar inventory. Queue with < 10 copper → visibly
   unavailable, nothing consumed. Queue at capacity → rejected with the
   reason visible (SC-001/SC-006).
2. **US2 sell bars**: with bars held, Sell all → credits gained equal to
   `bars × sellPrice`, bars cleared; compare: selling the same batch's ore
   at market earns strictly less than the bars did (SC-003).
3. **US3 upgrade**: accumulate 500 credits → Upgrade → level 2, capacity 2,
   speed 0.8 (next queued batch shows the shorter duration); with < 500 →
   visibly unavailable, nothing consumed.
4. **Offline**: queue a batch, close the tab, reopen after the duration →
   batch completed offline, bars present, no batch lost (US1 sc.4, SC-002).
5. **Migration**: load a v16 fixture save → furnace seeded level 0, empty
   queue, zero bars; credits/inventory/veins/tools/miners byte-equal
   (SC-004).
6. **Content-add check (SC-005)**: add one data entry to `smeltRecipes`
   (e.g. gold-bars) → zero engine changes → immediately queueable in the UI.