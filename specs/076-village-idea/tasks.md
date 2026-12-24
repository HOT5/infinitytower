# Tasks: Village Jobs & Population (Item 76 — village idea, coal era)

**Input**: `specs/076-village-idea/spec.md`, `specs/076-village-idea/plan.md`
**Branch**: `076-village-idea` (already created; this step adds no branch, no PR, no source edits)
**Verification policy**: Tests run in CI only per owner policy — implementer must NOT run `npm run test` locally. Local gates: `npm run typecheck`, `npm run lint`, `npm run build`. Browser verification is Playwright DOM assertions against `npm run dev` (counts, labels, buttons, canvas-host presence — never pixel-level). No Playwright config exists; the check is a one-off script, not a committed suite unless judged durable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US4). Setup/Foundational/Polish phases carry no story label.
- Every task carries an **Acceptance** line and a **Verification** line directly beneath it. A task is done only when both hold.
- Data-model citations: the plan's Data Model section is the canonical source for field constraints (it is folded into `plan.md` — no separate `data-model.md` exists). Implementing tasks cite `plan.md` Data Model `Entity.field` explicitly.

---

## Phase 1: Frontend-Design Gate (Principle XII — blocking, before ANY UI code)

**Purpose**: `/frontend-design` must settle layout, colour, and typography for the Pixi village view, the Control Room centre column, and `VillagePanel` before a single UI file is written. Plan R1/R8 and Risks make this binding; UI code written before this phase is unreviewed by definition.

- [x] T001 Invoke `/frontend-design` for the village view: Control Room centre column (640px), flat top-down layout anchors (camp, engine house, mine entrance, lab, Steelworks plot, house row/grid), procedural `Graphics` sprite style, job markers (shovel/pickaxe/flask), smoke and lit-window treatment, and the DOM fallback appearance. Acceptance: a written design output exists covering anchors, sprite shapes, palette, and fallback rendering; no `VillageView.tsx`/`VillagePanel.tsx` code exists yet. Verification: design output reviewed against plan R8 and spec FR-009/FR-010; record the decision in the implement PR description or a `specs/076-village-idea/design.md` note.
- [x] T002 Invoke `/frontend-design` for `VillagePanel` (right column): population/beds/houses readout, per-job `+`/`−` controls, idle count, next-house price + Buy House button, era-goal block absorbed from `VillageStatusCard`; confirm reuse of `.machine-card` tokens and the `296px | 640px | 296px` grid (`src/ui/styles.css:723`). Acceptance: panel layout, control placement, and aria-label copy decided before implementation. Verification: same review as T001; check the design keeps controls in the scrollable side column and never blocks the centre canvas.
- [x] T003 Confirm no React 19 / `@pixi/react` upgrade is needed: verify `pixi.js` v8 vanilla mount works against React 18.3 (pin exact 8.x at implement time). Acceptance: dependency decision recorded; `package.json` unchanged until Phase 3 task T026. Verification: `npm view pixi.js@8 version` / peer check; if a React-18-compatible `@pixi/react` is verified, note it as an isolated `VillageView.tsx`-only alternative — default remains vanilla.

**Checkpoint**: Design gate cleared. UI work may start only after T001–T003.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared data, state, save, and test-fixture plumbing that every user story depends on. No user story work begins until this phase is complete.

