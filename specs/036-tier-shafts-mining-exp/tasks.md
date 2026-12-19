---
description: "Task list for feature 036 — Tier-Grouped Shafts + Mining Experience"
---

# Tasks: 036 — Tier-Grouped Shafts + Mining Experience

**Input**: Design documents from `specs/036-tier-shafts-mining-exp/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R9), data-model.md, contracts/ (shaft-consolidation.md, mining-xp.md, save-migration-v19.md), quickstart.md

**Tests**: Required by the spec's acceptance scenarios and Constitution IV/V (seeded exact assertions; economy + migration tests). **CI-only** (owner policy — Vitest never runs locally in workers; CI runs typecheck/lint/test on the PR). Tasks cite the contracts' test mappings.

**Organization**: Tasks grouped by user story — US1 = tier-grouped shafts (P1, MVP), US2 = mining XP feedback (P2). Both stories are independently shippable (Constitution VI). All content tasks edit `src/content/mining.ts` → US1 content runs sequentially; US2's tuning task (T012) touches the same file and runs after the US1 content tasks for a single implementer.

**Gates (binding — already cleared, do NOT re-run)**:

- `/frontend-design` gate ran AT PLAN TIME (2026-12-19, Constitution XII). The binding design decision is the research R8 record (survey stamp + reused bar/toast idioms). UI tasks write code strictly per R8 — no unrecorded design decisions.
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every implementation task (T002–T018).** No code task starts unless ponytail is engaged. The `/ponytail-debt` sweep is post-implement gate task T019.
- Owner rules: npm (NOT pnpm — absent on the owner machine); tests CI-only; dev server detached only (WMI `Win32_Process Create`); programmatic checks first (Playwright MCP DOM assertions, no screenshots — screenshots are a last resort: ≤ 2, fresh subagent, text verdict only, ask the owner before more).
- Git hygiene: untracked `specs/032-environmental-hazards/` belongs to a paused chat — NEVER `git add -A`; stage explicit 036 paths only. PS 5.1 gotcha: use the -file twins (`--text-file`/`--body-file`/`--file`/`commit -F`) for quoted or multiline text; after any speckit git script verify with `git show --stat` (the wrapper trips on git stderr — exit 1 even when the push succeeded).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 / US2 — which user story the task belongs to
- Exact file paths in every description

## Path Conventions

Single web project at repository root. This feature touches exactly:

- `src/content/mining.ts` (modify — US1 content reshape + US2 tuning knob)
- `src/engine/mining/xp.ts` (NEW — US2 curve module)
- `src/engine/model.ts`, `src/engine/state.ts` (modify — foundational `miningXp` field)
- `src/engine/save/schema.ts`, `src/engine/save/migrate.ts` (modify — v18 → v19)
- `src/state/store.ts` (modify — US2 XP accrual in `reduceSwing`)
- `src/ui/screens/MineScreen.tsx`, `src/ui/styles.css` (modify — US2 feedback UI)
- Tests under `tests/unit/mining/`, `tests/unit/content/`, `tests/unit/ui/` (modify / new)
- NOT touched (research R9 — verify in T021): `src/engine/mining/veins.ts`, `resolver.ts`, `stages/*`, `src/engine/economy.ts`, `src/engine/autoMiner.ts`, `src/engine/market.ts`, `src/engine/save/storage.ts`, `src/ui/components/VeinPanel.tsx`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule. No code changes.

- [ ] T001 `git fetch --all --prune`; confirm branch `036-tier-shafts-mining-exp` (checked out in the main checkout `C:/Users/danii/orca/infinitytower`) stands on the latest `origin/main` (0 behind — rebase if stale; stale branches are not acceptable). At tasks-step time: branch tip `1ef5fc8`, base `fbb31dc` = origin/main. Run `npm install` once if `node_modules` is absent (npm — pnpm is not installed). Never stage `specs/032-environmental-hazards/` (untracked, not ours).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The optional `miningXp` field both stories build on — US1's migration writes `"0"` (T008), US2's accrual reads/writes it (T013). MUST complete before any story task.

- [ ] T002 Add the optional `miningXp` field (NO version bump here — the bump ships with the migration step T008):
  - `src/engine/model.ts`: `MineState.miningXp?: Decimal` per data-model.md §1.1 (OPTIONAL — bars/furnace/research precedent; invariants: never decreased, never used by gameplay math — feedback-only FR-012).
  - `src/engine/state.ts`: fresh state seeds `d(0)` in `createInitialMiningState` (every runtime path seeds it — contracts/save-migration-v19.md §3).
  - `src/engine/save/schema.ts`: `SerializedMineState.miningXp?: string` (Decimal → string, repo convention — data-model.md §1.2); deserialize: absent/malformed → seed `d(0)` + `console.warn`, never throw (Constitution V).
  - All reads use `state.mine.miningXp ?? ZERO`. Leave `CURRENT_SAVE_VERSION` at 18 in this task.
  - Constitution IV purity: pure type/state change — no `Math.random`, no `Date.now`, no new RNG consumption.

**⚠️ CRITICAL**: No user-story work can begin until T001–T002 are complete.

**Checkpoint**: Foundational field in place — both stories unblocked.

---

## Phase 3: User Story 1 — Tier-Grouped Shafts with Random Vein Draws (Priority: P1) 🎯 MVP

**Goal**: Collapse the 17 single-vein shafts into THREE tier-grouped shafts (`tier-1` free starter, `tier-2` at 75 credits earned, `tier-5` at 2500 credits earned). Each shaft hosts its tier's vein pool in one pooled node type; every fresh deposit (seeding, auto-regen, paid Resurvey) draws EXACTLY ONE body by re-authored spawn weight through the EXISTING seeded `selectVein`. Vein material content moves verbatim from 026 (FR-004); the engine draw path is unchanged (FR-001). Pre-036 saves migrate v18 → v19 with progress preserved (FR-008). FR-001…FR-008.

**Independent Test** (spec): unlock each consolidated shaft, run repeated resurveys, and check (a) drawn bodies come only from the shaft's tier pool, (b) rarer bodies appear less often than bulk ones per the authored weights, (c) unlock rules behave as authored; an old save loads with progress intact. CI mappings: contracts/shaft-consolidation.md §4, contracts/save-migration-v19.md §4.

### Implementation for User Story 1

- [ ] T003 [US1] Author the THREE consolidated `MineDef`s in `src/content/mining.ts`, replacing the 17 single-vein mines, per data-model.md §2 + research R3 (exact table): ids `tier-1` / `tier-2` / `tier-5` (lowercase-kebab), displayNames "Surface Shafts" / "Iron Shafts" / "Gold Shafts", sites `tier-N-site` → node types `tier-N-veins`, richnessTier Surface / Rich / Deep Rich, dominantOreIds (tier-1: copper, chalcopyrite, coal, lignite; tier-2: magnetite, brown-limonite, banded-iron; tier-5: gold, redstone), tierBand {1,2} / {2,4} / {2,6}, refreshPolicy `free-unlimited` (tier-1 — starter convention, `allowAutoRegen`) / `percent-of-value` d(0.28) (tier-2) / `percent-of-value` d(0.30) (tier-5) ∈ validator band [0.25, 0.30], unlockRules: none (starter — `tuning.starterMineId = "tier-1"`, data-model.md §1.3) / credits-earned d(75) hint "Earn 75 cr to unlock" / credits-earned d(2500) hint "Earn 2500 cr to unlock". REMOVE the former Redstone diamond-pickaxe shaft gate (contracts/shaft-consolidation.md §1 — FR-005 owner decision Item 46; extraction feasibility unchanged: hardness-6 ores still require a hardness-6 pickaxe via `eligibleOreIds` in `resolver.ts`). Authored order = selector order = unlock ladder. Engine untouched (FR-001).
- [ ] T004 [US1] Author the THREE pooled `NodeTypeDef`s in `src/content/mining.ts`, replacing the 17 single-vein node types, per data-model.md §3: vein records (`VeinDef` id, displayName, materials — slots/bands/rareFreq) move VERBATIM from the retired node types (FR-004); ONLY `spawnWeight` is re-authored per the research R2 ladder — tier-1: copper-body 4, lignite-coal-body 3, coal-body 2, copper-tin-body 1; tier-2: magnetite 11, iron 10, europa 9, mineral-sand 8, garnet-tin 7, kaolinite-zeolite 6, salts 5, soapstone 4, oil-sand 3, dolomite 2, mica 1; tier-5: gold 2, redstone 1. Authored order inside each node type = the R2 ladder (common → rare; `selectVein` walks cumulative weights in array order). All 49 oreTypes untouched; tier-3 ores stay sporadic (Vanadium Magnetite inside magnetite-body rareFreq 15, Ruby inside redstone-body — FR-006); every weight > 0 (validator floor).

### Tests for User Story 1 (CI-only — seeded RNG exact assertions, Constitution IV)

- [ ] T005 [P] [US1] Content/validator tests in `tests/unit/content/mining-content.test.ts` + `tests/unit/mining/veins.test.ts` (both carry `validateMiningContent` coverage): `validateMiningContent(miningContent)` returns `[]` on the reshaped content (FR-007); exactly 49 oreTypes; 3 mines / 3 node types with pool sizes 4/11/2; vein ids unique within a node type; ≥ 1 primary per vein; rareFreq sporadic-only ∈ (0, 100]; spawnWeight > 0; tierBand min ≥ 1 and max ≥ min; refreshPercent ∈ [0.25, 0.30]; non-starter mines declare an unlockRule (contracts/shaft-consolidation.md §4.1–4.2, data-model.md §2). Update existing assertions ONLY where they encode the 17-shaft authoring (e.g. the per-node-type vein-count constraint relaxed to single-vein by 026 T009 — pools now host multiple veins).
- [ ] T006 [P] [US1] Seeded draw/weight tests extending `tests/unit/mining/seeded-replay-shafts.test.ts` (existing seeded-replay idiom): repeated `selectVein` draws per tier pool with a seeded RNG — (a) drawn bodies come ONLY from the shaft's tier pool (SC-002); (b) observed frequency of deeper/rarer bodies stays below bulk bodies per the R2 ladder (SC-002); (c) identical seed + state → identical draw sequence (determinism — Constitution IV, no `Math.random`); (d) every fresh deposit consumes exactly ONE vein draw — draw accounting unchanged (contracts/shaft-consolidation.md §2).
- [ ] T007 [P] [US1] Selector & unlock tests: `tests/unit/mining/shaft-selection.test.ts` — the selector lists exactly 3 shafts in authored order with richness/dominantOre summaries (SC-001, US1 scenario 1); `tests/unit/mining/shaft-unlock.test.ts` — tier-2 unlocks at credits earned ≥ d(75), tier-5 at ≥ d(2500); a locked shaft cannot be selected (`setActiveShaft` guard, store.ts); unlocked never re-locks (US1 scenarios 2–3, SC-001).
- [ ] T008 [US1] Migration v18 → v19: bump `CURRENT_SAVE_VERSION` 18 → 19 in `src/engine/save/schema.ts` AND implement `migrateV18toV19` in `src/engine/save/migrate.ts` registered as `MIGRATIONS[18]` — both land together (a bump without the registered step breaks v18 loads). Per contracts/save-migration-v19.md §2 (binding algorithm) + data-model.md §4: version guard (`env.version !== 18` → throw); 17→3 shaft-id remap table (data-model.md §4.1) applied to `unlockedShaftIds` (map → dedupe → authored content order, `migrateV6toV7` precedent), `activeShaftId`/`activeMineId` (map; starter `tier-1` fallback when the mapped id is not unlocked; unknown ids dropped — graceful, Constitution V), `ownedMiners[].assignedShaftId` (map; `null` when unknown — an unmapped id would idle the robot forever, autoMiner.ts:151); `sites` REBUILD — drop old entries, seed `tier-1-site`/`tier-2-site`/`tier-5-site` via `rollFreshRemaining` (`src/engine/state.ts` — the single source of truth), threading the envelope `rng` ({seed, counter}); each site `{ remaining, regenCount: 0, blockProgress: null }` (deposits are regenerable content state, not player progress); `lastRefreshCostByMine` rebuilt `{tier-1: "0", tier-2: "0", tier-5: "0"}`; `miningXp: "0"` ALWAYS written (belt-and-braces, `migrateV17toV18` precedent); everything else rides the spread untouched (credits, inventory, equippedPickaxeId, ownedPickaxeIds, pickaxeDurability, backpackCapacity, furnace, bars, research, market, rng.seed, lastTick; `version` → 19, `savedAt` preserved — SC-005). Pure step, no clock. Determinism note: site seeding consumes RNG draws → post-migration `rng.counter` differs from the saved value (engine-internal continuity, same as `createInitialMiningState`); same input envelope → byte-identical output.
- [ ] T009 [US1] Migration tests in NEW `tests/unit/mining/save-migration-v19.test.ts` per contracts/save-migration-v19.md §4 (seeded/fixed fixtures, exact assertions): (1) v18 fixture with all 17 old shaft ids unlocked + active `"mica"` → v19 `unlockedShaftIds = [tier-1, tier-2]` (authored order), active `tier-2`, sites = exactly the 3 new ids with well-formed keyed `remaining`, `miningXp = "0"`, credits/inventory/furnace/research bit-identical; (2) miner assigned `"redstone"` → `"tier-5"`; unknown `"bogus"` → `null`; (3) pre-v18 fixtures (v15/v17 chains) reach v19 through the walker without error — existing `save-migration-v15/v17/v18` tests stay UNEDITED and green; (4) hand-edited v19 envelope missing `miningXp` → loads with `d(0)` + warn, no throw; (5) idempotence — migrating a v19 envelope is a no-op.

**Checkpoint**: US1 fully functional — 3 pooled shafts draw tier bodies through the existing seeded engine; validator green; old saves migrate with progress preserved. Verified in CI.

---

## Phase 4: User Story 2 — Mining Level and XP Feedback (Priority: P2)

**Goal**: Player swings earn mining XP per extracted ore unit (`tuning.miningXpPerUnit`, scale 1 — R1); level derives from persisted XP via the RuneScape curve in the new pure module `src/engine/mining/xp.ts`; level is NEVER persisted (FR-013, 023 convention). The mine screen shows the level survey stamp + XP bar + one-shot level-up toast per the binding R8 design record. Levels are feedback-only — zero gameplay effect anywhere (FR-012). Auto-miners (online + offline catch-up) never award XP (FR-009). FR-009…FR-014.

**Independent Test** (spec): swing at a vein and check the XP counter/level math against the curve; run an auto-miner and verify zero XP; reload a save and verify XP persisted while level stayed derived. CI mapping: contracts/mining-xp.md §5.

### Implementation for User Story 2

- [ ] T010 [US2] NEW pure module `src/engine/mining/xp.ts` per data-model.md §5 + research R5 + contracts/mining-xp.md §3: frozen module-load threshold table `LEVEL_XP: number[]` (index = level; RuneScape formula `floor((1/4) × Σ_{l=1..L-1} floor(l + 300 × 2^(l/7)))` precomputed ONCE; exact integers ≪ 2^53) and exports `xpForLevel(level): Decimal`, `miningLevelFromXp(xp: Decimal): number` (largest L ∈ [1, 99] with `xp.gte(LEVEL_XP[L])` — Decimal comparison, frozen-table scan), `xpProgress(xp: Decimal): { level; intoLevel: Decimal; nextLevelXp: Decimal | null }` (`intoLevel = xp − xpForLevel(level)`; `nextLevelXp = null` at 99 → UI shows MAX, RS convention; XP keeps accumulating beyond for virtual-level headroom). Constitution IV invariants: PURE — no `Math.random`, no `Date.now`, no state mutation; deterministic by construction. Display level is a native number ONLY as the bounded 1–99 display value (repo bounded-ratio exemption precedent: `hitsLanded`, `rareFreq`, `tierBand`); XP math stays Decimal (Constitution III).
- [ ] T011 [US2] Curve tests in NEW `tests/unit/mining/xp.test.ts` (SC-004; contracts/mining-xp.md §5): checkpoints PINNED — `LEVEL_XP[1] = 0`, `LEVEL_XP[2] = 83`, `LEVEL_XP[99] = 13_034_431` (FR-010); `miningLevelFromXp` boundaries (82 XP → 1, 83 XP → 2); `xpProgress` at 99 → `nextLevelXp` null; XP above the level-99 threshold → level stays 99 while XP keeps growing; same input → same output (determinism).
- [ ] T012 [US2] Tuning knob in `src/content/mining.ts`: `MiningTuning.miningXpPerUnit: Decimal` authored `d(1)` per data-model.md §1.3 + research R1 (pacing verified: level 2 lands at ~65% of one starter vein's depletion) + ONE new validator check `tuning.miningXpPerUnit > 0` in Decimal-knob style (worn-knobs precedent, `mining.ts` ~1351–1357; contracts/shaft-consolidation.md §5). No other validator changes. (Same file as T003/T004 — sequential after them for a single implementer.)
- [ ] T013 [US2] XP accrual in `src/state/store.ts` `reduceSwing`, immediately after `resolve(...)` per contracts/mining-xp.md §1 + research R4: `miningXp = (state.mine.miningXp ?? ZERO).add(tuning.miningXpPerUnit.mul(Σ result.yields))` — Σ over all channels (`Object.values(...).reduce(add)`, the existing sumDecimalMap pattern). `result.yields` = EXTRACTED units after tool effects (wear-adjusted hits), per-channel remaining clamp, and the 030 researchBonus multiplication; backpack headroom CUT does not reduce XP (units were extracted — R4). Player-only BY CONSTRUCTION: robots never call `reduceSwing` (they bypass `resolve` entirely — 030 R7); `offlineCatchUpMiner` likewise — ZERO new gating code. Blocked swings (zero headroom) return before resolve → no XP (unchanged early-return). Zero RNG draws added; resolver/`stages/*` untouched (Constitution IV/VI — XP is reducer-level accounting outside the resolver).
- [ ] T014 [P] [US2] Accrual tests (SC-003/SC-004; contracts/mining-xp.md §5): seeded-fixture player swing → XP += scale × Σ yields (exact Decimal assertion); auto-miner online tick + `offlineCatchUpMiner` → XP exactly ZERO (extend `tests/unit/autoMiner.test.ts` or the new accrual test file); backpack cut does not reduce the awarded XP; reload persisted XP → derived level identical (level never persisted — FR-013); XP never decreases.
- [ ] T015 [P] [US2] SC-006 no-drift test (contracts/mining-xp.md §5 + shaft-consolidation.md §4.6): identical state + seed runs with and without XP deltas → extraction yields, prices, unlock rules, and research effects bit-identical (XP touches no gameplay path — Constitution IV/VI invariants: same seed → same outputs; levels change no gameplay number).
- [ ] T016 [US2] Feedback UI in `src/ui/screens/MineScreen.tsx` — STRICTLY per the binding design record research R8 (frontend-design gate ran at plan time; Constitution XII; no unrecorded design):
  - Level "survey stamp" at the top of the LEFT RAIL (shaft-selector column), above the shaft list: large Excalifont (`--ink-font`) level numeral in `--gold` (#f2b135), small uppercase `--mut` "MINING" eyebrow above it. No new colors/fonts.
  - XP bar reusing the `.mine-vein__bar`/`__bar-fill` idiom (8 px rounded track, ember→gold gradient, 0.35 s width transition): width = `xpFillPercent(intoLevel, nextLevelXp)`, readout `formatPair(intoLevel, nextLevelXp)` or "MAX" at 99 (helpers from `src/lib/format.ts`; durability-bar precedent in `ToolBits.tsx`); `role="progressbar"` + `aria-valuenow/max/label` (block-progress precedent).
  - Level-up toast: derived level diffed against a `useRef` of the previous level — the exact `prevInvRef` pattern already in `MineScreen.tsx` (~lines 47–58); ONE toast per GAIN regardless of levels crossed, naming the NEW level ("Mining Level 13") — spec edge case; transient UI state keyed by a counter (like `floatRef`), `float-pop` keyframes idiom (~1.6 s), `aria-live="polite"`, `prefers-reduced-motion` fallback = instant (styles.css ~1375 precedent). No engine state, no timers in reducers, no store changes for toast/level.
  - NO new component file — inline JSX (ponytail: R8).
- [ ] T017 [P] [US2] CSS in `src/ui/styles.css`: ~30 lines of `.mine-level*` classes on existing tokens/idioms per R8 (stamp typography, rail placement, top-center toast overlay). No other CSS changes.
- [ ] T018 [P] [US2] UI feedback test per contracts/mining-xp.md §5 (multi-level gain → ONE toast naming the new level — pure diff-helper test or UI test): use the established UI idiom (`tests/unit/ui/EquipmentScreen.test.tsx` / `FurnaceScreen.test.tsx` — fake timers + `localStorage.clear()` + store reset + App render + nav + `act()`-wrapped dispatches); assert the stamp/bar render the derived level from persisted XP, a multi-level XP jump produces a single toast element, and MAX display at 99.

**Checkpoint**: US1 AND US2 both functional — 3 pooled shafts + XP feedback layer; levels change no gameplay number (SC-006 bit-identical).

---

## Phase 5: Polish & Quality Gates (implement-phase completion)

**Purpose**: Constitution quality gates 2, 4, 5, 6 + SC verification + git hygiene. Depends on all story tasks complete.

- [ ] T019 [P] Run `/ponytail-debt` over all code changed by this feature (quality gate 6; Constitution X): resolve/remove every `ponytail:` comment introduced by T002–T018, or promote genuinely-deferred ones to tracked TODOs. Quality gate 5 (one runnable check per non-trivial logic) is satisfied by T005–T009, T011, T014, T015, T018.
- [ ] T020 [P] Local gates: `npm run typecheck` and `npm run lint` green (quality gate 2, local half). Do NOT run Vitest locally (owner policy — CI-only).
- [ ] T021 Diff-scope verification (R9 engine invariants): `git diff --stat` shows ZERO changes under `src/engine/mining/veins.ts`, `resolver.ts`, `stages/*`, `src/engine/economy.ts`, `src/engine/autoMiner.ts`, `src/engine/market.ts`, `src/engine/save/storage.ts`, `src/ui/components/VeinPanel.tsx`; `src/state/store.ts` changed only by T013's accrual. Any drift = over-correction — revert it.
- [ ] T022 Quickstart validation (`specs/036-tier-shafts-mining-exp/quickstart.md` §1–§5): detached dev server (WMI `Win32_Process Create`: `cmd /c npm run dev`, cwd `C:/Users/danii/orca/infinitytower`, log `%TEMP%\it-dev.log`, http://localhost:5173/) + Playwright MCP DOM assertions — programmatic first, NO screenshots (owner rule; screenshots last resort: ≤ 2, fresh subagent, text verdict only, ask the owner before more). Checks: content loads clean (exactly 3 shafts in the selector, no `[content] Invalid mining content` console error — SC-001); pool draws vary and respect weights (SC-002); XP accrual + one toast at 83 XP, robot XP stays zero (SC-003/SC-004); a pre-036 save loads with progress preserved (SC-005); SC-006 manual spot-check (same seed, same swings before/after a level-up → identical ore gains). Do NOT touch the owner's own dev server/terminals.
- [ ] T023 Update the Feature Ledger `.specify/memory/roadmap.md` (quality gate 4): 036 entry — one-line current-state entry + decision-log line (17→3 shaft consolidation with pooled draws, v19 migration, feedback-only mining XP). No claude-mem/memory capture anywhere (Principle VIII RETIRED, constitution v3.0.0).
- [ ] T024 Commit & push: run `speckit.git.commit-push` (the forced `after_implement` hook) after T019–T023 pass; stage ONLY explicit 036 paths — NEVER `git add -A` (untracked `specs/032-environmental-hazards/` is not ours; the script's `git add -A` can sweep `.specify/extensions/.cache/` junk — check `git show --stat` of the new commit; if junk landed: reset + force-with-lease back to the clean tip). Commit message convention: `implement(036): tier-grouped shafts + mining experience (Orca Item 45)` + the `Co-Authored-By: Claude Code <noreply@anthropic.com>` trailer. PR created at the implement step (pre-approved within the flow — quickstart §6); PR description ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- [ ] T025 Confirm GitHub Actions CI green on the PR (quality gate 2, test half): includes the NEW/UPDATED tests (T005–T009, T011, T014, T015, T018) and the UNCHANGED existing suites (T021 scope). Watch via `orca automations watch-pr`; report the CI outcome on Item 45.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, run first.
- **Foundational (Phase 2)**: T002 — after T001; BLOCKS all story tasks (US1 migration writes `miningXp`; US2 accrual reads/writes it).
- **US1 (Phase 3)**: T003 → T004 (same file — sequential) → T005/T006/T007 (different test files — parallel after T004) → T008 (needs the new content ids for site seeding) → T009 (after T008).
- **US2 (Phase 4)**: T010 → T011; T012 (mining.ts — after T003/T004 for a single implementer); T013 (needs T012's knob + T002's field) → T014/T015 (parallel, different test files); T016 (needs T010's helpers + T013's accrual) → T017/T018 (parallel, different files).
- **Polish (Phase 5)**: T019–T021 after all code tasks (T019 ∥ T020); T022 after T020; T023 → T024 → T025 sequential (ledger → commit/push → CI).

### User Story Dependencies

- **US1 (P1)**: The MVP — ships alone; the mining loop plays unchanged with fewer, pooled shafts.
- **US2 (P2)**: Additive feedback layer — independently testable and valuable on its own. Shares `src/content/mining.ts` with US1 (T012 after T003/T004) and the foundational field (T002). No gameplay dependency on US1 beyond the shared file.

### Within Each User Story

- Content authored before its tests (tests assert the authored tables; CI-only — failures surface on GitHub Actions, not locally).
- Migration step (T008) and its tests (T009): implementation before tests (026 precedent — tests assert the migrated shape).
- US2: curve module → curve tests → tuning knob → accrual → accrual tests → UI → UI tests.

### Parallel Opportunities

- Single implementer (Constitution IX — Sonnet tier): strictly sequential; [P] marks = different files, for split staffing only.
- T005 ∥ T006 ∥ T007 (different test files). T014 ∥ T015. T016 ∥ T017 ∥ T018 (component / CSS / test file). T019 ∥ T020.

---

## Parallel Example: User Story 1

```bash
# After the content authoring (T003/T004) lands:
Task: "Content/validator tests in tests/unit/content/mining-content.test.ts + tests/unit/mining/veins.test.ts"   # T005
Task: "Seeded draw/weight tests in tests/unit/mining/seeded-replay-shafts.test.ts"                                # T006
Task: "Selector & unlock tests in shaft-selection.test.ts + shaft-unlock.test.ts"                                 # T007
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 setup → T002 foundational `miningXp` field.
2. T003–T004 content reshape (3 `MineDef`s + 3 pooled node types) → T005–T007 tests → T008–T009 migration v18→v19.
3. **STOP and VALIDATE**: fresh game with 3 pooled shafts; old saves load with progress preserved (CI).

### Incremental Delivery

4. T010–T018: XP curve module + tuning knob + accrual + feedback UI — independently valuable (SC-003/SC-004/SC-006 in CI).
5. T019–T025: debt sweep, local gates, diff-scope + quickstart validation, ledger, commit/push, CI confirmation.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Tests are CI-only (owner policy); local gates are typecheck + lint. Seeded-RNG exact assertions everywhere randomness is involved (Constitution IV).
- Ponytail skill ACTIVE for every code task (Constitution X); the ladder stops at: 3 content records, 1 new pure module (~40 lines), one reducer line-group, inline JSX + ~30 CSS lines, test files. No new dependencies, no new component files.
- The frontend-design gate already ran at plan time — the R8 record IS the binding design decision (Constitution XII); implement writes code per that record only.
- No claude-mem/memory capture anywhere (Principle VIII RETIRED).
- No PR at the tasks step — the PR is created at implement (pre-approved within the flow; merge only on the owner's explicit ask).
- SC-006 invariant throughout: XP/levels touch no gameplay number; the engine draw path stays byte-identical.