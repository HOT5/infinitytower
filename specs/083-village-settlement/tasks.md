# Tasks: Village Settlement Scene — Grass, Trees, Paths and Settlement Detail, Buildable Plots and House Growth (Item 83)

**Feature**: `specs/083-village-settlement/spec.md` | **Plan**: `specs/083-village-settlement/plan.md` | **Checklist**: `specs/083-village-settlement/checklists/requirements.md`
**Branch**: `HOT5/083-village-settlement` (already created; this tasks step adds no branch, no PR, no source edits)
**Date**: 2026-12-24

**Scope binding from spec/plan (do not re-litigate)**: Variant C approved 2026-12-24 with corrections — three horizontal bands (UPPER: mine / electricity / lab sectors; CENTER: rest zone with tables + campfire; LOWER: 12 buildable plots), smaller buildings, connected dirt paths, animated work trips, programmatic Playwright acceptance (no screenshots), license ledger, no copying. FR-018: one marked plot per `content.village.maxHouses` (12); index below house count renders a house, at/above renders an empty-plot marker; purchase fills the next plot. FR-019: per-plot growth stage is a deterministic pure function of existing `population` (R4 formula, divisor 6, stagger 1, `starterPopulation = 2`); scene-rendering only. FR-006 (amended): anchors/doors move with buildings via the single authored layout table; `walker.ts` movement semantics frozen. FR-013: no engine, store, save, production, assignment, or tick behaviour change; no save-version bump; no new persisted state. FR-008/R8: per-class fallback matrix — a missing texture never throws, never blanks the village, never breaks assignment. FR-005/SC-004: settlement geometry built once per signature-change `draw()`, ticker stays walker + smoke only. FR-017: CC-BY sources need ledger rows + in-game attribution; lab exterior and tables stay clearly labelled drawn placeholders. Cozy villager slices (129–132) are NOT used (R3 deviation flag — animated sheets frozen). npm only (no pnpm). No `Math.random()` / `Date.now()` under `src/engine/`; scene data is authored constants or pure derivations.

**Files touched (only these)**:

- `src/ui/components/villageLayout.ts` — NEW pure module: `LAYOUT` + `houseStage` + `STAGE_DISPLAY` (zero imports, no Pixi, no RNG)
- `src/ui/components/walker.ts` — coordinates sourced from `LAYOUT`; signatures and semantics frozen (FR-006)
- `src/ui/components/VillageView.tsx` — scene rebuild on `LAYOUT` (ground grid, sectors, rest zone, plots/houses, glow, fallbacks); asset loading extended; smoke origin + spawn relocated
- `src/ui/components/VillagePanel.tsx` — CC-BY attribution credit line (FR-017)
- `public/assets/village/settlement/` — NEW: 17 cozy slices + 11 industrial crops, verbatim copies
- `public/assets/village/houses/house-stage1.png`, `house-stage2.png` — NEW original drawn growth-stage art
- `public/assets/village/ASSETS.md` — one ledger row per new file
- `tests/unit/ui/villageLayout.test.ts` — NEW pure tests (stage formula, plot count, exclusion rules, bounds)
- `tests/unit/ui/walker.test.ts` — coordinate assertions follow `LAYOUT`; semantics tests unchanged
- `tests/unit/ui/VillageView.test.tsx` — Pixi-mock extended: plots, stage swap, glow, fallbacks, trips, lifecycle, draw-cadence guard

No edits to `src/engine/`, `src/state/`, `src/content/`, `src/lib/`, save schema, or CSS beyond the attribution line's existing classes.

---

## Phase 1: Setup / Gates

**Purpose**: run the mandated design gate and re-verify asset provenance before any file is touched.