- [x] T004 [P] Add `VillageDef` + `village` entry to `src/content/mining.ts` (plan Data Model: `VillageDef.housePriceOreId` = `"coal"`, `basePrice` = `d(30)`, `priceGrowth` = 1.3, `bedsPerHouse` = 2, `arrivalIntervalSec` = 30, `housePowerDraw` = `d(1)`, `maxHouses` = 12, `starterPopulation` = 2); delete `VillageMilestoneDef`, the `villageMilestones` field, and its validator loop; add village validators (`housePriceOreId` in `oreTypes`, `basePrice > 0`, `priceGrowth > 1`, `bedsPerHouse >= 1`, `arrivalIntervalSec > 0`, `housePowerDraw > 0`, `maxHouses >= 1`, `starterPopulation >= 1`). Acceptance: content loads with the new block; milestone content is gone; each invalid-value branch fails load-time validation (FR-008). Verification: `npm run typecheck` + `npm run lint`; validator branches covered by CI test task T029.
- [x] T005 [P] Add six fields to `PowerState` in `src/engine/model.ts` (plan Data Model: `PowerState.houseCount` = 0, `PowerState.population` = `starterPopulation` (2), `PowerState.stokerCount` = 0, `PowerState.minerCount` = 0, `PowerState.researcherCount` = 0, `PowerState.arrivalAccumulatorMs` = 0; idle is derived, never stored). Acceptance: all six fields present as bounded `number` counters; no persisted lit/running flags added. Verification: `npm run typecheck`.
- [x] T006 Seed the six village fields in `createInitialMiningState` in `src/engine/state.ts`. Acceptance: a fresh state has 0 houses, population 2, all jobs 0, accumulator 0 (FR-001). Verification: `npm run typecheck`; fresh-state assertion in CI test T012.
- [x] T007 Extend save schema in `src/engine/save/schema.ts`: add optional `houseCount` / `population` / `stokerCount` / `minerCount` / `researcherCount` / `arrivalAccumulatorMs` to `SerializedPowerState`; `parsePower` reads them with the existing `count(v, fallback)` helper (fallbacks 0, `starterPopulation`, 0, 0, 0, 0) and clamps job counts to population and total assigned ≤ population; `serialize` writes them always. Acceptance: `CURRENT_SAVE_VERSION` stays 21, `migrate.ts` untouched, `loadGame()` never throws, a pre-feature save loads as a fresh camp (FR-001, FR-012, SC-006). Verification: `npm run typecheck` + `npm run lint`; CI tests T015/T016.
- [x] T008 Create the shared `staffAll(state)` test fixture helper (plan R9) — assigns stokers/miners/researchers to match owned generators/drills/labs — and use it (or seed assignments in each `fresh()` helper) in `tests/unit/mining/power.test.ts`, `drills.test.ts`, `labs.test.ts`, `coal-research.test.ts`, `save.storage.test.ts`, `village.test.ts`. Acceptance: all six suites build staffed states without weakening the staffing gate; helper lives in one shared test location. Verification: CI run green for all six suites; no test edited to bypass the gate.

**Checkpoint**: Foundation ready — content, model, seeds, save defaults, and staffed fixtures exist. User stories may now proceed in priority order.

---

## Phase 3: User Story 1 — Staffing makes the machines work (Priority: P1) 🎯 MVP

**Goal**: Machines work only when staffed: `min(owned, staffed, power capacity)`. A fresh player assigns a stoker and sees power; unstaffed machines burn/dig/make nothing. Free, instant, clamped assignment via one generic action.

**Independent Test**: Seeded engine run — 1 generator owned, 0 stokers: `powerMadePerSec` is 0 and no coal burns over a tick; assign 1 stoker → power made and coal decreases. Drill with 0 miners digs nothing; 1 miner → coal accrues. Assigning more stokers than generators or villagers than exist is a same-reference no-op (spec US1 Acceptance 1–5).

### Tests (CI only — do not run locally)

- [x] T009 [P] [US1] Rewrite/extend `tests/unit/mining/village.test.ts` with staffing-gate tests: 0 stokers → no burn/power; +1 stoker → 2/s (3/s after Better engine); 0 miners → no dig, 1 miner → 3/s (5/s after Better drill bit); 0 researchers → no science, 1 researcher → 1/s. Acceptance: each test fails against unstaffed behaviour and passes only with the gate. Verification: CI `npx vitest run tests/unit/mining/village.test.ts`.
- [x] T010 [P] [US1] Add assignment-clamp tests to `tests/unit/mining/village.test.ts`: `+1` no-op (same reference) when idle pool or machine count is exhausted; `−1` no-op when `assigned[job] <= 0`; moving a villager between jobs is free/instant. Acceptance: same-reference no-op proven with `toBe` identity checks, never partial moves (FR-002). Verification: CI.
- [x] T011 [US1] Add `"unstaffed"` stop-reason tests to `tests/unit/mining/village.test.ts`: `drillStopReason`/`labStopReason` return `"unstaffed"` when staffed count is 0 while power is available, checked after `"starved"` and before power reasons. Acceptance: existing starved/diverted/supply/no-allocation/short semantics unchanged. Verification: CI.

### Implementation

