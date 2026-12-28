---
description: "Task list for feature 034 — Tier 0 (Stone Age) Quest Chain"
---

# Tasks: Tier 0 (Stone Age) Quest Chain

**Input**: Design documents from `/specs/034-stone-age-quests/`

**Prerequisites**: plan.md, spec.md (revision 1), research.md, data-model.md, contracts/

**Tests**: The spec explicitly requests CI test extensions (research R8, quickstart §CI suites). Tests are **authored for CI only** — owner policy: never run locally; local gates are `typecheck` + `lint` only. "Ensure tests fail before implementation" is not applicable under this policy.

**Owner rules binding every task** (FR-019/FR-020): **zero code comments** in this diff (supersedes the `ponytail:` marker convention — no markers are written); no Tinkers' Construct content; no vending/market/coin/auto-sell system; no powered machines; no engine-event or requirement-kind additions; `src/content/veins.ts` and `src/engine/steam.ts` untouched.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 map to the spec's user stories
- Exact file paths in every description

## Path Conventions

Single web app at repository root: `src/content/`, `src/engine/save/`, `src/ui/components/`, `tests/unit/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

No setup tasks — existing repo, no new dependencies, no scaffolding (plan.md Technical Context: "No new dependencies").

---

## Phase 2: User Story 4 - Old saves migrate losslessly (Priority: P3) — SCHEDULED FIRST

**Goal**: A v22 steam save loads after this feature with zero warnings: inventory/resources/machines/Steam Power facts survive, the 8 cleared quest facts/counters are stripped, Stone Age facts default false.

**Independent Test**: Seed a v22 save with known facts (incl. `q-pick`/`q-bronze`), a `q-pick#0` counter, non-zero inventory, an installed furnace → load → assert version 23 persisted, cleared facts gone, everything else unchanged (contracts/save-migration-v22-v23.md §Test contract).

**Scheduling note (deviation from priority order, per plan constraint)**: the migration MUST land **before** the cleared quests are deleted from the registry (Phase 3, T008) — `deserializeSteamState` throws on any goal id present in the save but missing from content, so an unstripped v22 save fails the load path. Migration-first keeps every intermediate commit safe.

### Implementation for User Story 4