- [X] T001 Run the `/frontend-design` gate (Constitution Principle XII) before touching any UI file — finalize exact coordinates (band rects, sector crops, plot cells, path gap columns, table/campfire positions), palette harmony with the Charcoal Forge identity, empty-plot marker style, placeholder label wording (lab exterior + tables), and the attribution credit-line surface in `VillagePanel`; record the outcome before Phase 2. The plan's coordinates are authored defaults; the exclusion rules and band structure are binding
- [X] T002 [P] Re-verify the Variant C source downloads with real HTTP requests (SC-005): cozy farm pack (CC0, Ishtar Pixels) and the industrial packs — Turn-Based Strategy Buildings Set (mauriku, CC-BY 3.0), Industrial Mine Tileset (Spring Spring, CC0), Laboratory tileset PixelArt 16px (marceles/LandOfPixels, CC-BY 4.0); confirm each file's hash matches the rows already recorded in `previews/083-variants/assets-industrial/ASSETS.md`. A source that is down stands on its recorded hash and ledger row (spec assumption) — record the outcome, do not block
- [X] T003 [P] Confirm the working tree is on `HOT5/083-village-settlement` and clean; confirm npm only (never pnpm); confirm no engine/store/save/content file is edited anywhere in this feature

---

## Phase 2: Foundational — Assets and the Layout Table (blocking prerequisite for all user stories)

**Purpose**: land the verified art and the single authored geometry table everything else reads.

**Goal**: 28 verbatim asset copies + 2 original-drawn house sprites are on disk with ledger rows, and `villageLayout.ts` exposes the whole scene's geometry and stage formula as pure, testable data.

**Independent test**: `npx vitest run tests/unit/ui/villageLayout.test.ts` passes with no DOM and no Pixi; the ledger diff (T023) is clean.

