---

description: "Task list for Feature 152 — Scene Size Match to Forest Frame"
---

# Tasks: Scene Size Match to Forest Frame

**Input**: Design documents from `/specs/152-scene-size-match/`

**Prerequisites**: plan.md (planned edits E1–E3, pinned by selector), spec.md (US1 Mine, US2 Workshop), research.md (R1–R6), quickstart.md (headless DOM verification guide)

**Tests**: No new test files. Tests are CI-only per owner policy; locally only targeted `npm run typecheck` / `lint` / `build` plus the DOM-only runtime check from quickstart.md. No screenshots, no vision (FR-001).

**Organization**: Tasks are grouped by user story. All implementation tasks edit the SAME file (`src/ui/styles.css`) — they are strictly serial; no `[P]` markers on styles.css tasks.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies) — not applicable here: one shared file
- **[Story]**: Which user story this task belongs to (US1, US2)
- Exact file paths in every description

## Path Conventions

- Single project: `src/ui/styles.css` is the ONLY file this feature changes.
- Verification script lives OUTSIDE the repo (Orca chat-scratch dir), per quickstart.md.

---

## Phase 1: Setup

**Purpose**: Structural gate before any visual change (Constitution XII).

- [ ] T001 Invoke the `/frontend-design` skill as the structural gate BEFORE any CSS edit, per plan.md Principle XII. Scope the skill review to the three planned rule groups (E1–E3) in `src/ui/styles.css`: confirm the scoped per-tab selectors, the height clamp `clamp(128px, 38vw, 230px)`, and `object-fit: cover` treatment match the owner-approved Forest frame design language. No code changes in this task; no designer involvement (owner non-goal).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The shared scene-sizing rule group that both user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T002 Broaden the Forest frame sizing rules to the Mine/Workshop scene surfaces per plan.md E1, in `src/ui/styles.css` (existing rules at lines 1487–1492): extend the `.steam-screen .forest-frame` box rule and canvas rule with two scoped selectors — `.steam-screen:has(#mine:not([hidden])) .scene-surface` and `.steam-screen[data-compact-worksite] .summary .scene-surface` — applying `aspect-ratio: auto; height: clamp(128px, 38vw, 230px); overflow: hidden` to the boxes and `object-fit: cover; object-position: 50% 56%` to their canvases. Do NOT touch Power/Tower/Inventory sidebar scenes (research.md R4 scope guard). NO CSS comments anywhere (owner rule); minimal diff.

**Checkpoint**: Both scene surfaces now carry the Forest height/crop treatment (width parity still pending per story).

---

## Phase 3: User Story 1 — Mine scene at Forest frame size (Priority: P1) 🎯 MVP

**Goal**: The Mine tab's vein-field scene renders at the Forest frame's exact dimensions in both layout regimes; mine art, grid geometry, and mining behavior unchanged.

**Independent Test**: Headless DOM measurement (quickstart.md): click `#tab-mine`, compare `aside.summary .scene-surface` rect against the `#tab-forest` `.forest-frame` rect — within 2px at every viewport. Behavior regression check: mining a cell still produces identical readouts (acceptance scenario 3).

**⚠️ FLAGGED FOR OWNER REVIEW (kept from plan.md/research.md R6 — do not silently drop)**: exact parity forces container treatment — at wide windows (≥960px) the Mine tab's content column narrows from ~1232px to ~948px (max-width 1320px→980px) and the scene stacks below the Mine panel instead of sitting in the right sidebar. This is the minimum CSS-only treatment that reaches parity; scene-level CSS alone cannot (structural gap ≈522px).

### Implementation for User Story 1

- [ ] T003 [US1] Implement the Mine-tab container treatment per plan.md E3 in `src/ui/styles.css` (new rules near the compact-worksite block, after line 1521): add `:has(#mine:not([hidden]))`-scoped rules — `> main { max-width: 980px; padding-inline: 16px; grid-template-columns: minmax(0, 1fr); }`, `.summary { position: static; grid-column: auto; grid-row: auto; height: auto; max-height: none; overflow: visible; }`, plus `@media (max-width: 659px) { ... > main { padding-inline: 10px; } }`. The `:has()` selector carries ID specificity and overrides the base rules (styles.css:1036, 1049, 1119–1129, 1140, 1164–1166, 1172–1175) without `!important`. Header bar/routes stay at 1320px metrics (not part of scene parity). NO CSS comments; depends on T002.
- [ ] T004 [US1] Verify US1 acceptance scenarios 1–3 via DOM only (no screenshots): at wide (1280×800, ≥660px regime) and base (400×800, <660px regime) viewports, the Mine scene rect matches the Forest frame rect within 2px; at a wide viewport, mine a cell and confirm the ore art, grid geometry, and readouts are unchanged. Use the quickstart.md measurement flow; full multi-viewport run is repeated in T009.

**Checkpoint**: Mine scene at Forest frame size in both regimes; the flagged container consequence stands for owner review.

---

## Phase 4: User Story 2 — Workshop scene at Forest frame size (Priority: P2)

