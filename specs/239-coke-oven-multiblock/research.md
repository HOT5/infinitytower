# Phase 0 Research: 1:1 GT Coke Oven Multiblock (239)

**Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md) | **Constitution**: v3.1.1

All recipe/quest facts come from the committed gtnh-recipe-browser datasets (2.9.3-v7,
`C:/Users/danii/orca/gtnh-recipe-browser/public/store` + `public/quests`) as recorded in the
spec's "GTNH 2.9.3 Source Facts" table (dataset-verified 2026-12-30). No REST API server was
started during this planning step; port 8787 was never touched.

Codebase facts below were read from the feature-branch content (commit 0d9bf5d).

## R1. Tool non-consumption seam (FR-016)

- **Decision**: Add one optional generic field `tools?: readonly ResourceId[]` to `RecipeDef`
  (`src/content/steam.ts`). In `applyStartRecipe` (`src/engine/steam.ts`), after the inputs
  check, verify each tool is held ≥ 1; on failure return the existing
  `blockReason: "missing-input"` with `args { resourceId: <tool>, count: 1 }`. Tools are not
  listed in `inputs`, so `subtractInputs` already leaves them untouched — zero consumption
  changes. `src/content/validate.ts` gains a known-resource check for `tools`.
- **Rationale**: The engine currently consumes everything in `inputs` and has no tool concept;
  FR-016 makes tool persistence a user-visible requirement. One optional field + one pure
  possession check in the shared recipe path is the smallest generic seam (Principle II: data +
  at most one small pure handler; root-cause fix in the shared function, not per-recipe
  branches). GTNH `craftingToolKnife`/tool semantics are preserved exactly: tools gate the
  recipe and persist.
- **Alternatives considered**:
  - Reuse `BlockReason "tool-gap"` (exists for the vein pickaxe gate): rejected —
    `describeBlocker` has no recipe-context string for it ("Action unavailable." fallback);
    `missing-input` renders "Missing 1 Hammer." for free with a working jump target.
  - Omit tools from recipes entirely: rejected — drops dataset-faithful ingredients (hopper
    needs hammer + file; pipe needs wrench + hammer) and weakens SC-002.
  - Tools as `inputs` with a refund hack: rejected — consumes then refunds; breaks atomicity
    and busy-batch paths.

## R2. Controller "furnace" ingredient mapping (FR-002)

- **Decision**: The GTNH shaped recipe (8× `dreamcraft:CokeOvenBrick` ringing 1×
  `minecraft:furnace`) maps to workbench recipe `craft-coke-oven-controller` with
  `inputs { coke-oven-brick: 8 }` and `requirement { kind: "installed", stationId: "furnace" }`.
  The furnace is a built station, not an item; the installed-station requirement is the
  faithful in-game expression (precedent: `grind-redstone` requires `installed mortar`).
