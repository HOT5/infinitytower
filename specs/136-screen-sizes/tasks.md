---

description: "Task list for feature 136 — Screen Sizes: Uniform Scene Surface"
---

# Tasks: Screen Sizes — Uniform Scene Surface

**Input**: Design documents from `specs/136-screen-sizes/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md (N/A — presentational only), quickstart.md

**Tests**: A stale-test sweep was requested; it was performed at the tasks step and its result is recorded in T006 — no stale expectations exist, so no test edits are needed. Tests are CI-only per owner policy (FR-009); targeted local runs of the named files are allowed.

**Organization**: One shared CSS rule block delivers both P1 stories (US1 uniform sizing + US2 containment letterbox); US3 is a pure regression guard with no code of its own. Phases 4–5 therefore carry zero implementation tasks by design — their independent tests run inside the single verification pass (T004). The whole feature is one file: `src/ui/styles.css` (SC-004).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/processes, no dependencies)
- **[Story]**: US1–US3 from spec.md
- Zero code comments in any touched file (FR-007 owner rule — outranks `ponytail:` markers; nothing in this fix is a shortcut, so none are introduced)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No new project structure — branch `HOT5/136-screen-sizes` already exists with the plan commit as its tip; `src/ui/styles.css` is the only edited file.

- [x] T001 Verify dependencies installed (run `npm install` only if missing; npm never pnpm; Playwright 1.61.1 is an existing devDependency — no new deps) and the branch tip is `402f3a8` (the plan commit) on `HOT5/136-screen-sizes` — do NOT create a new branch

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution XII gate (FR-008) — this feature changes the visual/interactive surface, so the design gate MUST clear before ANY CSS edit.

- [x] T002 Run the `/frontend-design` gate covering the adopted fix's visual decisions per plan.md § "The CSS Change" and research.md Decisions 1–3: (a) the shared square surface box (`aspect-ratio: 1/1` on `.steam-screen .scene-surface`), (b) Mine letterboxing via `object-fit: contain` with bands painted by the existing `#202529` background (styles.css:1232) — no new colors, no new art, (c) no per-tab selectors, no per-breakpoint rules, no 118 chrome change (FR-004/FR-006). Record the gate decision; no source edit before it clears. Verification stays text-only (FR-008 owner rule — no screenshots)

**⚠️ CRITICAL**: No user story work begins until T002 completes.

---

## Phase 3: User Story 1 — All six tabs render the same scene-surface size (Priority: P1) 🎯 MVP

**Goal**: One shared rule block at the existing seam gives every tab an identical square scene surface at every breakpoint (FR-001/FR-004): the 118 Forest-size contract holds end-to-end; Mine is no longer 37.5% shorter.

**Independent Test**: Playwright DOM measurement (text-only) — `.steam-screen .scene-surface` `getBoundingClientRect()` width/height equal across all six tabs within 1px and width == height at 1440×900 / 959 / 470 / 365; Mine height == Forest height at every viewport (quickstart V1/V3, SC-001/SC-005 — executed in T004).

### Implementation for User Story 1

- [x] T003 [US1] Replace the single rule at `src/ui/styles.css:1149` (`.steam-screen .scene-surface canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; }`) with the exact two-line shared block from plan.md § "The CSS Change": `.steam-screen .scene-surface { aspect-ratio: 1 / 1; }` + `.steam-screen .scene-surface canvas { display: block; width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }` — one shared block, no per-tab selectors (FR-004), no media-query rules (research Decision 4), zero comments (FR-007). If T004's measurement shows `height: 100%` failing to resolve against the aspect-ratio box, apply the recorded fallback instead (research Decision 5: move the box onto the canvas — `width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain`) and note which variant landed. Touch nothing else in the file

**Checkpoint**: the six tabs share one square surface rule; `npm run typecheck` + `npm run lint` unaffected (CSS-only, but run them in T005).

---

## Phase 4: User Story 2 — The Mine field art is preserved exactly (Priority: P1)

**Goal**: The frozen 400×250 VeinField letterboxes inside the shared square surface — scales to fit entirely, bands painted by the existing background, never cropped/stretched/distorted/redrawn (FR-002/FR-003).

**Independent Test**: Mine tab at each viewport — canvas attributes still `width=400 height=250`; computed `object-fit` is `contain`; rendered content aspect = intrinsic 1.6 within 1% (square element S×S → contained bitmap S wide × S/1.6 high, no crop by definition of `contain`); letterbox bands show the existing `#202529` (quickstart V2, SC-002 — executed in T004).

**Implementation**: NONE — zero code tasks. US2 is delivered by the same T003 rule block: `object-fit: contain` provides the containment, and the bands are painted by the canvas element's existing CSS background (`.steam-screen .vein-field`, styles.css:1232 — research Decision 3; no new color, no new element). Canvas dimensions and art are frozen by FR-005; re-authoring them is out of spec.

---

## Phase 5: User Story 3 — Zero visual change anywhere else (Priority: P2)

**Goal**: Forest (250×250) and the four 192×192 OutpostMap tabs render pixel-identically — already-square canvases produce no letterbox bands, so the shared box changes nothing for them (FR-005/FR-006).

**Independent Test**: Five non-Mine tabs' surface dimensions equal the investigation baseline (440.3×440.3 / 911×911 / 446×446 / 341×341 within 1px) at every breakpoint; diff inspection shows zero changes under `src/engine/`, `src/content/`, the palette JSON, canvas-art modules, or the save schema (quickstart V1/V6, SC-003/SC-004 — executed in T004/T005).

