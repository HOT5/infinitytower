# Tasks: Dynamic Enemy System

**Input**: Design documents from `specs/005-dynamic-enemy-system/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included. The plan and constitution require deterministic seeded RNG, save migration, bounded reward/stat behavior, and acceptance-scenario coverage with Vitest.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare the feature package and test fixtures without changing gameplay behavior.

- [X] T001 [P] Create reusable dynamic-content test fixtures in `tests/unit/fixtures/dynamicContent.ts`
- [X] T002 [P] Create reusable save-state test helpers for v2/v3 scenarios in `tests/unit/fixtures/saveStates.ts`
- [X] T003 [P] Add dynamic enemy content barrel placeholder in `src/content/enemies.ts`
- [X] T004 [P] Add feature implementation notes stub for quickstart validation in `specs/005-dynamic-enemy-system/quickstart.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish shared types, RNG primitives, content schema, save v3 shape, and validation gates required by every story.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Update range, enemy type, zone encounter, generated enemy, active run, and RNG types in `src/engine/model.ts`
- [X] T006 [P] Implement pure seeded RNG state and inclusive roll helpers in `src/engine/rng.ts`
- [X] T007 [P] Add deterministic RNG tests for repeatability, inclusive integer bounds, Decimal bounds, and luck clamping in `tests/unit/rng.test.ts`
- [X] T008 Update reusable enemy type content and aggregate `GameContent` wiring in `src/content/enemies.ts` and `src/content/index.ts`
- [X] T009 Convert tower zone definitions to dynamic encounter rules with exact ranges preserving current balance in `src/content/tower.ts`
- [X] T010 Extend startup content validation for enemy types, pools, quantity ranges, stat ranges, reward ranges, and weights in `src/engine/validate.ts`
- [X] T011 [P] Add validation tests for empty pools, unknown enemy types, inverted ranges, invalid counts, invalid weights, and non-positive combat values in `tests/unit/validate.test.ts`
- [X] T012 Update save v3 serialized interfaces and Decimal parsing/serialization for RNG and active runs in `src/engine/save/schema.ts`
- [X] T013 Update initial state construction to seed RNG and create an initial active run placeholder path in `src/engine/state.ts`

**Checkpoint**: Shared model/content/save/RNG foundation is typed and validation-ready.

---

## Phase 3: User Story 1 - Fight a Dynamic Zone Roster (Priority: P1) MVP

**Goal**: Selecting or starting a zone creates a generated roster within the zone quantity range, made only from eligible predefined enemies, and combat progresses through that roster until the zone run completes.

**Independent Test**: Start or restart a zone with a declared enemy quantity range; verify roster count, enemy membership, per-enemy advancement, and zone completion after the generated roster is defeated.

### Tests for User Story 1

- [X] T014 [P] [US1] Add roster generation tests for quantity bounds and eligible enemy membership in `tests/unit/encounters.test.ts`
- [X] T015 [P] [US1] Add progression tests for non-final enemy advancement and final generated enemy zone completion in `tests/unit/progression.test.ts`
- [X] T016 [P] [US1] Add action reducer tests for select-zone generated roster creation and punch-through-roster flow in `tests/unit/actions.test.ts`

### Implementation for User Story 1

- [X] T017 [US1] Implement generated roster creation, enemy-rule selection, stat/reward instance snapshots, and RNG advancement in `src/engine/encounters.ts`
- [X] T018 [US1] Update `activeEnemy()` to resolve the current generated enemy from `GameState.activeRun` in `src/engine/combat.ts`
- [X] T019 [US1] Update `selectZone()` and `ascend()` to create fresh active runs for unlocked targets in `src/engine/progression.ts`
- [X] T020 [US1] Update `advanceAfterDefeat()` to advance through `activeRun.roster` and regenerate same-zone runs after the final generated enemy in `src/engine/progression.ts`
- [X] T021 [US1] Update `applyPunch()` and player-defeat respawn to use generated enemy rewards and active-run index reset in `src/engine/actions.ts`
- [X] T022 [US1] Update `createInitialState()` to generate the first Floor 0 / Zone 1 active run in `src/engine/state.ts`
- [X] T023 [US1] Update zone progress calculations to use generated active-run length for the current zone in `src/engine/preview.ts`
- [X] T024 [US1] Update current enemy and roster count display labels in `src/ui/components/CombatView.tsx`
- [X] T025 [US1] Run focused US1 tests for generated rosters and progression in `tests/unit/encounters.test.ts`, `tests/unit/progression.test.ts`, and `tests/unit/actions.test.ts`

