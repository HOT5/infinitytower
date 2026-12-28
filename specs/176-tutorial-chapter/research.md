# Phase 0 Research: Tutorial Chapter Before Stone Age

All NEEDS CLARIFICATION from the spec are already resolved by the coordinator's accepted
decisions (re-point chosen; chapter name "Tutorial"; shovel/hoe dropped + flint adapted to
Forest gathering; furnace gate relaxed). This file records the code-level research that
grounds those decisions.

## R1. GTNH "And So, It Begins" → local mechanic mapping

- **Decision**: Adapt each GTNH main quest to an existing mechanic instead of authoring
  GTNH-faithful recipes (craft flint from gravel; craft crafting table from flint+wood do
  not exist here and are out of scope per spec Assumptions).
- **Mapping** (GTNH → local):
  | # | GTNH quest | GTNH objective | Local objective | Count rule |
  |---|---|---|---|---|
  | 1 | Where's the Flint? | craft flint ×3 | gather flint ×2 (`forest-flint`) | halved (3→2) |
  | 2 | Crafting Time | craft crafting table ×1 | install workbench (`build-workbench`) | stays 1 |
  | 3 | Tools | pickaxe/shovel/axe/hoe ×1 each | craft wooden pickaxe + wooden axe (shovel/hoe dropped — no farming/shovel mechanic) | stays 1 |
  | 4 | Get That Stone | have cobblestone ×64 | gather stone ×32 (`mine-stone`) | halved (64→32) |
  | 5 | Rest in Pieces | hunt 5 pigs — **mock** | scavenge leather ×3 (`field-scavenge`) | halved (5→3) |
  | 6 | Fluffy and Red | have wool ×6 — **mock** | scavenge wool ×3 (`field-scavenge`) | halved (6→3) |
  | 7 | Fire, Fire, Grandpa! | craft furnace ×1 | install furnace (`build-furnace`) | stays 1 |
- **Rationale**: Constitution II forbids bespoke mechanics; FR-006 forbids new event kinds;
  every mapped objective is a gather/install/recipe event on existing content ids.
- **Alternatives considered**: adding GTNH gravel→flint and flint→table recipes (rejected —
  new resources/chains the spec explicitly excludes); keeping shovel/hoe (rejected — owner
  decision 3).

## R2. Gather-event counting semantics (mock feasibility)

- **Decision**: Add `wool: d(1)` to the existing `field-scavenge` source gain; no engine change.
- **Finding**: `bumpCounters` (`src/engine/steam.ts:373-377`) matches gather events by
  `sourceId` only — a gather click increments *every* goal event bound to that source, and
  the source's full gain map lands in inventory per click. `q-t0-cotton` already binds two
  events (cotton ×2, string ×2) to one source, and `q-t0-gloves` binds leather ×3 + string ×3.
  So "scavenge wool ×3" is 3 clicks yielding wool/leather/string/cotton ×3 each — consistent
  with the Cotton precedent and with click-count progress bars (`eventProgress`).
- **Consequence accepted**: counters accumulate from profile start even before the quest is
  Available (a player who scavenges early finds quests 5/6 already satisfied once unlocked).
  The spec's edge case explicitly allows this ("early installs still count … when Available").
- **Alternatives considered**: per-resource gather events (rejected — new event kind, banned
  by FR-006 and would fork `applyGather`).

## R3. Gate relaxation and chain integrity

- **Decision**: `build-furnace.requirement`: `{kind:"fact", id:"q-t0-coke-oven"}` → `EMPTY`.
- **Findings**:
  - `build-furnace` is a hand-station install recipe (stone ×8, `installsStationId: "furnace"`,
    `src/content/steam.ts:227-235`); only the furnace quest needs it earlier.
  - Downstream furnace recipes (`make-charcoal`, smelts, `fire-brick`, `fire-clay-bucket`) keep
    `{kind:"installed", stationId:"furnace"}` — availability, not ordering.
  - Stone Age ordering is quest-gated: `q-t0-coke-oven` still requires `q-t0-sand` (sand ×64),
    `q-t0-coke-fuel` requires the coke oven, etc. Relaxing one build gate reorders nothing.
  - Validator reachability: with `build-furnace` at EMPTY, the furnace station and all its
    recipes become reachable from an empty profile; the tutorial fire quest and the re-pointed
    `q-t0-sand`/`q-t0-clay` are reachable; no gate cycle is introduced (fact edges only point
    forward along the tutorial chain).
