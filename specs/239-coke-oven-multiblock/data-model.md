# Phase 1 Data Model: 1:1 GT Coke Oven Multiblock (239)

**Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

All amounts are `Decimal` via `d()` (Constitution III). GTNH source ids reference the
2.9.3-v7 committed dataset facts recorded in the spec's Source Facts table.

## 1. New resources (14) — `steamContent.resources`

| In-game id | Display name (RESOURCE_NAMES) | GTNH source | Notes |
|---|---|---|---|
| `unfired-coke-oven-brick` | Unfired coke oven brick | `dreamcraft:UnfiredCokeOvenBrick` | shaped 3 clay + 5 sand + form (tool) → 3 |
| `coke-oven-brick` | Coke oven brick | `dreamcraft:CokeOvenBrick` | fired; furnace 1:1 |
| `wooden-brick-form` | Wooden brick form | `dreamcraft:WoodenBrickForm` | blank pattern + knife (tool) |
| `blank-pattern` | Blank pattern | `TConstruct:blankPattern` | 4 paper shapeless |
| `knife` | Knife | `gt.metatool.01:34` (craftable, D4 deviation) | toolRecipe pattern: ironIngot 2 + wood 2 |
| `chest` | Chest | `minecraft:chest` (D5 substitution) | flint 1 + wood 8 |
| `hopper` | Hopper | `minecraft:hopper` | chest + 5 plates + 1 gear + tools |
| `iron-plate` | Iron plate | `gt.metaitem.01:17032` | ingot 2 + hammer (tool), D6 |
| `iron-gear` | Iron gear | `gt.metaitem.02:31032` | furnace alloy 8 ingots, D7 |
| `bronze-plate` | Bronze plate | `gt.metaitem.01:17031`-family | ingot 2 + hammer (tool), D6 (14th resource, R11) |
| `bronze-fluid-pipe` | Bronze fluid pipe | `gt.blockmachines:5122` | 6 plates + wrench + hammer (tools) → 2 |
| `coke-oven-controller` | Coke Oven controller | `gt.blockmachines:236` | 8 bricks + furnace-installed requirement |
| `coke-oven-casing` | Coke Oven casing | `gt.blockcasings12:0` | 4 bricks → 1 |
| `coke-oven-hatch` | Coke Oven hatch | `gt.blockmachines:237` | 6 bricks + hopper + chest + pipe |

Existing resources kept: `brick` (generic — `fire-brick`, `build-primitive-blast-furnace`),
`charcoal`, `coke`, `creosote`, `wood`, `clay`, `sand`, `flint`, `paper`, `wood-pulp`,
`ironIngot`, `bronze-ingot`, tools `hammer`/`wrench`/`file`.

## 2. Recipe table — `steamContent.recipes` (`src/content/steam.ts`)

"tools" = held-but-not-consumed (R1 seam). All amounts per dataset facts; deviations marked.