**Checkpoint**: User Story 1 is playable and independently testable: zones generate rosters and combat clears generated runs.

---

## Phase 4: User Story 2 - See Variable Enemy Stats and Rewards Within Clear Bounds (Priority: P1)

**Goal**: Generated enemy HP/Attack/Defence and XP/Spirit Stone rewards always stay within authored min-max bounds, exact ranges behave as fixed values, and previews communicate the possible ranges before zone selection.

**Independent Test**: Start multiple fresh runs in zones with stat and reward ranges; verify every generated enemy and reward is within the authored range and previewed ranges never contradict play.

### Tests for User Story 2

- [X] T026 [P] [US2] Add stat/reward bounds and exact-range tests for generated enemy instances in `tests/unit/encounters.test.ts`
- [X] T027 [P] [US2] Add reward grant tests for generated XP and Spirit Stone payouts in `tests/unit/actions.test.ts`
- [X] T028 [P] [US2] Add preview range selector tests for quantity, enemy stat ranges, reward ranges, and expected drop in `tests/unit/preview.test.ts`
- [X] T029 [P] [US2] Add combat active-enemy tests proving generated stats and rewards are not recomputed from old fixed formulas in `tests/unit/combat.test.ts`

### Implementation for User Story 2

- [X] T030 [US2] Implement inclusive stat and reward range roll helpers with neutral luck behavior in `src/engine/encounters.ts`
- [X] T031 [US2] Update combat reward helpers/comments to use generated reward instances instead of old level-derived drop formulas in `src/engine/combat.ts`
- [X] T032 [US2] Replace fixed-list average drop and roster min-max derivations with dynamic range selectors in `src/engine/preview.ts`
- [X] T033 [US2] Update Tower zone preview rendering for quantity ranges, per-enemy HP/Attack/Defence ranges, and XP/Spirit Stone reward ranges in `src/ui/components/ZonePreview.tsx`
- [X] T034 [US2] Update Tower screen preview data wiring and defeated/remaining range labels in `src/ui/screens/TowerScreen.tsx`
- [X] T035 [US2] Run focused US2 tests for bounded generation and preview accuracy in `tests/unit/encounters.test.ts`, `tests/unit/actions.test.ts`, `tests/unit/preview.test.ts`, and `tests/unit/combat.test.ts`

**Checkpoint**: User Story 2 is independently testable: all generated values stay inside displayed ranges and exact ranges reproduce fixed values.

---

## Phase 5: User Story 3 - Keep Active Encounters Stable and Exploit-Resistant (Priority: P2)

**Goal**: Active generated runs, current enemy stats, enemy HP, and pending reward outcomes survive screen switches, refreshes, export/import, and reload without rerolling.

**Independent Test**: Start a zone run, record roster/current enemy/pending reward values, serialize or export/import the save, reload it, and verify the same active run and reward outcome are restored.

### Tests for User Story 3

- [X] T036 [P] [US3] Add save v3 serialization/deserialization round-trip tests for RNG and activeRun in `tests/unit/migrate.test.ts`
- [X] T037 [P] [US3] Add v2-to-v3 migration tests preserving player progress and creating same-zone active runs in `tests/unit/migrate.test.ts`
- [X] T038 [P] [US3] Add reconcile tests preserving valid active runs and repairing missing/stale active runs in `tests/unit/migrate.test.ts`
- [X] T039 [P] [US3] Add export/import stability tests for current enemy, enemy HP, roster, and pending rewards in `tests/unit/migrate.test.ts`

### Implementation for User Story 3

