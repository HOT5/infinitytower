---
description: "Task list for RPG Tower Progression implementation"
---

# Tasks: RPG Tower Progression (Attributes, Combat & Content Restructure)

**Input**: Design documents from `specs/003-rpg-tower-progression/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (formulas, engine-api, content-schema, save-schema), quickstart.md

**Tests**: Included — the constitution requires unit tests for engine math + migrations (Principles IV/V) and SC-002 requires every formula to match its table. Write each story's tests first and ensure they fail before implementing.

**Organization**: Grouped by user story (US1→US4) so each ships independently. MVP = Setup + Foundational + US1.

## Format: `[ID] [P?] [Story] Description`

- **[P]** = can run in parallel (different file, no dependency on an incomplete task)
- **[Story]** = US1 / US2 / US3 / US4 (user-story tasks only; setup/foundational/polish carry no story label)
- Paths follow plan.md single-project layout (`src/`, `tests/`)

## Path Conventions

- Single project: `src/` and `tests/` at repository root (existing Vite React-TS app — this is a rework)
- Math is frozen in [contracts/formulas.md](./contracts/formulas.md); types in [contracts/engine-api.md](./contracts/engine-api.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Independent, dependency-free building blocks every later phase needs.

- [X] T001 [P] Extend `src/lib/format.ts` with compact, big-number-safe display helpers for HP/MP, XP and XP-required, and Spirit Stones (never emit `NaN`/`Infinity`)
- [X] T002 [P] Create `src/content/tuning.ts` — `TuningConfig` with all starting balance constants per contracts/formulas.md (Tuning constants) and contracts/content-schema.md
- [X] T003 [P] Create `src/content/archetypes.ts` — `EnemyArchetype[]` (`grunt` default 1/1/1, `brute`, `skirmisher`) per contracts/content-schema.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Domain types, content, pure math library, save v2, store, and UI shell that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Define domain types in `src/engine/model.ts` per contracts/engine-api.md (state: `Attributes`, `DerivedStats`, `Position`, `PlayerState`, `GameStats`, `GameState`, `LegacyV1`; content: `EnemyArchetype`, `EnemyDef`, `ZoneDef`, `FloorDef`, `TowerContent`, `TuningConfig`, `GameContent`) and delete obsolete `src/engine/economy.ts`
- [X] T005 Create `src/content/tower.ts` — seed Floors 0–2 (Floor 0 with Zones 1–5 of escalating enemies/levels) as ordered arrays per contracts/content-schema.md
- [X] T006 Create `src/content/index.ts` — export `content: GameContent = { tuning, archetypes, tower }`; delete obsolete `src/content/generators.ts` and `src/content/skills.ts`
- [X] T007 [P] Implement `src/engine/stats.ts` — pure `deriveStats`, `xpRequired`, `damage` per contracts/formulas.md §1–3
- [X] T008 [P] Add `tests/unit/stats.test.ts` — table-driven assertions for derived stats (Table A), `xpRequired` (Table B), `damage` (Table D)
- [X] T009 [P] Implement enemy derivations in `src/engine/combat.ts` — pure `enemyEffectiveStats`, `activeEnemy`, `enemyXp`, `stonesDrop` per contracts/formulas.md §4–5
- [X] T010 [P] Add `tests/unit/combat.test.ts` — enemy effective HP/ATK/DEF (Table E) and XP/Stones rewards (Table C)
- [X] T011 [P] Implement `src/engine/validate.ts` — `validateTower(content)` (unique ids, non-empty floors/zones, valid archetype refs, level ≥ 1) per contracts/content-schema.md
- [X] T012 [P] Add `tests/unit/content.test.ts` — `validateTower` flags duplicate id, missing id, empty floor, empty zone, bad archetype ref, level < 1 (FR-021)
- [X] T013 Implement `src/engine/state.ts` — `createInitialState(content, now)` (Level 1, attributes 10/10/10, full HP/MP, position 0/0/0, `enemyHp = activeEnemy.maxHp`, empty `clearedZones`, version 2)
- [X] T014 Implement save v2 in `src/engine/save/schema.ts` — `SerializedState`, `serialize`, `deserialize`, `toEnvelope`, `validateEnvelope`, `CURRENT_SAVE_VERSION = 2` per contracts/save-schema.md
- [X] T015 Implement migration in `src/engine/save/migrate.ts` — `MIGRATIONS[1]` v1→v2 (rename `essence`→`spiritStones`, seed fresh dao, park `legacy`) + `reconcileWithContent` (clamp position/pools, drop stale `clearedZones`, restore `enemyHp`)
- [X] T016 [P] Add `tests/unit/migrate.test.ts` — v1→v2 mapping (essence→stones, legacy parked, fresh dao), reconcile clamping, v2 round-trip, corrupt→fresh (SC-005, Constitution V)
- [X] T017 Update `src/engine/save/storage.ts` — load pipeline (validate→migrate→deserialize→reconcile→anchor `lastTick`) and `saveGame`/`startAutosave`/`resetGame`/`exportSave`/`importSave` on the v2 envelope
- [X] T018 Implement inert `src/engine/tick.ts` seam — pure `tick`/`advanceTo` (no income now; documented future auto-attack home, FR-007)
- [X] T019 Wire `src/state/store.ts` skeleton — load on init, autosave, `dispatch` handling `reset`; `Action` union placeholder; `subscribe`/`getState`
- [X] T020 Recompose `src/ui/App.tsx` and `src/main.tsx` shell — layout regions for character/combat/tower bound to the store; stop importing obsolete Essence components

**Checkpoint**: Pure math + content + save v2 + store + shell exist and are unit-tested. User stories can begin.

---

## Phase 3: User Story 1 - Begin the Climb: Punch Enemies on Floor 0 to Earn XP (Priority: P1) 🎯 MVP

**Goal**: A fresh dao on Floor 0 / Zone 1 punches enemies; a surviving enemy counterattacks; defeating one awards XP and Spirit Stones; the next enemy appears; progress persists.

**Independent Test**: Fresh game shows HP 100 / MP 10 / Attack 20 / Defence 10; punching the Zone 1 enemy deals the formula damage, reduces its HP to 0, awards the formula XP/Stones, presents the next enemy, and reloads restore level/XP/attributes/HP-MP/position.

### Tests for User Story 1 (write first, ensure they FAIL)

- [X] T021 [P] [US1] Add combat-exchange cases to `tests/unit/combat.test.ts` — punch deals `damage(atk,def)`, a surviving enemy counterattacks exactly once, a defeated (0-HP) enemy does not (formulas §6)
- [X] T022 [P] [US1] Add `tests/unit/actions.test.ts` — `applyPunch`: enemy HP decreases, XP+Stones added on defeat, counterattack reduces player HP, player defeat → heal to full + respawn at enemy 0 of current zone (US1 scenarios 2–4, 7)

### Implementation for User Story 1

- [X] T023 [US1] Implement deterministic `resolvePunch(player, enemy, content)` exchange helper in `src/engine/combat.ts` (reusable by the future auto-attack seam)
- [X] T024 [US1] Implement `applyPunch(state, content)` in `src/engine/actions.ts` — damage current enemy via `resolvePunch`; on defeat award XP (raw add for now) + Stones, `stats.totalEnemiesDefeated++`, advance to next enemy in zone, reset `enemyHp`; else apply counterattack; on player defeat heal to full + respawn enemy 0; `stats.totalPunches++` (FR-005/006/007/008a)
- [X] T025 [US1] Wire the `punch` action into `src/state/store.ts` (dispatch → `applyPunch`) and extend the `Action` union
- [X] T026 [P] [US1] Create `src/ui/components/CombatView.tsx` — current enemy card (name, HP bar), Punch button dispatching `punch`, damage/XP feedback
- [X] T027 [P] [US1] Create `src/ui/components/CharacterPanel.tsx` (read-only) — Level, HP/MP, Attack/Defence, STR/AGI/INT, current XP and XP-to-next via `deriveStats`/`xpRequired`
- [X] T028 [US1] Mount `CombatView` + `CharacterPanel` in `src/ui/App.tsx`; confirm load-on-start + autosave restore position/HP/XP on reload (US1 scenarios 1, 5, 6)
- [X] T029 [P] [US1] Update `tests/smoke/app.test.tsx` — renders; clicking Punch reduces enemy HP and awards XP (replaces the old Essence smoke test)

**Checkpoint**: US1 is a playable, savable MVP on its own (SC-001).

---

## Phase 4: User Story 2 - Level Up: Stronger Attributes from a Clear Math System (Priority: P1)

**Goal**: Accumulated XP crosses level thresholds, granting +5 allocatable points; allocating points (or one-tap auto/even-split) deterministically recomputes derived stats.

**Independent Test**: Granting XP across `XPreq(L)` increments level and carries the remainder; the +5 award applies; +1 STR ⇒ +10 Max HP and +2 Attack; +1 AGI ⇒ +1 Defence; +1 INT ⇒ +1 Max MP; auto-split distributes evenly.

### Tests for User Story 2 (write first, ensure they FAIL)

- [ ] T030 [P] [US2] Add `tests/unit/leveling.test.ts` — `XPreq` thresholds, multi-level crossover with carried remainder, +5 award per level, `allocatePoint` (+1 STR ⇒ +10 HP / +2 ATK), `autoAllocate` even split (US2 scenarios 1–5)

### Implementation for User Story 2

- [ ] T031 [US2] Implement `src/engine/leveling.ts` — pure `applyXp` (multi-level threshold crossing + `pointsPerLevel` award), `allocatePoint`, `autoAllocate` per contracts/formulas.md §2
- [ ] T032 [US2] Integrate `applyXp` into `applyPunch` in `src/engine/actions.ts` — replace the raw XP add with the level-up-aware award (carry remainder, may multi-level)
- [ ] T033 [US2] Add `applyAllocate(attr)` and `applyAutoAllocate` reducers in `src/engine/actions.ts` — spend points and re-clamp current HP/MP to the new maxima
- [ ] T034 [US2] Wire `allocate`/`autoAllocate` actions into `src/state/store.ts` and the `Action` union
- [ ] T035 [P] [US2] Create `src/ui/components/AttributeAllocator.tsx` — show unspent points, +STR/+AGI/+INT buttons, one-tap Auto/even-split
- [ ] T036 [US2] Enhance `src/ui/components/CharacterPanel.tsx` — live derived-stat + XP bar, level-up indication, mount `AttributeAllocator`

**Checkpoint**: Leveling and allocation work; US1 + US2 both function independently.

---

## Phase 5: User Story 3 - Climb Floors and Zones with Scaling Enemies & XP (Priority: P2)

**Goal**: Clearing a zone unlocks the next; clearing a floor unlocks the next (player-confirmed Ascend); the player may freely re-select any unlocked zone to grind; unlock is sequential.

**Independent Test**: Enemy stats/XP scale per floor/zone/level; clearing a zone's last enemy marks it cleared and respawns it; clearing a floor unlocks ascension; Floor 3 stays locked until Floors 0–2 are cleared; selecting an unlocked zone moves there.

### Tests for User Story 3 (write first, ensure they FAIL)

- [X] T037 [P] [US3] Add `tests/unit/progression.test.ts` — sequential unlock gating (Floor 3 locked until 0–2 cleared), `selectZone` to unlocked vs locked, `ascend`, clear→respawn, cardinality (1 vs 7 zones; 2 vs 30 enemies) via synthetic fixtures (US3 scenarios; SC-004/SC-008)

### Implementation for User Story 3

- [X] T038 [US3] Implement `src/engine/progression.ts` — pure `zoneCleared`, `floorCleared`, `floorUnlocked`, `zoneUnlocked`, `advanceAfterDefeat` (clear + respawn), `selectZone`, `ascend` per contracts/formulas.md §7
- [X] T039 [US3] Integrate `advanceAfterDefeat` into `applyPunch` in `src/engine/actions.ts` — replace the minimal next-enemy advance with clear + unlock + zone respawn
- [X] T040 [US3] Add `applySelectZone(F,Z)` / `applyAscend` reducers in `src/engine/actions.ts` and wire `selectZone`/`ascend` actions into `src/state/store.ts`
- [X] T041 [P] [US3] Create `src/ui/components/TowerMap.tsx` — floors/zones with locked/cleared/current states, select an unlocked zone, explicit Ascend action
- [X] T042 [P] [US3] Create `src/ui/components/SpiritStonesCounter.tsx` — Spirit Stones balance display
- [X] T043 [US3] Mount `TowerMap` + `SpiritStonesCounter` in `src/ui/App.tsx`; reflect position/unlock changes live

**Checkpoint**: The climb, depth scaling, and navigation work; US1–US3 function independently.

---

## Phase 6: User Story 4 - Author New Content as Data (Floors, Zones, Enemies) (Priority: P2)

**Goal**: New floors/zones/enemies are added purely as data (any cardinality), validated on load, with effective stats/rewards derived automatically — no engine change.

**Independent Test**: Add a floor with 1 zone and another with 7; a zone with 2 enemies and one with 30; add an enemy entry — all load, play, and produce correct derived values with no engine edit; bad content is reported.

### Tests for User Story 4 (write first, ensure they FAIL)

- [X] T044 [P] [US4] Add cardinality + authoring cases to `tests/unit/content.test.ts` — floor with 1 vs 7 zones; zone with 2 vs 30 enemies; adding an `EnemyDef` yields correct derived stats/rewards with no engine change (US4 scenarios; SC-003/SC-004)

### Implementation for User Story 4

- [X] T045 [US4] Run `validateTower(content)` at startup (in `src/content/index.ts` or store init) and surface problems (throw in dev) so authoring errors never ship silently (FR-021)
- [X] T046 [US4] Expand `src/content/tower.ts` seed — demonstrate archetype variety and multi-zone floors that exercise the full climb end-to-end

**Checkpoint**: Content is open-ended and validated; all four user stories function independently.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Cleanup, theming, and whole-feature validation across all stories.

- [X] T047 [P] Remove orphaned files — old Essence UI components (`EssenceCounter`/`ClickTower`/`FloorList`/`SkillList`) and obsolete `tests/unit/economy.test.ts`; clear any dead imports so the tree matches plan.md
- [X] T048 [P] Apply the whiteboard theme tokens (spec 002) to the new components in `src/ui/styles.css`
- [X] T049 Run `npm run typecheck && npm run lint && npm run test` — all green; confirm every contracts/formulas.md table is covered by a unit test (SC-002)
- [X] T050 Execute `specs/003-rpg-tower-progression/quickstart.md` manual validation — US1–US4 plus edge cases (defeat respawn, multi-level XP, mid-fight reload, deep-number safety SC-006, v1→v2 load SC-005)
- [X] T051 [P] Update the Feature Ledger `.specify/memory/roadmap.md` (save v2, RPG rework) and the Obsidian vault `kb/click-kb` per Constitution VIII

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately.
- **Foundational (Phase 2)**: depends on Setup — **BLOCKS all user stories**.
- **User Stories (Phases 3–6)**: each depends only on Foundational; US1 is the MVP. US2/US3 enhance `applyPunch` (XP-aware, then clear/unlock) so for a single worker the natural order is US1 → US2 → US3 → US4.
- **Polish (Phase 7)**: depends on the desired user stories being complete.

### Key Task Dependencies

- T004 (types) precedes all engine/content/save tasks.
- Content: T002/T003 → T005 → T006. Math: T007/T009/T011 depend on T004.
- T013 (`createInitialState`) depends on T007 + T009; T015 (migration) depends on T013 + T014; T017 depends on T015.
- T019 (store) depends on T013 + T017; T020 (shell) depends on T019.
- US1: T021/T022 (tests) → T023 → T024 → T025 → T028; T026/T027 depend on T025; T029 depends on T028.
- US2: T030 (test) → T031 → T032 (needs T024); T033 → T034; T035 → T036.
- US3: T037 (test) → T038 → T039 (needs T032) → T040; T041/T042 → T043.
- US4: T044 (test) → T045 (needs T011 + T019); T046 extends T005.
- Polish: T047/T048 after US1–US3 UI; T049 after all; T050 after T049; T051 after T049.

### Parallel Opportunities

- Setup T001/T002/T003 run together.
- Foundational pure-math + their tests run together once T004 lands: T007, T008, T009, T010, T011, T012 (and T016 after T015).
- Within a story, the test task(s) and the [P] UI components run in parallel (e.g., US1 T026/T027; US3 T041/T042).
- Across stories: after Foundational, US1–US4 could be split among developers (mind the `applyPunch` enhancement chain T024→T032→T039 on `src/engine/actions.ts`).

---

## Parallel Example: Foundational math library

```bash
# After T004 (types) is committed, launch the pure-math modules + tests together:
Task: "Implement src/engine/stats.ts (deriveStats, xpRequired, damage)"           # T007
Task: "Add tests/unit/stats.test.ts (Tables A/B/D)"                                # T008
Task: "Implement src/engine/combat.ts enemy derivations"                           # T009
Task: "Add tests/unit/combat.test.ts (Tables C/E)"                                 # T010
Task: "Implement src/engine/validate.ts (validateTower)"                           # T011
Task: "Add tests/unit/content.test.ts (FR-021 cases)"                              # T012
```

## Parallel Example: User Story 1 UI

```bash
# After the punch action is wired (T025):
Task: "Create src/ui/components/CombatView.tsx"        # T026
Task: "Create src/ui/components/CharacterPanel.tsx"    # T027
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational) — the math, content, save v2, and shell.
2. Complete Phase 3 (US1) — punch → earn XP/Stones → next enemy, with persistence.
3. **STOP and VALIDATE**: run US1 independently against its acceptance scenarios and SC-001.
4. Demo the playable combat MVP.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → punch loop (MVP) → validate → demo.
3. US2 → leveling + attribute allocation → validate → demo.
4. US3 → floor/zone climb + scaling + navigation → validate → demo.
5. US4 → data-driven authoring proof + validation → validate → demo.
6. Polish → cleanup, theming, full quickstart + vault/ledger update.

---

## Notes

- [P] = different file, no dependency on an incomplete task; [Story] maps a task to its user story for traceability.
- The pure engine modules (`stats`/`combat`/`leveling`/`progression`/`validate`) are framework-free and deterministic — no `Date.now()`, DOM, React, or RNG (Constitution IV).
- All unbounded gameplay numbers are `Decimal` (including player level); only `src/lib/decimal.ts` imports break_infinity.js (Constitution III).
- Verify each story's tests fail before implementing; commit after each task or logical group.
- Stop at any checkpoint to validate a story independently.