- [x] T012 [US1] Implement staffing readers and gates in `src/engine/power.ts` (plan R2/R3): `staffedGenerators`, `stokerCount`/`minerCount`/`researcherCount` readers; `settleGenerators` demand = `min(owned, stokerCount)`; `drillsRunning`/`labsRunning` cap by staffed count in addition to power; `settleDrills`/`settleLabs` call the `*Running` helpers; `powerMadePerSec` returns `ZERO` when staffed generators are 0 or starved; `totalPowerCapacity` becomes staffed-based; `generatorBurnPerSec` uses staffed count. Acceptance: unstaffed generator burns nothing and makes nothing; staffed counts never exceed owned (FR-003, FR-004). Verification: CI tests T009; `npm run typecheck`.
- [x] T013 [US1] Implement `assignVillager(state, content, job: "stoker" | "miner" | "researcher", delta: 1 | -1)` in `src/engine/power.ts` (plan R4): `+1` no-op (same reference) when `assigned[job] >= population - totalAssigned` or `assigned[job] >= machineCount(job)`; `−1` no-op when `assigned[job] <= 0`; free, instant, no RNG. Acceptance: idle stays derived (`population − stokers − miners − researchers`); no auto-assign default. Verification: CI tests T010.
- [x] T014 [US1] Add `"unstaffed"` variant to `drillStopReason`/`labStopReason` in `src/engine/power.ts` (checked after `"starved"`, before power reasons). Acceptance: unstaffed machines report `"unstaffed"` only when power would otherwise run them. Verification: CI test T011.
- [x] T015 [US1] Add store actions `{ type: "assign"; job; delta }` to `Action` and `reduceAction` in `src/state/store.ts`, dispatching to `assignVillager`. Acceptance: dispatching `assign` changes job counts by exactly ±1 or is a no-op; tick fan-out shape unchanged. Verification: `npm run typecheck` + `npm run lint`; CI test T010.
- [x] T016 [US1] Update `src/ui/components/PowerPanel.tsx`: head shows staffed counts (`Generators ×N · M staffed`, drills/labs likewise) and new `"unstaffed"` stop-reason copy ("stopped — no miner assigned." / "no researcher assigned."). Acceptance: staffed counts and unstaffed copy render from the store; no other panel behaviour changes. Verification: Playwright DOM assertion in T032 (staffed-count text present); `npm run build`.

**Checkpoint**: US1 is independently testable — staffing gate, assignment, and store action work end-to-end without houses or the view.

---

## Phase 4: User Story 2 — Houses grow the village (Priority: P1)

**Goal**: Purchasable houses add beds; newcomers arrive every 30 s until beds are full (including offline, 8-hour cap); houses draw 1 spare power each, newest unlit on shortfall.

**Independent Test**: Seeded engine run — buy house 1 (30 coal deducted); +30 s → population 3; +30 s → population 4; further ticks → still 4 until another house. Buy house 13 → rejected. With 1 house and 0 spare power, house reads unlit while population still grows (spec US2 Acceptance 1–6).

### Tests (CI only — do not run locally)

- [x] T017 [P] [US2] Add house tests to `tests/unit/mining/village.test.ts`: `housePrice` = `basePrice × priceGrowth^houseCount` (first house exactly 30 coal); `buyHouse` deducts exactly, adds 2 beds, no-op (same reference) at 12-house cap or when unaffordable; `villageBeds` = `starterPopulation + houseCount × bedsPerHouse` (max 26). Acceptance: cap and affordability proven with identity no-op checks (FR-005). Verification: CI.
- [x] T018 [P] [US2] Add population-growth tests to `tests/unit/mining/village.test.ts`: one newcomer per 30 s interval while `population < villageBeds`; accumulator resets to 0 when beds are full (no burst on next house buy); growth flows through `settleProducers` so offline settlement respects the 8-hour `PRODUCER_OFFLINE_CAP_MS` cap. Acceptance: arrival timing exact to the second via the 1-second loop; no arrivals beyond beds (FR-006). Verification: CI.
- [x] T019 [P] [US2] Add lit-house tests to `tests/unit/mining/village.test.ts`: `litHouses = min(houseCount, floor(powerUnusedPerSec / housePowerDraw))` — newest houses unlit on spare-power shortfall, beds unaffected. Acceptance: lit state is derived, never persisted (FR-007). Verification: CI.
- [x] T020 [P] [US2] Add save round-trip tests to `tests/unit/mining/save.storage.test.ts`: a save with village fields round-trips houses/population/job counts; a pre-feature save (fields absent) loads as a fresh camp (0 houses, population 2, all idle) without error. Acceptance: version stays 21; `loadGame()` never throws (SC-006). Verification: CI.

