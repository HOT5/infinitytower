---

description: "Task list for feature 154 — export/import save format mismatch"
---

# Tasks: Export/Import Save Format Mismatch

**Input**: Design documents from `specs/154-export-import-format/` (spec.md @ 31cfdf6; plan.md, research.md, quickstart.md @ 75a8dfe)

**Prerequisites**: plan.md, spec.md, research.md, quickstart.md. No data-model.md / contracts/ (intentionally omitted — plan R5: no entity or schema change).

**Tests**: Included — the spec mandates a programmatic round-trip check (independent test, US1). Suite runs in **CI only** per owner rule; locally, only typecheck/lint/build gate this feature.

**Organization**: Strictly serial, per the coordinator's recorded decision (do not re-litigate): T001 gate → T002 fix → T003 test → T004 gates + runtime check → T005 ledger + commit. The production diff is exactly one line; the only new file is one test.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies) — none here; the task list is serial by recorded decision
- **[Story]**: US1 = round-trip a save (P1), US2 = invalid files still rejected (P2)
- Exact file paths included

## Path Conventions

- Single Vite web app at repository root: `src/`, `tests/`

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: Constitutional gate confirmation before any UI-surface edit (Constitution XII).

- [X] T001 Invoke `/frontend-design` gate for the one-line UI change: confirm scope is structural-only — same button, label, popover flow, file input; only the downloaded file's encoding changes (research.md R6, plan Constitution Check row XII). If implementation would touch layout or copy, the gate must expand before T002 proceeds. Owner rules apply to the gate output: no code comments, no new UI (FR-006).

**Checkpoint**: Gate cleared (expected: scoped-out confirmation per R6) — implementation may begin.

---

## Phase 2: User Story 1 — Round-trip a save through export and import (Priority: P1) 🎯 MVP

**Goal**: A file exported by the game is directly consumable by the game's import file input; restored state is identical to pre-export state.

**Independent Test**: Headless DOM-only — trigger export, capture the download programmatically, feed it through the `#import-save` input, assert identical gameplay fields and zero console errors/warnings (spec US1 independent test).

- [X] T002 [US1] Apply the pinned one-line export fix in `src/ui/screens/SteamMvpScreen.tsx` line 555: `downloadText("steam-save-v22.json", atob(code));` → `downloadText("steam-save-v22.json", code);` (research.md R2). Nothing else in `handleExport` changes; no comments (owner rule). Then re-run the two sweep greps from the plan's Verification Plan to confirm nothing regressed: `grep -n "atob" src/ui/screens/SteamMvpScreen.tsx` (expect zero matches) and `grep -rn "export-save\|import-save\|handleExport" tests/` (expect only the popover-focus use at `tests/unit/ui/SteamMvpScreen.test.tsx:618`).

- [X] T003 [US1] [US2] Create the new headless DOM-only test file `tests/unit/ui/export-import-roundtrip.test.tsx` (the ONLY new file; modify ZERO existing tests — SC-003), covering in one file:
  - **Progressed-save round-trip** (US1 scenarios 1–2, FR-001/002/005, SC-001/002): seed via `runSteamWalkthrough(steamContent, 87000)` from `tests/unit/steam/fixtures.ts` + `saveSteamGame` + `store.reinitSteam(87000)` (seeding pattern `SteamMvpScreen.test.tsx:536-546`); isolation harness copied from `tests/unit/ui/SteamMvpScreen.test.tsx:18-29` (fake timers, `vi.setSystemTime(0)`, `localStorage.clear()`, `store.reinitSteam(0)` + `store.reinitVein(0)`, restore in `afterEach`); snapshot gameplay fields of `store.getSteam().state` pre-export (inventory Decimals via `.toString()`, machine run state, goal/ledger progress; timestamp re-stamps excluded per research R4 item 3); stub `URL.createObjectURL`/`revokeObjectURL` with `vi.fn()` capturing the Blob and read content via `await blob.text()` (fallback per research R4 item 1 if unavailable); click `#export-save`; assert captured text is base64 (does NOT start with `{`, decodes to the v22 envelope); feed it through `#import-save` via `Object.defineProperty(input, "files", { value: [new File([capturedText], "steam-save-v22.json", { type: "application/json" })], configurable: true })` + `fireEvent.change` (research R4 item 2 — jsdom has no `DataTransfer`); assert "Save imported." announcement and identical gameplay fields; `vi.spyOn(console, "error")` / `"warn"` spies assert zero calls across the export→import window (research R4 item 4).
  - **Fresh-game round-trip** (US1 scenario 3): same flow without seeding — imports cleanly.
  - **Invalid-file rejection** (US2 scenarios 1–2, FR-004, SC-004): feed a non-save text file and a valid-JSON-but-not-save-envelope file through the same input; assert rejection announcement carries a reason and `STEAM_SAVE_KEY` in localStorage still holds the pre-import active save (research R4 item 5).
  - Runs in CI only (owner rule); the implement step writes the file but does not execute vitest locally.