- **Rationale**: The game has no portable furnace item; a `furnace` resource would fork the
  station/item models. The requirement keeps every brick count exact and the recipe identity
  intact, and the validator's cycle graph is unaffected (installed-requirements add no fact
  edges). Marked as an engine-mapping decision (same family as D5's forced substitutions),
  not a new owner deviation.
- **Alternatives considered**: omit the furnace entirely (rejected — drops a dataset
  ingredient); craftable furnace item (rejected — station/item fork, large diff).

## R3. Quest objective tracking for `q-t0-coke-oven` (FR-019)

- **Decision**: Objective 0 becomes `{ kind: "recipe", recipeId: "craft-unfired-coke-oven-brick", target: 37 }`
  (label: shape Unfired Coke Oven Bricks — 37 crafts × 3 = 111 unfired, covering the 110 fired
  bricks the full assembly consumes). Objective 1 (install `coke-oven` ×1) is unchanged; the
  install jump keeps working because `installRecipeId` resolves by `installsStationId`, and the
  assembly recipe reuses the id `build-coke-oven`. Description/reward text is refreshed to the
  dreamcraft chain wording.
- **Rationale**: FR-019 requires the objectives to reference the new brick-crafting and
  assembly recipes; the shaping recipe is the direct analog of the removed
  `craft-coke-oven-brick` (same clay+sand family, workbench). 37 crafts is the true assembly
  need (see R7), so the quest tracks exactly the forced work — no early completion, no dead
  end. GTNH's required ×25 / optional ×108 amounts are quest-tracking facts in GTNH's own
  design (the spec notes ×25 ≠ assembly cost); the game adapts them to its assembly ledger.
- **Alternatives considered**: fire-cooked ×25 (GTNH required amount — rejected: tracks a
  subset of forced work and references firing rather than the brick-crafting step FR-019
  names); three objectives mirroring GTNH required+optional lists (rejected — the game's quest
  model has no optional tier, and YAGNI).
- **Save carry-over note**: counters are keyed `goalId#index`, not recipe id. Old saves may
  carry `q-t0-coke-oven#0` counts from the removed recipe. With target 37 (> the old target 9
  and above any realistic un-installed carry-over), and installation still gating completion,
  carry-over is benign: at worst the player needs fewer shaping crafts. Accepted without
  migration (see R6); it corrupts nothing (FR-024).

## R4. D1 prerequisite re-wiring (FR-020, owner-approved)

- **Decision**: `q-t0-copper-sky.prerequisite` changes from `{ fact q-t0-coke-fuel }` to
  `{ kind: "all", terms: [{ fact q-t0-sand }, { fact q-t0-clay }] }`. Quest order, chapter
  (Stone Age) and visibility are unchanged; construction is gated by materials only (all new
  recipes carry `EMPTY` requirements except the furnace-station ones).
- **Rationale**: Breaks the discovered deadlock (oven → hatch → bronze/iron → copper-sky
  unlock → charcoal ← oven) by unlocking copper/tin/coal veins in parallel with the brick
  chain. Full traced graph (no cycles; validator `findCycle` + reachability pass clean):
  `q-tut-fire` → `q-t0-sand`/`q-t0-clay` → `q-t0-copper-sky` (gravel ×3) →
  { `q-t0-basic-processing` → `q-t0-mortar` → `q-t0-barrel` (needs clay bucket fired in the
  furnace) → build lathe → pulp → paper → blank pattern → form → bricks } and
  { `q-t0-upgrade` → `q-t0-copper` (24 copper smelts) → `mine-iron` source unlock →
  `q-t0-iron` → `q-t0-tools` (hammer/wrench/file) ; `q-t0-upgrade` → `q-t0-tin` → bronze via
  `alloy-bronze` }. `q-t0-coke-oven` keeps prerequisite `q-t0-sand`; `q-t0-coke-fuel` keeps
  prerequisite `q-t0-coke-oven`.
- **Alternatives considered** (spec fallback): move the coke-oven quest after bronze
  availability — rejected by owner D1 approval (departs from GTNH Tier 0 placement).

## R5. D8 oven yields (owner-adopted: GTNH 1:1)

- **Decision**: `make-charcoal` outputs `{ charcoal: 1, creosote: 1 }` (was charcoal 2).
  `coke-oven-coke` is already 1:1 (`coke: 1, creosote: 1`) — unchanged. Durations stay
  game-scaled (3 ticks wood / 2 ticks coal); creosote stays 1 unit per run (no millibucket
  scale). Ripple fixes: `q-t0-coke-fuel` objective label "(charcoal ×2)" → "(charcoal ×1)"
  and reward text "2 charcoal" → "1 charcoal"; furnace `fuelAlternatives` consumption
  (charcoal 1/tick, wood 4/tick, creosote 0.25/tick) is unchanged — charcoal becomes scarcer
  per wood, which is the intended GTNH-faithful tightening. Fixture/budget expectations that
  assume 2 charcoal per wood are updated (see plan test list).
- **Rationale**: Owner adopted D8: wood smelts to 1 charcoal, with the ripple fixes included.
  Dataset: `o:logWood` ×1 → `minecraft:coal:1` ×1 + creosote 250 mB (90 s); coal ×1 →
  `Railcraft:fuel.coke` ×1 + creosote 500 mB (90 s).
- **Alternatives considered**: keep current yields as a marked deviation — rejected by owner.

## R6. Save compatibility — no version bump, no migration

- **Decision**: `STEAM_SAVE_VERSION` stays 30 (this branch's current value; the root
  CLAUDE.md "v29" note predates the bump on this lineage). No migration is added.
- **Rationale** (verified against `src/engine/save/schema.ts` / `migrate.ts`):
  - New resources load on old saves: `deserializeSteamState` runs `seedCatalogResources`,
    seeding every `content.resources` key at ZERO.
  - No goals are removed or renamed (FR-021 skipped) → `facts` validation (unknown-goal throw)
    unaffected; `REMOVED_GOAL_IDS` untouched.
  - Old counters validate against goal ids only → carry-over benign (R3).
  - Removed/changed recipes were all `durationTicks: 0` (never serialized as active batches);
    `build-coke-oven` keeps its id; `make-charcoal`/`coke-oven-coke` keep theirs →
    `parseBatch` recipe-id validation unaffected. An in-flight charcoal batch on load simply
    completes with the new 1:1 output.
  - The station id `coke-oven` is preserved; `machines` deserialization unchanged.
  - Constitution V bumps only on *breaking* state changes; this change is additive and the
    v27–v30 lenient resume path (`resumeSteamSave`) covers every shipped envelope.
- **Alternatives considered**: bump to 31 + a transform resetting `q-t0-coke-oven#0`
  counters — rejected: no data loss or crash without it (FR-024/SC-005), and a bump would
  force migration plumbing + tests for a benign carry-over (ponytail ladder rungs 1–2).

## R7. Assembly brick ledger — spec erratum

- **Finding**: The spec's Key Entities note "Full assembly brick cost: 38 fired bricks
  (controller 8 + casings 24 + hatch 6)" mis-arithmetic: FR-003 (dataset-verified) makes each
  casing block cost 4 bricks, so the true cost is **8 + 24×4 + 6 = 110 fired bricks**.
- **Decision**: The plan implements the FRs (which are correct and dataset-sourced) and the
  corrected ledger: 110 fired / 110 unfired / 37 shaping crafts (111 unfired produced) /
  111 clay / 185 sand. The "38" figure is treated as a derived-annotation error, not a
  requirement change (FR-001/FR-003 unchanged); flagged to the coordinator in worker_done so
  the spec note can be corrected in a follow-up if the owner wants.
- **Rationale**: SC-002 asserts recipe data against the dataset facts table; the facts table
  and FRs are mutually consistent — only the prose sum was wrong.

## R8. US1 scenario 1 wording — spec erratum (knife consumption)

- **Finding**: US1 acceptance scenario 1 says "one Blank Pattern and one Knife are consumed
  per the shapeless GTNH recipe", but FR-016 (normative) and the dataset fact
  (`o:craftingToolKnife` alt-ingredient) say the knife is a **non-consumed tool**; US1
  scenario 2 itself says the form "is retained (tool-like ingredient, not consumed)".
- **Decision**: FR-016 governs — `craft-wooden-brick-form` consumes `blank-pattern ×1` and
  requires `knife` (held, not consumed). Flagged in worker_done.
- **Rationale**: The normative requirement and GTNH tool semantics agree; the scenario's
  "consumed" wording is the outlier.

## R9. Recipe ids, stations and durations

- **Decision** (naming follows existing `craft-*` / `fire-*` / `alloy-*` / `build-*` patterns):
  - Workbench (`durationTicks: 0`): `craft-knife`, `craft-blank-pattern`,
    `craft-wooden-brick-form`, `craft-unfired-coke-oven-brick`, `craft-chest`,
    `craft-iron-plate`, `craft-bronze-plate`, `craft-hopper`, `craft-bronze-fluid-pipe`,
    `craft-coke-oven-controller`, `craft-coke-oven-casing`, `craft-coke-oven-hatch`.
  - Furnace (`requirement installed furnace`, per `alloy-bronze`/`fire-clay-bucket` precedent):
    `fire-coke-oven-brick` (1 unfired → 1 fired, `durationTicks: 2`, matching the
    single-item firing precedent `fire-clay-bucket`), `alloy-iron-gear` (8 ironIngot → 1
    iron-gear, `durationTicks: 5`, matching `alloy-bronze`; id/verb generalize the
    `alloy-bronze` family — `steamRecipeVerb` gains an `alloy-` prefix rule).
  - Hand/build: `build-coke-oven` (id reused; inputs become controller 1 + casing 24 +
    hatch 1; `installsStationId: "coke-oven"`; requirement EMPTY per D1 materials-only
    gating).
  - Removed: `craft-coke-oven-brick` (clay 2 + sand 2 → brick 6). Generic `brick` stays —
    still consumed by `fire-brick` output flows and `build-primitive-blast-furnace` (spec
    edge case).
- **Rationale**: Reusing `build-coke-oven` keeps the install-jump, label plumbing and quest
  event mapping intact (lazy rung 2: already in this codebase). Durations follow in-repo
  precedents; GTNH seconds are not modelled (game-scaled ticks are the existing convention).

## R10. Unchanged by design (owner-adopted decisions)

- **Paper (D2/FR-022)**: wood-pulp route (`lathe-pulp`, `craft-paper`) untouched; no sugar
  cane item.
- **FR-021 (Automated Coke Oven companion quest)**: SKIPPED per owner instruction — quest
  count stays 35 (`quest-book.test.ts` length assertion unaffected).
- **FR-018**: Railcraft/miscutils/shimmer coke-oven variants out of scope.
- **Chest (D5)**: flint ×1 + wood ×8 substitution (game has no log/plank items).
- **Knife (D4)**: craftable via the existing `toolRecipe` pattern (ironIngot 2 + wood 2) —
  deliberate marked deviation (GTNH knife is loot-sourced, zero crafting recipes).
- **Plates (D6)**: hand-craft route ingot ×2 + hammer → plate ×1, generalized per metal
  (iron, bronze); extruder/forge-hammer out of scope.
- **Gear (D7)**: furnace-alloy abstraction, 8 ironIngot → 1 gear; extruder/hand-craft
  (rod-based) out of scope.
- **Pipe (FR-014)**: hand-craft route bronze-plate ×6 + wrench + hammer → 2 pipes;
  extruder/fluid-solidifier out of scope. One craft yields 2 (surplus pipe allowed).

## R11. Resource count — 14, not 13

- **Decision**: Add 14 resources. SC-001 lists 13 chain items; `bronze-plate` is the
  14th, explicitly required by FR-012 ("Bronze Plate follows the same mechanic on bronze
  ingots (needed by FR-014)") and the pipe recipe (6 bronze plates).
- **Rationale**: Without bronze-plate the FR-014 pipe recipe has no input source. SC-001's
  list is a subset check, not an exhaustive count.

## R12. UI surfaces and icon strategy

- **Decision**: New items/recipes surface automatically on existing data-driven surfaces
  (workbench/furnace/build rows in `WorkshopPanel`, stock rows, inventory, admin catalog)
  once `RESOURCE_NAMES` (+14) and `RECIPE_LABELS` (new entries; remove
  `craft-coke-oven-brick`) are filled — `resource-names.test.ts` enforces the former.
  Tool display reuses the existing `ProductionRow.tool` "Tool required (reusable)" section
  (extended to the recipe `tools` list via the selectors). Icons: `PixelIcon` falls back to
  the stone mask for unknown ids, so nothing breaks unstyled; dedicated pixel entries are an
  improvement decided under the Principle XII gates (`/frontend-design` for layout/interaction,
  `/pixelfx` or `/pixelorama` for code-drawn sprite art). Lazy default: alias new ids to
  existing masks via `pixelAliases`; bespoke pixels only if the gate demands.
- **Rationale**: FR-025 requires appearance on existing surfaces with no new screens;
  the repo already has the tool-row UI primitive (used for pickaxe prereqs) — rung 2 reuse.

## R13. Test impact map (CI-only runs per owner rule)

- `tests/unit/content/steam-content.test.ts`: recipe-id list (lines ~151–159), quest-facts
  row `["q-t0-coke-oven", "craft-coke-oven-brick", 9, 6, 54]` (~390), new SC-002 dataset
  assertions, tool-validation cases.
- `tests/unit/steam/fixtures.ts`: walkthrough coke-oven segment must be re-ordered (the old
  schedule built the oven at 139 s *before* the furnace/lathe/paper existed; the new chain
  needs workbench → furnace → barrel/lathe → paper → pattern → form → knife (iron!) →
  bricks → firing → parts → assembly).
- `tests/unit/steam/manual.test.ts`: "fixture schedule to the coke-oven opening" describe
  block (~127–207) and charcoal ×2 assertions (~205, 268, 277–287) → ×1 per D8.
- `tests/unit/steam/budget.test.ts`: charcoal stock expectation (~125).
- `tests/unit/steam/quest-book.test.ts`: facts row `["recipe", "craft-coke-oven-brick", 9]`
  (~230).
- `tests/unit/steam/persistence.test.ts`: old-envelope load with seeded new resources;
  installed `coke-oven` keeps working.
- New checks (ponytail "one runnable check" per non-trivial logic): tool persistence
  (craft form/hopper/pipe with tools held → tools remain, recipe succeeds; tool missing →
  `missing-input`), assembly missing-parts rejection, copper-sky re-wiring visibility,
  1:1 charcoal yield.

## R14. Workspace setup

- `node_modules` present (vitest binary resolved); no `npm install` was needed. Local gates
  for this step: none applicable (documentation-only change); implementation gates are
  typecheck + lint locally, tests in CI (Constitution, Development Workflow rule 4).