### Implementation

- [x] T021 [US2] Implement `housePrice(content, houseCount)`, `buyHouse(state, content)`, and `villageBeds(content, houseCount)` in `src/engine/power.ts` (plan R6): Decimal `.pow()` price curve; same-reference no-op at `houseCount >= maxHouses` (12) or balance < price; otherwise deduct exactly and increment. Acceptance: first house exactly 30 coal; 13th buy spends nothing (FR-005, FR-008). Verification: CI tests T017.
- [x] T022 [US2] Implement `settleVillage(state, content, elapsedMs)` in `src/engine/power.ts` (plan R5) and call it inside the existing 1-second `settleProducers` loop after `settleLabs`: accumulate `arrivalAccumulatorMs`; +1 population per `arrivalIntervalSec` while `population < villageBeds`; reset accumulator to 0 when beds are full. Acceptance: arrivals every 30 s, stop at full beds, offline growth within the 8-hour cap (FR-006). Verification: CI tests T018.
- [x] T023 [US2] Implement `litHouses` derivation and re-implement `villageView(state, content)` in `src/engine/power.ts` returning `{ houses, population, beds, idle, stokers, miners, researchers, litHouses, nextHousePrice: Decimal | null, maxHouses }`; delete `VillageMilestoneView` / `milestones` / `nextThreshold` and the old milestone `villageView` body. Acceptance: `nextHousePrice` is `null` at the 12-house cap; lit state derives from `powerUnusedPerSec` (FR-007, FR-009). Verification: CI tests T019; `npm run typecheck`.
- [x] T024 [US2] Add store action `{ type: "buyHouse" }` to `Action` and `reduceAction` in `src/state/store.ts`, dispatching to `buyHouse`; keep tick fan-out shape unchanged (`settleProducers` now includes `settleVillage` internally). Acceptance: dispatching `buyHouse` deducts coal and increments house count or is a no-op; no other action changed. Verification: `npm run typecheck` + `npm run lint`.

**Checkpoint**: US2 is independently testable — houses, growth, lit derivation, and save round-trip work without the Pixi view.

---

## Phase 5: User Story 3 — The village view shows the work (Priority: P1)

**Goal**: Replace the `VillageGrid` scoreboard with a PixiJS 8 village view (centre column) plus a DOM `VillagePanel` (right column) carrying job `+`/`−` controls and the house buy. Animation is cosmetic only.

**Independent Test**: Render the screen with a seeded state (1 stoker, 1 miner, 1 house): the view reports correct job counts and lit state; DOM `+`/`−` controls dispatch assignment actions; the Pixi canvas host mounts and unmounts without errors (spec US3 Acceptance 1–5).

### Tests (CI only — do not run locally)

- [x] T025 [P] [US3] Create `tests/unit/ui/VillagePanel.test.tsx`: DOM `+`/`−` buttons per job dispatch `assign` with correct job/delta and aria-labels; Buy House button dispatches `buyHouse`; population/beds/houses/idle/next-price render from `villageView`; fallback text renders when the canvas is unavailable. Acceptance: all assertions DOM-level (counts, labels, buttons) — no pixel checks. Verification: CI.
- [x] T026 [P] [US3] Remove `VillageGrid` tests (if any) and confirm `VillagePanel` replaces `VillageStatusCard` in the right column of `src/ui/screens/MineScreen.tsx` — no dangling imports of `VillageGrid` anywhere. Acceptance: `grep VillageGrid` returns only the deletion itself; `VillageStatusCard` no longer rendered. Verification: `npm run build`.

### Implementation

