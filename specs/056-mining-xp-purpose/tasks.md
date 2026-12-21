# Tasks: Mining XP Purpose — Research Level Gates + Prestige

**Input**: Design documents from `/specs/056-mining-xp-purpose/` — `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/` (`research-gates.md`, `prestige-and-automation-tree.md`, `save-migration-v20.md`), `quickstart.md`.

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/.

**Tests**: CI-only (owner policy — tests authored here, never run locally in workers; CI runs typecheck/lint/test). Playwright probes against the live dev server, programmatic only — no screenshots. Tests are written first in each story phase and must FAIL before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story, in dependency order: research gates (US1) → prestige + save v19→v20 (US2) → automation tree (US3) → final gate. US1 is independently shippable; US3 depends on US2.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- Paths shown below assume single project

## Dependency order

1. Phase 1 (Setup) — frontend-design gate and probe harness before any UI work.
2. Phase 2 (US1) — research level gates: content field, validation, reject order, level-locked UI state.
3. Phase 3 (US2) — prestige reducer + save v20 (field layout, migration from v19).
4. Phase 4 (US3) — automation tree: content, auto-miner hooks (continuous-fill core), UI.
5. Phase 5 (Final gate) — verbatim probe suite for all three features + prior-suite reruns, typecheck + lint green, CI-only tests.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Clear the frontend-design gate for all UI surfaces in this feature and set up the Playwright probe harness used by every phase. No feature code is written in this phase.

- [x] T001 Invoke `/frontend-design` (Principle XII) for the research-screen level reasons, prestige button, and automation tree panel, and record the gate decision before any UI code is written in `src/ui/screens/ResearchScreen.tsx` and `src/ui/components/` (plan.md Constitution Check XII)
- [x] T002 [P] Create the Playwright probe harness for this feature in `tests/probes/` (programmatic assertions on DOM text/state only; no screenshots, no image capture) and confirm it runs against the live dev server per quickstart.md §2

**Checkpoint**: Frontend-design gate cleared and probe harness ready — US1 implementation can begin.

---

## Phase 2: User Story 1 — Research gated by mining level (Priority: P1) 🎯 MVP

**Goal**: Research nodes gain mining-level requirements (efficient-mining none; gold-smelting 8; deep-drilling 10; redstone-smelting 15; neutronium-forging 20). `buyResearchNode` rejects in the pinned order — unknown → already researched → missing prereq → level gate → insufficient RP — and the research UI shows the level reason.

**Independent Test**: Set a player's mining level below a gate with sufficient RP and prereqs met — purchase is rejected, nothing consumed, node shows the level reason. Raise the level to the gate — the same purchase succeeds. Probe: Playwright asserts `Requires Mining level 8 — you are 7` at level 7 and a successful purchase at level 8.

### Tests for User Story 1

- [x] T003 [P] [US1] Write failing unit tests in `tests/unit/mining/research.test.ts`: gate rejects one level below each gate (7/9/14/19) and succeeds at 8/10/15/20 with prereqs + RP met; `efficient-mining` ungated
- [x] T004 [P] [US1] Write failing unit tests in `tests/unit/mining/research.test.ts` for the pinned reject order: level check precedes cost (level below + insufficient RP rejected, state unchanged); already-researched precedes level; missing prereq precedes level
- [x] T005 [P] [US1] Write failing unit tests in `tests/unit/mining/research.test.ts` for `researchNodeViews`: `requiredLevel`/`levelBlocked` for all five nodes; prereq reason and level reason both present when both apply
- [x] T006 [P] [US1] Write failing unit tests in `tests/unit/content/mining-content.test.ts` for `validateMiningContent`: `minMiningLevel` present must be an integer in [1, 99] (reject 0, 100, non-integer); absence means ungated

### Implementation for User Story 1

