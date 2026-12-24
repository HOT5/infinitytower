# Tasks: Built House Appears Without Page Refresh (Item 77)

**Input**: Design documents from `specs/077-house-refresh/` (`spec.md`, `plan.md`, `checklists/requirements.md`)

**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Tests**: Requested by the plan â€” Pixi-mocked Vitest tests in `tests/unit/ui/VillageView.test.tsx` (CI only; never run `npm run test` locally). Local gates: `npm run typecheck`, `npm run lint`, `npm run build`. npm only, no pnpm.

**Organization**: Tasks are grouped by user story. The fix is one shared change â€” `draw` reading `villageView(store.getState(), content)` at draw time in `src/ui/components/VillageView.tsx` â€” that delivers US1 and US2 together; US2 adds tests against that same change, and US3 is a regression guard. No engine, store, content, or save edits anywhere.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/`, `tests/` at repository root

---

## Phase 1: Setup

**Purpose**: Pre-implementation gate required by Constitution Principle XII.

- [x] T001 Invoke `/frontend-design` and confirm no visual, layout, colour, or typography change is intended for `src/ui/components/VillageView.tsx` before any edit

---

## Phase 2: Foundational

**Purpose**: The single shared fix every user story depends on. Must complete before US1/US2 test work.

- [x] T002 In `draw` in `src/ui/components/VillageView.tsx`, compute `const current = villageView(store.getState(), content);` at the top of `draw` and use `current.houses`, `current.litHouses`, `current.stokers`, `current.miners`, `current.researchers`, and `current.idle` in the house loop (`:81-88`) and villager rebuild (`:89-102`) instead of the captured first-render `village`
- [x] T003 Preserve in `src/ui/components/VillageView.tsx`: the render-time `const village = villageView(state, content)` (`:26`) for the signature (`:134`) and `ariaLabel` (`:27`); the mount-only `useEffect` with `[]` dependency array and `drawRef.current = draw; draw();` (`:104-105`); the ticker (`:106-123`); the pointer handler reading `store.getState()` (`:61-62`); the signature effect with `seenRef` (`:136-141`); the cleanup; and `draw`'s child-build order (ticker indexes villagers by `stage.children.length - villagers.length + index`, `:112`)

**Checkpoint**: `draw` reads current state at draw time; nothing else in the component changed.

---

## Phase 3: User Story 1 - A bought house appears immediately (Priority: P1) ðŸŽ¯ MVP

**Goal**: Buying a house from the Village panel shows the house in the village view right away, without a page refresh or remount, including purchases made while the Pixi canvas is still loading.

**Independent Test**: Mount the view with a Pixi mock at 0 houses, dispatch `buyHouse` through the store, and assert one house-sized `rect(60, 44)` appears in the fake scene and the accessible label reports 1 house â€” without remounting. Then buy a second house and assert two house rects and a label reporting 2 houses.

### Tests for User Story 1

- [x] T004 [US1] Create `tests/unit/ui/VillageView.test.tsx` with `vi.mock("pixi.js")` providing a minimal fake `Application`/`Graphics` (chainable `rect`/`circle`/`fill`/`stroke`, `stage` with `addChild`/`removeChild`, `ticker.add`, `destroy`, `canvas` element), identify houses by their distinctive `rect(60, 44)` call, and assert that dispatching `buyHouse` after mounting at 0 houses adds one house rect and updates the accessible label to 1 house without remounting
- [x] T005 [US1] In `tests/unit/ui/VillageView.test.tsx`, buy a second house in succession and assert two house rects and an accessible label reporting 2 houses; dispatch a `buyHouse` before the mocked `init` resolves and assert the first rendered scene already includes the bought house

**Checkpoint**: US1 is complete â€” houses appear immediately, including purchases during initial load.

---

## Phase 4: User Story 2 - The whole scene stays current, not just houses (Priority: P1)

**Goal**: Job assignments, population, and lit-house rendering update without a refresh, because `draw` reads the same fresh `current` value for villagers and lit windows.

**Independent Test**: With the view mounted, dispatch an `assign` for a stoker and assert one more villager `Graphics` appears at the stoker anchor; change spare power so a house lights and assert its window lights â€” neither case remounting the view.

### Tests for User Story 2

- [x] T006 [P] [US2] In `tests/unit/ui/VillageView.test.tsx`, dispatch an `assign` for a stoker and assert one more villager `Graphics` appears at the stoker anchor without remounting; change spare power so a built but unlit house lights and assert its window renders lit
- [x] T007 [P] [US2] In `tests/unit/ui/VillageView.test.tsx`, assign a villager by dispatching the same action the canvas pointer handler issues and assert the view updates to show the villager at that building without a refresh

**Checkpoint**: US1 and US2 both work â€” the whole scene reflects current state.

---

## Phase 5: User Story 3 - No regression in what already works (Priority: P2)

**Goal**: Purchase rules, pricing, population, signature-guard behaviour, and the Pixi-failure fallback behave exactly as before.

**Independent Test**: Existing suites pass unchanged, and a store change that does not alter the signature triggers no extra scene rebuild.

### Tests for User Story 3

- [x] T008 [P] [US3] In `tests/unit/ui/VillageView.test.tsx`, assert that a store change that does not alter houses, lit houses, job counts, idle, or population (e.g. a swing) triggers no extra `draw` rebuild â€” fake stage child count and draw-call count unchanged
- [x] T009 [P] [US3] Verify existing suites pass unchanged: `tests/unit/mining/village.test.ts` and `tests/unit/ui/VillagePanel.test.tsx` (buyHouse price, cap, insufficient funds; fallback view reporting current counts)

**Checkpoint**: All user stories are independently functional with no regression.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Local gates, live browser verification, and workflow close-out.

- [x] T010 Run local gates with npm only: `npm run typecheck`, `npm run lint`, `npm run build` â€” do not run `npm run test` locally (CI only)
- [x] T011 Live browser check with `npm run dev`: fresh load, buy a house from the Village panel and confirm it appears in the centre view immediately with no refresh; assign a villager via the panel and via a canvas building click and confirm the villager appears at the building; confirm panel and view counts agree; then refresh the page and confirm the count after refresh equals the count before (no double-counting, no loss); confirm the fallback view reports current counts when Pixi fails to load
- [x] T012 Run `/ponytail-debt` (expected no-op â€” no `ponytail:` comments introduced), update the Feature Ledger in `.specify/memory/roadmap.md`, and commit + push the branch per workflow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies â€” can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion (T001) â€” BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational (T002, T003)
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 â†’ P1 â†’ P2)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) â€” no dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) â€” tests the same shared fix as US1 but is independently testable; may be worked in parallel with US1 once T002/T003 are done
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) â€” regression guard over the shared fix; independent of US1/US2 test work

### Within Each User Story

- Tests (if included) are written against the shared fix in Phase 2; T002/T003 must land first because the tests assert the new draw-time behaviour
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T006 and T007 (US2 tests) can run in parallel with each other, and with T008/T009 (US3), once T002/T003 are done â€” all touch only `tests/unit/ui/VillageView.test.tsx` except T009, which only reads existing suites
- T008 and T009 can run in parallel
- T004/T005 are sequential within US1 (the second-house and during-load cases extend the first test's setup)

---

## Parallel Example: User Story 2

```bash
# Launch both US2 test tasks together once T002/T003 are done:
Task: "In tests/unit/ui/VillageView.test.tsx, dispatch an assign for a stoker and assert one more villager Graphics appears at the stoker anchor; change spare power so a built but unlit house lights and assert its window renders lit"
Task: "In tests/unit/ui/VillageView.test.tsx, assign a villager by dispatching the same action the canvas pointer handler issues and assert the view updates to show the villager at that building without a refresh"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001 â€” `/frontend-design` gate)
2. Complete Phase 2: Foundational (T002, T003)
3. Complete Phase 3: User Story 1 (T004, T005)
4. **STOP and VALIDATE**: Test User Story 1 independently (Pixi-mock test + browser check T011)
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational â†’ Foundation ready
2. Add User Story 1 â†’ Test independently â†’ Deploy/Demo (MVP!)
3. Add User Story 2 â†’ Test independently â†’ Deploy/Demo
4. Add User Story 3 â†’ Test independently â†’ Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence

