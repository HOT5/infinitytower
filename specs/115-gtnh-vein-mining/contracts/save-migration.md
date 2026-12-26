# Contract: Save Migration — Unified Envelope from Coal v21 + Steam v22

**Feature**: 115-gtnh-vein-mining · **Binding for**: `src/engine/save/schema.ts`,
`src/engine/save/migrate.ts`, `src/engine/save/storage.ts`, and the App cohort routing.

Governing invariants: Constitution V (version bump + forward migration on every breaking state
change; `loadGame()` never throws to the UI) and IX (player progress is sacred; forward-only,
no data loss of anything that survives). The rewrite changes the state model, so a version bump
is mandatory. Key naming and the exact version number are plan decisions; the mapping below is
binding behavior.

## 1. Unified state (target shape)

The unified envelope carries, at minimum:

- `rng` — seed + counter, carried over verbatim from whichever legacy envelope exists (the vein
  field regenerates deterministically from it);
- vein field state — per cell: assigned mix, layer index, per-layer block remainders,
  identification progress (0–10) + identified flag, barren/respawn state;
- stockpile — resource id → Decimal (materials per contract §2 + wood + flint);
- pickaxe state — owned tiers, equipped tier (derived: highest owned);
- `lastTick` — carried over for schema continuity (this feature has no passive production:
  gathering and mining are player actions; nothing to settle offline).

A fresh field is generated only when no field state exists (fresh profile or migrated save) —
migration never fabricates identified veins or stock that the player did not earn.

## 2. Coal v21 envelope (`SAVE_KEY`) → unified

| Legacy field | Disposition |
|---|---|
| `mine.inventory.coal/iron/copper/gold` | **Carry 1:1** into the unified stockpile (ids survive in contract §2) |
| `mine.inventory` — any other id | Drop with console warning (no counterpart in the new universe) |
| `mine.power` (generatorCount, drillCounts, tapOreId, labCount, science, labSharePercent, researchedIds, houseCount, population, stoker/miner/researcher counts, arrivalAccumulatorMs) | **Drop entirely** with console warning — power era is mock-to-be-rebuilt (spec FR-014); coal's fuel role is deferred, no consumer exists |
| `rng` | Carry verbatim |
| `lastTick` | Carry verbatim |

## 3. Steam v22 envelope (`STEAM_SAVE_KEY`) → unified

| Legacy field | Disposition |
|---|---|
| `inventory.wood/copper/tin/iron/coal/gold` | **Carry 1:1** (ids survive) |
| `inventory.stone/charcoal/water/bronze` and any other removed id | Drop with console warning (loose stone, charcoal, water, bronze belong to the removed steam economy) |
| `machines`, `manualBatch`, `proof`, `counters` | Drop with console warning |
| `facts` (q-wood, q-bench, q-pick, q-bronze, …) | Drop with console warning — the stone-pick unlock path is replaced by the flint ladder; a migrated steam player resumes at bare hands and can gather flint/wood immediately (one press from the first craft). Documented consequence: the old permanent stone pick grants nothing in the new game |
| `cursorMs/remainderMs` (steam tick clock) | Drop — no passive production in this feature |
| `legacy` slice (migrated coal state) | Drop with console warning (same rationale as §2 power) |
| `rng` | Carry verbatim if present |
| `lastTick` | Carry verbatim |

## 4. Loader behavior (unchanged invariants)

- Both legacy keys remain readable by the loader; the unified envelope takes precedence when
  present (a player who migrated keeps their unified save; legacy keys are not rewritten in
  place — plan decides whether they are cleared).
- Malformed, truncated, unknown-version, or foreign saves: start fresh with a console warning —
  never throw to the UI (existing invariant, existing test idiom).
- Forward-only: no migration writes a lower version; each migration step is a pure transform
  covered by a CI test with a real-shaped fixture (the 084 "real-shaped pre-084 save loads
  losslessly" precedent).
- Export/import (`store.exportSave`/`importSave`) keep working on the unified envelope; legacy
  export codes still import via the same forward chain.

## 5. Migration test contract (CI)

1. A real-shaped coal v21 envelope (built from the live serializer shape) loads into the unified
   game: coal/iron/copper/gold amounts identical, field generated from the carried seed, no
   thrown error, playable within one interaction.
2. A real-shaped steam v22 envelope (including one with the `legacy` slice) loads: wood/
   copper/tin/iron/coal/gold amounts identical, steam state gone, no thrown error.
3. Malformed garbage (non-JSON, wrong version, missing slices) starts fresh with exactly one
   console warning and no UI error.
4. Re-saving after migration produces the unified version; reloading is lossless (round-trip
   equality on stockpile, rng, field state).