- [X] T004 [P] Copy the 17 cozy-pack slices verbatim (original filenames, zero renaming) from `previews/083-variants/` into `public/assets/village/settlement/`: `slice-034` (base grass), `slice-035` (grass variant), `slice-040` (pond water), `slice-049` (dirt path — also serves the `slice-023` pebble role; identical hash, copy once), `slice-107` (fence run), `slice-111` (fence post), `slice-116`/`slice-117`/`slice-118`/`slice-119` (trees), `slice-120`/`slice-121`/`slice-122`/`slice-123`/`slice-124`/`slice-126` (rocks), `slice-128` (house, 80×96). Depends on T002
- [X] T005 [P] Copy the 11 industrial crops verbatim into `public/assets/village/settlement/`: `tbs-power-plant`, `tbs-cooling-tower` (CC-BY — attribution required), `mine-elevator`, `mine-grid`, `mine-frame-red`, `mine-hazard-a`, `mine-hazard-b`, `lab-hazard-machine`, `lab-console`, `lab-vial-machine`, `lab-panel`. Depends on T002
- [X] T006 [P] Draw the two original growth-stage house sprites in `public/assets/village/houses/`: `house-stage1.png` (56×68, larger house) and `house-stage2.png` (60×80, multi-storey), original work in a palette harmonizing with the cozy grass (FR-019, FR-017)
- [X] T007 Add one ledger row per new file to `public/assets/village/ASSETS.md` — 28 copied files (source page, author, license, SHA-256, native size; hashes reused from the preview ledgers + T002 re-verification) and the 2 drawn house sprites (original work, date, dimensions). Rule: no asset ships without a row (FR-010, SC-005). Depends on T004, T005, T006
- [X] T008 Create `src/ui/components/villageLayout.ts` — pure module, zero imports (no Pixi, no RNG, not even type imports), exports: `LAYOUT` (cell size; `sectors.mine/power/lab` each `{ rect, door, anchor }`; `steelworks` rect ~270,190 100×60 in the corridor; `rest` = plaza rect y 256–384 + tables positions + campfire point beside tables; `plots`: 12 authored cells 72×84 px, row A y=452 / row B y=552, x = 44 + i×96; `paths`: gap-column runs x≈128/512 y 384–632 + plaza→sector-door runs through the corridor; `trees`/`rocks`/`fences`/`water` cell refs per the plan's scene-layout section; `spawn` plaza centre ~320,320; `smokeOrigin` at the power-plant chimney) with the T001-finalized coordinates; `houseStage(population, index, starterPopulation) = clamp(floor((population − starterPopulation − index) / 6), 0, 2)` with `starterPopulation = 2`; `STAGE_DISPLAY = [{ w:40, h:48 }, { w:56, h:68 }, { w:60, h:80 }]`. Every rectangle/point within 0–640 scene px. Depends on T001
- [X] T009 Create `tests/unit/ui/villageLayout.test.ts` (pure, no mock, no DOM): stage formula exact thresholds — plot 0 stage 1 at population 8 and stage 2 at 14; plot 11 stage 1 at 19 and stage 2 at 25; max population 26 (2 + 12×2 beds) so every plot can reach stage 2; clamping below 0 and above 2; monotonicity in population; `LAYOUT.plots.length === content.village.maxHouses`; exclusion rules — no plot cell intersects any path run, tree, rock, fence, or water cell; every door/anchor lies on open ground outside all footprints; the 80 px ground-grid wander points never fall inside sector rects, steelworks, campfire, or occupied plots; all `LAYOUT` rects/points within 0–640. Depends on T008

**Checkpoint**: layout table and assets land with tests green — scene work can now begin.

---

## Phase 3: Foundational II — Walker Rewiring (frozen semantics)

**Purpose**: retire `walker.ts`'s hardcoded coordinates in favour of `LAYOUT` reads without changing any movement behaviour.

**Goal**: `wanderPoints` / `workplaceDoor` anchors read from `LAYOUT`; `stepWalker` phases, pauses, cooldowns, frame cycling, and trip semantics are byte-for-byte the same machine (FR-006, SC-002).

**Independent test**: `npx vitest run tests/unit/ui/walker.test.ts` passes — every semantics test unchanged and green, coordinate assertions updated to `LAYOUT` values.

- [X] T010 Replace the hardcoded coordinate literals in `src/ui/components/walker.ts` with `LAYOUT` reads — `wanderPoints` job anchors, campfire point (tag stays `"campfire"` — internal name for the rest-zone social point, R6), house-row points, and the 80 px open-ground grid; `workplaceDoor(job)` returns each sector's `LAYOUT` door. Signatures, `mode` union, phases, `ARRIVAL_RADIUS`, walk speed, pause and trip-cooldown draws, and frame cadence are untouched. Depends on T008
- [X] T011 Update the coordinate assertions in `tests/unit/ui/walker.test.ts` to the `LAYOUT`-derived values (new doors, new anchors, new spawn); every movement/trip/pause/frame-cycling semantics test stays byte-identical and green, including the 081 frame-by-frame walk pattern. Depends on T010

**Checkpoint**: walkers walk on the new geometry with frozen semantics — both scene stories can now build on it.

---

## Phase 4: User Story 1 — The village reads as a settlement, not a flat field (Priority: P1) 🎯 MVP

**Story goal**: grass-tiled ground with visible variation, three upper workplace sectors, center rest zone, connected dirt paths, trees/props framing, and the LOWER band of 12 marked buildable plots — houses at growth stages, all rendered smaller — while existing buildings, houses, and villagers stay unchanged in behaviour.

**Independent test**: open the Village screen — the canvas shows grass variation, at least one dirt path, at least one tree, at least one prop, 12 plot markers (fewer houses → more empty markers), sector groups, and rest-zone tables; buying a house fills the next empty plot; `npx vitest run tests/unit/ui/VillageView.test.tsx` passes under the Pixi mock.

- [X] T012 [P] [US1] Extend the asset loading in `src/ui/components/VillageView.tsx`: load the 28 settlement files from `public/assets/village/settlement/` plus `house-stage1.png`/`house-stage2.png` through the existing `Assets.load` + `import.meta.env.BASE_URL` + per-asset `try/catch` pattern into the `textures` map (FR-008); stop loading the old `engine-house`/`mine`/`lab` textures (files stay on disk, ledger rows remain). Depends on T004, T005, T006
- [X] T013 [US1] Rebuild the `draw()` layer stack in `src/ui/components/VillageView.tsx` in order: full-bleed 20×20 grass grid (400 sprites sharing `slice-034`/`slice-035`, variant pattern `(x*7+y*13) % 13 === 0`, `scale = 2`, nearest crisp) → paths/water/trees/rocks/fences at authored cells → three sector groups from the industrial crops, each with a transparent interactive `hitArea` rect (`eventMode 'static'`, `cursor 'pointer'`, same assign dispatch as today) → steelworks plot at the corridor rect (visible, non-clickable, existing stroke-rect fallback) → rest plaza (drawn table shapes + one shared placeholder Text label + campfire sprite at the new point, wander tag unchanged) → walker nodes. Everything built once per signature-change `draw()` only — the signature `[houses, litHouses, stokers, miners, researchers, idle, population]` is unchanged (FR-005, FR-014, FR-007; R2, R6, R9, R10). Depends on T008, T012
- [X] T014 [US1] Implement plot occupancy and house rendering in `src/ui/components/VillageView.tsx`: `occupied(i) = i < houses`; occupied plots render the `houseStage(population, i, starterPopulation)` sprite centred in the cell at `STAGE_DISPLAY` size (stage 0 = cozy `slice-128` at scale 0.5 → 40×48; stage 1/2 = `house-stage1.png`/`house-stage2.png`); empty plots render a dashed-rect marker `Graphics` visibly distinct from bare ground; lit state (`i < litHouses`) renders a warm-glow `Graphics` overlay (small rect + soft circle, lit-window colour family) on top of ANY stage sprite (FR-018, FR-019, R4, R5). Depends on T013
- [X] T015 [US1] Implement the per-class fallback matrix (R8) in `src/ui/components/VillageView.tsx`: grass tiles → single flat dark ground rect; sector crops → dashed labelled placeholder rect + interactive hitArea (assign still works with no texture); house sprite any stage → rect house with yellow lit window + glow overlay still applies; decorative (trees, rocks, fences, water, paths) → silently skipped; campfire/steelworks → existing circle/rect fallbacks unchanged; villager sheets → existing coloured-rect walker fallback unchanged. A missing texture never throws and never blanks the village (FR-008). Depends on T013, T014
- [X] T016 [P] [US1] Relocate the walker spawn point to the plaza centre and the smoke origin to the power-plant chimney in `src/ui/components/VillageView.tsx` (`LAYOUT.spawn`, `LAYOUT.smokeOrigin`); adapt the smoke despawn threshold to the new origin; smoke semantics frozen — spawn only while generators are running, max 6 puffs, rise + grow per frame, ticker-only (R6). Depends on T008, T013
- [X] T017 [US1] Extend `tests/unit/ui/VillageView.test.tsx` (Pixi mock): 12 empty-plot markers render when `houses < 12`; a house purchase fills the next empty plot and the container `aria-label` house/population counts update; stage sprite swaps at the population thresholds (stage 0 cozy slice → stage 1/2 drawn sprites at the pinned thresholds); warm glow renders only for `i < litHouses` at every stage; sector click-to-assign still dispatches the same actions; per-class fallbacks — a deliberately missing texture produces no throw, the scene still renders, and assign still dispatches (R8 matrix, one case per class); trees/paths/props survive a redraw. Depends on T013, T014, T015

**Checkpoint**: the settlement scene renders, plots fill on purchase, and houses grow — US1 delivers the feature on its own.

---

## Phase 5: User Story 2 — Villagers still walk, work, and follow house counts (Priority: P1)

**Story goal**: the preservation contract — assigned villagers complete animated work trips through the rest zone into the new sector doors, idle villagers wander only, walker count follows house count, and no game value changes.

**Independent test**: assign one villager per job and watch: each walks to the correct sector door, disappears inside, reappears at the door, resumes wandering; buying a house grows the walker count and rebuilds the scene without losing trees or paths; `npx vitest run tests/unit/ui/walker.test.ts tests/unit/ui/VillageView.test.tsx` passes.

- [X] T018 [P] [US2] Verify and extend `tests/unit/ui/walker.test.ts`: the 081 frame-by-frame walk pattern is preserved at the new `LAYOUT` doors; a work trip (`to-door` → `inside` → exit) targets the correct sector door for stoker/miner/researcher with bounded hidden period; idle villagers pick wander targets only (campfire point, house-row points, open-ground grid) and never enter a building; seeded rng extremes stay within authored bounds (FR-006, SC-002). Depends on T010, T011
- [X] T019 [US2] Add Pixi-mock trip and preservation tests in `tests/unit/ui/VillageView.test.tsx`: seeded state with one stoker/miner/researcher — the sprite reaches the sector door, `visible` becomes `false` for a bounded period, `true` again at the door, wandering resumes; the trip route passes through the rest zone (FR-016); a house purchase redraws the scene, the walker count follows the new house count, no walker is left without a node, no crash, trees/paths/props survive the redraw (FR-007, US2 scenarios 1–4). Depends on T014, T018

**Checkpoint**: walking behaviour is provably unchanged on the new geometry — SC-002 met.

---

## Phase 6: User Story 3 — The scene loads cleanly and stays cheap (Priority: P1)

**Story goal**: the PixiJS lifecycle contract — clean mount/hide/show/unmount, graceful fallbacks, zero per-frame scene rebuilding.

**Independent test**: mount the Village view, hide/show the tab, navigate away and back — no console errors, ticker pauses while hidden, walkers resume without jumping, `app.destroy()` on unmount with no ticker callback after; `npx vitest run tests/unit/ui/VillageView.test.tsx` passes.

- [X] T020 [P] [US3] Extend `tests/unit/ui/VillageView.test.tsx` lifecycle coverage: mount produces no console errors and every settlement asset request path is `BASE_URL`-prefixed (`/assets/village/...`); hide → ticker stopped, show → resumed with walkers at their last positions (no jump) and the scene unchanged; unmount destroys the Pixi app and no ticker callback fires afterwards; a failed settlement texture causes no unhandled rejection (FR-009, SC-006, acceptance criteria 2–3). Depends on T013
- [X] T021 [US3] Add the draw-cadence guard test in `tests/unit/ui/VillageView.test.tsx`: instrument `draw()` — exactly one call per signature change (arrival/purchase), never per frame; between frames only walker position/direction/frame and smoke change (FR-005, SC-004, acceptance criterion 5). Depends on T017

**Checkpoint**: lifecycle and performance contracts are proven — all three stories green.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T022 [P] Add the in-game CC-BY attribution credit line in `src/ui/components/VillagePanel.tsx` (TBS Buildings Set — mauriku, CC-BY 3.0; Laboratory tileset — marceles/LandOfPixels, CC-BY 4.0), DOM-accessible, at the T001-gate-confirmed surface (FR-017). Depends on T001
- [X] T023 [P] Ledger diff check: every file under `public/assets/village/` has an `ASSETS.md` row — scriptable comparison of the file list against ledger rows (acceptance criterion 6, SC-005). Depends on T004, T005, T006, T007
- [X] T024 [P] Ad-hoc Playwright/Chromium script (precedent: commit `2483774`, no screenshots): serve the build; assert every settlement-layer asset request is `BASE_URL`-prefixed and returns 200; assert a deliberately missing settlement texture falls back without breaking the canvas; assert the container `role="img"` + `aria-label` survive mount and update after a purchase (acceptance criterion 3 and criterion 1 DOM checks, programmatic only). Depends on T012
- [X] T025 Run the local gates green: `npm run typecheck && npm run lint && npm run build` (npm only; full suite runs in CI per owner policy). Depends on T008–T021
- [X] T026 Manual quickstart (`npm run dev`): buy houses → plots fill in order → stages grow as population rises (plot 0 upgrades first); assign villagers → animated work trips through the rest zone; smoke rises from the power-plant chimney only while running; no console errors. Depends on T017, T019
- [X] T027 Run `/ponytail-debt` — resolve every `ponytail:` comment introduced during this feature (Principle X; mandatory after implement). Depends on T025
- [X] T028 Update the Feature Ledger `.specify/memory/roadmap.md` with the 083 row outcome (current state + decision log). Depends on T025, T026

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup/Gates)**: no dependencies — T001 gates everything downstream; T002/T003 run in parallel
- **Phase 2 (Foundational)**: depends on Phase 1 — BLOCKS all user stories (T007←T004–T006; T009←T008)
- **Phase 3 (Foundational II)**: depends on T008 — BLOCKS Phases 4–5 (walker rewiring is the shared geometry prerequisite)
- **Phase 4 (US1)**: depends on Phases 2–3
- **Phase 5 (US2)**: depends on Phase 3; T019 also needs T014
- **Phase 6 (US3)**: depends on Phase 4 (T021 needs T017)
- **Phase 7 (Polish)**: depends on the stories being complete

