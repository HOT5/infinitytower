---

description: "Task list for feature 137 — Square Scene Art Fill"
---

# Tasks: Square Scene Art Fill

**Input**: Design documents from `/specs/137-square-scenes/`

**Prerequisites**: plan.md, spec.md (final on `HOT5/137-square-scenes`), research.md, data-model.md, quickstart.md — all FINAL; scope is resize-only and must not be revisited.

**Tests**: one appended tiling-geometry check per plan (non-trivial flip/coverage math); full suite CI-only per owner policy. No TDD-first ordering — the check is appended after the helper port.

**Organization**: tasks grouped by user story; shared art-module work is foundational.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/worktrees, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths in descriptions

Owner constraints baked into every implementation task: **zero code comments anywhere** (owner rule — no `ponytail:` markers either), **no new files**, **npm only**, never touch port 5173 or other worktrees, zero CSS/JSON/engine/save diffs (FR-008, FR-010).

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: confirm a green baseline before any edit.

- [ ] T001 Verify branch `HOT5/137-square-scenes` at tip 8e40514 with a clean `git status`, then run `npm run typecheck` and `npm run lint` (the 2 pre-existing exhaustive-deps warnings in `src/ui/components/VeinField.tsx` are the known baseline; 0 new issues expected). Run `npm install` first only if `node_modules` is missing.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the design gate and the shared helpers both stories consume. **⚠️ No scene-art edit may begin until T002 and T003 are complete.**

- [ ] T002 Invoke `/frontend-design` (MANDATORY Constitution XII gate — blocking before ANY code edit) and the `pixelorama` / `pixelfx` skills named in the spec's Implementation Gates for the canvas art-redraw pass. Work from the corrected designer reference ONLY: `C:/Users/danii/orca/workspaces/infinitytower/tripodfish/designs/infiniti-square-scenes-resize-only.html` (research D1 — the withdrawn `infiniti-square-scenes.html` must not be read). Confirm the port targets: `SQUARE = 500`, `paintExtended`, `extendBackdrop`, Forest offsets 36/116, Mine offsets 2×CELL/5×CELL.
- [ ] T003 Port the tiling helpers verbatim from the reference into `src/ui/components/forestSceneArt.ts` (additive only — every existing export `SCENE_W`, `SCENE_H`, painters, fall simulation, audio, `seededRng` stays frozen; no new files per research D3; no code comments): `export const SQUARE = 500` per data-model.md Display constants `SQUARE` (coverage bound = 500), plus `paintExtended(ctx, width, height, left, top, paint)` and `extendBackdrop(source, left, top)` exactly as transcribed in plan.md section A (flip math per research D4).
- [ ] T004 [P] Capture the SC-003 baseline BEFORE any feature edit (quickstart Prerequisites): on a throwaway checkout of **f4130de** (pre-change tip), serve Vite on a free port (e.g. 5199, never 5173), drive Playwright headless, and record the Mine-region pixel digest from `getImageData(0, 0, 400, 250)` on a fresh profile — in both identification states: (a) fresh all-rock field, (b) after one "Discover a new vein" identification. Text-only; no screenshots. Independent of T002/T003 (different checkout; no repo edits).

**Checkpoint**: gate cleared, helpers exported, baseline digest stored — scene rewiring can begin.

---

## Phase 3: User Story 1 — Mine scene fills the square panel (Priority: P1) 🎯 MVP

**Goal**: the Mine canvas becomes a square 500×500 bitmap with the original 400×250 rock art mirrored-extended to the edges at offset (50, 125); the 120-cell/25px grid and pre-/post-identification ore art are pixel-identical to today.

**Independent Test**: open the Mine tab on a fresh profile, measure `canvas.vein-field` attributes (500×500) and confirm the grid region reads unchanged; mine a cell and confirm identical ore art + identification readout.

### Implementation for User Story 1

- [ ] T005 [US1] Rewire `src/ui/components/VeinField.tsx` per plan.md section C: add component-local constants `SCENE_LEFT = 2 * CELL`, `SCENE_TOP = 5 * CELL` per data-model.md `VeinField.tsx SCENE_LEFT / SCENE_TOP` (50 / 125, designer-specified); set canvas attributes `width={SQUARE} height={SQUARE}` (import `SQUARE`, `extendBackdrop` from `forestSceneArt.ts`) leaving `aria-label` untouched (119 readout contract); in `getBackdrop()` replace the baked canvas with `extendBackdrop(baked, SCENE_LEFT, SCENE_TOP)` (extended field is passive decor only — FR-004; `buildBackdrop`, `seededRng(3919)`, `CANVAS_W`/`CANVAS_H` frozen); in `drawScene()` wrap the cell/pickaxe/focus-ring/character drawing in `save()` / `translate(SCENE_LEFT, SCENE_TOP)` / `restore()` so every inner draw keeps art-local coordinates — `cellOrigin`, `GRID` (`variants["120"]`), `CELL=25`, ring geometry, `drawCharacter`, `centerOf`, marker-walk interpolation (`prevPosRef`, 240ms step, reduced-motion skip), `oreCellArt` identification gating, X/10 readout, prospect/pickaxe gate ALL untouched (FR-003, FR-006, FR-007). No code comments.

