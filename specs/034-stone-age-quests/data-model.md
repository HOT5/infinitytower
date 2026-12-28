# Phase 1 Data Model: Tier 0 (Stone Age) Quest Chain

All shapes are the **existing** typed interfaces — this feature adds data, never new types. Contracts: [contracts/quest-registry.md](./contracts/quest-registry.md), [contracts/steam-content.md](./contracts/steam-content.md), [contracts/save-migration-v22-v23.md](./contracts/save-migration-v22-v23.md).

## 1. Quest registry (`src/content/quest-book.ts`)

`QuestDef` (unchanged shape): `{ id, title, description, reward, glyph, chapter, prerequisite: Requirement, objectives: readonly QuestObjective[] }`; `QuestObjective = { label, event: GoalEvent }`.

### Registry composition (final order)

| Position | Chapter | Quests |
|---|---|---|
| 1–24 | `"Stone Age"` | the 24 `q-t0-*` quests in the spec's depth order (table below) |
| 25–28 | `"Steam Power"` | `q-boiler`, `q-processor`, `q-first-steam`, `q-steam-proven` — display strings byte-identical; only prerequisite facts re-pointed |

**Deleted**: `q-wood`, `q-stone`, `q-bench`, `q-pick`, `q-ore`, `q-charcoal`, `q-ingots`, `q-bronze` (the `REMOVED_GOAL_IDS` constant shared with the migration). `QUEST_CHAPTERS` derives itself; `questTitle`/`questEvents`/`validateQuestRegistry` unchanged.

### Prerequisite re-points (Steam Power)

- `q-boiler`: `fact q-bronze` → `fact q-t0-bronze`
- `q-processor`: `fact q-bronze` → `fact q-t0-bronze`
- `q-first-steam`: `all[q-boiler, q-processor]` — unchanged
- `q-steam-proven`: `fact q-first-steam`, `STEAM_PROOF` event — unchanged

### The 24 Stone Age quests

Full data (titles, descriptions, rewards, glyphs, prerequisites, targets) is the spec's quest table — it IS the data model (FR-003/FR-004). Objective events per quest, in batch-derived form (research R5):

| id | prerequisite | objectives (event → target) |
|---|---|---|
| `q-t0-sand` | — | gather `forest-sand` ×64 |
| `q-t0-clay` | — | gather `forest-clay` ×64 |
| `q-t0-coke-oven` | `q-t0-sand` | recipe `craft-coke-oven-brick` ×9; install `coke-oven` ×1 |
| `q-t0-coke-fuel` | `q-t0-coke-oven` | recipe `make-charcoal` ×1 |
| `q-t0-copper-sky` | `q-t0-coke-fuel` | recipe `craft-flint-pick` ×1 |
| `q-t0-basic-processing` | `q-t0-copper-sky` | gather `mine-stone` ×12 |
| `q-t0-mortar` | `q-t0-basic-processing` | recipe `craft-mortar` ×1 |
| `q-t0-barrel` | `q-t0-mortar` + `q-t0-clay` | recipe `craft-clay-bucket` ×1; recipe `fire-clay-bucket` ×1 |
| `q-t0-paper` | `q-t0-barrel` | recipe `lathe-pulp` ×16; recipe `craft-paper` ×8 |
| `q-t0-upgrade` | `q-t0-copper-sky` | gather `mine-stone` ×128 |
| `q-t0-cotton` | `q-t0-upgrade` | gather `field-scavenge` ×2 (cotton); gather `field-scavenge` ×2 (string) |
| `q-t0-iron` | `q-t0-upgrade` | recipe `smelt-iron` ×36 |
| `q-t0-zinc` | `q-t0-upgrade` | **none** (milestone) |
| `q-t0-redstone` | `q-t0-upgrade` | gather `mine-redstone` ×32; gather `mine-cinnabar` ×16; gather `mine-ruby` ×8 |
| `q-t0-copper` | `q-t0-upgrade` | recipe `smelt-copper` ×24; recipe `craft-copper-pick` ×1 |
| `q-t0-tin` | `q-t0-upgrade` | recipe `smelt-tin` ×8 |
| `q-t0-gloves` | `q-t0-cotton` | gather `field-scavenge` ×3 (leather); gather `field-scavenge` ×3 (string); recipe `craft-oven-gloves` ×1 |
| `q-t0-bronze` | `q-t0-copper` + `q-t0-tin` | recipe `alloy-bronze` ×4 |
| `q-t0-tools` | `q-t0-iron` | recipe ×5 (hammer/wrench/file/screwdriver/saw) target 1 each |
| `q-t0-redstone-grind` | `q-t0-tools` + `q-t0-redstone` | recipe `grind-redstone` ×16 |
| `q-t0-hammer` | `q-t0-tools` | **none** (milestone) |
| `q-t0-crowbar` | `q-t0-tools` | recipe `craft-crowbar` ×1 |
| `q-t0-coins` | `q-t0-tools` | **none** (milestone) |
| `q-t0-proceed` | `q-t0-bronze` + `q-t0-tools` + `q-t0-hammer` | install `primitive-blast-furnace` ×1 |

