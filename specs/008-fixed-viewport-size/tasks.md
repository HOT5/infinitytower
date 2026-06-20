# Tasks: Fixed 1280×720 Viewport

**Input**: Design documents from `/specs/008-fixed-viewport-size/`

**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (user stories)

**Tests**: Included — the plan explicitly calls for a unit test on the pure `fitScale` helper and a
smoke test for the `.stage` wrapper (Constitution IV/X: one runnable check per non-trivial bit). No
contract/integration tests (presentation-only, no new external surface).

**Organization**: Tasks are grouped by user story so each story is independently implementable and
testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story the task belongs to (US1, US2, US3)
- Exact file paths are included in every task

## Path Conventions

Single web app (existing 4-layer `content → engine → state → ui`). Source at `src/`, tests at
`tests/`. This feature touches only `src/ui/`, one new `src/lib/` helper, `index.html`, and tests.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish a known-good baseline before any change (no new dependencies needed).

- [X] T001 Confirm a clean baseline by running `npm run typecheck` and `npm test` (all green) from the repo root before making changes.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Page-level frame that every story's stage sits in.

**⚠️ CRITICAL**: Must complete before user story work begins.

- [X] T002 In [index.html](../../index.html), make `html`/`body` fill the viewport height with no page scroll (full height + `overflow: hidden`) so the fixed stage has a stable, non-scrolling full-window frame; keep the centered paper backdrop.

**Checkpoint**: The page no longer scrolls and provides a full-window backdrop — stories can begin.

---

## Phase 3: User Story 1 - The UI always renders at a fixed 1280×720 design size (Priority: P1) 🎯 MVP

**Goal**: Render the entire app on a single fixed 1280×720 (16:9) stage, centered, so the internal
layout never reflows or restacks based on window width.

**Independent Test**: Open the game at several window sizes that are at least 1280×720 and switch
between Home, Tower, and Stats — every screen is laid out inside the same fixed, centered 1280×720
stage with identical element positions; no panel rewrapping or nav restacking occurs.

### Implementation for User Story 1

- [X] T003 [US1] In [src/ui/styles.css](../../src/ui/styles.css), add `.viewport-backdrop` (full-window backdrop: `position: fixed; inset: 0; display: grid; place-items: center; overflow: hidden;` + paper background) and `.stage` (`width: 1280px; height: 720px; transform: scale(var(--stage-scale, 1)); transform-origin: center;`).
- [X] T004 [US1] In [src/ui/styles.css](../../src/ui/styles.css), repoint `.app-shell` to fill the stage: remove `max-width: 1024px` and the outer `margin`, set `width: 100%; height: 100%; margin: 0;` (preserve padding and the sketch-frame look).
- [X] T005 [US1] In [src/ui/App.tsx](../../src/ui/App.tsx), wrap the existing `<main className="app-shell">` in `<div className="viewport-backdrop"><div className="stage">…</div></div>` so all screens and in-app overlays render inside the fixed stage (depends on T003).
- [X] T006 [US1] In [src/ui/styles.css](../../src/ui/styles.css), delete the viewport-keyed `@media (max-width: 640px)` restack rules for `.shell-body`, `.home-screen`, `.stats-screen`, and `.nav-rail__list` so the internal layout never reflows by window width (FR-008; US1 acceptance scenario 3).

**Checkpoint**: The app renders at a fixed, centered 1280×720 with no internal reflow on windows ≥ 1280×720 — MVP is demoable (scaling on smaller windows comes in US2).

---

## Phase 4: User Story 2 - The fixed stage fits any window without cropping or distortion (Priority: P2)

**Goal**: Keep the stage pixel-exact (1:1) on windows ≥ 1280×720 and scale it down uniformly (16:9)
on smaller windows so the whole stage is always fully visible, centered, and never stretched.

**Independent Test**: Resize the window smaller than 1280×720 (the stage scales down, fully visible,
no scrollbars), larger (stays 1:1, centered), and to non-16:9 shapes (scales by the limiting
dimension, background-filled margin) — content is never cropped or distorted.

### Implementation for User Story 2

- [X] T007 [P] [US2] Create [src/lib/viewport.ts](../../src/lib/viewport.ts) exporting a pure `fitScale(winW, winH): number` = `Math.min(1, winW / 1280, winH / 720)`; add a `ponytail:` comment noting the scale is computed in JS because CSS `calc()` cannot divide a length by a length to produce the unitless scale factor.
- [X] T008 [P] [US2] Create [tests/unit/viewport.test.ts](../../tests/unit/viewport.test.ts) covering `fitScale`: exact 1280×720 → 1; larger window → 1 (no upscaling); smaller proportional window → equal-axis factor < 1; very wide (non-16:9) → limited by height; very tall (non-16:9) → limited by width; tiny window → small positive scale.
- [X] T009 [US2] In [src/ui/App.tsx](../../src/ui/App.tsx), add a `useLayoutEffect` that runs the fit before first paint and on each window `resize`, sets `--stage-scale` from `fitScale(window.innerWidth, window.innerHeight)`, and removes the listener on cleanup — running before paint so small windows are never clipped on the first frame (FR-005) (depends on T005, T007).