**Checkpoint**: US1 fixed and covered — a progressed and a fresh save both round-trip; MVP complete.

---

## Phase 3: User Story 2 — Invalid files are still rejected (Priority: P2)

**Goal**: Regression protection — the fix does not weaken importer rejection behavior.

**Independent Test**: Feed non-save text and malformed-JSON files through the import path; rejection with reason, active save preserved.

- [X] T004 [US2] US2 is covered entirely by the invalid-file rejection cases in `tests/unit/ui/export-import-roundtrip.test.tsx` created in T003 (single test file per recorded decision — no separate test file for US2). Verify the rejection assertions match FR-004/SC-004 and the engine's existing rejection contract in `tests/unit/steam/persistence.test.ts:274` (non-base64 text rejected) is untouched.

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Local quality gates, DOM-only runtime spot-check, ledger, and commit.

- [X] T005 Run local gates in order — `npm run typecheck`, `npm run lint`, `npm run build` (npm only, never pnpm; no local vitest run per owner rule) — plus the DOM-only quickstart runtime check per quickstart.md §5 (owner-permitted): start the dev server detached on a non-5173 port, load the Steam Age screen headlessly, inspect DOM state and console only (no screenshots, no image reads — owner rule), verify export→import DOM flow produces the "Save imported." announcement, then kill the detached server. This check is supplementary; the CI test (T003) is the acceptance authority.

- [X] T006 Run `/ponytail-debt` and resolve any introduced `ponytail:` comments (none expected — no shortcut taken; owner rule bans code comments anyway), then update the Feature Ledger row in `.specify/memory/roadmap.md` for feature 154, then commit all changes (production one-liner, new test file, tasks.md, ledger row) locally on branch `HOT5/154-export-import-format`. Do NOT push — push happens outside this step per the coordinator's flow.

---

## Dependencies & Execution Order

Strictly serial (recorded coordinator decision — no parallelism):

```
T001 → T002 → T003 → T004 → T005 → T006
```

- **T001** (frontend-design gate): no dependencies; blocks all implementation (Constitution XII)
- **T002** (fix): depends on T001
- **T003** (test file): depends on T002 (tests the fixed behavior)
- **T004** (US2 verification): depends on T003 (assertions live in T003's file)
- **T005** (gates + runtime check): depends on T002/T003 (gates the real diff)
- **T006** (debt + ledger + commit): depends on all above

## Parallel Opportunities

None — serial by recorded decision. Do not fan out.

## Implementation Strategy

### MVP First (User Story 1)

1. T001 gate → T002 one-line fix → T003 round-trip test
2. **STOP and VALIDATE**: local typecheck/lint/build green; DOM-only spot-check (T005) confirms the export→import flow headlessly

### Incremental Delivery

1. T001–T003: MVP — save round-trips (US1)
2. T004: US2 regression protection confirmed in the same file
3. T005–T006: gates, ledger, local commit; CI runs the suite (owner rule)

## Notes

- Owner rules throughout: NO code comments; npm only; tests CI-only (local gates = typecheck/lint/build); NO vision (DOM/programmatic verification only); `designs/` read-only; no new dependencies; minimal diff (ponytail): one production line + one test file; no save-format changes (v22 envelope untouched, FR-003)
- Existing tests must NOT appear in `git diff` (SC-003); sweep evidence in research.md R3