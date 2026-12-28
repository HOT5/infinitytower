# Phase 1 Data Model: Tutorial Chapter Before Stone Age

No new types or state shape — the feature adds **data entries** to existing content models
(`QuestDef`, `SourceDef`, `RecipeDef` in `src/content/`). This file is the authored data.

## 1. Tutorial chapter — 7 `QuestDef` entries (chapter `"Tutorial"`, prepended to `QUESTS`)

Linear prerequisite chain: each quest's prerequisite is `{ kind: "fact", id: <previous> }`;
quest 1 has `EMPTY`. Events use only existing kinds/sources/stations/recipes.

| id | title | glyph | objectives (label → event) | prerequisite |
|---|---|---|---|---|
| `q-tut-flint` | Where's the Flint? | `ore` | "Collect flint ×2 in the Forest" → `{gather, forest-flint, 2}` | EMPTY |
| `q-tut-table` | Crafting Time | `bench` | "Install the workbench" → `{install, workbench, 1}` | fact `q-tut-flint` |
| `q-tut-tools` | Tools | `pick` | "Craft a wooden pickaxe" → `{recipe, craft-wood-pick, 1}`; "Craft a wooden axe" → `{recipe, craft-wood-axe, 1}` | fact `q-tut-table` |
| `q-tut-stone` | Get That Stone | `ore` | "Gather stone ×32 in the Mine" → `{gather, mine-stone, 32}` | fact `q-tut-tools` |
| `q-tut-leather` | Rest in Pieces | `wood` | "Scavenge the field for leather ×3" → `{gather, field-scavenge, 3}` | fact `q-tut-stone` |
| `q-tut-wool` | Fluffy and Red | `wood` | "Scavenge the field for wool ×3" → `{gather, field-scavenge, 3}` | fact `q-tut-leather` |
| `q-tut-fire` | Fire, Fire, Grandpa! | `furnace` | "Install the furnace" → `{install, furnace, 1}` | fact `q-tut-wool` |

Descriptions/rewards (authoring intent, Cotton-quest tone; no combat/mob/Tinkers wording):

- `q-tut-flint` — desc: sparks for the fire starter live in gravel — scavenge the Forest floor. reward: "2 flint scavenged — sparks in hand."
- `q-tut-table` — desc: a flat surface turns scavenged material into tools. reward: "Workbench installed."
- `q-tut-tools` — desc: the first hand tools — a wooden pickaxe and a wooden axe. reward: "Wooden pickaxe and axe crafted — the tool milestone."
- `q-tut-stone` — desc: the pit face gives up loose stone for the building works. reward: "32 stone banked for the furnace works."
- `q-tut-leather` — desc: "Placeholder hide-and-scavenge stand-in — the field cache yields leather until the herds arrive." reward mirrors desc (placeholder wording).
- `q-tut-wool` — desc: "Placeholder fiber stand-in — the field cache yields wool until the flocks arrive." reward mirrors desc.
- `q-tut-fire` — desc: stack the stones and light the furnace — the first fire of the valley. reward: "Furnace installed — fire, fire, grandpa!"

Invariant checks the validators enforce (FR-011): unique ids; known glyph keys; every
non-proof event bound by exactly one objective label; prerequisite facts resolve to real
quest ids; all goals/stations/recipes reachable from an empty profile; no gate cycle.

## 2. Re-pointed Stone Age roots (FR-004, accepted decision 1)

- `q-t0-sand` ("Sand: The Gathering"): `prerequisite: EMPTY` → `{ kind: "fact", id: "q-tut-fire" }`.
- `q-t0-clay` ("Clay: The Gathering"): `prerequisite: EMPTY` → `{ kind: "fact", id: "q-tut-fire" }`.
- Locked-state UI already names the gate: `requiredTitles` → "Fire, Fire, Grandpa!" (US2 scenario 1).

## 3. `src/content/steam.ts` deltas

**resources** (append): `wool`, `wooden-pickaxe`, `wooden-axe`.

**sources**: `field-scavenge.gain` becomes `{ cotton: d(1), leather: d(1), string: d(1), wool: d(1) }`.

**recipes** (append, workbench station — mirror the existing craft-* entries):

| id | stationId | inputs | outputs | durationTicks | requirement |
|---|---|---|---|---|---|
| `craft-wood-pick` | `workbench` | `{ wood: d(3) }` | `{ "wooden-pickaxe": d(1) }` | 1 | EMPTY |
| `craft-wood-axe` | `workbench` | `{ wood: d(3) }` | `{ "wooden-axe": d(1) }` | 1 | EMPTY |

**recipes** (relax): `build-furnace.requirement`: `{ kind: "fact", id: "q-t0-coke-oven" }` → `EMPTY`. No other recipe, machine, or source requirement changes.

**machines**: `workbench.allowedRecipeIds` += `craft-wood-pick`, `craft-wood-axe` (validator requires every station recipe to be allowed).

## 4. `src/state/steam-selectors.ts` deltas (display only)

- `RESOURCE_NAMES`: `wool: "Wool"`, `"wooden-pickaxe": "Wooden pickaxe"`, `"wooden-axe": "Wooden axe"`.
- `RECIPE_LABELS`: `"craft-wood-pick": "Craft wooden pickaxe"`, `"craft-wood-axe": "Craft wooden axe"`.

## 5. State / save (no change)

- `SteamState` shape untouched. New facts (`q-tut-*`) seed `false` via `createInitialSteamState`;
  new resources seed `0` via `seedCatalogResources`; saved facts/inventory merge over the
  seeded base (`migrate.ts:271`, `:204`). `STEAM_SAVE_VERSION` stays **23**; no migration path
  added. Counters keyed `q-tut-*#0` appear only once the player acts.