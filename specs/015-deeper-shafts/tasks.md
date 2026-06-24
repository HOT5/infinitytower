# Tasks: Deeper Shafts Expansion

**Input**: Design documents from `/specs/015-deeper-shafts/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Include targeted test tasks because this feature has explicit validation and deterministic replay requirements in spec.md and quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare repo and validation baseline for feature work.

- [X] T001 Confirm feature scope and file touchpoints from specs/015-deeper-shafts/{plan.md,spec.md,research.md,data-model.md,quickstart.md}
- [X] T002 Run baseline validation pipeline from repository root against scripts in package.json (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`)
- [X] T003 Capture any baseline failures and intended fixes in specs/015-deeper-shafts/plan.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core model/save/content seams required before user story implementation.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Add shaft unlock-rule and summary metadata types in src/content/mining.ts
- [X] T005 Add persisted shaft progression fields (`unlockedShaftIds`, `activeShaftId`) to engine model in src/engine/model.ts
- [X] T006 Update initial game-state seeding for per-shaft site state and starter-only unlock default in src/engine/state.ts
- [X] T007 Bump save schema to v7 and serialize shaft unlock state in src/engine/save/schema.ts
- [X] T008 Implement v6→v7 migration preserving progress and validating `activeShaftId` fallback in src/engine/save/migrate.ts
- [X] T009 Add store-level selectors/actions for lock state and explicit shaft switching in src/state/store.ts
- [X] T010 Execute `/frontend-design` and apply approved shaft-selector UX direction in src/ui/screens/MineScreen.tsx and src/ui/styles.css

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Progress into deeper shafts (Priority: P1) 🎯 MVP

**Goal**: Let players unlock deeper shafts and manually switch active mining location.

**Independent Test**: From a fresh save, hit first milestone, unlock first deeper shaft, select it, and confirm mining context moves to that shaft while locked shafts remain visible/non-selectable.

### Tests for User Story 1

- [X] T011 [P] [US1] Add unlock transition unit tests (including multi-unlock deterministic ordering) in tests/unit/mining/shaft-unlock.test.ts
- [X] T012 [P] [US1] Add active-shaft selection + lock-guard unit tests in tests/unit/mining/shaft-selection.test.ts
- [X] T013 [US1] Add Mine screen smoke coverage for locked/unlocked visibility and manual shaft selection in tests/smoke/app.test.tsx

### Implementation for User Story 1

- [X] T014 [US1] Author starter + two deeper shaft definitions with unlock rules in src/content/mining.ts
- [X] T015 [US1] Wire unlock evaluation to progression-changing reducer paths in src/state/store.ts
- [X] T016 [US1] Ensure mining intents resolve against active shaft site context in src/engine/mining/resolver.ts
- [X] T017 [US1] Render locked/unlocked shaft options and manual selection controls in src/ui/screens/MineScreen.tsx
- [X] T018 [US1] Display active shaft context in mining panel in src/ui/components/VeinPanel.tsx

**Checkpoint**: User Story 1 is fully functional and independently testable.

---

## Phase 4: User Story 2 - Mine richer veins with new node types (Priority: P1)

**Goal**: Deliver materially richer deeper-shaft node profiles while preserving deterministic extraction and depletion/regen behavior.

**Independent Test**: Under equivalent tool tier, compare repeated seeded runs between starter and first deeper shaft and verify ≥25% higher average ore value per 50 swings without hidden multipliers.

### Tests for User Story 2

- [X] T019 [P] [US2] Add deterministic richer-yield comparison tests for starter vs deeper shaft in tests/unit/mining/shaft-richness.test.ts
- [X] T020 [P] [US2] Add node-specific depletion/regen consistency tests for deeper shafts in tests/unit/mining/deeper-node-behavior.test.ts
- [X] T021 [US2] Add seeded replay non-regression assertions for deeper-shaft mining actions in tests/unit/mining/seeded-replay-shafts.test.ts

### Implementation for User Story 2

- [X] T022 [US2] Add deeper-shaft node types and richer authored regen mixes in src/content/mining.ts
- [X] T023 [US2] Enforce summary dominant-ore and node reference validation for new shaft content in src/content/mining.ts
- [X] T024 [US2] Ensure per-shaft site depletion/regen state isolation remains consistent in src/engine/state.ts
- [X] T025 [US2] Verify resolver stage flow uses authored content only (no depth multiplier path) in src/engine/mining/resolver.ts

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Compare shaft value and choose strategy (Priority: P2)