- [x] T007 [US1] Add optional `minMiningLevel?: number` to `ResearchNodeDef` and set the pinned values (efficient-mining absent; gold-smelting 8; deep-drilling 10; redstone-smelting 15; neutronium-forging 20) in `src/content/mining.ts` (data-model.md §1.1)
- [x] T008 [US1] Add the `minMiningLevel` integer 1–99 validation rule to `validateMiningContent` in `src/content/mining.ts` (contracts/research-gates.md §3)
- [x] T009 [US1] Insert the level check into `buyResearchNode` in `src/engine/research.ts` between the missing-prereq and insufficient-RP checks, deriving the current level via `miningLevelFromXp(state.mine.miningXp ?? ZERO)`; rejection returns the same state reference (contracts/research-gates.md §1)
- [x] T010 [US1] Extend `NodeView` in `src/engine/research.ts` with `requiredLevel: number | null` and `levelBlocked: boolean`, computed in `researchNodeViews` for every node; `status` remains prereq-driven (contracts/research-gates.md §2)
- [x] T011 [US1] Render the level reason in `src/ui/screens/ResearchScreen.tsx`: prereq reason first, then `Requires Mining level X — you are Y` when `levelBlocked`; no level reason for ungated nodes (spec FR-005, quickstart.md probe 1–2)
- [x] T012 [US1] Write Playwright probes in `tests/probes/` (level reason at level 7, gate opens at level 8) and verify them against the live dev server — programmatic assertions only, no screenshots

**Checkpoint**: US1 fully working — gates enforced, reject order pinned, UI reasons shown, probes green. Independently shippable.

---

## Phase 3: User Story 2 — Prestige resets mining XP only (Priority: P1)

**Goal**: An explicit prestige action at mining level ≥ 25 resets `miningXp` to `ZERO` (level → 1), grants `floor((level - 20) / 5)` Prestige Points (25 → 1, 30 → 2, 50 → 6), and leaves pickaxes, shafts, research, auto-miners, credits, and ore untouched. Save schema bumps v19 → v20 with a forward migration seeding zero prestige state.

**Independent Test**: Raise a player to level 25, prestige, verify level 1, 1 prestige point, and all other progress unchanged; repeat at 30 (2) and 50 (6). Probe: Playwright asserts the prestige button shows the grant, then level 1 / 1 point after click.

### Tests for User Story 2

- [x] T013 [P] [US2] Write failing unit tests in `tests/unit/mining/prestige.test.ts` for `prestigePointsForLevel` (25 → 1, 30 → 2, 50 → 6) and `prestige`: below 25 rejected with same state reference; at 25/30/50 resets to level 1, grants points, everything else unchanged
- [x] T014 [P] [US2] Write failing unit tests in `tests/unit/mining/prestige.test.ts` for re-prestige: second prestige adds to the unspent pool and `hasPrestiged` stays true
- [x] T015 [P] [US2] Write failing unit tests in `tests/unit/mining/save-migration-v20.test.ts`: `migrateV19toV20` sets `version: 20`, seeds `mine.prestige = { points: 0, ownedUpgradeIds: [], hasPrestiged: false }`, preserves every other field verbatim, and throws when `env.version !== 19` (contracts/save-migration-v20.md §2)
- [x] T016 [P] [US2] Write failing unit tests in `tests/unit/mining/save-migration-v20.test.ts`: v19 save loads via `loadGame()` without error with progress intact; malformed `prestige` input degrades to the empty slice with `console.warn`, never throws

### Implementation for User Story 2