- [x] T027 [US3] Add `pixi.js` v8 to `package.json` (exact 8.x pinned; no other dependency change; no `@pixi/react`, no `@pixi/tilemap`). Acceptance: vanilla PixiJS only; React stays 18.3 (plan R1). Verification: `npm install` succeeds; `npm run build` green.
- [x] T028 [US3] Create `src/ui/components/VillageView.tsx`: vanilla PixiJS 8 mount in `useEffect` (async `app.init` with unmount-before-init cancel guard — destroy if unmounted after await); read store via `useSyncExternalStore`; procedural `Graphics` sprites (camp, engine house, mine entrance, lab, Steelworks plot, houses sized to `houseCount`); villager lerp toward job anchors in the ticker; smoke only while generators are staffed and fuelled; window fill only for lit houses; building hit areas dispatch `assign` (+1 if idle villager and free machine slot, else −1); `role="img"` with aria-label stating population, job counts, and lit houses; `try/catch` around init with DOM fallback (job counts + lit state as text) that keeps controls working. Acceptance: production never waits for a sprite; init failure degrades, never throws (FR-009, FR-010, FR-011). Verification: Playwright DOM assertions T032–T034; `npm run build`.
- [x] T029 [US3] Create `src/ui/components/VillagePanel.tsx`: population / beds / houses, per-job `+`/`−` buttons (aria-labels naming job and direction) + counts, idle count, next house price + Buy House button, era-goal block absorbed from `VillageStatusCard`; reads via `useSyncExternalStore`. Acceptance: every control operable without the canvas (FR-010). Verification: CI test T025; Playwright T033.
- [x] T030 [US3] Swap `src/ui/screens/MineScreen.tsx`: centre column renders `<VillageView />` instead of `VillageGrid`; right column renders `<VillagePanel />` instead of `<VillageStatusCard />`; delete `src/ui/components/VillageGrid.tsx`. Acceptance: Control Room grid stays `296px | 640px | 296px`; Steelworks preview still visible from the start (FR-013). Verification: Playwright T032–T034; `npm run build`.
- [x] T031 [US3] Replace `.village-grid*` styles in `src/ui/styles.css` with `.village-view` (host fills `.control-room__centre`, canvas 100% width, no overflow) and `.village-panel` rules reusing `.machine-card` tokens. Acceptance: no `.village-grid` rules remain; canvas does not overflow the centre column. Verification: `npm run build`; Playwright T032 (canvas host inside centre column).

**Checkpoint**: US3 is independently testable — the view renders seeded states, controls dispatch, and fallback works without WebGL.

---

## Phase 6: User Story 4 — Dilemmas, not just bigger numbers (Priority: P2)

**Goal**: At a full village (26 villagers), shifting one villager between jobs measurably changes production in opposite directions; Better engine frees hands.

**Independent Test**: Engine run at full village — 12 stokers / 4 miners / 10 researchers with Better engine researched: power made, coal dug, and science match authored per-machine rates capped by staffing and power; shifting one villager from researcher to miner changes science and coal rates in opposite directions (spec US4 Acceptance 1–3).

- [x] T032 [P] [US4] Add dilemma tests to `tests/unit/mining/village.test.ts`: full-village 12/4/10 split with Better engine → rates match authored rates capped by staffing and power; researcher→miner shift decreases science/s and increases (or holds at power cap) coal/s; same split pre-research needs more stokers for the same power. Acceptance: shift is measurable in opposite directions (SC-003). Verification: CI.
- [x] T033 [US4] Confirm no auto-assign default or automation research was introduced (coal era: machines always staffed); confirm Steelworks era goal unchanged and visible. Acceptance: `grep` shows no automation/auto-assign code paths; research content in `src/content/mining.ts` untouched by this feature. Verification: `npm run typecheck`; Playwright T034 (Steelworks preview present on fresh load).

**Checkpoint**: US4 validates the rules create tension, not a single best split.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verification, debt clearance, and ledger bookkeeping for the whole feature.