- [X] T040 [US3] Bump `CURRENT_SAVE_VERSION` to 3 and add RNG/activeRun serialization in `src/engine/save/schema.ts`
- [X] T041 [US3] Implement v2-to-v3 migration that preserves progress and creates a valid active run in `src/engine/save/migrate.ts`
- [X] T042 [US3] Update `reconcileWithContent()` to preserve valid active runs, clamp active-run indices, and repair missing/stale runs in `src/engine/save/migrate.ts`
- [X] T043 [US3] Update save import/export behavior expectations for v3 active runs in `src/engine/save/storage.ts`
- [X] T044 [US3] Update store reset/import flows to create and preserve v3 active runs in `src/state/store.ts`
- [X] T045 [US3] Run focused US3 stability tests in `tests/unit/migrate.test.ts`

**Checkpoint**: User Story 3 is independently testable: reload/export/import does not reroll active encounters or pending rewards.

---

## Phase 6: User Story 4 - Author Reusable Enemy Pools Per Zone (Priority: P2)

**Goal**: Content authors can define an enemy type once, reuse it across zones with different local ranges, and model both fixed legacy-style zones and variable zones using the same range-based pattern.

**Independent Test**: Define a reusable enemy type in two zones with different ranges; verify generated instances follow each zone's local ranges and never include enemies outside the zone pool.

### Tests for User Story 4

- [X] T046 [P] [US4] Add reusable enemy type cross-zone tests with different zone-specific ranges in `tests/unit/encounters.test.ts`
- [X] T047 [P] [US4] Add content fixture tests for fixed legacy-style zones and variable dynamic zones using the same range schema in `tests/unit/validate.test.ts`
- [X] T048 [P] [US4] Add preview tests for reused enemy names with different per-zone ranges in `tests/unit/preview.test.ts`

### Implementation for User Story 4

- [X] T049 [US4] Populate reusable enemy type definitions for all existing tower enemies in `src/content/enemies.ts`
- [X] T050 [US4] Refactor all existing floors/zones to reference reusable enemy types with per-zone encounter rules in `src/content/tower.ts`
- [X] T051 [US4] Ensure aggregate content exposes enemy types and validates references at startup in `src/content/index.ts`
- [X] T052 [US4] Update content validation messages for author-friendly enemy type and range errors in `src/engine/validate.ts`
- [X] T053 [US4] Run focused US4 authoring tests in `tests/unit/encounters.test.ts`, `tests/unit/validate.test.ts`, and `tests/unit/preview.test.ts`

**Checkpoint**: User Story 4 is independently testable: reusable enemy definitions drive multiple zones with zone-specific ranges.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validate the full feature, update durable project knowledge, and clean up obsolete fixed-list references.

