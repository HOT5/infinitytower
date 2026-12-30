# Contract deltas: content, save, and UI surface

**Feature**: specs/229-cobblestone-furnace | **Date**: 2026-12-30

The spec's Key Entities name four contracts. This file records the exact delta to each.
No new contract is introduced; every change is a value edit inside an existing generic seam.

## 1. content-schema (`src/content/steam.ts`)

| Contract point | Delta | Consumer contract preserved |
|---|---|---|
| `resources: readonly ResourceId[]` | + `"cobblestone"` (after `"stone"`) | validator (`validate.ts:142` resourceIds set), admin catalog (`steam-selectors.ts:1187`), inventory rows, admin grant scope — all derive from the list |
| `sources[mine-stone].gain` | `{stone: 1}` → `{cobblestone: 1}` | `SourceDef` shape unchanged; gather command keyed by source id unchanged |
| `recipes[build-furnace].inputs` | `{stone: 8}` → `{flint: 3, cobblestone: 6}` | `RecipeDef` shape unchanged; `buildRecipe()` helper unchanged; install/oneTime semantics unchanged |
| `recipes` + new `smelt-cobblestone` | furnace station, `{cobblestone: 1}` → `{stone: 1}`, `durationTicks: 1`, requirement installed-furnace | `furnaceFiringRecipes()`/`furnaceSmeltables()` pick it up generically; load-list row contract (`itemId`, `outputId`, `perUnit`, `recipeId`) unchanged; workshop row renders via the generic recipe-row path |

`src/content/validate.ts`: **no change** — all new values satisfy the existing generic checks
(unknown-resource check, furnace `durationTicks ≥ 1`, allowedRecipeIds two-way check).

## 2. save-schema (`src/engine/save/schema.ts`)

**No delta.** `STEAM_SAVE_VERSION` stays **29**. The change is additive content:
- steam inventory is a lenient `string → decimal` map; a missing `cobblestone` key reads 0
  (`state.inventory[id] ?? ZERO` pattern used throughout the engine);
- quest facts/counters are keyed by quest id and gather source id — both untouched;
- loaded-furnace-ore validation is against `furnaceSmeltables(content)`
  (`src/engine/furnace.ts:92`), which never contained `stone` or `cobblestone`, so no
  pre-change save can reference the new smeltable input;
- build recipes are instantaneous — no mid-build state exists.

No migration ships; `migrate()` is not touched.

## 3. economy / mining-content

| Chain | Before | After |
|---|---|---|
| mine drop | `mine-stone` → 1 stone/dig (pickaxe tier ≥ 1) | `mine-stone` → 1 **cobblestone**/dig (same id, tab, gate) |
| furnace cost | 8 stone | **3 flint + 6 cobblestone** (GTNH 2.9.3 shaped recipe) |
| stone source | mine only | cobblestone smelting only (1:1, furnace heat/fuel cost) |
| flint sink | pickaxe 5 (15 gravel) | pickaxe 5 + furnace 3 (24 gravel total); `craft-flint` unchanged |
| stone consumers | 5 recipes + mortar quest | unchanged (FR-007) |

## 4. UI surface (text/icons only)

| Surface | Delta | Mechanism |
|---|---|---|
| Mine row (`MinePanel.tsx`) | name "Stone"→"Cobblestone", icon → `ResourceIcon id="cobblestone"`, hint "+1 Cobblestone per dig", announcement "Dug N cobblestone.", gain lookup `gain["cobblestone"]` | direct edits (listed in data-model.md) |
| Dig button (`SOURCE_LABELS`) | "Dig stone" → "Dig cobblestone" (MinePanel + any compact row aria-label) | table edit |
| Inventory (`InventoryGrid`) | Cobblestone slot with stock icon; name filter matches "Cobblestone" | automatic via `RESOURCE_NAMES` + `stockPixels` |
| Furnace load list (`FurnaceWorkbench`) | Cobblestone row, hint "…makes stone" | automatic via `furnaceSmeltables` + `ResourceIcon` |
| Workshop furnace station | new row "Smelt cobblestone" (verb "Smelt", label via `RECIPE_LABELS`) | automatic via recipe tables |
| Admin cheat panel | Cobblestone grantable in Resources | automatic via `steamContent.resources` |
| Quest book | reworded objectives/descriptions/rewards (4 quests) | `quest-book.ts` text edits only |

DOM ids (`mine-stone`, `mine-stone-reason`, `gather-mine-stone`), the "Loose stone" heading,
and all aria patterns are unchanged contracts. `/frontend-design` gate (Constitution XII)
applies to the MinePanel row edits at implement time; no mockup drove this change, so no
mockup-fidelity check is required.