- [x] T034 Run Playwright DOM verification against `npm run dev` (one-off script, not committed unless durable): (1) fresh load — assign a stoker via `+`, assert aria-label/power readout changes and no power before assignment; (2) buy a house, assert house count/price updates; (3) `+`/`−` controls change job counts; (4) canvas host mounts (`canvas` element present in the centre column) and the view's aria-label reports population/job counts; (5) combat-regex smoke check on rendered text (standing gate). Acceptance: all five assertions pass DOM-level; no pixel assertions. Verification: Playwright script output green.
- [x] T035 Run manual sanity pass: fresh game → assign stoker → generator runs, smoke visible; buy drill, assign miner → coal accrues; buy house → population grows after 30 s; lab + researcher → science accrues; Steelworks preview visible from the start. Acceptance: all five steps observed. Verification: recorded notes in the implement summary.
- [x] T036 Run local quality gates: `npm run typecheck`, `npm run lint`, `npm run build`. Acceptance: all three green; `npm run test` NOT run locally (CI only). Verification: gate outputs in the implement summary.
- [x] T037 Run `/ponytail-debt` and clear every `ponytail:` comment introduced by this feature (plan Principle X). Acceptance: zero `ponytail:` markers remain in changed files. Verification: `grep -rn "ponytail:" src/ tests/` clean.
- [x] T038 Update Feature Ledger `.specify/memory/roadmap.md` with the 076 entry and confirm CI is green before merge. Acceptance: ledger row records staffing gate, houses/population, Pixi view, no version bump. Verification: CI run green; ledger diff present.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Frontend-Design Gate)**: No dependencies — but BLOCKS all UI work (Phase 5) and any UI-adjacent edits. Engine phases (2–4, 6) may proceed while the gate runs, but no UI code may be written before T001–T003.
- **Phase 2 (Foundational)**: Depends on Phase 1 only for UI tasks; blocks all user stories.
- **Phase 3 (US1, P1)**: Depends on Phase 2. MVP — complete and validate independently before Phase 4.
- **Phase 4 (US2, P1)**: Depends on Phase 2 and Phase 3 (`villageView` re-implementation assumes staffing readers exist).
- **Phase 5 (US3, P1)**: Depends on Phase 1 (design gate) and Phases 3–4 (engine + store actions the UI dispatches).
- **Phase 6 (US4, P2)**: Depends on Phases 3–4 (staffing + houses at full village).
- **Phase 7 (Polish)**: Depends on all desired user stories.

### User Story Dependencies

- **US1**: No story dependencies beyond Phase 2.
- **US2**: Uses US1 staffing readers; otherwise independent.
- **US3**: Consumes US1/US2 engine and store actions; presentation only.
- **US4**: Validates US1/US2 rules at full village.

### Within Each User Story

- CI test tasks are written first and must FAIL before implementation (tests run in CI only — confirm failure in the CI run, never locally).
- Engine before store before UI.
- Story complete before moving to the next priority.

### Parallel Opportunities

- T004, T005, T006, T007 (Phase 2) can run in parallel (different files).
- Test tasks within a story marked [P] can run in parallel with each other.
- Phases 3–4 engine work can proceed in parallel with Phase 1 design work (no UI edits until the gate clears).
- T027 (dependency pin) is independent of engine tasks.

---

## Parallel Example: Phase 3 (US1)

```bash
# Engine + tests in parallel, then store + UI readout:
Task: "Staffing readers and gates in src/engine/power.ts (T012)"
Task: "Staffing-gate and clamp tests in tests/unit/mining/village.test.ts (T009, T010)"
Task: "assignVillager in src/engine/power.ts (T013)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (design gate — UI only; engine may start in parallel).
2. Complete Phase 2 (foundational).
3. Complete Phase 3 (US1 staffing + assignment).
4. **STOP and VALIDATE**: CI green for US1; Playwright T032 item (1) passes.

### Incremental Delivery

1. Phase 2 → Foundation ready.
2. Phase 3 (US1) → Test independently → MVP.
3. Phase 4 (US2) → Test independently.
4. Phase 5 (US3) → Test independently (Playwright DOM check).
5. Phase 6 (US4) → Dilemma validation.
6. Phase 7 → Gates, `/ponytail-debt`, ledger, CI green → commit/push per workflow.

---

## Notes

- [P] tasks = different files, no dependencies.
- Tests are CI-only per owner policy — the implementer must never run `npm run test` locally; local gates are `typecheck`, `lint`, `build`.
- Every task carries Acceptance + Verification; a task is not done until both hold.
- `resolver.ts`, `stages/`, `migrate.ts` are untouched by this feature.
- No source edits, branches, or PRs in this tasks step — implementation is the next dispatch.
- Stop at any checkpoint to validate a story independently.
