---

description: "Task list for feature 031 follow-up (HOT-16): remove the passive Bars display from the Furnace view; stretch the Market screen to full width (CSS-only)"
---

# Tasks: 031 follow-up — bars display scope + Market full width

**Input**: Design documents from `specs/031-followup-market-bars/` (spec.md, plan.md — "Key implementation decisions" 1–5 are BINDING, research.md R1–R5, data-model.md — no data changes, contracts/ui-contract.md, quickstart.md)

**Tests**: Required by plan decision 3 — `tests/unit/ui/FurnaceScreen.test.tsx` currently asserts the passive display this feature removes; the update task is below. **CI-only** (owner policy — never run vitest locally; local gates are `npm run typecheck` + `npm run lint`; GitHub Actions runs `npm test` on the PR push).

**Organization**: Both stories are P1 and independent (Constitution VI — each ships alone). A single Sonnet-tier implementer (Principle IX) runs them in priority order; one worker owns the whole diff and its PR. Deletion-dominant change: 2 files edited, 1 test file updated, 2 Market components deliberately untouched.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US2 map to spec.md user stories
- Exact file paths in every description
- **UI gate**: tasks marked `⚠ XII` require the `/frontend-design` skill to have run first (Constitution XII)

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [X] T001 Confirm branch `031-followup-market-bars` is checked out (stacked on `031-furnace-market-bars` head `1abb899` per the owner stacking rule — PR #43 verified OPEN at plan time 2026-12-18; if #43 has MERGED before implement, rebase onto main first), at `a610623` (plan commit) or later, after `git fetch --all --prune`; working tree clean; then `npm install` once if `node_modules` is absent (npm — NEVER pnpm; if a worker install stalls on pnpm, use `npm install` and continue, do not restart the worker).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution XII gate — no ⚠ XII task may start before it.

**⚠️ CRITICAL**: Constitution XII — `/frontend-design` MUST run BEFORE any implementation task (T004–T006 touch the UI surfaces).

**⚠️ CRITICAL**: The ponytail skill (full) MUST be engaged for EVERY code task (Principle X) — no implementation task starts unless it is active.

- [X] T002 Run the `/frontend-design` skill gate for the two UI surfaces: (1) the Furnace passive-Bars section removal (FR-001 — the section simply disappears; the Queue/Recipes treatment stays exactly as it is), (2) the Market full-width policy (FR-004 — content fills the screen area with only the standard screen padding at the edges). Binding design input: plan decisions 1–2 and contracts/ui-contract.md (behavior is fixed; layout/color/typography are the gate's output). This feature introduces no new components, states, or screens.

**Checkpoint**: Gate cleared — the ⚠ XII tasks are unblocked. Implementation routes to a Sonnet-tier worker in its workspace (Principle IX); the worker owns the whole diff and its PR.

---

## Phase 3: User Story 1 — Bars shown only where the player expects (Priority: P1) 🎯 MVP

**Goal**: The Furnace view shows NO passive bars-balance section (FR-001); the Inventory held-bars strip is untouched (FR-002); the Market Bars tab remains the place to view and sell bars (FR-003). The duplicate display is gone without touching market selling or inventory contents.

**Independent Test**: Open the Furnace view with and without bars held — no "Bars" section anywhere (no `.furn-bars-row`, no "Bars" eyebrow, no "No bars held" text); Inventory strip and Market Bars tab render exactly as before. (Quickstart checks 1–2; CI via T003.)

### Tests for User Story 1

> **NOTE: CI-only per owner policy — the update lands in the SAME commit as the implementation (intermediate commits must not be red in CI); fail-first is not locally observable.**

- [X] T003 [P] [US1] Update `tests/unit/ui/FurnaceScreen.test.tsx` per plan decision 3: (a) test 1 "the nav entry renders the furnace screen…" (lines 61–67) — drop the `getByText(/No bars held/)` expectation, keep the ARIA + "Nothing smelting" expectations; (b) test 4 (lines 108–121) — flip the premise: grant bars via the existing `adminGrant` idiom, then assert NO passive display (no `.furn-bars-row` element, no "Bars" eyebrow text) and KEEP the "no Sell all bars footer" assertion; (c) update the file-header comment (lines 6–7) — the 031 FR-008 note "the passive held-bars display remains" is superseded: the passive display is REMOVED by the 031 follow-up (FR-001). No other test references `furn-bars-row` (research R2 — grep across `tests/` is clean). CI-only. Depends on T001; lands with T004.

### Implementation for User Story 1

- [X] T004 ⚠ XII [US1] Delete the passive Bars display from `src/ui/screens/FurnaceScreen.tsx` per plan decision 1 + contracts/ui-contract.md: delete the Bars panel JSX (lines 204–219), the dead `heldRows` computation (lines 52–56), and the dead `bars` local (line 46). KEEP the `ZERO` import (still used at line 162) and `content.bars` (lines 103, 161 — recipe rows). Update the FR-008 comment at lines 52–53 (it currently says "heldRows still feeds the passive Bars display"). Nothing else on this screen changes: header (tier + Upgrade), Queue section (incl. its `.furn-empty` empty state), Recipes section. Requires T002 (⚠ XII gate). Depends on T001.
- [X] T005 ⚠ XII [P] [US1] Delete the dead CSS from `src/ui/styles.css`: `.furn-bars-row` (2699), `.furn-bars-row__name` (2711), `.furn-bars-row__bal` (2717), `.furn-bars-row__value` (2725) — the ~2699–2731 block, single-consumer verified (research R1). KEEP `.furn-empty` (2593 — Queue empty state) and `.furn-section__head`/`__eyebrow` (2580 — Queue/Recipes here + `ResearchScreen.tsx` lines 41–42, 71–72). Parallel with T004 (different files); sequential with T006 (same file). Requires T002. Depends on T001.

**Checkpoint**: US1 holds — the Furnace view shows no bars section with or without bars; Inventory strip and Market Bars tab unchanged (SC-001 via quickstart checks 1–2 + CI T003).

---

## Phase 4: User Story 2 — Market stretches to the full screen width (Priority: P1)

**Goal**: The Market content (tab strip, column header, rows) fills the full available width of the screen area on both tabs (FR-004), CSS-only — no market behavior change (FR-005), no other screen affected (FR-006).

**Independent Test**: Open the Market on the Ores tab and the Bars tab — tab strip, column header, and rows span the full screen-area width; left/right edge space equals the standard screen padding (≈20px), no wide empty bands; selling one bar type and Sell everything work with the same number of clicks. Other screens (Mine, Inventory, Furnace, Equipment, Shop, Research) look unchanged. (Quickstart checks 3–5.)

### Implementation for User Story 2

- [X] T006 ⚠ XII [US2] Market full-width — CSS-only in `src/ui/styles.css` per plan decision 2: drop `max-width: 760px;` (2290, 2321, 2466) and `margin: 0 auto;` (2291, 2322, 2467) from `.mkt-head`, `.mkt-row`, `.mkt-tabs` — each keeps its `width: 100%`. Do NOT widen the cap (SC-002 wants the standard screen padding at the edges — any cap leaves bands) and do NOT touch `--mkt-cols` (the `fr` weights stretch automatically; the fixed 152px sell column stays). Update the stale 760px-rationale comments: `.mkt-rows` (2268–2272), `.mkt-head` (2281–2284), `.mkt-row` (2314–2318) — one-line update each so the CSS does not contradict itself. NO component edits: `MarketScreen.tsx` and `MarketPanel.tsx` untouched; the shared `mkt-row__sell` class (Furnace Upgrade + Research buttons) has no width rules and is NOT edited (FR-005/FR-006 scope guard). Requires T002. Same file as T005 (sequential). Depends on T001, T005.

**Checkpoint**: Both stories functional — bars visible in exactly two places (Inventory strip + Market Bars tab); Market spans the full screen area; selling unchanged (SC-001/SC-002/SC-003 via quickstart checks 1–4).

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Scope audit, debt sweep, ship flow.

- [X] T007 Verify the scope gates: `git diff --stat` shows changes ONLY in the plan's file set (`src/ui/screens/FurnaceScreen.tsx`, `src/ui/styles.css`, `tests/unit/ui/FurnaceScreen.test.tsx`) — no Market component edits, no engine/content/state changes, no save migration, no new dependencies (plan: ponytail rung 4); scope guard (FR-006) — no other screen's layout changes; `npm run typecheck` and `npm run lint` green locally — NO local test runs (owner policy; CI runs them). Depends on T003–T006.
- [X] T008 Run `/ponytail-debt` over all files changed by this feature; expected trivially clean — this feature introduces no `ponytail:` comments (Principle X). Depends on T007.
- [X] T009 Commit on `031-followup-market-bars` (message style `tasks(031-followup)`/`feat(031-followup)`; scope `git add` to the changed files + `specs/031-followup-market-bars/` — NEVER `git add -A`: `.specify/extensions/.cache/` is not gitignored; known PS 5.1 gotcha — the mandatory after-implement hook `speckit.git.commit-push` wrapper trips on git stderr (LF/CRLF warnings) and exits 1 even when the step succeeded: verify repo state by hand with `git log` / `git show --stat`; if a crashed wrapper left a stale `.git/index.lock`, confirm no git.exe is running, then remove it). Then the implement step creates the PR (**pre-approved in this Linear flow**; stacked base = `031-furnace-market-bars` while PR #43 is open; merge ONLY on explicit owner request) and owns it until ready to merge: watch GitHub Actions (`npm test` must be green — no NEW failures), fix what fails or is asked, comment the PR link on Linear HOT-16 (PR created = in review per the owner Linear rule — there is no review status in Linear), then hand off one-way to the coordinator chat (item 36 is coordinator-owned — comment progress there, never change its status). Never two tasks at once. Depends on T007, T008.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend-design gate) — after T001; **blocks every ⚠ XII task** (T004–T006).
- **US1 (Phase 3)**: T003 ∥ T004 authored/landed together; T005 ∥ T004 (different files); T003 lands with T004 in the same commit.
- **US2 (Phase 4)**: T006 after T005 (same file — `src/ui/styles.css`) and T002.
- **Polish (Phase 5)**: T007 after T003–T006; T008 after T007; T009 last.

### User Story Dependencies

- **US1** and **US2** are independent P1 slices (Constitution VI) — neither needs the other's code; they share only `src/ui/styles.css` (T005 deletes dead rules there, T006 edits three width rules there → sequential, not parallel). Each is independently testable per its checkpoint.

### Within Each User Story

- CI-only policy: the test update (T003) and the implementation (T004) land in the SAME commit; fail-first is not locally observable.
- Deletion before audit; implementation before polish gates.

### Parallel Opportunities

- T003 ∥ T004 ∥ T005 (different files — but one worker runs them in one diff anyway).
- A single worker implements strictly in dependency order; the [P] pairs only matter if the work is split.

---

## Implementation Strategy

### MVP First (US1 + US2 — the whole feature is P1)

1. T001 setup; T002 `/frontend-design` gate.
2. T003 + T004 + T005 (Furnace removal) → quickstart checks 1–2.
3. T006 (Market width) → quickstart checks 3–4.
4. **STOP and VALIDATE**: T007 scope audit + typecheck/lint; quickstart check 5 (scope guard).
5. T008 debt sweep → T009 commit + PR + CI + Linear HOT-16.

### Notes

- **Owner decisions are baked in** (spec.md assumptions, item 37): delete the Furnace passive Bars section; keep the Inventory held-bars strip and the Market Bars selling tab. "Bars only in the Inventory tab" refers to passive displays, NOT the selling UI. Do NOT re-litigate.
- **Constraints**: stacked branch (`031-followup-market-bars` from `031-furnace-market-bars` head `1abb899`; PR #43 open — untouched; rebase onto main at implement time IF #43 merged first); npm, never pnpm; tests CI-only (local gates typecheck + lint); ponytail skill full for ALL code tasks (Principle X) with `/ponytail-debt` after implementation (T008); `/frontend-design` before any implementation task (Principle XII); no new dependencies (ponytail rung 4); implementation routes to a Sonnet-tier worker in its workspace (Principle IX) — one worker owns the whole diff and its PR.
- **No data change** (data-model.md): `state.mine.bars` is read as-is; no migration, no engine, no content edits.
- **Dev server**: the owner runs it detached at http://localhost:5173/ — never start/stop a second one, never touch the owner's terminals.
- **UI validation policy**: programmatic checks FIRST (Playwright MCP, DOM/state only); screenshots only as a last resort via a fresh-context subagent — at most two (before/after), text verdict only; more → ask the owner.
- **Linear flow**: HOT-16 is this feature's issue; PR created = in review — comment the PR link on HOT-16; merge ONLY on explicit owner request.
- Check off each task in this file as it completes; docs commit style `docs(031-followup)`.