- **Alternatives considered**: gating `build-furnace` on `q-tut-tools` (rejected — adds a
  requirement the spec doesn't ask for; the furnace quest itself is the natural gate).

## R4. Save compatibility without migration (FR-007 / SC-003 verification)

- **Decision**: No migration, no version bump — `STEAM_SAVE_VERSION` stays 23.
- **Verification path** (structural, from `src/engine/save/migrate.ts`):
  1. `resumeSteamSave` (v23 branch, `:309`) calls `deserializeSteamState(raw.state, content)`.
  2. `deserializeSteamState` starts from `base = createInitialSteamState(0, content)` (`:202`),
     which seeds **every** goal fact `false` and **every** resource `0` from current content
     (`src/engine/steam.ts:43-60`).
  3. Facts merge as `{ ...base.facts, ...facts }` (`:271`) — new tutorial facts absent from
     old saves default to `false`; saved facts are validated against `content.goals`, which is
     purely additive here (no id is renamed or removed).
  4. `seedCatalogResources(inventory, content)` (`:204`) seeds the new `wool`,
     `wooden-pickaxe`, `wooden-axe` keys to zero without touching saved amounts.
  5. Counters are keyed `goalId#index`; existing keys keep their indices because tutorial
     quests are *new* goals, not re-indexed ones.
- **Planned check (CI)**: a persistence assertion that a v23 save fixture without tutorial
  facts loads against the new content with all prior facts intact and tutorial facts false —
  mirrors SC-003. Local gates remain typecheck + lint only.

## R5. Sidebar rendering with a third chapter

- **Decision**: No component change; content order drives everything.
- **Findings**: `QUEST_CHAPTERS` (`src/content/quest-book.ts:377-385`) groups by first
  appearance in `QUESTS`; `QuestBook.tsx` renders `navGroups` = "All chapters" + chapters
  generically with `completedCount/total`, and `selectedId` defaults to
  `QUEST_CHAPTERS[0].goalIds[0]` (`:75`). Prepending Tutorial yields sidebar
  ["All chapters", Tutorial, Stone Age, Steam Power], default selection = "Where's the
  Flint?", counts 0/7 · 0/24 · 0/4 — exactly FR-008/SC-002.
- **Gate**: the *visible* delta (extra row + shifted default) still triggers the
  `/frontend-design` gate (Constitution XII / FR-009) and a fidelity check against
  `designs/quest-book.html` (exists in repo root `designs/`).

## R6. Wooden tool recipe shape

- **Decision**: `craft-wood-pick` and `craft-wood-axe` — workbench station, inputs
  `wood: d(3)`, outputs one tool each, `durationTicks: 1`, requirement `EMPTY`; both ids added
  to the workbench machine's `allowedRecipeIds` (the validator requires every station recipe
  to be allowed, `src/content/steam.ts:772-776`).
- **Rationale**: GTNH wooden tools use planks+sticks; sticks don't exist here. Wood-only
  mirrors the 3-plank head cost and needs no new intermediate resource (ponytail rung 2 —
  reuse `wood`, the game's universal early material). FR-005's halving rule covers quest
  counts ("count-1 crafts stay 1"); inputs are not quest counts.
- **Display**: add RESOURCE_NAMES/RECIPE_LABELS entries in `steam-selectors.ts` (label maps
  fall back to raw ids, but authored labels keep the UI consistent).

## R7. Quest ids, glyphs, wording

- **Decision**: ids `q-tut-flint`, `q-tut-table`, `q-tut-tools`, `q-tut-stone`,
  `q-tut-leather`, `q-tut-wool`, `q-tut-fire` (prefix convention: `q-t0-*` Stone Age, bare
  `q-*` Steam — `q-tut-*` keeps the tutorial group greppable). Glyphs reused from
  `QUEST_GLYPHS`: `ore`, `bench`, `pick`, `ore`, `wood`, `wood`, `furnace`. Mock quests use
  Cotton-style placeholder wording ("placeholder … until the flocks arrive"); no mob, hunt,
  sheep-as-enemy, or combat framing in any text (FR-010, Constitution XI).