**Goal**: The Workshop tab's outpost-map scene renders at the Forest frame's exact dimensions in both layout regimes; map art and steam animation unchanged.

**Independent Test**: Same headless DOM measurement as US1, performed on `#tab-workshop` (scenes only mount on their own tab).

### Implementation for User Story 2

- [ ] T005 [US2] Drop the Workshop sidebar width cap per plan.md E2 in `src/ui/styles.css` (line 1469): in `.steam-screen[data-compact-worksite] .summary`, change `width: min(100%, 420px);` to `width: 100%;`. Leave `justify-self: center` in place (inert at `width: 100%`; minimal diff). This makes the sidebar exactly the compact-main content width = the Forest frame's width by construction. NO CSS comments; depends on T002 (serial after T003/T004 — same file).
- [ ] T006 [US2] Verify US2 acceptance scenarios 1–3 via DOM only: at wide (1280×800) and base (400×800) viewports, the Workshop scene rect matches the Forest frame rect within 2px; with steam running, confirm buildings and steam animation behave identically to before. Use the quickstart.md measurement flow; full multi-viewport run is repeated in T009.

**Checkpoint**: All user stories independently functional; both scenes at Forest frame size.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Gates, debt clearance, full runtime verification, and the local commit.

- [ ] T007 Run the targeted local gates: `npm run typecheck`, `npm run lint`, `npm run build` (npm only — never pnpm; tests are CI-only, do not run the Vitest suite locally).
- [ ] T008 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced — expected zero: the change is CSS-only and owner rules forbid code comments (including CSS comments) anywhere; confirm none were added to `src/ui/styles.css`.
- [ ] T009 Run the full DOM-only runtime verification per quickstart.md: dev server detached via `Invoke-CimMethod Win32_Process Create` on a NON-5173 temp port logging to `%TEMP%\it-dev-155.log` (kill it afterwards via `Stop-Process` on the captured PID); Playwright script kept OUTSIDE the repo (chat-scratch dir) using the installed `playwright` devDependency; per viewport (1280×800, 400×800, plus boundary widths 960/959 and 660/659 at height 800) and per tab pass, measure `.forest-frame` then `aside.summary .scene-surface`; assert |Δwidth| ≤ 2px and |Δheight| ≤ 2px for both Mine and Workshop; assert zero console errors and zero page errors (FR-006). NO screenshots, no vision.
- [ ] T010 Confirm `git diff` touches only `src/ui/styles.css` (SC-005/SC-006: no `package.json`/lockfile change, no engine/content/JSX change), then commit locally on branch `HOT5/152-scene-size-match`. Do NOT push (push happens at the implement step via the mandatory commit-push hook).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 gate — no dependencies, must precede T002.
- **Foundational (Phase 2)**: T002 — depends on T001; BLOCKS both user stories (shared scene-sizing rule group).
- **US1 (Phase 3)**: depends on T002. Serial after T002 because it edits the same file as everything else.
- **US2 (Phase 4)**: depends on T002; runs serially after US1's implementation (same file — `src/ui/styles.css`, no parallel tasks on it).
- **Polish (Phase 5)**: depends on all stories complete.

### User Story Dependencies

- **US1 (P1)**: after Foundational; no dependency on US2. MVP.
- **US2 (P2)**: after Foundational; no logical dependency on US1, but file-serialized after it (one shared stylesheet).

### Within Each User Story

- Implementation (T003 / T005) before its DOM verification (T004 / T006).

### Parallel Opportunities

- None: every implementation task edits `src/ui/styles.css`. All tasks are strictly serial.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 gate → T002 shared sizing rules → T003 Mine container treatment.
2. **STOP and VALIDATE** (T004 + quickstart DOM pass on the Mine tab): Mine scene matches the Forest frame in both regimes.
3. Then T005/T006 for Workshop, then Phase 5.

### Owner-Review Flag (carried, not dropped)

The E3 consequence — Mine content column narrows (~1232px → ~948px at 1280px windows) and the scene stacks below the Mine panel — is flagged in plan.md and research.md R6 and MUST be surfaced to the owner at review; it is inside the owner non-goals but is the minimum CSS-only path to exact parity.

---

## Notes

- All tasks [P]-free by design: one shared file.
- Owner rules pinned in every task that writes code: no code comments (CSS included), npm only, no vision, `designs/` read-only, no new dependencies, minimal diff.
- Commit after T010 only (local; no push from this branch state).

## Follow-up F001 (owner decision, 2026-12-27)

- [x] F001 [US1, US2] Split the E1 height rule in `src/ui/styles.css`: Forest frame stays `clamp(128px, 38vw, 230px)`; the Mine/Workshop scoped scene selectors use `clamp(128px, 38vw, 280px)` (taller scenes by owner request, width parity unchanged). Re-verified via headless DOM (1280x800: both scenes 948x280 vs Forest 948x230; zero console errors) and re-ran typecheck/lint/build. Spec/plan/tasks updated to record the decision.