**State transitions**: each quest id is a fact — `false`/absent → `true` when its prerequisite requirement is met and all objective counters reach targets during `settleFacts`/`settleGoals` (registry-order fold, existing engine). Milestones flip on prerequisite settle alone (empty `every()`). Counter keys: `"<goalId>#<index>"` per objective (existing).

## 2. Steam content (`src/content/steam.ts`)

### Resources added (FR-008, all `Decimal`-typed via `d()`)

`sand`, `flint`, `coke`, `wood-pulp`, `paper`, `clay-bucket-unfired`, `clay-bucket`, `oven-gloves`, `iron-ingot`, `brick`, `redstone-ore`, `redstone-dust`, `cinnabar`, `ruby`, `hammer`, `wrench`, `file`, `screwdriver`, `saw`, `crowbar`, `flint-pickaxe`, `copper-pickaxe`, and **mock**: `cotton`, `leather`, `string`. Existing 16 resources unchanged.

### Sources added (FR-009)

| id | tab | gain | requirement |
|---|---|---|---|
| `forest-sand` | Forest | sand 1 | none |
| `forest-flint` | Forest | flint 1 | none |
| `field-scavenge` | Forest | cotton 1, leather 1, string 1 | none — **mock placeholder**, row copy says so |
| `mine-redstone` | Mine | redstone-ore 1 | fact `q-t0-upgrade` |
| `mine-cinnabar` | Mine | cinnabar 1 | fact `q-t0-upgrade` |
| `mine-ruby` | Mine | ruby 1 | fact `q-t0-upgrade` |

Existing sources re-gated per FR-010 (research R3). Vein-side gather sources untouched.

### Machines added (FR-011)

| id | behavior | allowedRecipeIds | requirement | maxCount |
|---|---|---|---|---|
| `coke-oven` | batch | `coke-oven-coke` | none | 1 |
| `mortar` | manual | *(empty)* | none | 1 |
| `lathe` | batch | `lathe-pulp` | none | 1 |
| `primitive-blast-furnace` | batch | `pbf-smelt-iron` | none | 1 |

Existing machines' `allowedRecipeIds` updated exactly: `workbench` += all new workbench recipes; `furnace` += `fire-clay-bucket`, `smelt-iron`, `fire-brick`. No powered machines, no new utility (utilities stay `["steam"]`).

### Recipes added (FR-012/FR-013)

