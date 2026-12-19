---
description: "Task list for 035 — Market BARS tab bar icons"
---

# Tasks: 035 — Market BARS Tab: Bar Icons

**Input**: Design documents from `specs/035-market-bars-icons/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Requested by the spec (SC-001/SC-003 need one runnable check; the BARS
tab has no test coverage today) — one new test file, written red-first per
TDD. Vitest runs in **CI only** per owner policy (GitHub Actions); never run
Vitest locally.

**Organization**: The spec has a single user story (US1, P1 = the whole
feature). Display-only change — no setup, no data, no engine, no save-schema,
no CSS work (data-model.md: "No data model change"). Total diff: 1 import +
1 JSX line in `MarketScreen.tsx` + one ~30-line test file.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 — the only user story
- Exact file paths in every description

## Path Conventions

- Single web project at repository root: `src/ui/`, `tests/unit/ui/`
- This feature touches exactly: `src/ui/screens/MarketScreen.tsx` (modify),
  `tests/unit/ui/MarketScreen.test.tsx` (new). Nothing else.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Owner freshness rule before any implement-phase git work.

- [ ] T001 `git fetch --all --prune`; confirm branch `035-market-bars-icons` stands on latest `origin/main` and its pushed tip — stale branches not allowed (owner rule; plan decision 7). Note: untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` predate this feature — NEVER `git add -A`; stage only feature paths.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gates that MUST clear before ANY UI code is written.

- [ ] T002 Invoke the `/frontend-design` skill gate (Principle XII, quality gate 7) with scope constrained by the plan: "match the Ores/Furnace treatment exactly — confirm size (40px), gap, alignment, drop shadow; change nothing else" — no redesign, no layout/color/typography changes. Record its binding decision; every code task below runs under it. Ponytail skill (Principle X, full intensity) is active for every code task.

**⚠️ CRITICAL**: No user-story work can begin until T001–T002 are complete.

---

## Phase 3: User Story 1 — Every BARS row shows its bar icon (Priority: P1) 🎯 MVP

**Goal**: Each bar row in Market → BARS carries its 3D ingot icon left of the
name — same `mkt-row__who` slot, same 40px size, same drop-shadow treatment
as the Ores-tab ore icons and the Furnace ingot rows. Everything else on the
row is byte-identical. FR-001, FR-002, FR-003, FR-004, FR-005, FR-006.

**Independent Test**: Render App → Market → Bars tab through the singleton
store: one `.ingot-icon` per `.mkt-screen--bars .mkt-row` (count ===
`content.bars.length`, currently 9), every Sell button disabled at zero held
— verified by the new test in CI.

### Tests for User Story 1 (red-first — write BEFORE implementation)

- [ ] T003 [US1] Create `tests/unit/ui/MarketScreen.test.tsx` encoding `contracts/ui-contract.md` (SC-001/SC-003 mechanical floor): render `<App/>` with the established idiom (fake timers + `localStorage.clear()` + `store.dispatch({ type: "reset" })` + render + nav click, per `tests/smoke/app.test.tsx`), click the Market sidebar nav then the "Bars" `.mkt-tab`, then assert: `container.querySelectorAll(".mkt-screen--bars .mkt-row").length === content.bars.length` (9), each `.mkt-row__who` contains exactly one `.ingot-icon`, and every Sell button (`mkt-row__sell--no`) is `disabled` at zero held. The test MUST fail against the current markup (no icon child exists yet) — CI-only per owner policy, so failure is verified on GitHub Actions, not locally. ~30 lines.

### Implementation for User Story 1

- [ ] T004 [US1] In `src/ui/screens/MarketScreen.tsx`: add `import { IngotIcon } from "../components/IngotIcon";` and insert `<IngotIcon barId={bar.id} size={40} />` as the first child of the Bars row's `.mkt-row__who` div (~line 84, before the name/held `<div>`), mirroring `MarketPanel.tsx:104-109` exactly. Touch nothing else in the file: the existing `ponytail:` comment (~13–15), tab state, row grid, columns, sell handlers and dispatches stay byte-identical (FR-004, plan decisions 1–4). No CSS change — `.mkt-row__who` (flex, `gap:11px`) and `.ingot-icon` (drop-shadow, `flex-shrink:0`) already give the identical treatment; no new code for the FR-003 fallback (IngotIcon renders `null` for unknown ids) or FR-006 (icon is already `aria-hidden`).

