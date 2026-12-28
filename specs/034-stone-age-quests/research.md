# Phase 0 Research: Tier 0 (Stone Age) Quest Chain

All technical unknowns from the plan's Technical Context are resolved below. Findings cite verified code locations (branch `HOT5/add-stone-age-quests`, commit 9212fc5).

## R1. Chapter placement & nav order — resolved

**Decision**: Stone Age quests are prepended to the `QUESTS` array in `src/content/quest-book.ts`; Steam Power entries stay after.

**Rationale**: `QUEST_CHAPTERS` (`quest-book.ts:176`) is *derived* from `QUESTS` in first-appearance order, and `QuestBook.tsx` renders nav groups and per-chapter counts from that derivation. No UI or selector change is needed for chapter order or `x/24` / `x/4` counts — array order is the whole mechanism.

**Alternatives considered**: explicit chapter ordering config — rejected (no existing seam, unnecessary abstraction; ladder rung 1).

## R2. Save migration mechanism — resolved

**Decision**: Bump `STEAM_SAVE_VERSION` 22 → 23 in `src/engine/save/schema.ts:20`; add a `raw.version === 22` branch to `resumeSteamSave` (`src/engine/save/migrate.ts:278`) that strips facts/counters of the 8 removed goal ids, rewrites the envelope version to 23, then feeds it through the existing `deserializeSteamState`.

**Rationale**: `deserializeSteamState` **throws on any goal id in the save missing from content** (`migrate.ts:234`, `migrate.ts:243` — "unknown goal"), so unstripped v22 facts would fail the load. `resumeSteamSave` is the single steam load path (both `loadSteamGame` and `importSteamSave` route through it, `storage.ts:122/155`), and its failure path already preserves raw bytes (`steamSlotProtected`) — never throws to the UI. The strip is: remove `facts[id]` for the 8 removed ids and every `counters` key whose goal-id prefix (before the last `#`, per `migrate.ts:241`) is one of them; everything else (inventory, machines, proof, legacy, Steam Power facts) passes through `deserializeSteamState` untouched.

**Edge cases examined**:
- *In-flight batches referencing removed recipes*: the only deleted recipe is `craft-stone-pick`, a `durationTicks: 0` workbench (manual) recipe. `manualBatch.ticksRemaining` must be ≥ 1 (`migrate.ts:222`) and `batchRecipeId` is only set on batch machines — a v22 save cannot reference it. **No defensive stripping needed** (ladder rung 1); documented here so implementers don't add it.
- *Vein carry-over*: `carriedStockFromLegacy` (`migrate.ts:357`) reads the steam inventory only when `envelope.version === STEAM_SAVE_VERSION` (`migrate.ts:363`). After the bump, an old v22 steam save would carry nothing into a fresh vein profile — a silent loss. **Fix**: `legacyInventoryMap` for the steam slot accepts version 22 *or* 23 (one widened check), keeping the carry lossless across the bump.
- *Machine ids*: all four existing machines survive content changes; `deserializeSteamState`'s unknown-machine check passes.
- *Corrupt/unknown versions*: unchanged — `resumeSteamSave` still returns `{ ok: false }` for anything that is not 22/23/coal-v21, and storage preserves bytes.

**Alternatives considered**: migrating in `loadSteamGame` instead — rejected (duplicates the path for `importSteamSave`); a generic "drop unknown goal ids" pre-pass instead of an explicit id list — rejected (hides corruption of *other* unknown ids that should still fail loudly; explicit `REMOVED_GOAL_IDS` constant is the lossless-by-intent contract).

## R3. Gate rewiring — resolved

**Decision**: apply the spec FR-010 gate map verbatim, preserving every existing `legacy-access` term as an `any` sibling:
- `mine-copper`: `any[q-pick, legacy copper]` → `any[q-t0-copper-sky, legacy copper]`
- `mine-tin`: `fact q-pick` → `fact q-t0-copper-sky` (no legacy term exists today)
- `mine-coal`: `any[q-pick, legacy coal]` → `any[q-t0-copper-sky, legacy coal]`
- `mine-iron`: `any[q-bronze, legacy iron]` → `any[q-t0-copper, legacy iron]`
- `spring-water`: `fact q-bronze` → `fact q-t0-bronze`
- `build-furnace` recipe: `fact q-pick` → `fact q-t0-coke-oven`
- `build-boiler` / `build-processor` recipes: `fact q-bronze` → `fact q-t0-bronze`
- New `mine-redstone` / `mine-cinnabar` / `mine-ruby`: `fact q-t0-upgrade`
- `build-lathe` hand recipe: `fact q-t0-barrel`

**Rationale**: `validateSteamContent`'s reachability pass treats `legacy-access` as **not provable** (`steam.ts:649`) but `any` branches are satisfied by any provable term — fact branches keep every gated source reachable from an empty profile. The validator's circular-gate pass (`steam.ts:579-622`) is satisfied because the spec's designed order (oven before fuel quest; furnace gate on oven quest; coal mine opens after; coke consumed only by the PBF capstone) leaves no fact → recipe → station → fact cycle.

**Alternatives considered**: gating machines instead of recipes — rejected (existing pattern gates installs via recipe requirements; machines stay `EMPTY`).

## R4. Milestone (zero-objective) quests — resolved

**Decision**: three quests (`q-t0-zinc`, `q-t0-hammer`, `q-t0-coins`) ship with `objectives: []`; no engine change.