- [x] T017 [US2] Add `PrestigeState` (`points: number`, `ownedUpgradeIds: string[]`, `hasPrestiged: boolean`) to `MineState` in `src/engine/model.ts` as an optional slice (absent = `{ points: 0, ownedUpgradeIds: [], hasPrestiged: false }`), and `SerializedMineState.prestige` in `src/engine/save/schema.ts` (data-model.md §2.1)
- [x] T018 [US2] Bump `CURRENT_SAVE_VERSION` to 20 in `src/engine/save/schema.ts` and implement `migrateV19toV20` in `src/engine/save/migrate.ts`, registered in `MIGRATIONS` as `19: migrateV19toV20`; deserialize absent/malformed `prestige` → seeded empty + `console.warn`, never throw; fresh state seeds the slice explicitly (contracts/save-migration-v20.md)
- [x] T019 [US2] Create `src/engine/prestige.ts` with `prestigePointsForLevel` (`Math.floor((level - 20) / 5)`), `prestige(state)` (reject same-reference below level 25; otherwise `miningXp = ZERO`, `points += grant`, `hasPrestiged = true`, everything else untouched), and `automationViews` scaffold returning locked views (`locked: true`) until `hasPrestiged` (contracts/prestige-and-automation-tree.md §1, §4)
- [x] T020 [US2] Add the `prestige` action to `src/state/store.ts`, delegating to the pure engine `prestige` function in `src/engine/prestige.ts`
- [x] T021 [US2] Render the prestige button in the mine screen UI (`src/ui/`): disabled with the required level shown below 25, showing the points the prestige will grant at level ≥ 25 (spec FR-007/Assumptions)
- [x] T022 [US2] Write Playwright probes in `tests/probes/` for the prestige flow (button shows 1-point grant at level 25; click → level 1, 1 point, other progress untouched) — programmatic assertions only, no screenshots

**Checkpoint**: US2 fully working — prestige resets XP only, grants accumulate, v19 saves migrate cleanly, probes green.

---

## Phase 4: User Story 3 — Automation tree bought with prestige points (Priority: P2)

**Goal**: After the first prestige, the player spends prestige points on three one-time auto-miner upgrades: auto-sell (1 pt, sell backpack when full), speed (1 pt, interval × 0.75), yield (2 pts, × 1.5). Effects hook into the existing continuous-fill core; robots still grant no mining XP.

**Independent Test**: Prestige at level 25 (1 point), buy auto-sell, verify auto-miners sell automatically while mining XP still only accrues from player swings. Probe: Playwright asserts the tree is locked before first prestige, then auto-sell owned and pool empty after purchase.

### Tests for User Story 3

- [x] T023 [P] [US3] Write failing unit tests in `tests/unit/content/mining-content.test.ts` for `validateMiningContent` on `automationUpgrades`: ≥ 1 entry, unique ids, cost integer ≥ 1, `speed.intervalFactor` ∈ (0, 1), `yield.multiplier` > 1, exactly one entry per kind (data-model.md §1.2)
- [x] T024 [P] [US3] Write failing unit tests in `tests/unit/mining/prestige.test.ts` for `buyAutomationUpgrade`: locked before first prestige; auto-sell deducts 1, speed 1, yield 2; insufficient points or already-owned rejected with same state reference
- [x] T025 [P] [US3] Write failing unit tests in `tests/unit/autoMiner.test.ts` for the continuous-fill hooks: `speed` owned multiplies `effectiveSwingIntervalMs` by 0.75 (after per-miner `swing-speed`, floor `tier.swingIntervalMs / 2` kept); `yield` owned multiplies `effectiveYieldMultiplier` by `d(1.5)`; `auto-sell` sells the whole backpack via `sellMinerOre` pricing when full (headroom ≤ 0, non-empty); robots grant no mining XP with or without upgrades

### Implementation for User Story 3