**Checkpoint**: US1 + US2 both work — the fixed stage now fits every window size, fully visible and undistorted.

---

## Phase 5: User Story 3 - The stage stays stable during resize and play (Priority: P3)

**Goal**: Live window resizing rescales the stage without interrupting the active fight, losing
progress, or rearranging the internal layout.

**Independent Test**: Start a fight, then resize the window through several sizes — the stage
rescales each time, the internal layout never rearranges (only overall scale changes), and the fight
and all game state continue uninterrupted.

### Implementation for User Story 3

- [X] T010 [US3] In [src/ui/App.tsx](../../src/ui/App.tsx), ensure the resize effect is mount-once with proper cleanup and only mutates the `--stage-scale` CSS variable (never React/store/game state), so live resize during a fight cannot drop input, reset timers, or interrupt play (FR-009; depends on T009).
- [X] T011 [P] [US3] In [tests/smoke/app.test.tsx](../../tests/smoke/app.test.tsx), extend the smoke test to assert the `.viewport-backdrop`/`.stage` wrapper renders around the app shell and the app still mounts and plays.

**Checkpoint**: All three user stories are independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verification and project-knowledge capture across all stories.

- [X] T012 [P] Run full verification from the repo root: `npm run typecheck`, lint, and `npm test` (unit + smoke) — all green.
- [X] T013 [P] Manually verify the spec's measurable outcomes (SC-001…SC-006): windows ≥ 1280×720 stay pixel-exact and centered; smaller windows scale down fully visible; non-16:9 windows letterbox/pillarbox without distortion; resizing mid-fight is uninterrupted; text/outlines stay crisp on high-DPI.
- [X] T014 Update the Obsidian vault — add/refresh the work note at `kb/click-kb/work/active/008-fixed-viewport-size.md` and any Key Decisions for the fixed-stage approach (Constitution VIII).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately.
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all user stories.
- **User Stories (Phase 3+)**: depend on Foundational. US1 → US2 → US3 in priority order; US2's
  pure helper/test (T007, T008) may begin in parallel with US1 since they touch different files.
- **Polish (Phase 6)**: depends on all targeted user stories being complete.

### User Story Dependencies

- **US1 (P1)**: starts after Foundational. No dependency on other stories. Delivers the MVP.
- **US2 (P2)**: starts after Foundational; the resize wiring (T009) depends on US1's App wrapper
  (T005) and the `fitScale` helper (T007). Independently testable.
- **US3 (P3)**: builds on US2's resize effect (T010 depends on T009). Independently testable.

### Within Each User Story

- `styles.css` edits in US1 (T003, T004, T006) are sequential (same file).
- `App.tsx` edits (T005 → T009 → T010) are sequential (same file).
- Tests for a story may run in parallel with non-conflicting implementation files.

### Parallel Opportunities

- **US2**: T007 (`src/lib/viewport.ts`) and T008 (`tests/unit/viewport.test.ts`) are different files → `[P]`, and both can run in parallel with US1's CSS/App work.
- **US3**: T011 (`tests/smoke/app.test.tsx`) is `[P]` relative to T010 (`App.tsx`).
- **Polish**: T012 and T013 are `[P]` (automated vs. manual verification).

---

## Parallel Example: User Story 2

```bash
# Launch the pure helper and its unit test together (different files):
Task: "Create src/lib/viewport.ts exporting fitScale(winW, winH)"
Task: "Create tests/unit/viewport.test.ts covering fitScale edge cases"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (baseline green).
2. Complete Phase 2: Foundational (non-scrolling full-window page frame).
3. Complete Phase 3: User Story 1 (fixed, centered 1280×720 stage; no internal reflow).
4. **STOP and VALIDATE**: confirm the layout is identical and centered across windows ≥ 1280×720.
5. Demo the fixed-size UI.

### Incremental Delivery

1. Setup + Foundational → frame ready.
2. Add US1 → fixed stage (MVP) → validate → demo.
3. Add US2 → fits any window (scale-to-fit) → validate → demo.
4. Add US3 → stable resize during play → validate → demo.
5. Polish → full verification + vault update.

---

## Notes

- `[P]` tasks = different files, no dependencies.
- `[Story]` label maps each task to a user story for traceability.
- Presentation-only: no engine, content, state, or save changes; no new dependencies.
- US1 uses `scale(var(--stage-scale, 1))` with a fallback of `1`, so it works pixel-exact before
  US2 adds the JS scale computation — keeping US1 independently shippable.
- Commit after each task or logical group; stop at any checkpoint to validate a story independently.