| id | station | inputs | tools | outputs | ticks | requirement | Dataset fact / deviation |
|---|---|---|---|---|---|---|---|
| `craft-knife` | workbench | ironIngot 2, wood 2 | — | knife 1 | 0 | EMPTY | **D4 deviation** (GTNH loot-sourced; `toolRecipe` pattern) |
| `craft-blank-pattern` | workbench | paper 4 | — | blank-pattern 1 | 0 | EMPTY | shapeless 4 paper → 1 |
| `craft-wooden-brick-form` | workbench | blank-pattern 1 | knife | wooden-brick-form 1 | 0 | EMPTY | shapeless pattern + `craftingToolKnife` (R8: knife not consumed) |
| `craft-unfired-coke-oven-brick` | workbench | clay 3, sand 5 | wooden-brick-form | unfired-coke-oven-brick 3 | 0 | EMPTY | shaped 3 clay_ball + 5 `o:sand` + form → 3 (sand ×5 correction) |
| `fire-coke-oven-brick` | furnace | unfired-coke-oven-brick 1 | — | coke-oven-brick 1 | 2 | installed furnace | furnace 1:1 (R9 duration precedent `fire-clay-bucket`) |
| `alloy-iron-gear` | furnace | ironIngot 8 | — | iron-gear 1 | 5 | installed furnace | Alloy Smelter 8 ingots → 1 (D7; `alloy-bronze` precedent) |
| `craft-iron-plate` | workbench | ironIngot 2 | hammer | iron-plate 1 | 0 | EMPTY | hand-craft shaped 2 ingot + hard hammer → 1 (D6) |
| `craft-bronze-plate` | workbench | bronze-ingot 2 | hammer | bronze-plate 1 | 0 | EMPTY | D6 same mechanic on bronze |
| `craft-chest` | workbench | flint 1, wood 8 | — | chest 1 | 0 | EMPTY | **D5 deviation** (GTNH flint 1 + logs 4 + planks 4; wood ×8 substitution) |
| `craft-hopper` | workbench | chest 1, iron-plate 5, iron-gear 1 | hammer, file | hopper 1 | 0 | EMPTY | shaped chest + 5 plates + 1 gear + hard hammer + file → 1 |
| `craft-bronze-fluid-pipe` | workbench | bronze-plate 6 | wrench, hammer | bronze-fluid-pipe 2 | 0 | EMPTY | hand-craft shaped 6 plates + wrench + hard hammer → 2 |
| `craft-coke-oven-controller` | workbench | coke-oven-brick 8 | — | coke-oven-controller 1 | 0 | installed furnace | shaped 8 bricks ringing furnace → 1 (R2: furnace = installed requirement, not consumed) |
| `craft-coke-oven-casing` | workbench | coke-oven-brick 4 | — | coke-oven-casing 1 | 0 | EMPTY | shaped 4 bricks → 1 casing |
| `craft-coke-oven-hatch` | workbench | coke-oven-brick 6, hopper 1, chest 1, bronze-fluid-pipe 1 | — | coke-oven-hatch 1 | 0 | EMPTY | shaped 3×3: 6 bricks + hopper + chest + pipe → 1 |
| `build-coke-oven` (id reused) | hand | coke-oven-controller 1, coke-oven-casing 24, coke-oven-hatch 1 | — | — (installs `coke-oven`) | 0 | EMPTY | FR-001 assembly; replaces brick 8 + stone 4; D1 materials-only gating |

### Changed recipes

| id | change |
|---|---|
| `make-charcoal` | outputs `{ charcoal: 2, creosote: 1 }` → `{ charcoal: 1, creosote: 1 }` (D8, GTNH 1 log → 1 charcoal + creosote) |

### Removed recipes

| id | note |
|---|---|
| `craft-coke-oven-brick` | clay 2 + sand 2 → brick 6. Generic `brick` item stays (fire-brick / PBF build unchanged). |

Unchanged: `coke-oven-coke` (coal 1 → coke 1 + creosote 1 — already GTNH 1:1), `fire-brick`,
`build-primitive-blast-furnace`, `lathe-pulp`, `craft-paper`, all `toolRecipe` tools,
`alloy-bronze`, furnace `fuelAlternatives`.

## 3. Quest changes — `src/content/quest-book.ts`

| quest | field | before | after |
|---|---|---|---|
| `q-t0-coke-oven` | objective 0 | label "Craft coke oven bricks ×54", event recipe `craft-coke-oven-brick` target 9 | label "Shape Unfired Coke Oven Bricks ×37" (37 × 3 = 111 unfired ≥ 110 assembly need), event recipe `craft-unfired-coke-oven-brick` target 37 |
| `q-t0-coke-oven` | objective 1 | install `coke-oven` ×1 | unchanged (install jump resolves via `installsStationId` → reused `build-coke-oven`) |
| `q-t0-coke-oven` | description / reward | old brick+stone wording | dreamcraft chain wording (form → unfired → fired → parts → assemble); glyph stays `furnace` |
| `q-t0-coke-fuel` | objective label / reward | "(charcoal ×2)" / "2 charcoal" | "(charcoal ×1)" / "1 charcoal" (D8 ripple) |
| `q-t0-copper-sky` | prerequisite | `{ fact q-t0-coke-fuel }` | `{ all: [{ fact q-t0-sand }, { fact q-t0-clay }] }` (D1, owner-approved) |