- [X] T054 [P] Update obsolete fixed-enemy and no-randomness comments in `src/engine/combat.ts` and `src/content/tower.ts`
- [X] T055 [P] Update or remove old fixed-list assumptions in `tests/unit/content.test.ts`
- [X] T056 [P] Update app smoke assertions if enemy count or preview labels changed in `tests/smoke/app.test.tsx`
- [X] T057 Run full quickstart validation scenarios from `specs/005-dynamic-enemy-system/quickstart.md`
- [X] T058 Run complete quality gates for `package.json` scripts: `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`
- [X] T059 Update feature ledger and dynamic enemy planning notes in `.specify/memory/roadmap.md` and `kb/click-kb/work/active/005-dynamic-enemy-system.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup**: No dependencies.
- **Phase 2 Foundational**: Depends on Setup; blocks all user stories.
- **Phase 3 US1 (P1 MVP)**: Depends on Foundational.
- **Phase 4 US2 (P1)**: Depends on Foundational and may reuse US1 generation flow, but bounded-generation tests can be developed in parallel with US1 implementation.
- **Phase 5 US3 (P2)**: Depends on Foundational and the active-run shape from US1.
- **Phase 6 US4 (P2)**: Depends on Foundational and benefits from US1/US2 helper behavior.
- **Phase 7 Polish**: Depends on selected user stories being complete.

### User Story Dependencies

- **US1 - Fight a Dynamic Zone Roster**: MVP; no dependency on other user stories after Foundational.
- **US2 - See Variable Enemy Stats and Rewards Within Clear Bounds**: Can start after Foundational; full UI preview accuracy depends on US1 generated instances.
- **US3 - Keep Active Encounters Stable and Exploit-Resistant**: Depends on US1 active-run generation shape.
- **US4 - Author Reusable Enemy Pools Per Zone**: Can start after Foundational content types; final content conversion should follow US1/US2 range behavior.

### Within Each User Story

- Tests are written first and should fail before implementation.
- Types/content fixtures before engine helpers.
- Engine helpers before reducers/actions.
- Reducers/actions before UI display updates.
- Save schema and migration before import/export stability validation.

## Parallel Opportunities

- T001-T004 can run in parallel.
- T006/T007, T008/T009, and T010/T011 can run in parallel after T005 type decisions are drafted.
- US1 tests T014-T016 can run in parallel.
- US2 tests T026-T029 can run in parallel.
- US3 tests T036-T039 can run in parallel.
- US4 tests T046-T048 can run in parallel.
- UI display work T033-T034 can run after selector outputs in T032 are stable.
- Polish tasks T054-T056 can run in parallel.

## Parallel Example: User Story 1

```text
Task: "T014 [P] [US1] Add roster generation tests for quantity bounds and eligible enemy membership in tests/unit/encounters.test.ts"
Task: "T015 [P] [US1] Add progression tests for non-final enemy advancement and final generated enemy zone completion in tests/unit/progression.test.ts"
Task: "T016 [P] [US1] Add action reducer tests for select-zone generated roster creation and punch-through-roster flow in tests/unit/actions.test.ts"
```

## Parallel Example: User Story 2

```text
Task: "T026 [P] [US2] Add stat/reward bounds and exact-range tests for generated enemy instances in tests/unit/encounters.test.ts"
Task: "T028 [P] [US2] Add preview range selector tests for quantity, enemy stat ranges, reward ranges, and expected drop in tests/unit/preview.test.ts"
Task: "T029 [P] [US2] Add combat active-enemy tests proving generated stats and rewards are not recomputed from old fixed formulas in tests/unit/combat.test.ts"
```

## Parallel Example: User Story 3

```text
Task: "T036 [P] [US3] Add save v3 serialization/deserialization round-trip tests for RNG and activeRun in tests/unit/migrate.test.ts"
Task: "T037 [P] [US3] Add v2-to-v3 migration tests preserving player progress and creating same-zone active runs in tests/unit/migrate.test.ts"
Task: "T038 [P] [US3] Add reconcile tests preserving valid active runs and repairing missing/stale active runs in tests/unit/migrate.test.ts"
```

## Parallel Example: User Story 4

```text
Task: "T046 [P] [US4] Add reusable enemy type cross-zone tests with different zone-specific ranges in tests/unit/encounters.test.ts"
Task: "T047 [P] [US4] Add content fixture tests for fixed legacy-style zones and variable dynamic zones using the same range schema in tests/unit/validate.test.ts"
Task: "T048 [P] [US4] Add preview tests for reused enemy names with different per-zone ranges in tests/unit/preview.test.ts"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 Setup.
2. Complete Phase 2 Foundational.
3. Complete Phase 3 US1.
4. Stop and validate with `tests/unit/encounters.test.ts`, `tests/unit/progression.test.ts`, and `tests/unit/actions.test.ts`.
5. Demo dynamic zone rosters before moving to save-stability and preview range polish.

### Incremental Delivery

1. Setup + Foundational -> typed content/range/RNG/save foundation.
2. US1 -> generated dynamic rosters and roster-based combat progression.
3. US2 -> bounded stats/rewards and player-facing preview ranges.
4. US3 -> v3 save migration and active-run stability across reload/export/import.
5. US4 -> reusable content authoring model across all existing tower zones.
6. Polish -> full quickstart, full quality gates, and Obsidian/ledger updates.

### Parallel Team Strategy

1. One developer owns foundational types/RNG/content validation.
2. One developer writes US1/US2 engine tests while foundation lands.
3. One developer prepares save v3/migration tests for US3.
4. UI work starts after preview selector contracts are implemented.

## Notes

- [P] tasks touch different files or are independent test additions.
- [US1]-[US4] labels map directly to user stories in [spec.md](./spec.md).
- Save v3 work is intentionally explicit because active run persistence is required to prevent rerolls.
- Do not move combat/reward math into React components; use engine selectors/helpers.
