# Phase 1 Data Model: Cobblestone Item & GTNH Furnace Recipe

**Feature**: specs/229-cobblestone-furnace | **Date**: 2026-12-30

All state lives in existing declarative content tables (`src/content/steam.ts`) plus two
display-name tables (`src/state/steam-selectors.ts`) and one icon table
(`src/ui/components/stockPixels.ts`). No new types, no state-shape change, no save migration.

## Entities

### Cobblestone (new resource)

| Field | Value |
|---|---|
| id | `cobblestone` |
| display name | "Cobblestone" (`RESOURCE_NAMES`, inserted next to `stone`) |
| registration | appended to `steamContent.resources` (position: directly after `"stone"`) |
| source | mine source `mine-stone` only (1 per dig) |
| consumers | `build-furnace` (6), furnace smelt `smelt-cobblestone` (1 → 1 stone) |
| icon | `stockPixels.cobblestone` (8×8 char rows, existing palette; rendered via `ResourceIcon` fallback) |
| producers | none (never spawned by any recipe; admin grant only) |

Invariants (validator-enforced generically, no validator edit):
- every recipe input/output key ∈ `resources` (`validate.ts:171-172`) — satisfied by R-registration;
- furnace-station recipe without install/fact emission needs `durationTicks ≥ 1` (`validate.ts:181`);
- machine `allowedRecipeIds` ↔ recipe `stationId` two-way check (`validate.ts:203-213`) — satisfied
  automatically because `allowedRecipeIds` is derived via `stationRecipeIds("furnace")`.

### Stone (existing resource — role change only)

No data change. Its only in-game source becomes cobblestone smelting (1:1). All five
stone-consuming recipes keep their inputs (FR-007): `craft-mortar` (8 stone + 1 flint),
`build-coke-oven` (8 brick + 4 stone), `build-boiler` (2 bronze-ingot + 2 stone),
`build-processor` (2 bronze-ingot + 2 stone), `build-lathe` (4 wood + 4 stone).

### Flint (existing resource — role expansion only)

No data change. `craft-flint` (3 gravel → 1 flint, workbench) unchanged; flint becomes a
second furnace-build input (3).

## Content-table edits (exact rows)

### `src/content/steam.ts`

| Table | Row | Change |
|---|---|---|
| `resources` | — | insert `"cobblestone"` after `"stone"` |
| `sources` | `mine-stone` (line 343) | `gain: { stone: d(1) }` → `gain: { cobblestone: d(1) }`; id, tab, requirement (`pickaxe-tier ≥ 1`) unchanged |
| `RECIPES` | `build-furnace` (line 124) | inputs `{ stone: d(8) }` → `{ flint: d(3), cobblestone: d(6) }` |
| `RECIPES` | new `smelt-cobblestone` (insert after the `fire-clay-bucket` entry, before `build-lathe`) | `{ id: "smelt-cobblestone", stationId: "furnace", inputs: { cobblestone: d(1) }, outputs: { stone: d(1) }, durationTicks: 1, requirement: { kind: "installed", stationId: "furnace" } }` |

Derived automatically (no edit): furnace `allowedRecipeIds` (+`smelt-cobblestone`),
`furnaceSmeltables` load-list entry (`cobblestone → stone`, `perUnit 1`, `recipeId
"smelt-cobblestone"`), `steamRecipeVerb` ("Smelt" via the `smelt-` prefix), admin catalog.

### `src/state/steam-selectors.ts`

| Table | Change |
|---|---|
| `RESOURCE_NAMES` (165) | add `cobblestone: "Cobblestone"` next to `stone` |
| `SOURCE_LABELS` (211) | `"mine-stone": "Dig stone"` → `"Dig cobblestone"` |
| `RECIPE_LABELS` (230) | add `"smelt-cobblestone": "Smelt cobblestone"` (workshop furnace row label; otherwise the raw id renders) |

Unchanged on purpose: `sourceVerb("mine-stone")` → "Collect" (generic verb, not item-naming text).