- [ ] T001 [P] [US4] Export a `REMOVED_GOAL_IDS` constant with the 8 cleared ids (`q-wood`, `q-stone`, `q-bench`, `q-pick`, `q-ore`, `q-charcoal`, `q-ingots`, `q-bronze`) from `src/content/quest-book.ts` — the quests are NOT deleted yet (deletion is T008); the constant is the shared lossless-by-intent contract consumed by the migration and the registry (contracts/save-migration-v22-v23.md §Removed ids). No code comments.
- [ ] T002 [P] [US4] Bump `STEAM_SAVE_VERSION` 22 → 23 in `src/engine/save/schema.ts`; coal side (`CURRENT_SAVE_VERSION = 21`, `SAVE_KEY`) untouched; keep the previous-version literal (22) in the migration as the single place that knows old saves exist (contracts/save-migration-v22-v23.md §Version constants).
- [ ] T003 [US4] Implement the `raw.version === 22` branch in `resumeSteamSave` (`src/engine/save/migrate.ts:278`): strip `state.facts[id]` for every `REMOVED_GOAL_IDS` id, strip every `state.counters` key whose goal-id prefix (text before the last `#`, matching `deserializeSteamState`'s parser) is one of them, rewrite the envelope version to 23, then feed through the existing `deserializeSteamState` + `advanceSteam` path unchanged. NO defensive in-flight-batch stripping — the only deleted recipe (`craft-stone-pick`) is a ticks-0 manual recipe a v22 save structurally cannot reference (research R2; do not add dead code). Failure path stays `{ ok: false, raw, reason }` with `steamSlotProtected` byte preservation (contracts/save-migration-v22-v23.md §Transform contract/§Guarantees). Depends on T001, T002.
- [ ] T004 [US4] Widen the `legacyInventoryMap` version check in `carriedStockFromLegacy` (`src/engine/save/migrate.ts:357`/`363`) so the steam slot accepts envelope version **22 or 23** — otherwise a v22 steam save silently carries nothing into a fresh vein profile after the bump (contracts/save-migration-v22-v23.md §Guarantees; research R2). Depends on T003 (same file, sequential).
- [ ] T005 [P] [US4] Extend `tests/unit/steam/persistence.test.ts` per contracts/save-migration-v22-v23.md §Test contract, 4 scenarios: (1) v22 seed → `resumeSteamSave` ok, cleared facts/counters absent, inventory/machines/proof/Steam facts/legacy unchanged, version persisted as 23; (2) Stone Age quest completion on migrated state persists across reload; (3) `carriedStockFromLegacy` with a v22 steam raw still carries `STEAM_CARRY_IDS`; (4) version 24 + corrupt payload → `{ ok: false }`, bytes preserved, no throw. Authored for CI only. Depends on T003, T004 for meaningful assertions; [P] = different file.

**Checkpoint**: US4 fully functional — a v22 save migrates losslessly; nothing else in the game depends on this phase.

---

## Phase 3: User Story 1 - The quest book opens on Stone Age (Priority: P1) 🎯 MVP

**Goal**: The registry gains 24 `q-t0-*` quests in chapter "Stone Age" placed first, the 8 cleared quests and `craft-stone-pick` are deleted, Steam Power prereqs re-point to `q-t0-bronze`, and all supporting steam content exists so both validators return `[]` and a fresh profile's book renders Stone Age → Steam Power.

**Independent Test**: Fresh profile → open quest book → Stone Age first (24 rows in table order, `0/24`, sand + clay Available, other 22 Locked with correct required titles), Steam Power second (`0/4`); no Handwork/Metallurgy entries anywhere; milestones show no Objectives section.

**Coupling note**: US2/US3 gameplay rides on this same data — the spec's quest goals reference every new source/recipe/machine, and `validateSteamContent`/`validateQuestRegistry` run at load time, so the full data layer (FR-001..FR-014) ships in this phase. Splitting `src/content/steam.ts` edits across story phases would create same-file conflicts without buying independence; US2/US3 phases carry their proof tests instead.

### Implementation for User Story 1

- [ ] T006 [P] [US1] Invoke the `/frontend-design` gate (FR-017, Constitution XII) for the `src/ui/components/QuestBook.tsx` delta BEFORE any UI code: (a) hide the Objectives section for zero-objective milestone quests, (b) 24-row ledger scroll inside the existing panel at reference widths 1440/959/470/365, (c) `field-scavenge` placeholder row copy — proposed wording "Scavenge the field (placeholder — real fiber sources come later)" per research R6/open question 2; designer sign-off required for any deviation. Blocks T014/T015 only.
- [ ] T007 [P] [US1] Fix the final objective label wording for all 24 Stone Age quests using the pinned convention and per-quest list below (resolves research open question 1); the strings are authored verbatim into the registry in T008.
- [ ] T008 [US1] Rewrite `src/content/quest-book.ts`: prepend the 24 `q-t0-*` quests in the spec quest-table depth order with id/title/description/reward/glyph/chapter exactly per the spec table and data-model.md §1 registry composition; delete the 8 cleared quests (via `REMOVED_GOAL_IDS` from T001); re-point `q-boiler`/`q-processor` prerequisites `fact q-bronze` → `fact q-t0-bronze` (`q-first-steam`/`q-steam-proven` unchanged); all Steam Power display strings byte-identical. Constrained fields per data-model.md §1 `QuestDef`: `QuestDef.glyph` from the fixed 8-mask set (`book wood ore bench pick furnace ingot boiler`, assignment per spec table), `QuestDef.chapter` = `"Stone Age"` for the new block, `QuestObjective.label` non-empty with one-label-per-non-proof-event binding, `QuestObjective.event` kinds limited to existing `gather`/`install`/`recipe` (no new kinds, FR-003), milestone quests (`q-t0-zinc`, `q-t0-hammer`, `q-t0-coins`) carry `objectives: []`, all targets half the GTNH original (spec-table parentheses), minimum 1 (data-model.md §1; contracts/quest-registry.md invariants 1–7). Chapter order needs no UI/selector change — `QUEST_CHAPTERS` derives from array order (research R1). Depends on T001, T007.
- [ ] T009 [P] [US1] Add the 25 new steam resources to `src/content/steam.ts` — `sand, flint, coke, wood-pulp, paper, clay-bucket-unfired, clay-bucket, oven-gloves, iron-ingot, brick, redstone-ore, redstone-dust, cinnabar, ruby, hammer, wrench, file, screwdriver, saw, crowbar, flint-pickaxe, copper-pickaxe` plus the 3 mock placeholders `cotton, leather, string` (FR-008; data-model.md §2 Resources; mocks must stay replaceable without touching quest ids). Every amount via `d()` from `src/lib/decimal.ts` (Invariant 3); existing 16 resources unchanged.
- [ ] T010 [US1] Add the 6 new steam gather sources to `src/content/steam.ts` per data-model.md §2 Sources: `forest-sand` (Forest, sand 1, ungated), `forest-flint` (Forest, flint 1, ungated), `field-scavenge` (Forest, `{ cotton: 1, leather: 1, string: 1 }` per press, ungated, mock placeholder with the T006-approved row copy), `mine-redstone`/`mine-cinnabar`/`mine-ruby` (Mine, gated `fact q-t0-upgrade`); then rewire the FR-010 gate map verbatim per contracts/steam-content.md §Gate map — every existing `legacy-access` term preserved verbatim as an `any` sibling (`mine-copper`/`mine-tin`/`mine-coal` → `q-t0-copper-sky`, `mine-iron` → `q-t0-copper`, `spring-water` → `q-t0-bronze`, `build-furnace` → `q-t0-coke-oven`, `build-boiler`/`build-processor` → `q-t0-bronze`). Depends on T009 (same file); placeholder copy needs T006.
- [ ] T011 [US1] Add the 4 new machines to `src/content/steam.ts` per data-model.md §2 Machines — `coke-oven` (batch, `["coke-oven-coke"]`), `mortar` (manual, empty `allowedRecipeIds`, completion station only), `lathe` (batch, `["lathe-pulp"]`), `primitive-blast-furnace` (batch, `["pbf-smelt-iron"]`); constrained fields per data-model.md §2 `MachineDef`: all `requirement: EMPTY`, `maxCount: 1` (research R7); NO powered macerator/assembler/electric-furnace/EBF/mixer, `utilities` stays `["steam"]` (FR-011, SC-006). Then update `workbench`/`furnace` `allowedRecipeIds` to list exactly their recipes per contracts/steam-content.md §Machine additions (validator rule: exact list). Depends on T010.
- [ ] T012 [US1] Add the ~24 new recipes to `src/content/steam.ts` verbatim per contracts/steam-content.md §Recipe additions and data-model.md §2 Recipes — hand builds (`build-coke-oven`, `build-lathe` with `fact q-t0-barrel` requirement, `build-primitive-blast-furnace`) at ticks 0 with `installsStationId`; workbench recipes at ticks 1 (`craft-mortar` installs at ticks 0; `grind-redstone` requires `fact q-t0-tools` — the hammer gate rides the tools fact because `emitsFactIds` is validated against goal ids only); furnace recipes (`fire-clay-bucket`, `smelt-iron`, `fire-brick`) with installed-furnace requirement and ticks ≥ 1; batch-machine recipes (`coke-oven-coke`, `lathe-pulp`, `pbf-smelt-iron`). The two pickaxe recipes (`craft-flint-pick` flint 3 + wood 2; `craft-copper-pick` copper-ingot 3 + wood 2) grant real inventory items at ticks 1 with NO `emitsFactIds` (FR-013 — avoids early quest completion on `q-t0-copper`'s two objectives); "sticks" are the existing `wood` resource (documented shortcut, no comment). DELETE `craft-stone-pick` and its `emitsFactIds: ["q-pick"]` entry. All amounts Decimal via `d()`. Depends on T011.
- [ ] T013 [P] [US1] Extend `tests/unit/steam/quest-book.test.ts`: 28 quests / 2 chapters / nav derivation order / `REMOVED_GOAL_IDS` absent from the registry / milestone `objectives: []` shape / Steam Power prereqs re-pointed to `q-t0-bronze` with byte-identical display strings / `validateQuestRegistry(QUESTS)` returns `[]` (data-model.md §Validation rule 1) / SC-008 target audit — every objective target equals the half-GTNH count from the spec table parentheses, gather targets = press counts, recipe/install targets = batch counts per research R5. Authored for CI only. Depends on T008.
- [ ] T014 [US1] Edit `src/ui/components/QuestBook.tsx`: skip the Objectives `<section>` when `entry.objectives.length === 0` (FR-005; the section renders unconditionally today at `QuestBook.tsx:242-252` per research R4/R9). After the T006 gate. No code comments.
- [ ] T015 [US1] Verify the 24-row Stone Age ledger scrolls inside the existing panel at 1440/959/470/365 without pushing the detail pane out or overflowing horizontally (FR-018/SC-005 edge case); adjust `QuestBook` CSS only if the existing styles fail the check (research R9). Depends on T006, T008 (24 rows must exist to test).

**Checkpoint**: MVP — the book opens on Stone Age with all 24 quests, gates and chain data in place, old saves safe. Validate SC-001/SC-003/SC-004 independently before moving on.

---

## Phase 4: User Story 2 - Walking the Tier 0 chain end to end (Priority: P2)

**Goal**: Prove the chain has zero dead ends — every prerequisite provable, every objective's source/recipe/station reachable from an empty profile, milestones auto-complete on unlock. The data itself ships in Phase 3 (coupling note there); the live chain walk runs as the Phase 6 playtest.

**Independent Test**: Content suite asserts full-chain reachability and milestone settle (SC-002); the scripted fresh-profile run happens in T020.

- [ ] T016 [US2] Extend `tests/unit/content/steam-content.test.ts`: `validateSteamContent(steamContent)` returns `[]`; every goal/machine/recipe reachable from an empty profile (legacy-access alone is never provable — every gated entry keeps a fact branch); the 3 zero-event milestone goals auto-complete when their prerequisite settles (research R4 engine behavior); the coal-cycle and furnace-gate cycles stay designed out (no circular gates, spec Progression notes); batch-vs-unit target derivations match research R5's table (charcoal ×2 = 1 batch, bricks ×54 = 9 crafts, pulp ×32 = 16 batches, dust ×32 = 16 batches, bronze ×16 = 4 batches, etc.). Authored for CI only. Depends on Phase 3 content tasks; same file as T017 — sequential.

**Checkpoint**: Chain integrity proven by the CI suite; no engine change was needed (milestones use existing auto-complete).

---

## Phase 5: User Story 3 - Simplified Tier 0 pickaxes gate the mines (Priority: P3)

**Goal**: The Flint pickaxe quest fact opens the copper/tin/coal mines and the Copper pickaxe quest fact opens the iron mine — single-step recipes, no tool-head pipeline, no Tinkers' content. Pickaxe recipes and the gate map ship in Phase 3 (T010/T012); this phase proves the gating.

**Independent Test**: Fresh profile → mine rows locked → craft flint pick → `q-t0-copper-sky` settles → copper/tin/coal rows unlock → smelt copper + craft copper pick → `q-t0-copper` settles → iron row unlocks.

- [ ] T017 [US3] Extend `tests/unit/content/steam-content.test.ts` (same file as T016 — sequential): gate-map assertions per contracts/steam-content.md §Gate map — `mine-copper`/`mine-tin`/`mine-coal` locked until `q-t0-copper-sky` settles, `mine-iron` until `q-t0-copper`, `spring-water`/`build-boiler`/`build-processor` until `q-t0-bronze`, `build-furnace` until `q-t0-coke-oven`, `build-lathe` until `q-t0-barrel`, `grind-redstone` blocked before `q-t0-tools`; legacy terms still provable as `any` siblings (spec Edge Cases); pickaxe facts settle exactly at craft (flint: sole objective; copper: full quest completion — accepted asymmetry per FR-013). Authored for CI only.

**Checkpoint**: SC-003 gating verified; zero Tinkers'/vending strings (grep audit in T018).

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T018 [P] Negative-grep audit per quickstart Scenario 5 (verification only, no commit): zero `tinker` hits in `src/` + `tests/`; zero `vending|auto-sell|market|coin` hits in `src/`; no `macerator|assembler|electric furnace|mixer` in `src/content/steam.ts` (SC-003/SC-006).
- [ ] T019 Run local gates in order: `npm run typecheck`, then `npm run lint` (owner policy — tests run in CI only; `/run-gates` skill).
- [ ] T020 Run `/web-game-playtest` on a dev build: quickstart Scenario 1 (fresh-profile book), Scenario 2 (full 24-quest chain walk — US2/US3 independent test), Scenario 3 (seeded v22 save load — US4 independent test), Scenario 4 (FR-018 element-by-element mockup fidelity at 1440/959/470/365 against `designs/quest-book.html`; `designs/` stays read-only).
- [ ] T021 Run `/ponytail-debt` — verified no-op under FR-019 (zero code comments in this diff, so no `ponytail:` markers exist to resolve); confirm the rule held.
- [ ] T022 Update the Feature Ledger `.specify/memory/roadmap.md` with the shipped feature row per the SDD workflow; commit happens after implement via the mandatory `speckit.git.commit-push` hook (explicit `git add` — never `-A`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no tasks.
- **Phase 2 (US4 migration)**: scheduled FIRST despite P3 priority — the v22→v23 migration must exist before the cleared quests are deleted (Phase 3, T008), otherwise intermediate states break v22 save loads. Blocks nothing else, but lands first by owner constraint.
- **Phase 3 (US1)**: depends on Phase 2 (T001 constant). Carries the whole data layer (US2/US3 content ships here — see coupling note).
- **Phase 4 (US2)** and **Phase 5 (US3)**: depend on Phase 3 data; sequential with each other where they share `tests/unit/content/steam-content.test.ts` (T016 → T017).
- **Phase 6 (Polish)**: depends on all stories complete.

### User Story Dependencies

- **US4 (migration)**: first; no dependencies on other stories.
- **US1 (book opens on Stone Age)**: after US4's T001; independent of US2/US3 — its data layer covers them.
- **US2 (chain walk)**: after US1 data; proof tests only.
- **US3 (pickaxe gates)**: after US1 data; proof tests only.

### Within Each Phase

- Content before tests where the test asserts that content; same-file tasks never parallel ([P] only across different files).
- `/frontend-design` gate (T006) before any `QuestBook.tsx` edit (T014/T015).

### Parallel Opportunities

- T001 ∥ T002 ∥ T005 (different files: `quest-book.ts`, `schema.ts`, `persistence.test.ts`)
- T006 ∥ T007 ∥ T009 (gate, wording, resources — no shared files); T008 may also run parallel to T009–T012 (`quest-book.ts` vs `steam.ts`)
- T018 is grep-only and can run alongside any phase's tail

---

## Parallel Example: Phase 3 opening wave

```text
Task: "/frontend-design gate for QuestBook.tsx delta" (T006)
Task: "Fix objective label wording per pinned list" (T007)
Task: "Add 25 resources to src/content/steam.ts" (T009)
Task: "Rewrite src/content/quest-book.ts registry" (T008 — after T001/T007)
```

---

## Pinned objective label wording (T007 output — resolves research open question 1)

**Convention** (matches existing registry style — sentence case, verb-first, no trailing period):

- `gather` rows name the tab: `Gather <item> ×N in the <Forest|Mine>`; the mock source uses `Scavenge the field for <item> ×N`.
- Unit count `×N` appears whenever the target ≠ 1 **or** the batch count diverges from the unit count (research R5 — the ProgressBar shows batch progress, the label carries the unit count). Multi-batch phrasing: `Complete N <noun> batches (<unit> ×N)` or `Complete N <noun>s (<unit> ×N)`.
- Single-yield crafts stay plain phrases (`Craft a flint pickaxe`, echoing today's `Craft a stone pick`); single batches with yield > 1 carry the unit in parentheses (`Complete a charcoal batch (charcoal ×2)`).
- `install` rows: `Install the <Station>`.

**Per-quest labels** (event → label; batch targets in parentheses):

| Quest | Labels |
|---|---|
| `q-t0-sand` | Gather sand ×64 in the Forest *(gather forest-sand 64)* |
| `q-t0-clay` | Gather clay ×64 in the Forest *(gather forest-clay 64)* |
| `q-t0-coke-oven` | Craft coke oven bricks ×54 *(recipe craft-coke-oven-brick 9)* · Install the Coke Oven *(install coke-oven 1)* |
| `q-t0-coke-fuel` | Complete a charcoal batch (charcoal ×2) *(recipe make-charcoal 1)* |
| `q-t0-copper-sky` | Craft a flint pickaxe *(recipe craft-flint-pick 1)* |
| `q-t0-basic-processing` | Gather stone ×12 in the Mine *(gather mine-stone 12)* |
| `q-t0-mortar` | Craft a mortar *(recipe craft-mortar 1)* |
| `q-t0-barrel` | Shape a clay bucket *(recipe craft-clay-bucket 1)* · Fire the clay bucket *(recipe fire-clay-bucket 1)* |
| `q-t0-paper` | Complete 16 pulp batches (wood-pulp ×32) *(recipe lathe-pulp 16)* · Craft paper ×8 *(recipe craft-paper 8)* |
| `q-t0-upgrade` | Gather stone ×128 in the Mine *(gather mine-stone 128)* |
| `q-t0-cotton` | Scavenge the field for cotton ×2 · Scavenge the field for string ×2 *(gather field-scavenge 2 each)* |
| `q-t0-iron` | Complete 36 iron smelts (iron ingots ×36) *(recipe smelt-iron 36)* |
| `q-t0-zinc` | — (milestone, no objectives) |
| `q-t0-redstone` | Gather redstone ore ×32 in the Mine · Gather cinnabar ×16 in the Mine · Gather ruby ×8 in the Mine *(gather mine-redstone 32 / mine-cinnabar 16 / mine-ruby 8)* |
| `q-t0-copper` | Complete 24 copper smelts (copper ingots ×24) *(recipe smelt-copper 24)* · Craft a copper pickaxe *(recipe craft-copper-pick 1)* |
| `q-t0-tin` | Complete 8 tin smelts (tin ingots ×8) *(recipe smelt-tin 8)* |
| `q-t0-gloves` | Scavenge the field for leather ×3 · Scavenge the field for string ×3 · Craft oven gloves *(gather field-scavenge 3+3; recipe craft-oven-gloves 1)* |
| `q-t0-bronze` | Complete 4 bronze batches (bronze ×16) *(recipe alloy-bronze 4)* |
| `q-t0-tools` | Craft a hammer · Craft a wrench · Craft a file · Craft a screwdriver · Craft a saw *(recipe craft-{hammer,wrench,file,screwdriver,saw} 1 each)* |
| `q-t0-redstone-grind` | Grind redstone dust ×32 *(recipe grind-redstone 16)* |
| `q-t0-hammer` | — (milestone, no objectives) |
| `q-t0-crowbar` | Craft a crowbar *(recipe craft-crowbar 1)* |
| `q-t0-coins` | — (milestone, no objectives) |
| `q-t0-proceed` | Install the Primitive Blast Furnace *(install primitive-blast-furnace 1)* |

Each row's events are distinct `GoalEvent` objects (multi-gain `field-scavenge` rows share a source but bind one label each — contracts/quest-registry.md invariant 3).

**Field-scavenge placeholder copy** (research open question 2, final wording confirmed at the T006 gate): row label "Scavenge the field", sub-copy "(placeholder — real fiber sources come later)".

---

## Implementation Strategy

### MVP First (Phases 2 + 3)

1. Phase 2 (migration) → old saves are safe before anything is deleted.
2. Phase 3 (US1: registry + full data layer + UI delta) → the book opens on Stone Age; demoable.
3. **STOP and VALIDATE**: SC-001 book check, SC-004 migration check, SC-003 grep audit.

### Incremental Delivery

1. Phases 4 + 5 add proof tests (CI) for chain integrity and pickaxe gating.
2. Phase 6 runs the gates, the live playtest (chain walk + v22 load + fidelity check) and the ledger update.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- Same-file tasks (`src/content/steam.ts`: T009→T010→T011→T012; `tests/unit/content/steam-content.test.ts`: T016→T017) run sequentially by design
- Zero code comments in every task's diff (FR-019 owner rule)
- Tests authored for CI only — never run locally (owner policy)
- Commit after each task or logical group during implement, via explicit `git add <paths>`
- Stop at any checkpoint to validate a story independently