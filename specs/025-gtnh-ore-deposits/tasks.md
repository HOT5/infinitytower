---
description: "Task list for GTNH-Style Ore Deposit Generation (025)"
---

# Tasks: GTNH-Style Ore Deposit Generation

**Input**: Design documents from `/specs/025-gtnh-ore-deposits/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/vein-generation.md, contracts/save-migration.md, quickstart.md

**Tests**: Included per spec (SC-001…SC-006). **CI-only** per owner policy — no task instructs a local test run. Local verification is typecheck + lint + build (content validators run at module load); behavioural verification is via CI (GitHub Actions) after push, then report results (owner policy).

**Organization**: Tasks grouped by user story. US2 (reference doc) is ordered before US1 even though both are P1: FR-010 requires every authored vein value to trace to the doc or an adaptation note, so the doc is the data source for content authoring. US3 authors additional vein content on US1's model.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Exact file paths included in descriptions

## Path Conventions

Single project: `src/`, `tests/`, `docs/` at repository root (web app; four-layer architecture content/ → engine/ → state/ → ui/).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace + baseline hygiene before any code. Branch `025-gtnh-ore-deposits` already exists and is checked out (plan commit 445fc69 on top of spec commit 65eda03, both on latest `origin/main`); `.specify/feature.json` already points at this feature.

- [ ] T001 Run `npm install` at repo root (owner standing rule: **npm**, not pnpm — pnpm is NOT installed on this machine)
- [ ] T002 Confirm green baseline before changes: `npm run typecheck`, `npm run lint`, `npm run build` all pass (local gates only — tests are CI-only)

**Note (commit hygiene)**: the checkout carries pre-existing uncommitted Spec Kit 1.5.1 tooling changes (modified `.specify/` scripts/templates, `.claude/skills/`, untracked `presets/`, `resolve-template.ps1`). Never sweep them into feature commits — commit selectively (`git add <specific feature files>` only).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: No cross-story blocking prerequisites for this feature. The vein model (types, validators, pure helper) is User Story 1's deliverable; the reference doc (US2) is doc-only and independent of code; US3 authors additional content on US1's model. **Checkpoint**: Setup green → US2 may start immediately and overlap US1 engine work; US3 starts after US1.

---

## Phase 3: User Story 2 — Pinned GTNH 2.9.3 Reference Document (Priority: P1)

**Goal**: `docs/gtnh-2.9.3-ore-reference.md` — plain Markdown + data tables, stamped GTNH 2.9.3 + upstream commit 98f5fee, full research scope (veins, small ores, smelting, alloys, elements), with the adaptation-notes section that anchors FR-010 traceability.

**Independent Test**: The doc exists in the repo; header states GTNH **2.9.3** and upstream source commit **98f5fee** (+ extraction date); covers veins, small surface ores, smelting routes, alloys, elements/isotopes as Markdown data tables (not an HTML dump); adaptation-notes section present; editable as a normal repo file.

### Implementation for User Story 2

- [ ] T003 [US2] Create `docs/gtnh-2.9.3-ore-reference.md`: header stamp (GTNH 2.9.3; upstream source commit 98f5fee of github.com/GTNewHorizons/GT5-Unofficial, master == release 2.9.3; extraction date 2026-12-17) + section skeleton per data-model.md §6 / research.md §R6 — ore veins, small surface ores, smelting routes, alloys, elements/isotopes, adaptation notes. Plain Markdown + data tables only (FR-009 — no HTML dump).
- [ ] T004 [US2] Populate the ore-veins table (vein → weighted material list with GTNH slot categories) and the small-surface-ores table (55 entries) from the local backup `%TEMP%\gtnh-research-backup\gtnh-ores-and-alloys.html` embedded DATA JSON (veins: 269 vein-name → material-list entries, repetition approximates material weight; Russian "мелкая руда" marks the 55 small-ore entries), cross-checked against upstream `OreMixes.java` / `SmallOres.java` at commit 98f5fee (research.md §R6 data sources).
- [ ] T005 [US2] Populate the smelting-routes, alloys, and elements/isotopes tables from the backup DATA JSON (`produces`: 178 alloy/smelting recipes; `uses`: 133), cross-checked against upstream `MaterialsInit.java` at 98f5fee (research.md §R6).
- [ ] T006 [US2] Write the adaptation-notes section — the FR-010 traceability anchor: standing divergence rules for game-authored values (mechanics-only derivation per FR-004; shaft ↔ GTNH dimension/Y-band mapping; spawn-weight and material-share scaling; sporadic `rareFreq` ≤ 25 unless explicitly higher per SC-002; starter-shaft deposit total ~125 keeping FR-006 pacing). US1/US3 content tasks append per-value notes as they author.

**Checkpoint**: Doc pinned, complete, traceability anchor in place — US1/US3 can author values against it.

---

## Phase 4: User Story 1 — Deposits Generated as GTNH-Style Weighted Veins (Priority: P1) 🎯 MVP

**Goal**: Every deposit (fresh start, free regen, paid Resurvey) is drawn from authored `VeinDef[]` through one shared pure helper; deterministic seeded draws with the exact contract draw counts; slot semantics (primary body / secondary + in-between shares / sporadic rare); save v13→v14 re-seeds transient deposits preserving all player progress 1:1; zero UI surface change.

**Independent Test**: Seeded generation of one shaft's deposits follows the authored vein weights and slot semantics (primary always present; sporadic only at `rareFreq`); identical seed + state → byte-identical compositions; a v13 fixture migrates with 1:1 preservation and re-seeded deposits; typecheck/lint/build green.

### Tests for User Story 1 (CI only — never run locally) ⚠️

> **NOTE: Write these tests FIRST** — they encode contracts/vein-generation.md §4 and the save-migration contract. Local runs are forbidden (owner policy); the expected local state is red imports until the helper lands.

- [ ] T007 [P] [US1] Write tests FIRST in `tests/unit/mining/veins.test.ts` (synthetic `VeinDef` fixtures): SC-002 slot semantics — primary materials present in 100% of that vein's deposits, sporadic in < 25% unless a higher `rareFreq` is authored; SC-003 determinism — identical seed + state → byte-identical compositions; exact RNG draw counts + `rng.counter` deltas per contracts/vein-generation.md §4 (selectVein 1; always-present 1 each; sporadic miss 1, hit 2); validator negative cases (quickstart Gate 1 / spec edge case — mutated content with a zero-weight material or an empty vein set produces validator problems, dev throws). **Do NOT run locally** (owner policy).

### Implementation for User Story 1

- [ ] T008 [US1] Define vein content types in `src/content/mining.ts` per data-model.md §1: `SlotCategory` (§1.1); `VeinMaterialDef` (§1.2 — `VeinMaterialDef.oreId` resolves to `oreTypes[*].id`; `.slot`; `.startMin`/`.startMax` Decimal > 0 and ≤; `.rareFreq` sporadic-only in (0, 100]); `VeinDef` (§1.3 — `VeinDef.id` unique lowercase-kebab within node type; `.displayName` internal only, never rendered (FR-011); `.spawnWeight` > 0; `.materials` ≥ 1 entry with ≥ 1 primary); `NodeTypeDef.regenMix` REPLACED by `veins: VeinDef[]` (§1.4 — ≥ 1 validated; authored ≥ 2 per shaft is a US3 test constraint, not a validator rule).
- [ ] T009 [US1] Replace content validators in `src/content/mining.ts`: drop regenMix invariants 12/13, add the vein invariants per data-model.md §5 items 1–8 / contracts/vein-generation.md §5 (material ids resolve; ≥ 1 material and ≥ 1 primary per vein; `spawnWeight` > 0, no zero-weight material; sporadic `rareFreq` present in (0, 100]; `rareFreq` absent on other slots; bands `startMin` > 0 and `startMin` ≤ `startMax`; `veins` non-empty per node type; vein ids unique within node type). Dev throws / prod logs (existing pattern); inherited validators 1–11 and 14–17 unchanged.
- [ ] T010 [P] [US1] Author vein content for all 4 shafts in `src/content/mining.ts`: ≥ 1 `VeinDef` per shaft covering all four slot categories across the set; per-vein deposit totals (Σ midpoints of always-present materials) within the shaft's current depletion band (~125 ore for the starter shaft — FR-006 pacing, data-model.md §1.2 authoring guidance); every spawnWeight / material share / rareFreq traces to a `docs/gtnh-2.9.3-ore-reference.md` table or carries an explicit adaptation note (FR-010 — append per-value notes to the doc's adaptation-notes section as authored).
- [ ] T011 [P] [US1] Implement the pure helper `src/engine/mining/veins.ts` per contracts/vein-generation.md §1–§3 and data-model.md §3: `selectVein` (1 draw, cumulative-weight pick, last-vein fallback), `rollDeposit` (per-material draws in authored order; sporadic rare-check then band on hit; absent keys on miss), `expectedDeposit` (0 draws; Σ spawn-weight-normalized × presence probability × midpoint, merged per oreId across veins), `veinMaterialIds` (0 draws; union in authored order). Pure — no `Math.random`/`Date.now`/module state (Constitution IV); reuse `src/engine/rng.ts` + `src/lib/decimal.ts`.
- [ ] T012 [P] [US1] `src/engine/state.ts::rollFreshRemaining` internals → `selectVein` + `rollDeposit`; signature `(nodeType, rng)` unchanged (contract vein-generation.md §6); initial seeding + `refreshMineRuntimeState` (paid Resurvey) share it.
- [ ] T013 [P] [US1] `src/engine/mining/stages/ensure-regen.ts` fresh-draw loop → helper call; stage position in `actionStages.swing` unchanged; short-circuit + paid-mine guards unchanged; `regenCount + 1` unchanged (contract §6).
- [ ] T014 [P] [US1] `src/engine/mining/resolver.ts::buildExtractable` — exactly 2 expression edits: `allowedInMine` + `missingThresholds` filter → `veinMaterialIds(nodeType.veins)`; **fold and `actionStages` registry untouched** (Principle XI; contract §6).
- [ ] T015 [P] [US1] `src/engine/economy.ts::computeMineStockValue` regenMix midpoint loop → `expectedDeposit` midpoints × price; refresh-cost percent-of-value semantics unchanged (FR-007; contract §6).
- [ ] T016 [P] [US1] `src/engine/autoMiner.ts::robotFillRates` weight source → `expectedDeposit`; continuous-fill semantics unchanged (024 owner override — research.md §R5; contract §6).
- [ ] T017 [P] [US1] `src/state/store.ts::selectActiveMineOreRows` regenMix filter → `veinMaterialIds`; output `MineOreRow[]` shape unchanged; UI components untouched (FR-011; contract §6).
- [ ] T018 [US1] Save v13→v14 per contracts/save-migration.md §2: bump `CURRENT_SAVE_VERSION` 13 → 14 in `src/engine/save/schema.ts`; bump the kept-in-sync `VERSION` 13 → 14 in `src/engine/state.ts` (after T012 — same file); implement `migrateV13toV14` + register `MIGRATIONS[13]` in `src/engine/save/migrate.ts` — thread the save's own `rng`, re-seed each site's `remaining` via `selectVein` + `rollDeposit` (serialized `SiteState` shape unchanged — data-model.md §2.1), `blockProgress` → `null`, `regenCount` preserved, unknown site ids keep their old map verbatim, malformed site → graceful reset + `console.warn`, everything else (credits/inventory/upgrades/unlocks/miners/backpack/market) preserved 1:1, never throws.
- [ ] T019 [P] [US1] NEW `tests/unit/mining/save-migration-v14.test.ts` per contracts/save-migration.md §5: SC-004 1:1 preservation (table §3); `remaining` keys ⊆ selected vein's materials, values within authored bands; `blockProgress === null`; `regenCount` preserved; determinism (byte-identical output — SC-003); unknown-site + malformed-site graceful paths (never throws); idempotence on a v14 envelope. **CI-only — do NOT run locally.**
- [ ] T020 [P] [US1] Update `tests/unit/mining/stages.ensure-regen.test.ts`: regenMix references → vein model; exact draw counts per contracts/vein-generation.md §4 (research.md §R7 — 11 regenMix references). **CI-only.**
- [ ] T021 [P] [US1] Update `tests/unit/mining/resolver.test.ts`: regenMix references → vein model (`allowedInMine`/`missingThresholds` over `veinMaterialIds`). **CI-only.**
- [ ] T022 [P] [US1] Update `tests/unit/mining/migrate.v4tov5.test.ts`: regenMix references → vein model. **CI-only.**

**Checkpoint**: US1 complete — deposits come from authored veins on every call site; determinism + slot semantics + migration proven by CI tests; typecheck/lint/build green; no UI file touched.

---

## Phase 5: User Story 3 — Vein Variety Within Shafts (Priority: P2)

**Goal**: Each shaft hosts ~3–4 diverse vein types (≥ 2 per shaft); surveying the same shaft yields different deposits (iron-dominated body, copper-dominated with rare traces…); vein shares match authored spawn weights; Resurvey and threshold scenarios hold under the same model.

**Independent Test**: Seeded multi-deposit generation per shaft → each vein type's share within ±10 pp of its spawn-weight share (SC-001); every shaft hosts ≥ 2 vein types; paid Resurvey follows the vein model under unchanged percent-of-value rules; threshold eligibility unchanged.

### Tests for User Story 3 (CI only — never run locally) ⚠️

- [ ] T024 [P] [US3] Add SC-001 share tests to `tests/unit/mining/veins.test.ts`: 100+ seeded regenerations per shaft → each vein type's observed share within ±10 pp of its authored spawn-weight share; every shaft hosts ≥ 2 vein types (authored-content assertion); paid-Resurvey scenario (US3 scenario 2): after `refreshMineRuntimeState` the deposit follows the vein model and refresh-cost semantics are unchanged (FR-007). **CI-only.**

### Implementation for User Story 3

- [ ] T023 [P] [US3] Expand vein content in `src/content/mining.ts`: ~3–4 `VeinDef`s per shaft with diverse profiles per the US3 story (iron-dominated body; copper-dominated with rare traces; …), ≥ 2 veins per shaft; values still trace to the doc / adaptation notes (FR-010); deposit totals keep FR-006 pacing.
- [ ] T025 [P] [US3] Add threshold-eligibility case to `tests/unit/mining/resolver.test.ts`: equipped pickaxe cannot mine any material of the selected vein → no eligible channels; existing "no eligible ore" behavior unchanged (US3 scenario 3 / spec edge case; `missingThresholds` over `veinMaterialIds`). **CI-only.**

**Checkpoint**: All shafts host ≥ 2 diverse veins; shares match weights; US3 scenarios 1–3 proven by CI tests.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Quality gates + deliverable validation across stories.

- [ ] T026 [P] SC-005 traceability review (US2 scenario 3 / FR-010 / quickstart Gate 7): pick 5 random authored vein values (spawn weights, material shares, rare frequencies) → trace each to a `docs/gtnh-2.9.3-ore-reference.md` table or an adaptation note; 5/5 traceable required.
- [ ] T027 [P] FR-011 / quickstart Gate 8 verification: `git diff` shows no UI files changed (`MineScreen`, `VeinPanel`, `SwingButton` untouched); no vein `displayName` rendered anywhere; regen-count badge + per-ore amounts behave as before (Principle XII gate not triggered — data/engine-only).
- [ ] T028 Run `/ponytail-debt` over all changed code (Principle X / quality gate 6): resolve and remove every `ponytail:` comment introduced; promote genuinely deferred simplifications to tracked TODOs.
- [ ] T029 Run local gates + quickstart validation: `npm run typecheck`, `npm run lint`, `npm run build` green (content validators run at module load — Gate 1); quickstart.md Gates 1–9 satisfied locally where possible; test gates verified by CI after push (owner policy — never run Vitest locally).
- [ ] T030 Update the Feature Ledger `.specify/memory/roadmap.md` (constitution quality gate 4; roadmap §5.6): feature status, Current State Snapshot, save version 13 → 14, decision-log entry for the vein model + v14 migration.

**Note**: commit + push happens via the mandatory after-implement hook (speckit.git.commit-push) — commit feature files selectively per the Phase 1 note; watch the CI run after push and report results (owner policy). No PR without owner approval.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Empty for this feature — the vein model is US1's deliverable; US2 is doc-only and independent; US3 reuses US1's model. No blocking prerequisites.
- **US2 (Phase 3) → US1 (Phase 4)**: Both P1; US2 ordered first because FR-010 traceability makes the doc the data source for US1/US3 content authoring (tasks T010, T023 depend on Phase 3). US2 itself has no code dependency and may overlap US1 engine work.
- **US3 (Phase 5)**: Depends on US1 (types T008, helper T011, content T010) + the doc (Phase 3).
- **Polish (Phase 6)**: Depends on all stories complete.

### User Story Dependencies

- **US1**: After Setup; content tasks (T010) after Phase 3 (doc). No dependency on other stories.
- **US2**: Independent of code — may run in parallel with Setup/US1 engine work.
- **US3**: After US1.

### Within Each User Story

- Tests written FIRST (expected red locally — CI-only policy; never run Vitest locally).
- US1 internal order: tests-first (T007) may overlap types (T008) / validators (T009) — different files; then content (T010) ∥ helper (T011) → call sites (T012–T017, all after T011) → migration (T018, after T011 + T012 — same-file `state.ts`) → test updates (T019–T022).
- Same-file tasks are sequential: T008 → T009 → T010 all edit `src/content/mining.ts`; T012 → T018 both edit `src/engine/state.ts`.
- Phase complete → typecheck/lint/build green before the next phase.

### Parallel Opportunities

- T007 (tests), T010 (content), T011 (helper) touch different files — parallel once T008/T009 land.
- T012–T017 (six call-site files) parallel once T011 lands.
- T019–T022 parallel once their respective call sites land.
- US2 doc tasks are single-track (same file, sequential); US2 may overlap US1 engine work if staffed.
- T023/T024/T025 parallel (different files) once US1 complete.
- T026/T027 parallel (read-only reviews).

### Parallel Example: User Story 1

```bash
# After T008/T009 land (types + validators), launch in parallel:
Task: "Write tests FIRST in tests/unit/mining/veins.test.ts"          # T007
Task: "Author vein content for all 4 shafts in src/content/mining.ts" # T010
Task: "Implement pure helper src/engine/mining/veins.ts"              # T011

