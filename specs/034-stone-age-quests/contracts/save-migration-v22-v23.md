# Contract: Steam Save Migration v22 → v23 (034)

FR-015 / User Story 4. Steam save envelope (`STEAM_SAVE_KEY`), pure forward transform in `src/engine/save/`.

## Version constants

- `STEAM_SAVE_VERSION`: **22 → 23** (`src/engine/save/schema.ts:20`); `toSteamEnvelope` stamps 23 from then on.
- Coal side untouched: `CURRENT_SAVE_VERSION = 21`, `SAVE_KEY` unchanged.
- The migration keeps a literal/constant for the previous version (22) — the single place that knows old saves exist.

## Removed ids (shared with the quest registry)

`REMOVED_GOAL_IDS = ["q-wood", "q-stone", "q-bench", "q-pick", "q-ore", "q-charcoal", "q-ingots", "q-bronze"]` — exported once, consumed by both `quest-book.ts` (deletions are then traceable) and the migration.

## Transform contract (`resumeSteamSave`, `src/engine/save/migrate.ts:278`)

Given `raw.version === 22`:

1. **Strip facts**: delete `state.facts[id]` for every id in `REMOVED_GOAL_IDS`.
2. **Strip counters**: delete every `state.counters` key whose goal-id prefix (text before the last `#`, matching `deserializeSteamState`'s parser) is in `REMOVED_GOAL_IDS`.
3. **Rewrite** `raw.version` to 23, then run the existing `deserializeSteamState` + `advanceSteam` path unchanged.
4. Everything else passes through **byte-equivalent**: inventory (Decimal map), machines state, `manualBatch`, proof, cursor/remainder, legacy record, Steam Power facts (`q-boiler`, `q-processor`, `q-first-steam`, `q-steam-proven`) and counters.
5. New Stone Age facts default to `false` (absent → `createInitialSteamState` base).

## Guarantees

- **No warnings, no data loss** for well-formed v22 saves (SC-004): inventory/machines/Steam facts equal; only deliberately cleared quest tracking is stripped.
- **Never throws to the UI**: transform failures fall into the existing `{ ok: false, raw, reason }` path with `steamSlotProtected` preserving the raw bytes (unchanged behavior).
- **Corrupt / unknown-version behavior unchanged**: anything not 21/22/23 keeps today's failure semantics.
- **In-flight batches**: no defensive stripping is specified — the only deleted recipe (`craft-stone-pick`) is a ticks-0 manual-station recipe that a v22 save structurally cannot reference (`manualBatch.ticksRemaining ≥ 1`; `batchRecipeId` only on batch machines). Documented in research R2 so implementers don't add dead code.
- **Vein carry-over stays lossless**: `carriedStockFromLegacy` (`migrate.ts:357`) must accept steam envelope version **22 or 23** for `STEAM_CARRY_IDS` carry-in (widen the `legacyInventoryMap` version check) — otherwise a v22 steam save silently carries nothing into a fresh vein profile after the bump.

## Test contract (`tests/unit/steam/persistence.test.ts`)

1. Seed a v22 envelope with known facts (incl. `q-pick: true`, `q-bronze: true`, Steam facts true), counters (`q-pick#0`), non-trivial inventory, an installed furnace, and a legacy record → `resumeSteamSave` ok; assert: cleared facts/counters absent, inventory/machines/proof/Steam facts/legacy unchanged, version persisted as 23.
2. Complete a Stone Age quest on the migrated state → reload → fact persists under v23.
3. `carriedStockFromLegacy` with a v22 steam raw still carries `STEAM_CARRY_IDS`.
4. Unsupported version (e.g. 24) and corrupt payload → `{ ok: false }`, bytes preserved, no throw.