---

description: "Task list for feature 142 — Forest Riverbank Fidelity"
---

# Tasks: Forest Riverbank Fidelity

**Input**: Design documents from `/specs/142-riverbank-fidelity/`

**Prerequisites**: plan.md, spec.md, research.md (D1–D9), data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Appended checks only (plan §E, research D7 — no unit test encodes the 141 hotspots, nothing is rewritten). Tests run in **CI only** per owner policy: append them locally but do NOT run `npm test`; the local standard is `npm run typecheck`, `npm run lint`, `npm run build` plus the `/web-game-playtest` pass. npm only, never pnpm. Zero code comments anywhere in the diff (owner rule — no `ponytail:` markers either). `designs/` is read-only (research D8 — do NOT regenerate the preview).

**Organization**: Two P1 user stories. Both touch `src/ui/components/ForestScene.tsx`, `src/ui/components/forestRiverbankArt.ts`, and `src/ui/screens/SteamMvpScreen.tsx`, so US1 completes before US2 starts (single-worker sequential; parallelism marked below is theoretical only).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)
- Exact file paths included in every description

## Path Conventions

Single project: `src/`, `tests/` at repository root. No new source files, no new directories (plan §Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Baseline the rebased branch before any edit so post-change gate failures are attributable.

- [X] T001 Confirm branch `HOT5/142-riverbank-fidelity` is rebased on `origin/main` (f2918cb) with a clean tree, then run `npm run typecheck && npm run lint && npm run build` as the green baseline

---

## Phase 2: User Story 1 - Visible labeled riverbank buttons, display-only canvas (Priority: P1) 🎯 MVP

**Goal**: The four riverbank actions (water/clay/gravel/dirt) become visible labeled primary buttons — "Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt" — in the Forest panel's existing `#forest-actions` grid outside the canvas; the 141 invisible on-canvas hotspot block, its CSS, and its dead `label` data are removed; the canvas becomes strictly display-only (contract 116); water stays bronze-gated with the existing blocker text as its visible locked reason.

**Independent Test** (spec US1): Open the Forest tab on a fresh profile, press each of the four visible buttons once — verify +1 Clay / +1 Gravel / +1 Dirt (and +5 Water post-bronze), the announcement wording, and the in-scene response; pre-bronze water press announces "Alloy bronze to unlock this." and gathers 0; then click the canvas — nothing gathers, no animation starts.

### Tests for User Story 1 (append only; CI-run)

- [X] T002 [P] [US1] Append DOM checks to the existing "Steam MVP shell — forest scene" describe in `tests/unit/ui/SteamMvpScreen.test.tsx`: (a) six labeled buttons in `#forest-actions` with the owner's exact label strings (`Cut wood`, `Gather flint`, `Fill up bucket`, `Dig clay`, `Dig gravel`, `Dig dirt`); (b) `#forest-clay`/`#forest-gravel`/`#forest-dirt` press → +1 stock, announcement wording `Dug 1 clay.` / `Collected 1 gravel.` / `Dug 1 dirt.`, one grant per press; (c) pre-bronze `#forest-water` carries `aria-disabled="true"` and its press announces `Alloy bronze to unlock this.` with water staying 0, after the existing bronze walkthrough seed one press grants exactly 5 Water (`Collected 5 water.`); (d) `.forest-scene` contains zero interactive elements and the existing "ignores clicks on the display-only scene canvas" test (line ~230) is untouched and still passes

### Implementation for User Story 1

- [X] T003 [US1] Delete the `RIVERBANK_ACTIONS.map(...)` hotspot `<button>` block and the `waterLocked` / `onGather` props from `src/ui/components/ForestScene.tsx` per data-model.md `ForestSceneHandle` removed-props row (FR-001/FR-002); canvas element, `aria-hidden`, 500×500 attributes, offsets, fall simulation and readouts untouched
- [X] T004 [US1] Remove the dead `label` field from the four `RIVERBANK` entries in `src/ui/components/forestRiverbankArt.ts` per data-model.md `RIVERBANK.label` (research D9); `x`/`y`, `RiverbankAction`, `RIVERBANK_ACTIONS`, `RIVERBANK_DURATION` (0.6), `RIVERBANK_STILL` (0.35) unchanged
- [X] T005 [US1] Delete only the three `.riverbank-action` CSS rules (overlay positioning, `aria-disabled` cursor, focus outline — lines ~1153–1165) from `src/ui/styles.css`; `.forest-scene` and every geometry/grid/surface rule stay byte-identical (contract 136 — zero CSS geometry changes; FR-002)
- [X] T006 [US1] Port the existing `onGather` closure (lines 1002–1012) in `src/ui/screens/SteamMvpScreen.tsx` into a named `onRiverbankPress(resource: RiverbankAction): void` handler with byte-identical semantics: resolve via `allTabAction`, snapshot inventory, `onActionClick(action)` (blocker branch announces `Alloy bronze to unlock this.` and returns without dispatch — FR-006), gain diff, announcement per contracts/ui-contract.md wording (research D4/D5). The `pulse(resource)` call is added later by T013 (US2 owns animation wiring)
- [X] T007 [US1] Add `riverbankVeinRows: VeinRow[]` in `src/ui/screens/SteamMvpScreen.tsx` per data-model.md "Riverbank panel rows" table — four rows, `primary: true`, ids `forest-water`/`forest-clay`/`forest-gravel`/`forest-dirt`, verbs `Fill up bucket`/`Dig clay`/`Dig gravel`/`Dig dirt` (contracts/ui-contract.md), `inputsText` "with the bucket" (water) / "by hand" (rest), details per the table; water row `reason` = `describeBlocker(riverWater.blocker)` when pre-bronze else `""` so `renderVeinRow` supplies `aria-disabled`, the locked button look, the visible reason line and `aria-describedby` for free (research D3/D4). Render `{...forestVeinRows, ...riverbankVeinRows}` in `#forest-actions` in contract order: wood, flint, water, clay, gravel, dirt. Panel paragraphs incl. `#forest-water-requirement`, the forest-route block, Power tab `powerRowList`, and `renderRow`/`onActionClick` itself untouched (FR-010)

**Checkpoint**: Four visible riverbank buttons work and announce; the canvas is strictly display-only; hotspot block, its CSS and dead label data are gone. FR-005 scene responses for the four actions still fire through the untouched existing riverbank animation window (the trigger moves to `onRiverbankPress` via the handle in T013).

---

## Phase 3: User Story 2 - Flint pickup feedback (Priority: P1)

**Goal**: Pressing "Gather flint" plays a short button-triggered in-scene pickup response — a resting cluster of three flint shards on the baked footpath at (90, 163) that pops with a ~0.6 s staggered hop-and-dust animation; reduced motion gets the still pose at 0.35 s; the gather itself (+1 Flint, `Gather flint accepted.`) is unchanged.

**Independent Test** (spec US2): Press "Gather flint" on a fresh profile — Flint +1, announcement unchanged, visible in-scene response on the path; repeat with reduced motion enabled — static pose, Flint still +1. Clicking the canvas plays nothing.

### Tests for User Story 2 (append only; CI-run)

- [X] T008 [P] [US2] Append to `tests/unit/ui/SteamMvpScreen.test.tsx`: `data-forest-flint` counter increments once per successful "Gather flint" press with the announcement unchanged; canvas clicks start no response (research D6)
- [X] T009 [P] [US2] Append one stubKit painter check to `tests/unit/ui/forestScene.test.ts`: `paintFlint` deterministic across two runs, error-free at rest (`elapsed === null`) and mid-animation (existing painter-test pattern)

### Implementation for User Story 2

- [X] T010 [US2] Add to `src/ui/components/forestRiverbankArt.ts` per data-model.md: `export type SceneAnimKey = RiverbankAction | "flint";`, `export const FLINT_SPOT = { x: 90, y: 163 }`, and `paintFlint(paint: PaintKit, elapsed: number | null): void` — resting pose: three small shards (~4–6 px) in a loose cluster, body `#303e47`, highlight `#a7ac83`, one `#17242788` shadow oval, same poly/box vocabulary as the terrain scatter (forestSceneArt.ts:557–575); active pose: staggered sine hop (~7 px peak, middle shard first) plus 2–3 `paint.box` dust clods scattering from the spot and fading across the 0.6 s window — the crumb pattern of `paintRiverbankImpact`, not a new particle system (research D1/D2)
- [X] T011 [US2] Extend `ForestSceneHandle` in `src/ui/components/ForestScene.tsx` with `pulse(key: SceneAnimKey): void` per data-model.md `ForestSceneHandle.pulse` row: stamps `riverbankRef.current[key]` for the four riverbank actions (existing mechanism) or `flintRef` for flint, and for `"flint"` bumps a `data-forest-flint` counter attribute on the canvas (`data-forest-falling`/`data-forest-falls` precedent — research D6); re-trigger the existing riverbank responses from the handle so `onRiverbankPress` can pulse them (FR-005)
- [X] T012 [US2] In `src/ui/components/ForestScene.tsx` `drawRef.current`: after `paintDirtPatch`, draw the flint cluster with `paintFlint` using the same active/still pose logic as the riverbank loop (`age < RIVERBANK_DURATION`, reduced motion → `RIVERBANK_STILL`, research D2), under the tree layer — the spot (90, 163) is clear of the hero trunk (132, 171) and ~129 px from the river centerline (contracts 137/140 intact)
- [X] T013 [US2] Wire the triggers in `src/ui/screens/SteamMvpScreen.tsx`: in `onRiverbankPress` (T006) call `forestSceneRef.current?.pulse(resource)` on gain > 0 after the announcement; in `onVeinGather` add `if (sourceId === "forest-flint") forestSceneRef.current?.pulse("flint");` beside the existing `fell()` line — unconditional like wood (FR-005/FR-007)

**Checkpoint**: Both stories independently functional; every Forest scene response (tree fall, four riverbank responses, flint pickup) is button-triggered only, with the reduced-motion still pose and grants intact.

---

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T014 Sweep for stale 141 hotspot mechanics: grep `src/` and `tests/` for `riverbank-action`, the hotspot aria-labels ("Collect water", "Dig clay" hotspot form, "Collect gravel"), and hotspot DOM ids — research D7 confirmed no unit test encodes them; confirm the display-only canvas test (`tests/unit/ui/SteamMvpScreen.test.tsx`:~230) and the combat-word smoke gate (`tests/smoke/app.test.tsx`:49) still pass in CI (plan owner rule 5)
- [X] T015 [P] Run the local gates green: `npm run typecheck`, `npm run lint`, `npm run build`; verify the diff contains zero code comments, zero new dependencies, no engine/content/state/save edits, and `designs/` untouched (FR-011; plan owner rules 1–4)
- [X] T016 Invoke `/web-game-playtest` and walk all 10 quickstart.md scenarios on a distinct port (never the owner's 5173 server): grants + announcements, water gate before/after bronze, flint response, display-only canvas, reduced motion, rapid presses, tab switch mid-animation, reload persistence, viewports 1440/959/470/365 (SC-001–SC-005); text-only verification per owner rule
- [X] T017 [P] Run `/ponytail-debt` after implementation — expect nothing to harvest given the zero-comments rule (plan owner rule 6)
- [X] T018 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the shipped feature row (post-implement SDD workflow)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 baseline gates — no dependencies
- **US1 (Phase 2)**: depends on T001; T002 (test append) can proceed in parallel with T003–T007 in principle, but all US1 implementation tasks touch overlapping files in three modules — run T003 → T004 → T005 → T006 → T007 sequentially
- **US2 (Phase 3)**: starts after US1 checkpoint — T010/T011/T012 edit the same three files US1 changed (`forestRiverbankArt.ts`, `ForestScene.tsx`, `SteamMvpScreen.tsx`), so no cross-story parallelism in practice; order T010 → T011 → T012 → T013 (T008/T009 test appends are file-independent of each other but land with the story)
- **Polish (Phase 4)**: after both stories complete; T014/T015 independent of each other, T016 after T015, T017/T018 last

### User Story Dependencies

- **US1 (P1, MVP)**: self-contained after Setup — ships the discoverability fix and the display-only canvas alone
- **US2 (P1)**: additive on top of US1's `ForestScene.tsx` shape (props already dropped in T003; `pulse` handle added in T011); independently testable per spec, but sequenced after US1 due to shared files

### Within Each User Story

- Appended tests come first (TDD posture), but are CI-run only — never executed locally
- Art/data layer (`forestRiverbankArt.ts`) before scene wiring (`ForestScene.tsx`) before screen wiring (`SteamMvpScreen.tsx`)
- Story complete before the next priority phase

### Parallel Opportunities

- T002 [P] with the US1 implementation chain (different file: tests vs src)
- T008 [P] ∥ T009 [P] (different test files)
- T015 [P] ∥ T017 [P] (gates vs debt sweep)

---

## Parallel Example: User Story 1

```bash
# Appended test checks (CI-run, never locally):
Task: "Append DOM checks to tests/unit/ui/SteamMvpScreen.test.tsx"   # T002

# Implementation runs sequentially (shared files):
Task: "Delete hotspot block + props in src/ui/components/ForestScene.tsx"  # T003
Task: "Drop dead RIVERBANK.label in src/ui/components/forestRiverbankArt.ts"  # T004
Task: "Delete .riverbank-action rules in src/ui/styles.css"  # T005
Task: "Port onGather closure in src/ui/screens/SteamMvpScreen.tsx"  # T006
Task: "Add riverbankVeinRows + render in src/ui/screens/SteamMvpScreen.tsx"  # T007
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001 (baseline gates)
2. Complete US1 (T002–T007): the reported discoverability gap closes — four visible labeled buttons, canvas strictly display-only
3. **STOP and VALIDATE**: run the US1 independent test via `/web-game-playtest`
4. US2 (T008–T013) lands in the same feature per the owner's single fidelity report — both gaps must close together

### Incremental Delivery

1. Setup → US1 → validate independently
2. US2 → validate flint independently
3. Polish: sweep, gates, playtest, ledger — then the standard post-implement hooks (commit-push via `/speckit-git-commit-push`, `/ponytail-debt`)

---

## Notes

- [P] tasks = different files, no dependencies; [Story] labels map tasks to spec stories
- Constrained-field citations: data-model.md `RIVERBANK.label` (T004), `ForestSceneHandle` removed props (T003), `ForestSceneHandle.pulse` + `SceneAnimKey` (T011), `FLINT_SPOT` + `SceneAnimKey` (T010), "Riverbank panel rows" table (T007); timing constants `RIVERBANK_DURATION`/`RIVERBANK_STILL` reused unchanged (T010/T012)
- Contracts 118/136/137/138/140 preserved: zero CSS geometry changes, canvas attributes/offsets untouched, fall code and `drawWater` untouched (contracts/ui-contract.md "Preserved contracts")
- Owner rules enforced in review: zero code comments, npm only, CI-only tests, `designs/` read-only, no engine/content/save edits