# After T011 lands, launch all call-site edits in parallel:
Task: "state.ts rollFreshRemaining → selectVein + rollDeposit"        # T012
Task: "ensure-regen.ts fresh-draw loop → helper"                      # T013
Task: "resolver.ts buildExtractable → veinMaterialIds (2 edits)"      # T014
Task: "economy.ts computeMineStockValue → expectedDeposit"            # T015
Task: "autoMiner.ts robotFillRates → expectedDeposit"                 # T016
Task: "store.ts selectActiveMineOreRows → veinMaterialIds"            # T017
```

---

## Implementation Strategy

### MVP First (P1 stories)

1. Complete Phase 1: Setup (npm install + green baseline).
2. Complete Phase 3: US2 reference doc (P1 — data source for traceable authoring).
3. Complete Phase 4: US1 vein model (P1 — the MVP engine increment).
4. **STOP and VALIDATE**: US1 independently testable (seeds, determinism, migration, no UI change).
5. Complete Phase 5: US3 variety (P2) → Phase 6: Polish.

### Incremental Delivery

1. Setup → doc pinned → vein model on all shafts (MVP: deposits from authored veins, saves migrate) → vein variety → quality gates.
2. Each phase leaves the tree green (typecheck/lint/build) at its checkpoint.

### Notes

- Tests are CI-only (owner policy): no task runs Vitest locally; local gates are typecheck/lint/build only.
- Decimal for every gameplay quantity (Constitution III); native number only for bounded tuning ratios (`spawnWeight`, `rareFreq`) per plan.md Principle III row.
- No `Math.random`/`Date.now` under `src/engine/` (Constitution IV); seeded PRNG threaded through state only.
- Resolver fold + `actionStages` registry untouched (Principle XI); no new `EffectStage`.
- Vein identity hidden (FR-011): `VeinDef.displayName` is internal only; no UI file changes; `/frontend-design` gate NOT triggered.
- claude-mem is NOT used (constitution v3.0.0, Principle VIII retired) — no memory-capture requirements anywhere in this feature.
- Commit feature files selectively; never sweep the pre-existing Spec Kit tooling changes into feature commits.
- After push: watch CI (GitHub Actions) and report results; no PR without owner approval.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Tests are written first and expected red locally (CI-only policy — never run Vitest locally)
- Commit after each task or logical group (selectively — see Phase 1 note)
- Stop at any checkpoint to validate a story independently