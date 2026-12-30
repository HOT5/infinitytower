# Phase 0 Research: Cobblestone Item & GTNH Furnace Recipe

**Feature**: specs/229-cobblestone-furnace | **Date**: 2026-12-30

All unknowns from the specify step were resolved by reading the current code. No open
questions remain; each decision below is the rationale the tasks step builds on.

## R1. Where does cobblestone→stone smelting attach?

**Decision**: add one furnace-station recipe (`smelt-cobblestone`, 1 cobblestone → 1 stone)
to `RECIPES` in `src/content/steam.ts`; no engine edit.

**Rationale** (verified in code):
- `furnaceFiringRecipes()` (`src/engine/furnace.ts:30`) returns every furnace-station recipe
  except `smelt-batch` and `alloy-bronze`; `furnaceSmeltables()` (`furnace.ts:13`) folds those
  plus `veinContent.smeltRecipes` into one load-list table. A new single-input/single-output
  furnace recipe therefore appears in the "Load from inventory" list automatically, with
  `perUnit = output/input = 1` and `recipeId` set.
- The furnace machine's `allowedRecipeIds` is derived via `stationRecipeIds("furnace")`
  (`src/content/steam.ts:281,419`), so the validator's two-way recipe↔machine check
  (`src/content/validate.ts:203-213`) passes with no validator change.
- The tick applies furnaceWork outputs generically (`src/engine/steam.ts:328-337`:
  `addOutputs` + smelt/recipe counters) — output lands in inventory with no new seam.
- Precedent: `fire-clay-bucket` / `fire-brick` are exactly this shape (furnace station,
  declarative inputs/outputs, `durationTicks ≥ 1`).
- `applyStartRecipe` (`steam.ts:419`) also makes the recipe runnable as a workshop row —
  identical dual presence to `fire-brick` today (workshop row + load-list entry). Accepted.

**Alternatives considered**: a `veinContent.smeltRecipes` entry (rejected: that table is
GTNH vein-ore → ingot only, `recipeId: null`, and cobblestone is not a vein material);
a dedicated engine branch (rejected: violates Principle II/XI — the seam already exists).

## R2. Quest counters survive the drop switch

**Decision**: keep source id `mine-stone`; only `gain` changes from `{stone: 1}` to
`{cobblestone: 1}`.

**Rationale**: `applyGather` (`src/engine/steam.ts:377-387`) counts progress with
`event.kind === "gather" && event.sourceId === source.id` — keyed by **source id**, not by
yielded resource. Quest objectives `q-tut-stone` (×32), `q-t0-basic-processing` (×12),
`q-t0-upgrade` (×128) keep filling from existing counters in existing saves. Confirmed
against `src/content/quest-book.ts:89,182,228`.

## R3. Furnace cost blocker names the missing input for free

**Decision**: change `build-furnace` inputs to `{ flint: d(3), cobblestone: d(6) }`; no
blocker work.

**Rationale**: the recipe-row selector (`src/state/steam-selectors.ts:644-655`) loops inputs
in order and returns `missing-input` with the first shortfall's `resourceId` + count;
`rowBlocker` (`src/ui/screens/steam/shared.ts:45-46`) renders "Missing N {name}." With both
inputs present-but-short in either order, the blocker names whichever is short. SC-002 falls
out of data alone.

## R4. Stone economy after the switch

**Decision**: stone's only in-game source becomes cobblestone smelting (1:1). The five
stone-consuming recipes (craft-mortar 8 stone + 1 flint; build-coke-oven 8 brick + 4 stone;
build-boiler 2 bronze + 2 stone; build-processor 2 bronze + 2 stone; build-lathe 4 wood +
4 stone) keep their stone inputs unchanged (FR-007).

**Rationale**: verified there is no other stone yield — `mine-stone` was the only source
(`src/content/steam.ts:343`), no recipe outputs stone, vein mixes yield ore/gem materials
only (`src/content/veins.ts`), and no engine path grants stone. The smelt chain keeps every
consumer working; this is the spec's adopted default (owner may reject — out of plan scope).

**Consequence for test flows**: any flow that builds the coke oven (4 stone) or mortar
(8 stone) before owning a fired furnace must now obtain stone from smelting or from a test
seed — see R7.

## R5. Flint economy collision is guidance-only

**Decision**: no new quest gate, no flint recipe change.

**Rationale**: Flint pickaxe costs 5 flint (`src/content/veins.ts:158`, = 15 gravel); the
furnace now costs 3 more flint (= 9 gravel); total 8 flint / 24 gravel. `craft-flint`
(3 gravel → 1 flint, workbench, `steam.ts:190-197`) is already GTNH-faithful and unchanged.
Gathering is uncapped and the furnace row's "Missing …" blocker (R3) leads the player.
Quest objectives touching flint (`q-tut-flint`, `q-tut-tools`) are untouched.

## R6. Save compatibility — no migration

**Decision**: `STEAM_SAVE_VERSION` stays **29**; no migration ships.