No quests added (FR-021 skipped), none removed → `REMOVED_GOAL_IDS` untouched, quest count
stays 35. Chapter order/visibility unchanged (D1).

## 4. Full-assembly material ledger (corrected — R7)

The spec Key Entities note "38 fired bricks" is an arithmetic erratum (casings are 4 bricks
each). True ledger for controller ×1 + casings ×24 + hatch ×1:

| step | quantity |
|---|---|
| fired coke-oven bricks | **110** (controller 8 + casings 24×4 = 96 + hatch 6) |
| unfired bricks (fired 1:1) | 110 → 37 shaping crafts produce 111 (1 spare) |
| clay / sand | 111 / 185 (3 + 5 per craft × 37) |
| paper → pulp → lathe batches | 4 paper ← 8 pulp ← 4 `lathe-pulp` batches (wood 4); lathe gated by `q-t0-barrel` |
| blank pattern / form | 1 pattern (consumed), 1 form (tool, retained); knife tool (1 craft: ironIngot 2 + wood 2) |
| tools | hammer, wrench, file (each ironIngot 2 + wood 2) + knife → iron ingots 8 for tools |
| chest ×2 | one for hopper, one for hatch: flint 2, wood 16 (D5) |
| iron plates ×5 (hopper) | ironIngot 10, hammer tool |
| iron gear ×1 (hopper) | ironIngot 8 (`alloy-iron-gear`, furnace) |
| iron ingots total | 8 (tools) + 10 (plates) + 8 (gear) = **26** |
| bronze plates ×6 (pipe craft) | bronze-ingot 12 ← 3 `alloy-bronze` batches (copperIngot 9 + tinIngot 3) |
| bronze fluid pipe | 1 craft → 2 pipes (use 1; surplus allowed) |
| wood total (chain) | 24 (tools 8 + chests 16) + 4 (pulp batches) |
| coke | smelting fuel for copper/tin/iron ingots (existing flow) |
| furnace / workbench / lathe | stations built via existing recipes (lathe needs `q-t0-barrel`) |

## 5. Engine / state model changes

- `RecipeDef` (`src/content/steam.ts`): optional `tools?: readonly ResourceId[]` — held-but-
  not-consumed hand tools (R1). Purely additive; existing recipes omit it.
- `applyStartRecipe` (`src/engine/steam.ts`): tool possession check after the inputs check;
  failure → existing `BlockReason "missing-input"` (`{ resourceId: tool, count: 1 }`). No new
  `BlockReason` variants; `SteamState` shape unchanged; no RNG/time changes (Constitution IV).
- `validateSteamContent` (`src/content/validate.ts`): `tools` entries must be known
  resources. Cycle/reachability checks unchanged (D1 re-wiring keeps the graph acyclic — R4).
- `SteamState`, machine states, save envelope: **unchanged** (R6 — no version bump).

## 6. Selector / UI model changes (implementation behind Principle XII gates)

- `RESOURCE_NAMES`: +14 display names (enforced by `resource-names.test.ts`).
- `RECIPE_LABELS`: remove `craft-coke-oven-brick`; add 15 entries (§2); `build-coke-oven`
  label → assembly wording; `steamRecipeVerb` gains `alloy-` prefix rule ("Alloy").
- `recipeAction` (`src/state/steam-selectors.ts`): tool possession check → same
  `missing-input` blocker shape (renders "Missing 1 Hammer." via existing `describeBlocker`).
- `WorkshopPanel` → `ProductionRow.tool`: pass recipe `tools` (extend the existing single-tool
  "Tool required (reusable)" section to the tools list) — design under `/frontend-design`.
- Icons: `PixelIcon` stone-mask fallback covers new ids; lazy default aliases via
  `pixelAliases`, bespoke `stockPixels` entries only if the pixel-art gate demands.
- Assembly visibility: `build-coke-oven` appears in the Build Stations view automatically
  (`installsStationId` + `STATION_ROW_NAMES`); per-part Have/Need comes from the generic
  `inputsText`; missing parts → existing `missing-input` note (US2 scenario 5).