**Checkpoint**: Mine tab renders a square scene with the original region intact — verifiable standalone via T009.

---

## Phase 4: User Story 2 — Forest scene fills the square panel (Priority: P2)

**Goal**: the Forest canvas becomes a square 500×500 bitmap; the original forest art (offset 36/116) plus the river band are mirrored-extended with the reference's static-base + shaken-copy draw; tree cutting behaves identically.

**Independent Test**: open the Forest tab, measure the canvas (500×500, no bands), click "Cut wood" and confirm the tree falls and wood increases exactly as before.

### Implementation for User Story 2

- [ ] T006 [US2] Rewire `src/ui/components/ForestScene.tsx` per plan.md section B: add component-local constants `SCENE_LEFT = 36`, `SCENE_TOP = 116` per data-model.md `ForestScene.tsx SCENE_LEFT / SCENE_TOP` (designer-specified); set canvas attributes `width={SQUARE} height={SQUARE}` (was `CROP_W`×`SCENE_H`); in the terrain-bake `useEffect`, keep `buildTerrain` unchanged (still 400×250) then bake `terrainRef.current = extendBackdrop(terrain, SCENE_LEFT, SCENE_TOP)`; rewrite `drawRef.current` in the reference-exact order (research D6): `drawImage(terrain, 0, 0)` BEFORE `save()` (static base covers edges during shake), shake `save()` + existing translate math unchanged, second `drawImage(terrain, 0, 0)`, `paintExtended(ctx, SCENE_W, SCENE_H, SCENE_LEFT, SCENE_TOP, () => drawWater(ctx, timeRef.current, glintsRef.current))` replacing the plain `drawWater` call (`drawWater` itself frozen), then `translate(SCENE_LEFT, SCENE_TOP)` replacing `translate(-CROP_X, 0)` with `rebakeLayer()`, layer draw, falling-tree loop, `drawParticles` unchanged in art coordinates, then `restore()`. `CROP_X = 68` / `CROP_W = 250` STAY defined for the `fell()` candidate window only (FR-006, SC-004); `createFall`, `stepFall`, `strikeFall`, `cedarProject`, particles, glints, audio, reduced-motion path all untouched. No code comments.

**Checkpoint**: Forest tab renders a filled square scene with working tree collection — verifiable standalone via T010.

---

## Phase 5: User Story 3 — Consistent square surface across all tabs (Priority: P3)

**Goal**: verify the 136 square-surface contract now holds with zero band gaps in every tab, at every supported breakpoint. (No new implementation — T005/T006 deliver the square canvases; this story is measurement.)

**Independent Test**: click through all six tabs at 1440×900 / 959 / 470 / 365; every `.scene-surface` measures square and identical; Forest/Mine canvases show no band geometry.

### Verification for User Story 3

- [ ] T007 [P] [US3] Run quickstart V1 + V2 in Playwright (text-only, zero screenshots — owner rule): temp Vite server on a free port (`npx vite --port 5199 --strictPort`, WMI-detached, killed after), fresh browser context; at each viewport 1440×900 / 959 / 470 / 365 click through all six tabs and measure `.scene-surface` `getBoundingClientRect()` (width === height within 1px; identical across tabs; `scrollWidth <= innerWidth` at 365); on Forest and Mine tabs assert `#forest-scene` and `canvas.vein-field` attributes `width === height === 500` and computed `object-fit: contain` (no-band derivation per quickstart V2).

**Checkpoint**: all user stories independently functional — the surface is square and filled everywhere.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: the one appended unit check, behavioral pixel verification, quality gates, and feature close-out.

