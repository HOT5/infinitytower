---

description: "Task list for feature 028 — M-004.1 Tool rework: wood starter pickaxe, crafted tiers, durability"
---

# Tasks: Tool rework — wood starter pickaxe, crafted tiers, durability

**Input**: Design documents from `specs/028-tool-rework/` (spec.md, plan.md, research.md R1–R11, data-model.md §1–§4 + tuning table, contracts/save-migration-v16.md, contracts/tool-economy.md, quickstart.md)

**Tests**: Requested via the TDD-style implement step and mapped in quickstart.md — test tasks below encode the quickstart test table and contract scenarios. **CI-only** (owner policy — never run vitest locally in a worker; local gates are `npm run typecheck` + `npm run lint`; GitHub Actions runs `npm test` on the PR push).

**Organization**: Tasks are grouped by user story. US1 (P1, wood starter + migration) is the foundation; US2 (P1, crafting) builds on the content model; US3 (P2, durability) is additive. A single implementer runs them in priority order; one worker owns the whole diff.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 map to spec.md user stories
- Exact file paths in every description
- **UI gate**: tasks marked `⚠ XII` require the `/frontend-design` skill to have run first (Constitution XII, research R11). Engine/content/store tasks skip the gate.

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [x] T001 Confirm branch `028-tool-rework` is checked out (stacked on `027-unique-ore-icons` head `8e08736` per the stacked-branch rule — do NOT rebase onto main), at `7e20d97` or later (`git fetch --all --prune`), working tree clean; then `npm install` once if `node_modules` is absent (npm — NEVER pnpm; if a worker install stalls on pnpm, use `npm install` and continue, do not restart the worker).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution XII gate — no ⚠ XII task may start before it.

**⚠️ CRITICAL**: Constitution XII / research R11 — `/frontend-design` MUST run BEFORE any edit to `src/ui/components/ToolPanel.tsx`, `src/ui/screens/EquipmentScreen.tsx`, or `src/ui/styles.css` (tasks marked ⚠ XII: T017–T019).

- [x] T002 Run the `/frontend-design` skill gate for the tool-screen surfaces: Craft control replacing Buy (with missing-materials display), durability readout per owned tool, Repair button, worn indicator. Design input is the contract in contracts/tool-economy.md §6 plus the existing ToolPanel/EquipmentScreen art direction — engine/content tasks are unaffected by this gate.