**Rationale**: verified behavior — an empty `events` array auto-completes (`every()` on empty is true in `settleGoals`), the registry validator's per-event label counts pass trivially (`quest-book.ts:208-218` iterates zero objectives), and the content reachability pass admits zero-event goals once prerequisites are provable (`steam.ts:693`). UI: `QuestBook.tsx:242-252` renders the Objectives section unconditionally today — FR-005's hiding is a one-conditional edit (P3, behind the frontend-design gate).

**Alternatives considered**: fake "collect nothing" objective — rejected (misleading progress bar; the engine already supports the real shape).

## R5. Batch vs unit targets — resolved

**Decision**: `recipe` goal events count **completed batches**, so unit targets in the spec table map to batch counts as follows (label text carries the unit count; `ProgressBar` shows batch progress):

| Quest | Objective | Event target (batches) | Unit derivation |
|---|---|---|---|
| `q-t0-coke-fuel` | charcoal ×2 | `make-charcoal` ×1 | batch yields 2 |
| `q-t0-coke-oven` | brick ×54 | `craft-coke-oven-brick` ×9 + `install coke-oven` ×1 | 9 × 6 bricks |
| `q-t0-barrel` | unfired ×1, fired ×1 | `craft-clay-bucket` ×1 + `fire-clay-bucket` ×1 | 1 each |
| `q-t0-paper` | pulp ×32, paper ×8 | `lathe-pulp` ×16 + `craft-paper` ×8 | 16 × 2; 8 × 1 |
| `q-t0-iron` | iron-ingot ×36 | `smelt-iron` ×36 | 36 × 1 |
| `q-t0-copper` | copper-ingot ×24 + pickaxe ×1 | `smelt-copper` ×24 + `craft-copper-pick` ×1 | 24 × 1 |
| `q-t0-tin` | tin-ingot ×8 | `smelt-tin` ×8 | 8 × 1 |
| `q-t0-bronze` | bronze ×16 | `alloy-bronze` ×4 | 4 × 4 |
| `q-t0-redstone-grind` | dust ×32 | `grind-redstone` ×16 | 16 × 2 |
| `q-t0-tools` / `q-t0-crowbar` | tool ×1 each | 5 / 1 `craft-*` recipe events, target 1 | 1 each |

Gather targets count source presses (existing `gather` semantics): sand ×64, clay ×64, stone ×12/×128, cotton/string/leather via `field-scavenge` (grants 1 of each per press — a leather-target-3 quest needs 3 presses which also bank 3 cotton; the spec's multi-gain edge case accepts this).

**Rationale**: spec Background states the batch/unit split explicitly; the table above is its mechanical derivation for tasks.md. `validateQuestRegistry` binds each non-proof event to exactly **one** objective label — every multi-objective quest above uses distinct event objects, satisfying the count rule.

## R6. `field-scavenge` tab placement — resolved (default)

**Decision**: tab `"Forest"`, ungated, row copy labeled as a placeholder (e.g. "Scavenge the field (placeholder)").

**Rationale**: `SourceDef.tab` (`steam.ts:22`) is a free string rendered on existing gather-row surfaces; Forest is where the other ungated hand-gather rows live. The owner's future farming/mob/fiber systems replace the *source*, not the quest ids — placement is mock-level detail.

## R7. New machine behaviors — resolved

**Decision**: `coke-oven` → `batch` (coke-oven-coke), `mortar` → `manual` (no recipes; completion station only, same shape as `steam-boiler`'s empty `allowedRecipeIds`), `lathe` → `batch` (lathe-pulp), `primitive-blast-furnace` → `batch` (pbf-smelt-iron). All `requirement: EMPTY`, `maxCount: 1`; install gates ride the hand-build recipe requirements per FR-010.

**Rationale**: matches existing `MachineDef` shapes; `pbf-smelt-iron` consumes coke as a recipe **input**, so no `fuelAlternatives` are needed. Validator rule: each machine's `allowedRecipeIds` must list exactly its station's recipes — `workbench` gains ~12 new ids, `furnace` gains 3.

## R8. Test surface — resolved

**Decision**: extend existing suites only — `tests/unit/content/steam-content.test.ts` (validator `[]` + reachability), `tests/unit/steam/quest-book.test.ts` (28 quests, 2 chapters, order, milestone shape), `tests/unit/steam/persistence.test.ts` (v22 → v23 lossless migration incl. carry-over), smoke combat-regex gate unchanged. **Authored for CI only** (owner policy — no local suite runs; local gates are typecheck + lint).

**Rationale**: all three suites exist and already cover the touched modules; no new test infrastructure (ladder rung 4).

## R9. UI delta scope — resolved

**Decision**: exactly two `QuestBook.tsx` touch points — (a) skip the Objectives `<section>` when `entry.objectives.length === 0` (FR-005), (b) verify the `.ledger` panel scrolls 24 rows without horizontal overflow at 1440/959/470/365 (FR-018/SC-005); adjust only if the existing CSS fails the check. Everything else (chapter counts, status stamps, required-titles line) is data-driven through existing components.

**Rationale**: `selectQuestBook` (`steam-selectors.ts:934`) already emits entries for all quests in registry order with locked/available/completed status and unmet prerequisite titles — no selector change. Both touch points are visual-surface → `/frontend-design` gate before implementation (FR-017).

## Open questions carried to tasks (non-blocking)

1. Exact objective **label strings** for the 24 quests (spec table gives units; tasks.md fixes wording).
2. Whether `field-scavenge` row copy needs designer-approved placeholder wording at the P3 gate.