- [ ] T008 [P] Append ONE mirror-tiling geometry describe to `tests/unit/ui/forestScene.test.ts` using the recording-ctx pattern from `tests/unit/vein-field-art.test.ts`: assert `paintExtended` emits a tile transform whose col=0/row=0 unflipped placement is exactly `(left, top)` (the SC-003 pixel-match guarantee, data-model.md Validation rules "Original-region identity") and that the loop covers `[0, SQUARE]²` for both authored offsets (36/116 and 50/125 at 400×250 — data-model.md Validation rules "Tile coverage"; research D4 3×3 spans). Depends on T003 only — safe to write in parallel with T005/T006 (different file). No code comments.
- [ ] T009 Verify SC-003 pixel-match per quickstart V3: in-page `getImageData(50, 125, 400, 250)` on the feature build vs the T004 baseline digest from f4130de `getImageData(0, 0, 400, 250)` — byte-identical in BOTH identification states (fresh all-rock; after first identification), draws settled (wait ≥500ms after state change or force `prefers-reduced-motion`). Spot-check FR-004/FR-007: zero ore-host tone pixels (`#68777b`, `#56646c`) in the grid region on the fresh field, host tones > 0 after first identification, extended margin strip `getImageData(0, 0, 50, 500)` contains only backdrop rock tones. Text-only.
- [ ] T010 Verify SC-004 + 119 readout per quickstart V4 + V5: Forest tab "Cut wood" click → wood readout increases, fall path runs (two `getImageData` snapshots differ across the fall), zero console errors, reduced-motion context still grants wood without animation; Mine tab vein counter, "Identifying: X/10" line, prospect lock wording, and `canvas.vein-field` aria-label identical to the pre-change DOM. Text-only.
- [ ] T011 Run quickstart V6 (`npm run typecheck` + `npm run lint` — 0 errors, only the 2 known VeinField warnings) and record the test-sweep confirmation: plan.md's sweep table found NO stale assertions (forestScene geometry asserts `SCENE_W===400`/`SCENE_H===250` which stay true; vein-field-art, SteamMvpScreen, smoke tests all pass as-is); the appended describe from T008 passes when CI runs the suite (CI-only per owner policy — do not run the full suite locally).
- [ ] T012 Close-out: run `/ponytail-debt` (expect 0 markers — zero code comments per owner rule), update the Feature Ledger row for 137 in `.specify/memory/roadmap.md`, then confirm scope with `git diff --stat`: ONLY `src/ui/components/forestSceneArt.ts`, `ForestScene.tsx`, `VeinField.tsx`, `tests/unit/ui/forestScene.test.ts`, `roadmap.md`, and `specs/137-square-scenes/` may appear — zero diffs to `src/ui/styles.css`, `mine-ore-palettes.json`, `veinFieldArt.ts`, `SteamMvpScreen.tsx`, engine, content, or save schema. Commit + push on `HOT5/137-square-scenes` is driven by the mandatory `speckit.git.commit-push` after-implement hook; verify with `git show --stat` that only intended files landed (PS 5.1 git-wrapper gotcha).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately.
- **Foundational (Phase 2)**: T001 first; T002 gates ALL code edits (T003 onward); T003 gates T005/T006/T008; T004 [P] runs anytime before T009 but per quickstart must happen BEFORE feature edits (do it right after T001).
- **US1 (Phase 3)** / **US2 (Phase 4)**: depend on T002+T003. Single worker → sequential P1 → P2 (strict-sequential SDD; they touch different files so a second worker could parallelize them).
- **US3 (Phase 5)**: depends on T005+T006 (measures their result).
- **Polish (Phase 6)**: T008 [P] needs only T003 (parallel with Phases 3–5); T009 needs T004+T005; T010 needs T006; T011 needs all edits; T012 last.

### Within Each User Story

- No test-first ordering — the single unit check (T008) is appended after the helper port and earns its place via the non-trivial flip/coverage math.
- Component rewires are one task each; verification is split by success criterion so each check fails independently.

### Parallel Opportunities

- T004 (baseline capture on a throwaway f4130de checkout) runs in parallel with T002/T003.
- T008 (test file) runs in parallel with T005/T006 (different files).
- T009 and T010 could share one Playwright server session but validate different stories; keep as separate checks.

### Parallel Example: after T003 completes

```bash
Task: "T005 [US1] Rewire VeinField.tsx (square canvas + grid offset translate)"
Task: "T006 [US2] Rewire ForestScene.tsx (square canvas + mirrored backdrop)"   # different file
Task: "T008 [P] Append tiling-geometry describe to tests/unit/ui/forestScene.test.ts"  # different file
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 → T002 (gate) → T003 (helpers) + T004 [P] (baseline).
2. T005 (Mine rewire).
3. **STOP and VALIDATE**: T009 pixel-match + T007 surface measurement on the Mine tab.

### Incremental Delivery

1. Setup + Foundational → gate cleared, helpers exported, baseline stored.
2. US1 → Mine fills the square, region pixel-identical (MVP — the higher-traffic surface).
3. US2 → Forest fills the square, collection unchanged.
4. US3 → six-tab surface consistency verified.
5. Polish → unit check, behavior verification, gates, ledger, commit.

---

## Notes

- [P] tasks = different files/worktrees, no dependencies on incomplete tasks.
- Each task is an independently verifiable increment: helpers port verifiably compile, each scene rewire is one diff-checked file, each verification check maps to one SC.
- Reference of record: `tripodfish/designs/infiniti-square-scenes-resize-only.html` ONLY (research D1).
- Total: 12 tasks — Setup 1, Foundational 3, US1 1, US2 1, US3 1, Polish 5. MVP = through T009.