**Checkpoint**: Gate cleared — the ⚠ XII tasks are unblocked. The ponytail skill (full) must be engaged for every code task that follows (Principle X); `/ponytail-debt` runs and is resolved in Phase 6 (quality gate #6).

---

## Phase 3: User Story 1 — Wood starter pickaxe, rusty removed, save migration (Priority: P1) 🎯 MVP

**Goal**: The wood pickaxe replaces rusty as the free Tier-1 starter (FR-001/FR-002); rusty exists nowhere after migration; v15 saves load with rusty remapped to wood and durability seeded (FR-011/SC-005).

**Independent Test**: Fresh game — wood pickaxe equipped, all four starter veins (Copper, Lignite Coal, Coal, Copper-Tin) minable, no rusty row in the ladder (SC-001). A v15 fixture with rusty owned+equipped loads: wood owned/equipped in its place, everything else byte-equal (contracts/save-migration-v16.md §4; SC-005).

### Implementation for User Story 1

- [x] T003 [P] [US1] Content rework in `src/content/mining.ts` per data-model.md §1: (a) add `OreCost` interface (`oreId: string`, `qty: Decimal`) per data-model.md `OreCost`; (b) replace the `rusty` tier entry with `wood` — displayName "Wooden Pickaxe", identical tier-1 stats (H2/D2, yield 1–2, hits 1), research R1; (c) remove the `upgradeCost` field from `PickaxeTier` entirely (FR-003, research R2); (d) add `PickaxeTier.recipe?: OreCost[]`, `repairCost: OreCost[]`, `durabilityMax: Decimal`, `wearPerSwing: Decimal` — all fields and constraints per data-model.md §1.2 (`OreCost.qty` Decimal > 0; `durabilityMax > 0`; `wearPerSwing > 0`, all required except `recipe` which is starter-absent); (e) `tuning.starterPickaxeId` value `"rusty"` → `"wood"`, add `wornThresholdFraction` and `wornHitsFactor` native bounded ratios ∈ (0, 1] per data-model.md §1.3 (precedent `rareFreq`); (f) initial tuning numbers exactly per data-model.md §1.5 table (retunable without engine changes, FR-013); (g) Crawler Drone auto-miner `pickaxeId: "rusty"` → `"wood"` (FR-010, research R1). Depends on T001.
- [x] T004 [P] [US1] State + save model in `src/engine/model.ts` and `src/engine/save/schema.ts`: add `pickaxeDurability?: Record<string, Decimal>` to `MineState` per data-model.md §2 (absent key = FULL durability); bump `CURRENT_SAVE_VERSION` 15 → 16 in `schema.ts`; add `pickaxeDurability?: Record<string, string>` to `SerializedMineState` (Decimal → string, existing pattern); `serialize` writes the map; `deserializeMine` seeds missing/malformed entries to full for owned+equipped ids with `console.warn`, never throws — defaults exactly per contracts/save-migration-v16.md §3. Invariants per data-model.md §2: keys ⊆ owned ∪ {equipped}; values ∈ [0, tier `durabilityMax`]. Depends on T001; parallel with T003 (different file).
- [x] T005 [US1] Implement `migrateV15toV16` in `src/engine/save/migrate.ts` — binding algorithm exactly per contracts/save-migration-v16.md §2 (rusty → wood remap of owned+equipped, deduped, ordered by the authored ladder §2.1; durability seeded full for every final owned id §2.2; everything else 1:1 §2.3; never throws on malformed input); register `MIGRATIONS[15]`. Research R8: v16 is the single convergence point — no other migration step is edited. Depends on T003 (tier ids), T004 (schema).
- [x] T006 [P] [US1] Content validator rework in `src/content/mining.ts` per data-model.md §4 / contracts/tool-economy.md §5: REMOVE invariant (5) `upgradeCost > 0 when present` and (7) credit-cost monotonic + ratio ≥ 4 (research R9 — they reference removed fields); ADD the five FR-012 invariants verbatim per data-model.md §4 (starter has no `recipe`; every non-starter `recipe` ≥ 1 entry; every `recipe`/`repairCost` entry `oreId ∈ oreTypes` with `qty > 0` per data-model.md `OreCost`; `durabilityMax > 0`; `wearPerSwing > 0`; `wornThresholdFraction`/`wornHitsFactor ∈ (0, 1]`); chain rule and capacity rule unchanged. Dev builds throw, prod logs (existing pattern). Depends on T003 (same file, sequential); parallel with T007.
- [x] T007 [P] [US1] Create `tests/unit/mining/save-migration-v16.test.ts` with the 7 scenarios verbatim per contracts/save-migration-v16.md §4 (rusty equipped+owned dedupe; iron…quantum preserved with full seeded durability; no-rusty case; preservation spot-checks byte-equal; malformed inputs graceful; v16 idempotence; v14→v15→v16 full-chain smoke), established vitest fixture pattern of the existing `tests/unit/mining/` suites. CI-only — author it, never run vitest locally. Depends on T004, T005 (migration API shape).

**Checkpoint**: MVP — fresh game starts on wood with all four starter veins minable and no rusty anywhere; v15 saves migrate losslessly (SC-001, SC-005 asserted by CI via T007 + quickstart manual scenarios 1, 4, 5).

---

## Phase 4: User Story 2 — Craft tool tiers from mined materials (Priority: P1)

**Goal**: Credit purchase for tool tiers is gone from content, engine and UI (FR-003/SC-002 — content side shipped by T003; engine and UI land here); every non-starter tier is crafted from mined `OreCost[]` recipes requiring the prerequisite tier and live stock (FR-004); legacy ownership survives without re-crafting.

**Independent Test**: With enough mined materials, craft each tier in ladder order and equip it; the crafted tool mines the veins its tier admits. Unavailable crafts show what is missing and consume nothing. No credit-purchase control for tool tiers exists anywhere in the UI (US2 independent test; SC-002).

### Tests for User Story 2

> **NOTE: CI-only per owner policy — tests are authored alongside the implementation (fail-first is not locally observable); they MUST be written before the story is reported complete.**

- [x] T008 [P] [US2] Update `tests/unit/mining/economy.test.ts`: DELETE the `buyUpgrade` suite (the reducer is removed by T010); sellAll/sellOre suites untouched. CI-only. Depends on T001 (authorable in parallel with T010; must land with it).
- [x] T009 [P] [US2] Create `tests/unit/mining/economy.tool-craft.test.ts` covering the quickstart table row: craft accept/reject paths per contracts/tool-economy.md §1 (recipe required; not already owned; prerequisite owned; live stock covers every entry — same-reference reject convention), repair accept/reject per §2 (owned; durability < max; stock covers flat `repairCost`), and no-materials-consumed-on-failure (US3 sc.5, SC-004). CI-only. Depends on T001.

### Implementation for User Story 2

- [x] T010 [US2] Engine reducers in `src/engine/economy.ts` per contracts/tool-economy.md §1–§2: DELETE `buyUpgrade` entirely (research R2); ADD pure `craftPickaxe(state, content, tierId)` — success subtracts every `OreCost.qty` (data-model.md `OreCost.qty` Decimal) from `mine.inventory` and appends `tierId` to `ownedPickaxeIds`, NO auto-equip, credits untouched; ADD pure `repairPickaxe(state, content, tierId)` — flat cost per attempt (research R7), sets durability to `durabilityMax`, failed attempts consume and change nothing. Both follow the `buyBackpackUpgrade` reject-path convention (failures return the SAME state reference). Depends on T003 (content shape), T004 (state field); after T008/T009 are authored per the TDD-style flow.
- [x] T011 [US2] Store wiring in `src/state/store.ts`: REMOVE the `buyUpgrade` action/reducer (paired with T010); ADD `craftPickaxe`/`repairPickaxe` actions delegating to the T010 reducers; admin pickaxe grant seeds full durability into `pickaxeDurability`. Auto-miner/backpack-upgrade credit paths untouched (spec Assumption). Depends on T010.
- [x] T012 ⚠ XII [US2] Replace Buy with Craft in `src/ui/components/ToolPanel.tsx` per contracts/tool-economy.md §6: next-tier action becomes **Craft** — enabled iff the prerequisite is owned AND live stock covers the recipe; when unavailable it shows what is missing (FR-004, US2 sc.2); no Buy-with-credits control anywhere (SC-002). Requires T002 (⚠ XII gate). Depends on T011.
- [x] T013 ⚠ XII [P] [US2] Update `src/ui/screens/EquipmentScreen.tsx` next-up card per contracts/tool-economy.md §6: "Buy & equip" card becomes a recipe-materials card (same Craft enablement rule as T012); legacy-owned tiers render owned with full durability, no re-craft prompt (US2 sc.4). Requires T002 (⚠ XII gate). Depends on T011; parallel with T012 (different file).

**Checkpoint**: US1 + US2 both hold — the ladder is wood → crafted iron…quantum, zero credit purchase for tool tiers (SC-002 asserted by CI via T008 + manual scenario 2).

---

## Phase 5: User Story 3 — Durability: wear, soft penalty, repair (Priority: P2)

**Goal**: Tools wear down by `wearPerSwing` per player swing (FR-005); below the threshold band throughput measurably drops but mining is never blocked (FR-006/SC-003); materials repair to max with flat cost (FR-007/SC-004); durability is visible on the tool screen (FR-008/SC-006); auto-miners never wear (FR-010).

**Independent Test**: Mine repeatedly with wood until durability is low — throughput measurably drops but swings still yield ore; repair with materials returns durability to max; repair without materials consumes nothing (US3 independent test).

### Tests for User Story 3

> **NOTE: CI-only per owner policy — authored alongside the implementation, never run locally.**

- [x] T014 [P] [US3] Create `tests/unit/mining/toolWear.test.ts` per the quickstart table: wear decrements the equipped tool only by `wearPerSwing` (data-model.md `PickaxeTier.wearPerSwing` Decimal > 0), clamps at 0, no-op at 0 returns the SAME state reference, robots never wear (FR-005/FR-010). CI-only. Depends on T001.
- [x] T015 [P] [US3] Update `tests/unit/mining/hitExtract.test.ts` per the quickstart table: worn throughput measurably lower than full durability, ore still yielded at durability 0 (US3 sc.2, SC-003 — the factor is validated > 0 so hits always land), full-durability hits unchanged. CI-only. Depends on T001.
- [x] T016 [P] [US3] Update `tests/unit/mining/resolver.test.ts`: `toolDurability` action field on `MiningAction`; `effectiveHitsPerSwing` seam computed by `buildExtractable` (contracts/tool-economy.md §4). CI-only. Depends on T001.

### Implementation for User Story 3

- [x] T017 Create `src/engine/mining/toolWear.ts` (new, small) per contracts/tool-economy.md §3 / research R5: pure `applyWear(state, content)` — decrements the EQUIPPED tool's durability by `wearPerSwing` (data-model.md `PickaxeTier.wearPerSwing`), clamped at 0, same-reference no-op when already at 0. The penalty seam rides the existing resolver surface (Principle XI, contracts/tool-economy.md §4): `src/engine/mining/extractable.ts` gains `effectiveHitsPerSwing` on `Extractable`; `src/engine/mining/resolver.ts` `MiningAction` gains `toolDurability?: Decimal` and `buildExtractable` computes `effectiveHitsPerSwing = durability < wornThresholdFraction × durabilityMax ? hitsPerSwing × wornHitsFactor : hitsPerSwing` purely (knobs per data-model.md §1.3); `src/engine/mining/stages/hitExtract.ts` uses `ctx.extractable.effectiveHitsPerSwing` in place of `pickaxe.hitsPerSwing` (one line; NO new RNG draws, Constitution IV; `hitsLanded` stays a native number). `src/state/store.ts` swing reducer passes `toolDurability` and calls `applyWear` after `resolve` — auto-miners never route through it (FR-010). Depends on T003, T011 (store actions); T014–T016 authored alongside per the TDD-style flow.
- [x] T018 ⚠ XII [US3] Durability readout + Repair in `src/ui/components/ToolPanel.tsx` per contracts/tool-economy.md §6: every owned tool row shows durability `current / max` (FR-008, SC-006); **Repair** button enabled iff durability < max AND live stock covers the flat `repairCost` (FR-007); a worn tool (< threshold band) shows a visible worn indicator (Principle VII). Requires T002 (⚠ XII gate). Depends on T017.
- [x] T019 ⚠ XII [P] [US3] Durability on ladder cards in `src/ui/screens/EquipmentScreen.tsx` per contracts/tool-economy.md §6: equipped-card and owned-tool cards show durability `current / max`; worn indicator consistent with T018. Requires T002 (⚠ XII gate). Depends on T017; parallel with T018 (different file).
- [x] T020 ⚠ XII [P] [US3] Craft/repair/durability styles in `src/ui/styles.css` per the `/frontend-design` gate output from T002 (worn indicator, disabled-vs-enabled craft/repair states). Requires T002. Parallel with T018/T019 (different file).

**Checkpoint**: All three stories functional — wear + soft penalty + repair live; UI shows durability and correct enablement everywhere (SC-003/SC-004/SC-006 via CI tests + quickstart manual scenario 3).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Ledger, debt sweep, scope audit, ship flow.

- [x] T021 [P] Update the Feature Ledger `.specify/memory/roadmap.md`: row M-004.1 → ✅ Implemented (quality gate #4; Principle VIII retired — no claude-mem, Constitution v3.0.0).
- [x] T022 [P] Update `tests/unit/ui/ToolPanel.test.tsx` per the quickstart table: Craft/Repair enablement + missing-materials display; NO Buy control anywhere in the rendered tree (SC-002/SC-006). CI-only. Depends on T012, T018.
- [x] T023 Create or extend `tests/unit/content/mining-content.test.ts` with the FR-012 validator invariants (data-model.md §4): starter-no-recipe, non-starter-recipe, unknown ore channel, `qty ≤ 0`, `durabilityMax ≤ 0`, `wearPerSwing ≤ 0`, knob bounds. CI-only. Depends on T006.
- [x] T024 Run `/ponytail-debt` over all files changed by this feature; resolve and remove every introduced `ponytail:` comment or promote it to a tracked TODO (quality gate #6, Principle X).
- [x] T025 Verify the scope gates: `git diff --stat` shows changes ONLY in the plan's file set (`src/content/mining.ts`, `src/engine/model.ts`, `src/engine/economy.ts`, `src/engine/mining/{toolWear,extractable,resolver}.ts`, `src/engine/mining/stages/hitExtract.ts`, `src/engine/save/{schema,migrate}.ts`, `src/state/store.ts`, `src/ui/components/ToolPanel.tsx`, `src/ui/screens/EquipmentScreen.tsx`, `src/ui/styles.css`, the test files above, the ledger) — no new dependencies, no resolver fork; `npm run typecheck` and `npm run lint` green locally (quality gate #2, local half — tests are CI-only). Depends on T021–T024.
- [x] T026 Commit on `028-tool-rework` (message style `tasks(028)`/`feat(028)`; the mandatory after-implement hook `speckit.git.commit-push` commits/pushes), then watch CI: GitHub Actions must run `npm test` green including the new suites (quality gate #2 CI half). **The implement step creates the PR (pre-approved in this Linear flow; merge ONLY on explicit owner request)**, comments the PR link on Linear HOT-10, marks HOT-10 in review, and hands off to the coordinator chat so HOT-11 can start. Never two tasks at once. Depends on T025.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend-design gate) — after T001; **blocks every ⚠ XII task** (T012, T013, T018, T019, T020).
- **US1 (Phase 3)**: after T001 — T003 ∥ T004, then T005; T006 ∥ T007 after their prerequisites.
- **US2 (Phase 4)**: after US1 content+state (T003, T004) — T008/T009 authored in parallel; T010 → T011; T012 ∥ T013 after T011 + T002.
- **US3 (Phase 5)**: after T003 + T011 — T014–T016 authored in parallel; T017; T018 ∥ T019 ∥ T020 after T017 + T002.
- **Polish (Phase 6)**: after all stories — T021 ∥ T022 ∥ T023; T024; T025; T026 last.

### User Story Dependencies

- **US1**: foundation — content model (T003) and state/save (T004) are consumed by US2/US3.
- **US2**: needs US1's content shape (T003) and state field (T004); independently testable once reducers + UI land.
- **US3**: needs US1 (content knobs) and US2 (store actions); additive — SC-001/SC-002 hold without it (Constitution VI).

### Within Each User Story

- TDD-style: implementation first where the API must exist to type the test, tests authored in the same increment — CI-only means fail-first is not locally observable; every story's tests land before the story is reported complete.
- Content/state before engine reducers before store wiring before UI.

### Parallel Opportunities

- T003 ∥ T004 (content vs model/save schema); T006 ∥ T007; T008 ∥ T009 (test files); T012 ∥ T013; T014 ∥ T015 ∥ T016; T018 ∥ T019 ∥ T020; T021 ∥ T022 ∥ T023.
- A single worker implements strictly in dependency order; the [P] pairs only matter if the work is split.

---

## Implementation Strategy

### MVP First (US1, Phases 1–3)

1. T001 setup; T002 frontend-design gate (unblocks ⚠ XII only — engine/content work may proceed).
2. T003/T004 content + save model → T005 migration; T006 validator ∥ T007 migration tests.
3. **STOP and VALIDATE**: SC-001 (fresh game on wood) + SC-005 (v15 migration) — quickstart manual scenarios 1, 4, 5 and CI via T007.

### Incremental Delivery

4. US2: T010/T011 reducers + store → T012/T013 UI → SC-002 asserted (CI T008 + manual scenario 2).
5. US3: T017 wear + penalty seam → T018–T020 UI → SC-003/SC-004/SC-006 (CI T014–T016, T022 + manual scenario 3).
6. Polish: T021–T026 — ledger, debt sweep, scope audit, commit + CI, PR.

---

## Notes

- **Owner decisions are baked in** (item 25 / HOT-10, in spec.md): wood replaces rusty; crafting replaces credit purchase entirely; durability is repairable with a soft penalty (mining never hard-blocked); modifiers deferred. Do NOT re-litigate.
- **Constraints**: stacked branch (`028-tool-rework` from `8e08736` line; no rebase onto main); no PRs from plan/tasks steps — PR belongs to the implement step; npm, never pnpm; tests CI-only (local gates typecheck + lint); ponytail skill full for all code (Principle X) with `/ponytail-debt` after implementation; `/frontend-design` before any ⚠ XII task (Principle XII); no new dependencies (plan: ponytail rung 4).
- **Numbers are first-pass tuning** (data-model.md §1.5): the implement step may retune recipes/durability/knobs without engine changes (FR-013) — validator bounds are the hard rules.
- **No retired requirements**: claude-mem RETIRED (Constitution v3.0.0) — no memory-capture task; the Feature Ledger (T021) replaces it.
- **UI validation policy**: programmatic checks FIRST (owner rule); screenshots only as a last resort via a fresh-context subagent — at most two (before/after), text verdict only; more → ask the owner.