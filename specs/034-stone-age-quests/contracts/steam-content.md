# Contract: Steam Content Additions (034)

`src/content/steam.ts` — declarative content consumed by the pure steam engine. No engine change; all additions are data entries validated by `validateSteamContent`.

## Resource additions

Append to `resources` (order irrelevant to validation): `sand, flint, coke, wood-pulp, paper, clay-bucket-unfired, clay-bucket, oven-gloves, iron-ingot, brick, redstone-ore, redstone-dust, cinnabar, ruby, hammer, wrench, file, screwdriver, saw, crowbar, flint-pickaxe, copper-pickaxe, cotton, leather, string`. The last three are **mock placeholders** (Owner Decision 2) — replaceable by the owner's future systems without touching quest ids.

## Source additions

| id | tab | gain | requirement |
|---|---|---|---|
| `forest-sand` | Forest | `{ sand: 1 }` | none |
| `forest-flint` | Forest | `{ flint: 1 }` | none |
| `field-scavenge` | Forest | `{ cotton: 1, leather: 1, string: 1 }` | none — mock placeholder, row copy labeled |
| `mine-redstone` | Mine | `{ "redstone-ore": 1 }` | `fact q-t0-upgrade` |
| `mine-cinnabar` | Mine | `{ cinnabar: 1 }` | `fact q-t0-upgrade` |
| `mine-ruby` | Mine | `{ ruby: 1 }` | `fact q-t0-upgrade` |

## Gate map (existing entries re-pointed; legacy terms preserved verbatim as `any` siblings)

| entry | before | after |
|---|---|---|
| source `mine-copper` | `any[fact q-pick, legacy copper]` | `any[fact q-t0-copper-sky, legacy copper]` |
| source `mine-tin` | `fact q-pick` | `fact q-t0-copper-sky` |
| source `mine-coal` | `any[fact q-pick, legacy coal]` | `any[fact q-t0-copper-sky, legacy coal]` |
| source `mine-iron` | `any[fact q-bronze, legacy iron]` | `any[fact q-t0-copper, legacy iron]` |
| source `spring-water` | `fact q-bronze` | `fact q-t0-bronze` |
| recipe `build-furnace` | `fact q-pick` | `fact q-t0-coke-oven` |
| recipe `build-boiler` | `fact q-bronze` | `fact q-t0-bronze` |
| recipe `build-processor` | `fact q-bronze` | `fact q-t0-bronze` |

## Machine additions

| id | behavior | allowedRecipeIds | maxCount |
|---|---|---|---|
| `coke-oven` | batch | `["coke-oven-coke"]` | 1 |
| `mortar` | manual | `[]` | 1 |
| `lathe` | batch | `["lathe-pulp"]` | 1 |
| `primitive-blast-furnace` | batch | `["pbf-smelt-iron"]` | 1 |

Existing `allowedRecipeIds` updated to list exactly the station's recipes: `workbench` += `craft-coke-oven-brick, craft-mortar, craft-clay-bucket, craft-paper, craft-oven-gloves, craft-hammer, craft-wrench, craft-file, craft-screwdriver, craft-saw, craft-crowbar, grind-redstone, craft-flint-pick, craft-copper-pick`; `furnace` += `fire-clay-bucket, smelt-iron, fire-brick`. `craft-stone-pick` leaves the workbench list with the recipe deletion.

## Recipe additions (station · inputs → outputs · ticks · requirement)

Hand recipes (`hand`, ticks 0, `installsStationId`): `build-coke-oven` (coke-oven-brick 8 + stone 4), `build-lathe` (wood 4 + stone 4, requirement `fact q-t0-barrel`), `build-primitive-blast-furnace` (brick 8 + iron-ingot 2).

Workbench recipes (ticks 1): `craft-coke-oven-brick` (clay 2 + sand 2 → 6), `craft-mortar` (stone 8 + flint 1 → installs `mortar`, ticks 0), `craft-clay-bucket` (clay 4 → clay-bucket-unfired 1), `craft-paper` (wood-pulp 2 → paper 1), `craft-oven-gloves` (leather 1 + string 1 → oven-gloves 1), six tool recipes `craft-{hammer,wrench,file,screwdriver,saw,crowbar}` (iron-ingot 2 + wood 2 → tool 1), `grind-redstone` (redstone-ore 1 → redstone-dust 2, requirement `fact q-t0-tools`), `craft-flint-pick` (flint 3 + wood 2 → flint-pickaxe 1), `craft-copper-pick` (copper-ingot 3 + wood 2 → copper-pickaxe 1).

Furnace recipes (requirement `installed furnace`): `fire-clay-bucket` (clay-bucket-unfired 1 → clay-bucket 1), `smelt-iron` (iron 1 + charcoal 1 → iron-ingot 1), `fire-brick` (clay 2 → brick 4).

Batch-machine recipes (requirement `installed <machine>`): `coke-oven-coke` (coal 1 → coke 1), `lathe-pulp` (wood 1 → wood-pulp 2), `pbf-smelt-iron` (iron 3 + coke 1 → iron-ingot 3).

All amounts Decimal via `d()`; `durationTicks` ≥ 1 for non-install/non-emit recipes (validator rule).

## Recipe deletion

`craft-stone-pick` (and its `emitsFactIds: ["q-pick"]`, `oneTime`) removed. Pickaxe crafts emit **inventory items** at ticks 1 instead (no `emitsFactIds`) — see spec Assumptions.

## Hard boundaries

- No powered machine (no macerator/assembler/electric furnace/EBF/mixer stations or recipes), no new utility (`utilities` stays `["steam"]`).
- Zero Tinkers' Construct strings; zero vending/market/coin/auto-sell references.
- Vein-side content (`src/content/veins.ts`) untouched.

## Validation

`validateSteamContent(steamContent)` → `[]`: reference integrity, station/recipe consistency, ticks rules, exact `allowedRecipeIds`, positive Decimal amounts, no circular gates, and full reachability from an empty profile (goals, machines, recipes).