---
description: "Task list for 034 — pickaxe card duplicate materials row"
---

# Tasks: 034 — Pickaxe Card Duplicate Materials Row

**Input**: Design documents from `specs/034-pickaxe-card-mats-dedup/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Requested by the spec (SC-001 demands one runnable check) — one new
test file, written red-first per TDD. Vitest runs in **CI only** per owner
policy (GitHub Actions); never run Vitest locally.

**Organization**: Tasks grouped by user story (US1 = the fix, P1/MVP; US2 =
no-change protection, P2). Presentation-only change — no setup, no data,
no engine, no save-schema work (data-model.md: "No data model changes").

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 — which user story the task belongs to
- Exact file paths in every description

## Path Conventions

- Single web project at repository root: `src/ui/`, `tests/unit/ui/`
- This feature touches exactly: `src/ui/screens/EquipmentScreen.tsx`
  (modify), `src/ui/styles.css` (modify), `tests/unit/ui/EquipmentScreen.test.tsx` (new)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Owner freshness rule before any implement-phase git work.

- [x] T001 `git fetch --all --prune`; confirm branch `034-pickaxe-card-mats-dedup` stands on latest `origin/main` (0 behind) and its pushed tip — stale branches not allowed (owner rule; plan decision 7). Note: the untracked `specs/032-environmental-hazards/` belongs to a paused chat — NEVER `git add -A`; stage only 034 paths.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gates that MUST clear before ANY UI code is written.

- [x] T002 Invoke the `/frontend-design` skill gate (Principle XII, quality gate 7) with scope constrained by owner clarification 2: "remove the duplicate row, change nothing else" — no redesign, no layout/color/typography changes. Record its binding decision; every code task below runs under it. Ponytail skill (Principle X, full intensity) is active for every code task.

**⚠️ CRITICAL**: No user-story work can begin until T001–T002 are complete.

---

## Phase 3: User Story 1 — Requirements shown exactly once on the next-tier card (Priority: P1) 🎯 MVP

**Goal**: The Equipment screen's next-tier card renders its crafting
requirements exactly once (the full Materials stat row), in every
affordability state; the below-Craft duplicate row and its dead CSS are
deleted. FR-001, FR-002, FR-003, FR-006.

**Independent Test**: Render the Equipment screen through the singleton
store with the rusty pickaxe equipped (fresh save → iron next tier, recipe
chalcopyrite 30 / coal 15): exactly one `.mat-row` in `.eq-upgrade-preview`,
zero materials rows below the Craft button — verified by the new test in CI.

### Tests for User Story 1 (red-first — write BEFORE implementation)

- [x] T003 [US1] Create `tests/unit/ui/EquipmentScreen.test.tsx` encoding `contracts/ui-contract.md` §1 (SC-001/SC-002) with three cases per US1 acceptance scenarios: (sc.1 all short) fresh save, rusty equipped → exactly one `.mat-row` inside `.eq-upgrade-preview`, 2 × `.mat-row__item--short`, Craft button present and `disabled`, zero `.eq-craft-missing` nodes; (sc.2 partially short) `adminGrant` chalcopyrite ≥ 30 only → one row with 1 `--ok` + 1 `--short`, both entries listed; (sc.3 covered) grant coal ≥ 15 too → one row, 0 short, Craft enabled. Use the established idiom from `tests/unit/ui/FurnaceScreen.test.tsx`: fake timers + `localStorage.clear()` + `store.dispatch({ type: "reset" })` + App render + nav click + `act()`-wrapped `adminGrant` dispatches. The test MUST fail against the current duplicated markup (below-button row renders extra chips) — CI-only per owner policy, so failure is verified on GitHub Actions, not locally.

### Implementation for User Story 1

- [x] T004 [US1] Delete the below-Craft duplicate block in `src/ui/screens/EquipmentScreen.tsx` (~lines 116–123: `{!canCraft && <MaterialsRow … shortOnly className="eq-craft-missing" />}`) and collapse the now single-child `<>…</>` fragment to the bare Craft `<button>` (lines 108–115). Touch nothing else: Materials stat row (~99–102), `canCraft`/`coversCost` (line 28), `disabled={!canCraft}` (line 112), Owned/Max-tier branches stay byte-identical (FR-003, plan decisions 1 & 4).
- [x] T005 [P] [US1] Delete the dead `.eq-craft-missing` rule (~lines 3061–3063) from `src/ui/styles.css` (FR-006, plan decision 3); repo-wide grep confirms `eq-craft-missing` then has zero references. `.mat-row*`, `.mine-tools__missing`, `.ops-mats` stay (live consumers, ui-contract.md §4).

**Checkpoint**: US1 fully functional — requirements render once in all three
affordability states; verified by T003 in CI.

---

## Phase 4: User Story 2 — "Shows what is missing" stays true elsewhere (Priority: P2)

**Goal**: No code change. Verify the Shop tool list and Ops column are
byte-identical after the fix — the 028 below-Craft missing-materials row
survives where it is the only materials display. FR-004, SC-003.

**Independent Test**: `git diff --stat` shows only `EquipmentScreen.tsx`,
`styles.css`, and the new test file changed; `tests/unit/ui/ToolPanel.test.tsx`
and `tests/smoke/app.test.tsx` are unedited and green in CI.

- [x] T006 [P] [US2] Verification-only task (no edits): confirm `src/ui/components/ToolPanel.tsx`, `src/ui/components/OpsColumn.tsx`, `src/ui/components/ToolBits.tsx` (`shortOnly` prop kept — ToolPanel still uses it), `src/ui/components/toolChecks.ts`, and all of `src/engine/`, `src/content/`, `src/state/` are untouched by the diff; confirm `ToolPanel.test.tsx` (its "missing materials" assertions, lines 74–92) and `tests/smoke/app.test.tsx` have no edits. Any drift = over-correction; revert it.

---

## Phase 5: Polish & Quality Gates (implement-phase completion)

**Purpose**: Constitution quality gates 2, 4, 5, 6 + SC-004 + git hygiene.
Depends on all story tasks complete.

- [x] T007 [P] Run `/ponytail-debt` over all changed code (quality gate 6): resolve/remove every `ponytail:` comment introduced by T003–T005 (expected: none — the change is deletion-dominant); each task's one-runnable-check requirement (quality gate 5) is satisfied by T003.
- [x] T008 [P] Local gates: `npm run typecheck` and `npm run lint` green (quality gate 2, local half). Do NOT run Vitest locally (owner policy — CI only).
- [ ] T009 Confirm on GitHub Actions that `npm run test` is green in CI, including the NEW `tests/unit/ui/EquipmentScreen.test.tsx` and the UNCHANGED `ToolPanel.test.tsx` / `tests/smoke/app.test.tsx` (quality gate 2 test half + SC-003/SC-004 evidence; quickstart.md automated-validation table). **PENDING (not run here): GitHub Actions CI triggers only on `pull_request` or push to `main`; no PR is created in this task (owner rule — the coordinator asks after the report), so this gate is satisfied when the coordinator opens the PR. The branch is pushed and ready; typecheck + lint are green locally.**
- [x] T010 Update the Feature Ledger `.specify/memory/roadmap.md` with the 034 entry (quality gate 4): one-line current-state entry + decision-log line (duplicate row removed, full stat row kept, ToolPanel/OpsColumn untouched). No claude-mem/memory capture anywhere (Principle VIII RETIRED, constitution v3.0.0).
- [x] T011 Commit `specs/034-pickaxe-card-mats-dedup/tasks.md` + all implement-phase changes via `speckit.git.commit-push` after T007–T010 pass; stage only 034 paths (never `git add -A`). PR only after asking the owner (owner rule).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, run first.
- **Foundational (Phase 2)**: T002 — BLOCKS all code tasks (T003–T006).
- **US1 (Phase 3)**: T003 (test) → T004 (JSX) ; T005 (CSS) is independent of T003/T004 ordering but part of the same deletion.
- **US2 (Phase 4)**: T006 — after T004/T005 (verifies the diff they produce).
- **Polish (Phase 5)**: T007–T010 after T006; T011 last.

### User Story Dependencies

- **US1 (P1)**: The MVP fix — ships alone.
- **US2 (P2)**: No implementation; a diff-scope verification of US1's blast radius.

### Within User Story 1

- T003 MUST be written before T004 and fail against the duplicated markup (red-first).
- T005 may run in parallel with T004 (different files) but completes the same deletion.

### Parallel Opportunities

- T004 ∥ T005 (different files: `EquipmentScreen.tsx` vs `styles.css`).
- T007 ∥ T008 (debt review vs typecheck/lint).
- T009, T010, T011 are sequential (CI check → ledger → commit).

---

## Parallel Example: User Story 1

```bash
# After the red test (T003) exists:
Task: "Delete below-Craft duplicate block in src/ui/screens/EquipmentScreen.tsx"   # T004
Task: "Delete .eq-craft-missing rule in src/ui/styles.css"                          # T005 (parallel)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 (freshness) → T002 (`/frontend-design` gate).
2. T003 red test → T004 + T005 deletion.
3. **STOP and VALIDATE**: card renders requirements exactly once in all three states (CI).
4. T006 scope check → T007–T011 gates, ledger, commit/push.

### Incremental Delivery

This is a single bounded deletion: US1 delivers the whole fix; US2 only
proves nothing else moved. No partial shippable intermediate exists beyond
the deletion itself.

---

## Notes

- [P] tasks = different files, no dependencies.
- Tests are CI-only (owner policy); local gates are typecheck + lint.
- Ponytail skill active for every code task (quality gate 5); the ladder
  stops at "delete ~8 JSX lines + a 3-line CSS rule + one small test file".
- No memory/claude-mem requirements anywhere (Principle VIII RETIRED).
- Commit after each logical group; PR only after asking the owner.