### `src/ui/components/stockPixels.ts`

Add one `cobblestone` entry: 8 rows × 8 chars using the existing palette letters
(`a b s l h` grey-rock family, cf. `gravel`/`dirt` entries). Art direction: irregular
cobble chunks with dark mortar seams — a stock-style variant of the stone icon, not a
scene or FX piece (no `/pixelfx` gate; the `/frontend-design` gate owns the row visual).

### `src/content/quest-book.ts` — text-only rewordings (ids, events, targets untouched)

| Quest | Field | Now | After |
|---|---|---|---|
| `q-tut-stone` (82) | objective label | "Gather stone ×32 in the Mine" | "Gather cobblestone ×32 in the Mine" |
| | description | "With a Flint pickaxe in hand, the pit face gives up loose stone for the building works." | pit face yields cobblestone wording |
| | reward | "32 stone banked for the furnace works." | "32 cobblestone banked for the furnace works." |
| `q-t0-basic-processing` (175) | objective label | "Gather stone ×12 in the Mine" | "Gather cobblestone ×12 in the Mine" |
| | description | "Bank loose stone from the pit face — every Stone Age machine starts as rubble." | cobblestone wording |
| | reward | "12 stone banked for the processing works." | "12 cobblestone banked for the processing works." |
| `q-t0-upgrade` (221) | objective label | "Gather stone ×128 in the Mine" | "Gather cobblestone ×128 in the Mine" |
| | description | "Haul bulk stone for the upgrade works. The crafting table wants a wider bench." | cobblestone wording |
| | reward | "128 stone banked for the upgrade works." | "128 cobblestone banked for the upgrade works." |
| `q-tut-fire` (112) | description | "Stack the stones and light the furnace — the first fire of the valley." | references the flint-and-cobblestone hearth |

Unchanged on purpose: quest **titles** ("Get That Stone" etc.), all event objects
(`{ kind: "gather", sourceId: "mine-stone", target: N }`), targets, prerequisites, and the
stone-consuming quests' descriptions (mortar/boiler/processor — still accurate, FR-008).

## UI-surface edits (text/icon only)

`src/ui/screens/steam/MinePanel.tsx`:

| Line | Now | After |
|---|---|---|
| 50 | `transition?.gain["stone"]` | `transition?.gain["cobblestone"]` |
| 52 | `` `Dug ${gain.toString()} stone.` `` | `` `Dug ${gain.toString()} cobblestone.` `` |
| 153 | `<PixelIcon name="stone" /><b>Stone</b>` | `<ResourceIcon id="cobblestone" /><b>Cobblestone</b>` (swap the `PixelIcon` import — its only use — for `ResourceIcon`) |
| 156 | "+1 Stone per dig" | "+1 Cobblestone per dig" |

Unchanged on purpose: section heading "Loose stone" (line 150 — describes the face, spec
Assumption), DOM ids (`mine-stone`, `mine-stone-reason`), `gather-mine-stone` action id,
the dig gate message "Requires Flint pickaxe."

## Save state

No shape change. `STEAM_SAVE_VERSION` stays 29. Old v29 saves: `inventory.cobblestone`
absent → reads 0 via the `?? ZERO` pattern; facts/counters untouched; built furnaces stay
built. No migration code ships.

## Test-ledger anchors (manual.test.ts honest-reorder flow)

Gathers: wood ×7, clay ×18, mine-stone ×12 (→ 12 cobblestone), gravel ×12.
Order: workbench (120000) → craft-flint ×3 (flint 3, gravel 3) → build-furnace (flint 0,
cobblestone 6) → setAllFurnaceFuel wood → loadFurnaceOre cobblestone ×4 (cobblestone 2) →
startFurnace (wood −2, capacity 4) → ~4 ticks (stone 4) → build-coke-oven (stone 0, brick 46)
→ make-charcoal (wood "2", charcoal "2"). Assertion deltas vs. current lines listed in
plan.md → Implementation notes.