**Goal**: Provide concise shaft-level summaries so players can choose where to mine intentionally.

**Independent Test**: Unlock at least two shafts, review summary information, choose a shaft by expected value, and confirm observed mining context and output align with the chosen summary.

### Tests for User Story 3

- [X] T026 [P] [US3] Add selector summary rendering tests for richness tier and dominant channels in tests/unit/ui/shaft-selector-summary.test.tsx
- [X] T027 [US3] Add Mine screen interaction test for strategy-driven shaft switching in tests/smoke/app.test.tsx

### Implementation for User Story 3

- [X] T028 [US3] Add store-derived selector data for richness tier and dominant ore channels in src/state/store.ts
- [X] T029 [US3] Render per-shaft strategy summaries in selector rows in src/ui/screens/MineScreen.tsx
- [X] T030 [US3] Update shaft selector and summary styling for clear locked/unlocked and value cues in src/ui/styles.css
- [X] T031 [US3] Update shaft-context detail presentation in src/ui/components/VeinPanel.tsx

**Checkpoint**: All user stories are independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, migration confidence, and documentation quality.

- [X] T032 [P] Add migration-focused regression tests for save/load compatibility in tests/unit/mining/save-migration-v7.test.ts
- [X] T033 [P] Add/refresh quickstart-aligned validation instructions in specs/015-deeper-shafts/quickstart.md
- [X] T034 Run full validation pipeline and fix remaining regressions using scripts in package.json (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`)
- [X] T035 Run `/ponytail-debt` and remove or resolve all `ponytail:` comments introduced for this feature in src/ and tests/

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all stories.
- **Phase 3 (US1)**: Depends on Phase 2.
- **Phase 4 (US2)**: Depends on Phase 2 (can run in parallel with US1 if file conflicts are coordinated).
- **Phase 5 (US3)**: Depends on Phase 2 and should start after US1 foundations for selector state are stable.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No story dependency after Phase 2; this is MVP.
- **US2 (P1)**: No strict story dependency after Phase 2, but shares mining content files with US1.
- **US3 (P2)**: Depends on US1 unlock/selection behavior and benefits from US2 richness metadata being complete.

### Within Each User Story

- Write tests first and confirm they fail before implementation.
- Implement content/model changes before UI consumption.
- Complete story-level validation before moving to next milestone.

### Parallel Opportunities

- **Setup**: T002 and T003 can run after T001 context is confirmed.
- **Foundational**: T005, T007, and T009 can run in parallel after T004; T008 follows T007.
- **US1**: T011 and T012 can run in parallel; T017 and T018 can proceed in parallel after T015.
- **US2**: T019 and T020 can run in parallel; T024 and T025 can run in parallel after T022.
- **US3**: T029 and T030 can run in parallel after T028.
- **Polish**: T032 and T033 can run in parallel before T034.

---

## Parallel Example: User Story 1

```bash
# Run US1 tests in parallel:
Task: "T011 [US1] unlock transition tests in tests/unit/mining/shaft-unlock.test.ts"
Task: "T012 [US1] shaft selection guard tests in tests/unit/mining/shaft-selection.test.ts"

# Build UI pieces in parallel after state wiring:
Task: "T017 [US1] Mine screen shaft options in src/ui/screens/MineScreen.tsx"
Task: "T018 [US1] Vein panel shaft context in src/ui/components/VeinPanel.tsx"
```

## Parallel Example: User Story 2

```bash
# Author and validate richer behavior in parallel lanes:
Task: "T019 [US2] richer-yield deterministic tests in tests/unit/mining/shaft-richness.test.ts"
Task: "T020 [US2] depletion/regen consistency tests in tests/unit/mining/deeper-node-behavior.test.ts"
```

## Parallel Example: User Story 3

```bash
# UI summary implementation split:
Task: "T029 [US3] selector summary rendering in src/ui/screens/MineScreen.tsx"
Task: "T030 [US3] selector summary styling in src/ui/styles.css"
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate US1 independent test and ship/demo MVP.

### Incremental Delivery

1. Ship MVP unlock/switch loop (US1).
2. Add richer deeper-shaft value payload (US2) and validate SC-002/SC-005.
3. Add comparative strategy summaries (US3).
4. Finish with migration + full pipeline polish.
