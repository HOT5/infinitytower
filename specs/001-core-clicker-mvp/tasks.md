---
description: "Task list for Core Clicker MVP implementation"
---

# Tasks: Core Clicker MVP

**Input**: Design documents from `specs/001-core-clicker-mvp/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Included — the constitution requires unit tests for economy + migrations
(Principle IV/V). Write economy/migration tests alongside (or before) implementation.

**Organization**: Grouped by user story (US1→US3) so each ships independently. MVP = US1.

## Format: `[ID] [P?] [Story] Description`

- **[P]** = can run in parallel (different files, no dependency)
- **[Story]** = US1 (click) / US2 (floors) / US3 (skills) / FND (foundational) / SET (setup)
- Paths follow plan.md single-project layout (`src/`, `tests/`)

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 [SET] Scaffold Vite React-TS app at repo root (`index.html`, `src/main.tsx`, `vite.config.ts`, `tsconfig.json` with `"strict": true`)
- [X] T002 [SET] Install deps: `break_infinity.js`; dev: `vitest`, `@testing-library/react`, `jsdom`; add `vitest.config.ts`
- [X] T003 [SET] [P] Add npm scripts (`dev/build/test/typecheck/lint`) and ESLint config per quickstart.md
- [X] T004 [SET] [P] Add `src/lib/decimal.ts` — sole `break_infinity.js` wrapper exporting `Decimal` + `d()` helper (Constitution III)
- [X] T005 [SET] [P] Add `src/lib/format.ts` — `formatDecimal(d)` compact display (scientific/standard), never emits `NaN`/`Infinity`

---

## Phase 2: Foundational (BLOCKS all user stories)

**⚠️ Complete before US1/US2/US3.** Establishes types, content, engine skeleton, save/load.

- [X] T006 [FND] Define engine types in `src/engine/economy.ts` per contracts/engine-api.md (`GameState`, `GeneratorDef`, `SkillDef`, `Modifier`, `GameContent`, `UnlockCondition`)
- [X] T007 [FND] Author starter content in `src/content/{generators,skills,index}.ts` per contracts/content-schema.md (3 floors, 3 skills, baseClick=1)
- [X] T008 [FND] [P] `tests/unit/content.test.ts` — validate unique ids, positive costs, valid modifiers/refs (SC-007 guardrail)
- [X] T009 [FND] `src/engine/state.ts` — `createInitialState(content, now)` returning a valid `GameState` (version=1)
- [X] T010 [FND] `src/engine/economy.ts` pure helpers: `ownedOf`, `nextCost`, `multiplierFor`, `isUnlocked` (no `Date.now`, returns new values)
- [X] T011 [FND] [P] `tests/unit/economy.test.ts` — cost curve `baseCost×growth^owned`, modifier aggregation `(∏×)(1+Σ+)`, huge-number safety
- [X] T012 [FND] `src/engine/save/schema.ts` — `serialize/deserialize/toEnvelope/validateEnvelope` (Decimals↔strings) per contracts/save-schema.md
- [X] T013 [FND] `src/engine/save/migrate.ts` — `migrate()` (baseline v1, no steps) + `reconcileWithContent()`
- [X] T014 [FND] `src/engine/save/storage.ts` — `loadGame/saveGame/startAutosave/resetGame` (ONLY I/O); graceful-fresh on any load failure
- [X] T015 [FND] [P] `tests/unit/migrate.test.ts` — round-trip, reject malformed envelope, corrupt JSON → fresh + no write (Constitution V)
- [X] T016 [FND] `src/state/store.ts` — holds state, runs RAF/interval loop calling `advanceTo(state, now, content)`, exposes `dispatch`
- [X] T017 [FND] `src/ui/App.tsx` + `src/main.tsx` shell wired to the store and autosave

**Checkpoint**: engine + save + loop exist and are tested; UI shell renders state.

---

## Phase 3: User Story 1 — Click to Earn Essence (P1) 🎯 MVP

**Goal**: Clicking earns Essence; counter formats correctly; persists across reload.

**Independent test**: fresh state + N clicks ⇒ essence = N×clickValue, formatted.

- [X] T018 [US1] `src/engine/actions.ts` → `applyClick(state, content)` (pure; `essence+=clickValue`, `stats.totalClicks++`)
- [X] T019 [US1] `clickValue(state, content)` in `economy.ts` = `baseClick × mult(click) × mult(global)`
- [X] T020 [US1] [P] `tests/unit/actions.test.ts` — click increments by clickValue incl. global multiplier
- [X] T021 [US1] `src/ui/components/EssenceCounter.tsx` — renders `formatDecimal(essence)`
- [X] T022 [US1] `src/ui/components/ClickTower.tsx` — click dispatches `applyClick`; handles rapid clicks
- [X] T023 [US1] Wire load-on-start + autosave so Essence restores on reload (FR-011)
- [X] T024 [US1] [P] `tests/smoke/app.test.tsx` — render, click, counter increments

**Checkpoint**: US1 is a playable, savable MVP on its own (SC-001, SC-002, SC-005, SC-006).

---

## Phase 4: User Story 2 — Buy Tower Floors (P2)

**Goal**: Spend Essence on Floors that auto-produce; cost scales; passive income ticks.

**Independent test**: grant Essence, buy floor, observe deduction + rising cost + idle gain.

- [X] T025 [US2] `buyGenerator(state, content, id)` in `actions.ts` — affordable ⇒ deduct `nextCost`, `owned+1`; else identity (FR-004/005/006)
- [X] T026 [US2] `floorProduction(id)` + `essencePerSecond()` in `economy.ts`
- [X] T027 [US2] `tick(state, dt, content)` + `advanceTo` in `src/engine/tick.ts` — `essence += eps×dt`; `dt≤0 ⇒ identity` (FR-007/010)
- [X] T028 [US2] [P] `tests/unit/tick.test.ts` — deterministic accrual over dt; clock-skew guard
- [X] T029 [US2] [P] extend `actions.test.ts` — affordability accept/reject + cost growth
- [X] T030 [US2] `src/ui/components/FloorList.tsx` — list floors, show next cost + owned + per-sec, buy button (disabled if unaffordable)
- [X] T031 [US2] Show live Essence/sec in UI; ensure owned counts persist (FR-011)

**Checkpoint**: US1 + US2 work; idle income observable within 5s (SC-003).

---

## Phase 5: User Story 3 — Unlock Skills (P3)

**Goal**: Buy skills that apply permanent multipliers to clicks/floors; persist.

**Independent test**: unlock "+100% click" ⇒ click doubles; unlock "+50% floors" ⇒ rate up.

- [X] T032 [US3] `unlockSkill(state, content, id)` in `actions.ts` — affordable & locked ⇒ deduct + add id; else identity (FR-008/009)
- [X] T033 [US3] Ensure `multiplierFor` consumes unlocked skills for `click`/`floor-production`/`global`
- [X] T034 [US3] [P] extend `actions.test.ts` — unlock applies modifier; no double-unlock; persists
- [X] T035 [US3] `src/ui/components/SkillList.tsx` — show skills, cost, unlocked state; unlock button
- [X] T036 [US3] Verify reload restores `unlockedSkills` and their effects (SC-005)

**Checkpoint**: full core loop click → floors → skills, all persistent.

---

## Phase 6: Polish & Cross-Cutting

- [X] T037 [P] Add **Reset** (with confirm) and optional export/import-string actions (FR-015)
- [X] T038 [P] Number-notation pass: verify values to ≥ `1e1000` render compactly (SC-002)
- [X] T039 [P] Basic styling/layout (`src/ui/styles.css`) for tower, counter, lists
- [X] T040 Run quickstart manual walkthrough; confirm all acceptance steps pass
- [X] T041 `npm run typecheck && npm run lint && npm run test` all green (quality gate)
- [X] T042 **Update Feature Ledger** `.specify/memory/roadmap.md`: F-001..F-006 → ✅, Current State Snapshot, content counts, save version

---

## Dependencies & Parallelization

- **Setup (T001–T005)** → **Foundational (T006–T017)** → user stories.
- **US1 (T018–T024)** is the MVP and must complete first among stories.
- **US2 (T025–T031)** depends on Foundational; independent of US3.
- **US3 (T032–T036)** depends on Foundational + the `multiplierFor` from US1.
- `[P]` tasks touch different files and may run together (e.g., T003/T004/T005; test files).
- Polish (T037–T042) last.

## Story → Acceptance mapping

| Story | Spec scenarios | Success criteria |
|-------|----------------|------------------|
| US1 | spec US1 #1–#4 | SC-001, SC-002, SC-005, SC-006 |
| US2 | spec US2 #1–#5 | SC-003 |
| US3 | spec US3 #1–#5 | SC-004 |