### Task Dependency Graph

```
T001 ──→ T008 ──→ T009
T002 ──→ T004, T005 ──→ T007 ──→ T023
T002, T006 ──→ T007
T001 ──→ T008 ──→ T010 ──→ T011 ──→ T018 ──→ T019
T008, T012 ──→ T013 ──→ T014 ──→ T015 ──→ T016 ──→ T017 ──→ T020, T021
T012 ──→ T024
T017, T019 ──→ T026
T025 ──→ T027, T028
```

### Parallel Opportunities

- T002 ∥ T003 ∥ T001's coordinate work (gate decision first, copies after T002)
- T004 ∥ T005 ∥ T006 (different files/dirs)
- T018 ∥ T020 ∥ T022 ∥ T023 ∥ T024 once their prerequisites land
- Within Phase 4, T012 is the only parallel-safe start; T013→T017 are sequential (same file)

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 gates + Phase 2 assets/layout table + Phase 3 walker rewiring
2. Phase 4 (US1): scene rebuild, plots, growth stages, fallbacks
3. **STOP and VALIDATE**: US1 independent test + `npx vitest run tests/unit/ui/villageLayout.test.ts tests/unit/ui/VillageView.test.tsx`

### Incremental Delivery

1. Foundation complete → walkers already walk the new geometry safely (US2 semantics frozen from Phase 3)
2. US1 → the settlement look ships (MVP)
3. US2 → preservation contract proven on the new scene
4. US3 → lifecycle + performance contract proven
5. Phase 7 → attribution, ledger, network acceptance, gates, debt cleanup

### Guardrails

- No engine/store/save/content edit anywhere — if a task seems to need one, stop and escalate
- Exclusion rules are pure tests (T009), not eyeballing; coordinates may move at the gate but rules are binding
- `walker.ts` semantics freeze: coordinate literals only, never machine logic
- `draw()` signature unchanged; ticker walker+smoke only
- npm only; no `Math.random()`/`Date.now()` under `src/engine/`

---

## Notes

- [P] tasks = different files or non-overlapping regions, no incomplete-task dependency
- [Story] labels map tasks to US1/US2/US3 for traceability; Setup/Foundational/Polish carry no story label
- Tests are requested by the spec (acceptance criteria + plan Test Strategy) — they ship with each story, not as a separate phase
- Commit after each task or logical group; stop at any checkpoint to validate independently
- Verification quickstart (plan §Verification): `npm run typecheck && npm run lint && npm run build`, then the three vitest files, then `npm run dev` manual pass

## Extension Hooks

- `before_tasks` (mandatory, session gate): **executed and passed** — only this worker session in working state; coordinator idle; no other workers.
- `after_tasks`: no hooks registered under `hooks.after_tasks` in `.specify/extensions.yml` — skipped.