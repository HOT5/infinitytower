# 013 — Multi-Ore Veins & Periodic Market

**Status**: ✅ Shipped (Tier 1, save schema v6)
**Spec**: `specs/013-ore-veins-market/spec.md`
**Plan**: `specs/013-ore-veins-market/plan.md`
**Contracts**: `specs/013-ore-veins-market/contracts/{mining-resolver,market,economy,mining-content,save-migration}.md`

## What shipped

### US1 — Multi-channel veins + per-channel inventory + static per-channel prices
- `model.ts` widened `KeyedYield`, `SiteState.remaining`, `MineState.inventory` to `Record<oreId, Decimal>`; added `MarketState`, `OreType`, `MarketTuning`, `SiteState.regenCount`.
- `extract` stage picks one channel weighted by `remaining` (partial-sum scan, one PRNG draw), rolls yield, per-channel clamps.
- Resolver fold widened initial `ctx.yields` to one ZERO per authored `OreType`; fold function itself unchanged (Principle XI proven).
- `economy.sellAll` sums `Σ inventory[c] × prices[c]` and clears every channel.
- UI: `VeinPanel` per-channel rows + composition bar; `Inventory` per-channel rows; `SwingButton` receipt swapped to `"+N CHANNEL"`; new `MarketPanel` hosts Sell All + countdown.

### US2 — Auto-regen
- New `ensureRegen` stage prepended to `actionStages.swing`: short-circuits when `Σ remaining > 0` (RNG NOT advanced); on depletion draws one Decimal per `regenMix` entry threading rng, increments `regenCount`. One-line registry edit was the entire resolver change.
- `VeinPanel` already rendered the badge; activated by passing `regenCount` from `MineScreen`.

### US3 — Periodic market
- Pure `settleMarket(state, content, nowMs)`: O(C) in `oreTypes`, O(1) in elapsed ticks via per-channel reseed (`${rngSeed}|market|${finalTickCount}|${oreId}|${seedSalt}`). Tick-grid preserving (`lastTickMs += ticks × tickInterval`, not `nowMs`). Clock-regression returns same-reference state (FR-016). `state.rng.counter` NOT advanced.
- Wired at three sites: `loadGame` on every boot (offline catch-up), `sellAll` reducer (settle-then-sell), and `MarketPanel` rAF on cross-zero.
- Prices widened to P3 dynamic ranges (`copper: 1–2`, `tin: 2–4`, `iron-ore: 4–9`) in content — zero engine edits to flip P1→P3 (R4 proved).

### Save migration
- `CURRENT_SAVE_VERSION = 6`; v5→v6 lifts `inventory.ore → inventory[firstOreId]`, lifts `site.remaining → site.remaining[firstOreId]`, zero-inits other channels, `regenCount = 0`, seeds market via `seedMarketAtMigration` (matches `settleMarket` byte-for-byte at `tickCount = 1`).
- v1–v4 still chain-collapse to v5 fresh, then lift to v6.

## Test surface
142 tests, 14 files. New: `stages.ensure-regen.test.ts`, `market.test.ts`, `save.storage.test.ts`, `MarketPanel.test.tsx`, `economy.multi-channel.test.ts`, `migrate.v5tov6.test.ts`. Updated: `extract.stage`, `resolver`, `economy`, smoke. Bench: 10k-tick settlement median < 5ms over 100 runs (SC-011).

## Notable simplifications (deferred work)
- MarketPanel + countdown rAF shipped together (T026 + T038 collapsed) — under P1 the cross-zero re-roll produces identical prices so the rAF is observably a no-op; under P3 it activates with zero further code. Tracked inline as `TODO(spec-013-accounting)`.
- Single-positive-yield receipt scan tracked as `TODO(future-multi-yield-spec)` — if a future spec yields multiple channels per swing, receipt format needs to be revisited.

## Deferred
- Stats panel (M-016) — not in this spec; standalone follow-up.
- Multi-mine selection — MVP keeps one mine, one site.
- Iron-ore short-code `fe` hardcoded in App header; widen via `OreType.shortCode` if a fourth channel ever lands.

## Architecture wins logged
- Principle XI seam absorbed v6 with **zero** edits to the resolver fold function. The registry edit (one line) was the entire resolver change for the indefinite-loop mechanic.
- Reseed trick (per-tick PRNG reseeded from a string) makes `settleMarket` independent of elapsed ticks — offline catch-up of weeks is a 3-iteration loop.
- Settle-then-sell ordering keeps `economy.sellAll` clock-free; all wall-clock reads live in `store.ts` and `storage.ts` only.