**Rationale** (verified in `src/engine/save/schema.ts:20` and the lenient inventory pattern
`state.inventory[id] ?? ZERO` used throughout): the change is additive — one new resource
key that reads as 0 when absent, plus content-data edits. Quest facts/counters are keyed by
quest id and source id (R2), untouched. Loaded-furnace-ore validation checks
`furnaceSmeltables(content)` (`src/engine/furnace.ts:92`), which never contained stone or
cobblestone before, so no old-save furnace work can reference the new input. Builds are
instantaneous (`durationTicks: 0` build recipes) — no "mid-build" state exists to orphan.
An already-built furnace stays built (nothing re-charges).

## R7. Test-flow strategy (CI-only verification constraint)

**Decision**: two different strategies for the two flow tests, chosen to minimize unverifiable
ripple (owner rule: tests run in CI only — implementers cannot iterate locally).

- **`tests/unit/steam/fixtures.ts` `steamWalkthrough` — keep every existing timestamp.**
  A full honest reorder (furnace → smelt → coke oven, wood-fuel detour, fuel switch-back)
  would shift the charcoal/wood ledger and invalidate snapshot assertions in
  `budget.test.ts` (BASE_MS 637000: coal "9", copper "13", copperIngot "14", charcoal "54"),
  `persistence.test.ts` (v23 fixture at 140000) and `fixtures.ts`'s own setup helpers
  (dryRestart 638000, missingInput 652000, disabledBoiler 666000, reserve 632000) — none of
  which can be re-derived by a test run. Instead: gravel ×3 → ×12 at t=0, add `craft-flint`
  ×3 at ~135000 (before `build-furnace` at 140000, which keeps its timestamp and now pays
  3 flint + 6 cobblestone from the 128 already gathered), and seed the coke oven's 4 stone
  (plus the mortar's 8) with one new `adjust` step (+12 stone at ~138000). The
  `WalkthroughAction` union gains an `adjust` member (gain/spend as plain numbers, converted
  with `d()` in `applyWalkthroughStep`). Every downstream step, fact and ledger stays
  byte-identical to today. The cobblestone→stone smelt path gets its dedicated coverage in
  `manual.test.ts` instead (FR-010).
- **`tests/unit/steam/manual.test.ts` tutorial-flow test — honest reorder.** This test is
  self-contained (no cross-file snapshot coupling), so it can afford the real in-game order:
  furnace built in the tutorial slot **before** the coke oven, with a cobblestone smelt step
  (wood fuel) supplying the coke oven's 4 stone. This also adds flagship-flow coverage of the
  new smelt seam. Full ledger anchors are in data-model.md / plan.md.
- **`toFurnace()`** (manual.test.ts): gather gravel ×9, craft flint ×3 after the workbench,
  then build the furnace on 3 flint + 6 cobblestone (the 12 mine-stone digs now yield 12
  cobblestone).

**Alternatives considered**: honest reorder of the shared walkthrough (rejected above —
snapshot ripple without local verification); seeding `toFurnace()` with `adjust` (rejected —
it is the helper every furnace test builds on and can honestly pay the new cost).

## R8. Icon strategy

**Decision**: one `cobblestone` entry in `src/ui/components/stockPixels.ts` (8×8 char rows,
existing palette), rendered through the existing `ResourceIcon` fallback chain
(`ResourceIcon.tsx:6-9`: vein-atlas material cell → `PixelIcon` with `stockPixels[id]`).

**Rationale**: cobblestone is not a vein-atlas material (verified: no `Cobblestone` row in
`designs/mine-veins-cell-index.csv`), so `spriteCell("material", "cobblestone")` returns null
and the stockPixels entry is the single source. Inventory grid, furnace load list, and the
Mine row (switched to `ResourceIcon`) all then render the same icon — FR-006 with one art
entry. The 12×12 `pixelMasks.stone` fallback in `PixelIcon` is not used for cobblestone
(no alias added). The Mine row icon changes from the 12×12 mask style to the 8×8 stock style
— consistent with every other resource icon in the game; the `/frontend-design` gate (XII)
owns the final visual call.

## R9. Display-name registration points

**Decision**: `RESOURCE_NAMES` + `SOURCE_LABELS` live in **`src/state/steam-selectors.ts`**
(lines 165-228) — the spec's Key Entities misattributed them to
`src/ui/screens/steam/shared.ts` (which holds `rowBlocker` only and needs no change).
Two entries each: `cobblestone: "Cobblestone"` (next to `stone`) and
`"mine-stone": "Dig cobblestone"`. Everything downstream (inventory rows + name filter #153,
admin catalog via `steamContent.resources` at `steam-selectors.ts:1187`, gather-row held
counts, furnace load-list names, "makes stone" hint via `outputId`) derives automatically.

**Note**: `sourceVerb("mine-stone")` returns "Collect" (`steam-selectors.ts:406`) — a generic
verb, not item-naming text; FR-005 does not cover it. Left unchanged.