| id | station | inputs → outputs | ticks | requirement | notes |
|---|---|---|---|---|---|
| `craft-coke-oven-brick` | workbench | clay 2 + sand 2 → coke-oven-brick 6 | 1 | none | ×9 crafts = 54 bricks |
| `build-coke-oven` | hand | coke-oven-brick 8 + stone 4 → installs `coke-oven` | 0 | none | `installsStationId` |
| `coke-oven-coke` | coke-oven | coal 1 → coke 1 | batch | installed coke-oven | banks coke for PBF |
| `craft-mortar` | workbench | stone 8 + flint 1 → installs `mortar` | 0 | none | |
| `craft-clay-bucket` | workbench | clay 4 → clay-bucket-unfired 1 | 1 | none | |
| `fire-clay-bucket` | furnace | clay-bucket-unfired 1 → clay-bucket 1 | ≥1 | installed furnace | |
| `build-lathe` | hand | wood 4 + stone 4 → installs `lathe` | 0 | fact `q-t0-barrel` | FR-010 gate |
| `lathe-pulp` | lathe | wood 1 → wood-pulp 2 | batch | installed lathe | |
| `craft-paper` | workbench | wood-pulp 2 → paper 1 | 1 | none | |
| `craft-oven-gloves` | workbench | leather 1 + string 1 → oven-gloves 1 | 1 | none | mock materials |
| `smelt-iron` | furnace | iron 1 + charcoal 1 → iron-ingot 1 | ≥1 | installed furnace | iron from `mine-iron` (gate `q-t0-copper`) |
| `fire-brick` | furnace | clay 2 → brick 4 | ≥1 | installed furnace | |
| `build-primitive-blast-furnace` | hand | brick 8 + iron-ingot 2 → installs `primitive-blast-furnace` | 0 | none | |
| `pbf-smelt-iron` | primitive-blast-furnace | iron 3 + coke 1 → iron-ingot 3 | batch | installed PBF | the coke consumer |
| `craft-hammer` / `craft-wrench` / `craft-file` / `craft-screwdriver` / `craft-saw` / `craft-crowbar` | workbench | iron-ingot 2 + wood 2 → tool 1 | 1 | none | one per tool |
| `grind-redstone` | workbench | redstone-ore 1 → redstone-dust 2 | 1 | fact `q-t0-tools` | hammer gate rides the tools fact |
| `craft-flint-pick` | workbench | flint 3 + wood 2 → flint-pickaxe 1 | 1 | none | sole objective of `q-t0-copper-sky` |
| `craft-copper-pick` | workbench | copper-ingot 3 + wood 2 → copper-pickaxe 1 | 1 | none | second objective of `q-t0-copper` |

**Recipe deleted**: `craft-stone-pick` (and its `q-pick` emit). Pickaxe items are real inventory outputs at ticks 1 — no `emitsFactIds` (avoids early quest completion; the flint gate still settles at craft because the quest's sole objective is that craft).

### Goals

`steamContent.goals` stays derived: `QUESTS.map(quest → { id, prerequisite, events: questEvents(quest) })` — 28 goals, 3 zero-event milestones. No `emitsFactIds` beyond what quest objectives already provide (validator restricts emits to goal ids).

## 3. Save state (v23)

`SteamState` shape unchanged. Serialized envelope version 23; migration contract in [contracts/save-migration-v22-v23.md](./contracts/save-migration-v22-v23.md). New facts default to `false` for migrated saves (absent from `state.facts` after strip; `createInitialSteamState` base spreads them false).

## Validation rules the data must satisfy (load-time, existing)

1. `validateQuestRegistry(QUESTS)` → `[]`: unique ids; non-empty title/description; glyph ∈ the 8 masks; non-empty objective labels; each non-proof event bound to exactly 1 label, proof events to 2 + output rows.
2. `validateSteamContent(steamContent)` → `[]`: all references known; hand recipes ticks 0; non-install/non-emit recipes ticks ≥ 1; `allowedRecipeIds` exactly the station's recipes; positive Decimal amounts; no circular gates; every goal/machine/recipe reachable from an empty profile (`legacy-access` alone is never provable — every gated source/recipe keeps a fact branch).
3. Combat-regex smoke gate: no combat vocabulary in rendered UI.
4. Grep-level invariants (tests): zero `tinker`/Tinkers' strings; zero vending/market/coin/auto-sell references.