**Implementation**: NONE — zero code tasks. This is a pure regression guard: any edit outside the scene-surface CSS block would violate FR-005/SC-004, so there is nothing to write — only the checks in T004/T005 to run.

---

## Phase 6: Verification, Test Sweep & Polish

**Purpose**: Text-only verification pass (FR-008 owner rule), stale-test re-confirmation, local gates, ledger, commit+push.

- [x] T004 [P] Run the Playwright DOM measurement per quickstart V1–V5 (headless Chromium, temp Vite server on a free port e.g. `npx vite --port 5199 --strictPort` — never the owner's 5173, kill it after; fresh profile; ephemeral script kept OUT of the repo so the SC-004 diff gate sees only `src/ui/styles.css`): (V1/SC-001+SC-003) six tabs × four viewports 1440×900/959/470/365 — surface box equal within 1px, square, non-Mine widths match baseline 440.3/911/446/341; (V2/SC-002) Mine containment — canvas attrs 400×250, computed `object-fit: contain`, content aspect 1.6 ±1%; (V3/SC-005) Mine height == Forest height at every viewport; (V4) `documentElement.scrollWidth <= window.innerWidth` on every tab at 365; (V5) zero console errors during the whole run. Text-only — no screenshots (FR-008); `web-game-playtest` checks ride the same text-only rule

- [x] T005 [P] Local gates (quickstart V7): `npm run typecheck` + `npm run lint` green; then the targeted Vitest re-run `npx vitest run tests/unit/ui/SteamMvpScreen.test.tsx tests/unit/ui/forestScene.test.ts tests/smoke/steam-mvp.test.tsx tests/smoke/app.test.tsx` — all green (NOT the full suite; CI-only owner policy, FR-009). The `app.test.tsx` combat-regex gate is unaffected (no copy changes)

- [x] T006 Stale-test sweep re-confirmation — DONE at the tasks step (2026-12-26), result recorded here so implement does not redo it: no test asserts the old canvas sizing. Evidence: `tests/unit/ui/SteamMvpScreen.test.tsx:209–230` asserts canvas element presence and `width`/`height` attributes only (FR-005 keeps those frozen); `tests/unit/ui/forestScene.test.ts:175–179` asserts art constants `SCENE_W=400`/`SCENE_H=250` (untouched); `tests/smoke/steam-mvp.test.tsx:94–132` asserts unrelated CSS strings (65/35 grid, 959 media query, reduced-motion) — never `.scene-surface`, `height: auto`, `object-fit`, or `aspect-ratio`; jsdom computes no layout, so CSS sizing is not unit-testable (research Decision 6). Action for implement: ADD/ADJUST NOTHING — T005's targeted run is the confirmation

- [x] T007 Run `/ponytail-debt` — resolve any `ponytail:` markers introduced (expected zero: FR-007 forbids comments and the plan records nothing as a shortcut — the native CSS properties ARE the design; plan Principle X note)

- [x] T008 Update the Feature Ledger (`.specify/memory/roadmap.md`): add the 136 row — uniform square scene surface at the shared seam, Mine letterboxed, five sibling tabs pixel-identical. Commit + push go through the mandatory `speckit.git.commit-push` hook after implement (verify with `git show --stat` that only intended files landed — `src/ui/styles.css` + spec/ledger docs — and that no temp verification script or `.specify/extensions/.cache/` is swept in)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies
- **Foundational (Phase 2)**: T002 gate — BLOCKS all user stories (FR-008)
- **US1 (Phase 3)**: T003 — the only code edit; delivers US2's containment with it
- **US2 (Phase 4) / US3 (Phase 5)**: no code tasks — verified inside Phase 6
- **Polish (Phase 6)**: T004/T005 after T003; T006 is a recorded result (no action); T007 after all edits; T008 last (commit+push via hook)

### Parallel Opportunities

- T004 (Playwright run) ∥ T005 (typecheck/lint + targeted Vitest) — different processes, no shared state, both depend only on T003
- Everything else is strictly sequential: T001 → T002 → T003 → {T004 ∥ T005} → T007 → T008

---

## Implementation Strategy

### MVP First (P1 stories — one edit delivers both)

1. T001–T002 (setup + design gate)
2. T003 — the single rule block: US1 (uniform square surface) and US2 (Mine letterbox containment) ship together; there is no smaller shippable slice
3. **STOP and VALIDATE**: T004 measurement — equal square surfaces at all four breakpoints, Mine contained at 1.6 aspect, zero console errors

### Regression Guard (P2 story)

4. T004's baseline comparison + T005's diff-facing gates prove US3: five sibling tabs unchanged, nothing outside `styles.css` touched

### Close-out

5. T006 sweep confirmation (already recorded — no edits), T007 ponytail-debt, T008 ledger + commit/push

Each increment keeps typecheck/lint green and touches no save schema, content tables, palette JSON, or 118 chrome (FR-005/FR-006 boundary).

---

## Notes

- [P] tasks = different processes/files, no dependencies
- The exact two-line diff lives in plan.md § "The CSS Change" — implement applies it verbatim, does not re-author; the Decision-5 fallback is pre-researched (research.md) so no re-research happens mid-implement
- `/frontend-design` may refine nothing structural here: the adopted fix is binding (spec Assumptions) — the gate records the decision, it does not re-open scope
- Zero code comments in every touched file (FR-007); no `ponytail:` markers introduced
- Do not touch the owner's dev server (5173) or other worktrees; npm only; tests CI-only