- [x] T026 [US3] Add `AutomationUpgradeDef` and the pinned `MiningContent.automationUpgrades` array (auto-sell cost 1; speed cost 1, `intervalFactor: 0.75`; yield cost 2, `multiplier: d(1.5)`) in `src/content/mining.ts` with the validation rules from data-model.md §1.2
- [x] T027 [US3] Implement `buyAutomationUpgrade(state, content, upgradeId)` in `src/engine/prestige.ts` — reject (same reference) when unknown id, `!hasPrestiged`, already owned, or `points < cost`; on success deduct cost and append id — and complete `automationViews` with `{ upgrade, owned, affordable, locked }` per upgrade (contracts/prestige-and-automation-tree.md §2, §4)
- [x] T028 [US3] Add the `buyAutomationUpgrade` action to `src/state/store.ts`, delegating to the pure engine function in `src/engine/prestige.ts`
- [x] T029 [US3] Thread the prestige slice through `src/engine/autoMiner.ts`: `effectiveSwingIntervalMs` and `effectiveYieldMultiplier` accept prestige modifiers; `advanceRobotMiner` (shared by `tickMiner` and `offlineCatchUpMiner`) applies speed/yield modifiers and, when `auto-sell` is owned and the backpack is full and non-empty, sells the whole backpack via the existing `sellMinerOre` pricing path (contracts/prestige-and-automation-tree.md §3)
- [x] T030 [US3] Render the automation tree panel in `src/ui/` from `automationViews`: locked note before the first prestige, owned/affordable state per upgrade, buy buttons wired to the `buyAutomationUpgrade` action
- [x] T031 [US3] Write Playwright probes in `tests/probes/` for the tree (locked before first prestige; buy auto-sell → owned, pool empty; attempt yield with 0 points → rejected, no deduction) — programmatic assertions only, no screenshots

**Checkpoint**: US3 fully working — tree unlocked by first prestige, purchases deduct and persist, auto-miner hooks apply, no XP from robots.

---

## Phase 5: Final Gate — Full-suite verification

**Purpose**: Verbatim probe suite for all three features, prior-suite reruns, and the full quality gates. CI-only — no local test runs in workers.

- [x] T032 Run the full CI quality gates: `npm run typecheck`, `npm run lint`, and `npm run test` (full suite, including `tests/unit/mining/research.test.ts`, `tests/unit/mining/prestige.test.ts`, `tests/unit/content/mining-content.test.ts`, `tests/unit/mining/save-migration-v20.test.ts`, `tests/unit/autoMiner.test.ts`) — all green
- [x] T033 Run the verbatim Playwright probe suite in `tests/probes/` against the live dev server for all three features (level reasons, prestige flow, tree purchases) — programmatic assertions only, no screenshots
- [x] T034 Re-run the prior suites to confirm no regressions: `npm run test -- tests/unit/mining/save-migration-v19.test.ts tests/unit/mining/xp.test.ts tests/unit/mining/research.test.ts tests/unit/autoMiner.test.ts tests/unit/mining/save.storage.test.ts`
- [x] T035 Confirm the Feature Ledger entry for 056 in `.specify/memory/roadmap.md` is updated (current state + decision log) before the implement step is handed off

**Checkpoint**: All three stories verified by probes and CI; quality gates green; ready for `/speckit-implement`.

---

## Dependencies & Delivery Order

- **US1 (Phase 2)** — no dependencies beyond Phase 1. Independently shippable (MVP).
- **US2 (Phase 3)** — depends on Phase 1 only (prestige state types, save v20). Independent of US1.
- **US3 (Phase 4)** — depends on US2 (`hasPrestiged` unlock, prestige-point pool) and on `src/engine/autoMiner.ts` fill core.
- **Final Gate (Phase 5)** — depends on all three stories.

## Parallel execution examples

- **US1 tests**: T003, T004, T005, T006 are independent files and can run in parallel; implementation follows after tests fail.
- **US2 tests**: T013, T014, T015, T016 are independent; T017 (state types) and T018 (save bump/migration) can run in parallel before T019/T020.
- **US3 tests**: T023, T024, T025 are independent; T026 (content) and T029 (auto-miner hooks) can run in parallel once T017/T019 exist.

## Implementation strategy

- **MVP first**: US1 alone (research gates) ships as a complete, playable increment.
- **Incremental delivery**: US2 adds prestige + save v20; US3 adds the automation tree on top of prestige. Each phase ends with probe verification before the next begins.
- **Verification**: CI-only unit tests + Playwright probes against the live dev server, no screenshots (research R5, quickstart.md).