**Checkpoint**: US1 fully functional — all 9 rows carry their ingot icon;
verified by T003 in CI + the quickstart.md visual validation.

---

## Phase 4: Polish & Quality Gates (implement-phase completion)

**Purpose**: Constitution quality gates 2, 4, 5, 6 + SC-004 + git hygiene.
Depends on all story tasks complete.

- [ ] T005 [P] Run `/ponytail-debt` over the changed code (quality gate 6): resolve/remove every `ponytail:` comment INTRODUCED by T003–T004 (expected: none — the change is 1 import + 1 JSX line; the pre-existing `noopSettle` comment in MarketScreen.tsx is not ours and stays).
- [ ] T006 [P] Local gates: `npm run typecheck` and `npm run lint` green (quality gate 2, local half). Do NOT run Vitest locally (owner policy — CI only).
- [ ] T007 Confirm on GitHub Actions that `npm run test` is green in CI, including the NEW `tests/unit/ui/MarketScreen.test.tsx` and the UNCHANGED `tests/smoke/app.test.tsx` (combat-regex gate) / `tests/unit/ui/MarketPanel.test.tsx` (quality gate 2 test half + SC-003/SC-004 evidence). **PENDING (not run here): CI triggers only on `pull_request` or push to `main`; no PR is created in this task (owner rule — the coordinator asks after the report), so this gate is satisfied when the coordinator opens the PR.**
- [ ] T008 Update the Feature Ledger `.specify/memory/roadmap.md` with the 035 entry (quality gate 4): one-line current-state entry + decision-log line (BARS rows carry 40px ingot icons via reused IngotIcon; zero CSS/engine/content/save diff). No claude-mem/memory capture anywhere (Principle VIII RETIRED).
- [ ] T009 Commit `specs/035-market-bars-icons/tasks.md` + all implement-phase changes via `speckit.git.commit-push`; stage only feature paths (never `git add -A` — the untracked `pnpm-*.yaml` files stay out); verify with `git show --stat` (diff footprint = MarketScreen.tsx + the new test file only) and `git log origin/035-market-bars-icons` — the wrapper can exit 1 on git stderr even when the push succeeded. PR only after asking the owner.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, run first.
- **Foundational (Phase 2)**: T002 — BLOCKS all code tasks (T003–T004).
- **US1 (Phase 3)**: T003 (red test) → T004 (the one JSX line).
- **Polish (Phase 4)**: T005 ∥ T006 after T004; T007, T008, T009 sequential.

### Within User Story 1

- T003 MUST be written before T004 and fail against the current icon-less markup (red-first).

### Parallel Opportunities

- T005 ∥ T006 (debt review vs typecheck/lint).
- That's it — the whole change is sequential by nature (1 file, 1 line).

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 (freshness) → T002 (`/frontend-design` gate).
2. T003 red test → T004 one import + one JSX line.
3. **STOP and VALIDATE**: all 9 BARS rows carry their icon, identical
   treatment to Ores/Furnace (quickstart.md visual check + CI).
4. T005–T009 gates, ledger, commit/push.

### Incremental Delivery

US1 is the entire feature — one bounded addition ships on its own; there is
no partial shippable intermediate.

---

## Notes

- [P] tasks = different files, no dependencies.
- Tests are CI-only (owner policy); local gates are typecheck + lint.
- Ponytail skill active for every code task; the ladder stops at rung 4 —
  `IngotIcon` already exists with the fallback seam and shadow treatment.
- No memory/claude-mem requirements anywhere (Principle VIII RETIRED).
- Commit after each logical group; PR only after asking the owner.