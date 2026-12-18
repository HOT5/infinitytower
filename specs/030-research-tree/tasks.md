---

description: "Task list for feature 030 — M-013 Research tree: research points, declarative nodes, extraction bonus, tool/recipe unlocks, v17→v18 migration"
---

# Tasks: Research tree — research points, nodes, and effects

**Input**: Design documents from `specs/030-research-tree/` (spec.md, plan.md, research.md R1–R12, data-model.md §1–§5 + tuning table, contracts/research-engine.md §1–§6, contracts/save-migration-v18.md §1–§4, quickstart.md)

**Tests**: Requested via the TDD-style implement step and mapped in quickstart.md — test tasks below encode the quickstart test table and contract scenarios. **CI-only** (owner policy — never run vitest locally in a worker; local gates are `npm run typecheck` + `npm run lint`; GitHub Actions runs `npm test` on the PR push).

**Organization**: Tasks are grouped by user story. US1 (P1, conversion + the research state/save foundation) is the foundation; US2 (P1, buy + extraction effect) completes the MVP; US3 (P2, tool/recipe unlocks) and US4 (P2, tree screen) are additive. A single Sonnet-tier implementer (Principle IX) runs them in priority order; one worker owns the whole diff and its PR.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 map to spec.md user stories
- Exact file paths in every description
- **UI gate**: tasks marked `⚠ XII` require the `/frontend-design` skill to have run first (Constitution XII, research R10). Engine/content/store tasks skip the gate.

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [X] T001 Confirm branch `030-research-tree` is checked out (stacked on `029-smelting` head `26e8762` per the stacked-branch rule — do NOT rebase onto main; PR #39 stays open/in review and untouched, as are the 027/028/029 branches and PRs #38/#39), at `3082009` or later (`git fetch --all --prune` first), working tree clean; then `npm install` once if `node_modules` is absent (npm — NEVER pnpm; if a worker install stalls on pnpm, use `npm install` and continue, do not restart the worker).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution XII gate — no ⚠ XII task may start before it.

**⚠️ CRITICAL**: Constitution XII / research R10 — `/frontend-design` MUST run BEFORE any edit to `src/ui/screens/ResearchScreen.tsx`, `src/ui/App.tsx`, `src/ui/components/ToolPanel.tsx`, `src/ui/screens/EquipmentScreen.tsx`, `src/ui/screens/FurnaceScreen.tsx`, or `src/ui/styles.css` (tasks marked ⚠ XII: T011–T013, T027, T029).

**⚠️ CRITICAL**: The ponytail skill (full) MUST be engaged for EVERY code task (Principle X) — no implementation task starts unless it is active; `/ponytail-debt` runs and is resolved in Phase 7 (T034, quality gate #6).

- [X] T002 Run the `/frontend-design` skill gate for the research surfaces: the ResearchScreen (balance header, conversion row, node rows with status badges and the branch-and-converge tree treatment), the nav pill, the research-points wallet chip beside credits, disabled-vs-enabled button states, and the gated-row hiding pattern in existing screens. Design input is contracts/research-engine.md §6 (behavior and affordances are binding; layout/color/typography/tree visuals are the gate's output) plus the existing screen art direction (029's FurnaceScreen is the template; one-screen-per-concern nav, sketch-card/panel conventions) — engine/content/store tasks are unaffected by this gate.

**Checkpoint**: Gate cleared — the ⚠ XII tasks are unblocked. Implementation routes to a Sonnet-tier worker in its workspace (Principle IX); the worker owns the whole diff and its PR.

---

## Phase 3: User Story 1 — Convert credits into research points (Priority: P1) 🎯 MVP

**Goal**: The player exchanges credits for research points at the fixed authored bundle (FR-002); the balance persists and is visible next to credits (FR-001/FR-010); conversion is player-driven only — no passive accrual anywhere (US1 sc.3); research state persists via the v17→v18 migration with graceful seeding, zero delta to existing progress (FR-008/SC-002/SC-006).

**Independent Test**: With ≥ 10,000 credits, convert → credits drop by 10,000, research points rise by 25, the wallet chip shows the balance; with < 10,000 credits the button is visibly disabled and nothing is consumed. A pre-030 save loads with research seeded empty. (Quickstart manual scenarios 1, 5; CI via T003/T004.)

### Tests for User Story 1

> **NOTE: CI-only per owner policy — tests are authored alongside the implementation (fail-first is not locally observable); they MUST be written before the story is reported complete.**

- [X] T003 [P] [US1] Create `tests/unit/mining/research.test.ts` with the §1 convert scenarios per contracts/research-engine.md §1: affordable convert moves the exact amounts (credits −10,000, points +25); unaffordable convert returns the SAME reference and consumes nothing (US1 sc.2); two converts stack; balance never negative. CI-only. Depends on T001 (authorable in parallel with T009; must land with it).
- [X] T004 [P] [US1] Create `tests/unit/mining/save-migration-v18.test.ts` with the 6 scenarios verbatim per contracts/save-migration-v18.md §4 (v17 fixture → v18 byte-equal + `research` seeded `{ points: 0, researchedNodeIds: [] }`, SC-002; v16 chain v16→v17→v18 survival with furnace/bars still seeded by their own steps, SC-006; corrupt `mine.research` — malformed `points`, non-string/duplicate/unknown node ids — seeds/clamps/drops/collapses with warns, rest of the save intact, no throw; v18 round-trip with a nonzero balance + huge-exponent Decimals lossless; `migrate` idempotence on an already-v18 envelope; fresh load seeds research), established vitest fixture pattern of the existing `tests/unit/mining/` suites. CI-only. Author alongside T007/T008; must land with them.

### Implementation for User Story 1

- [X] T005 [US1] Content schema + tuning + validator in `src/content/mining.ts` per data-model.md §1.1–§1.2 + §1.4: (a) add `ResearchEffect` + `ResearchNodeDef` with every field constraint exactly per data-model.md §1.1 (`ResearchNodeDef.id` lowercase kebab + unique, `ResearchNodeDef.cost` Decimal > 0, `ResearchNodeDef.prereqNodeIds` — every id resolves to a declared node, no self-prerequisite, graph acyclic, `ResearchEffect` refs resolve); (b) `MiningContent` gains `researchNodes: ResearchNodeDef[]` (authored entries land in US2/US3 — empty for now; ordered = UI display order) and `tuning.researchConversion { creditsCost: Decimal, pointsGain: Decimal }`, both > 0 (data-model.md §1.2); (c) authored bundle exactly `d(10_000)` → `d(25)` (data-model.md §1.3, research R2/R8 — one bundle per conversion click); (d) validator §5 invariants 1–7 in `validateMiningContent` (data-model.md §1.4): kebab+unique ids, cost > 0, prereq refs resolve + no self-prereq + acyclic DFS, effect refs resolve to `pickaxes`/`smeltRecipes` ids, `extractionBonus.multiplier` > 0, both conversion values > 0 — dev builds throw, prod logs (existing pattern); existing invariants UNCHANGED (invariant 8: appended content keeps them green — enforced when the US3 content lands, T023). Depends on T001.
- [X] T006 [P] [US1] State model in `src/engine/model.ts` + `src/engine/state.ts` per data-model.md §2: `ResearchState` interface — `ResearchState.points` Decimal (FR-001, Constitution III), `ResearchState.researchedNodeIds` string[], at most once each, identity set not a quantity (data-model.md §2.1); `MineState.research?: ResearchState` OPTIONAL (029 graceful-default precedent, research R1); `createInitialMiningState` seeds `{ points: ZERO, researchedNodeIds: [] }` (data-model.md §2.2). Parallel with T005 (different files). Depends on T001.
- [X] T007 [P] [US1] Save schema in `src/engine/save/schema.ts`: `CURRENT_SAVE_VERSION` 17 → 18; `serialize` writes `research` explicitly (Decimal → the existing decimal string form; never spread raw state into JSON — the 024 ownedMiners lesson; shape per data-model.md §2.3); deserialize gains `parseResearch` exactly per contracts/save-migration-v18.md §3 — NEVER throws, never wipes the save: missing/malformed slice → seed `{ points: ZERO, researchedNodeIds: [] }` + warn; non-finite/malformed `points` → ZERO + warn; non-string entries dropped + warn; ids NOT in `content.researchNodes` dropped + warn (029 unknown-`recipeId` precedent); duplicates collapse (FR-005). Parallel with T005/T006 (different files); must land with them. Depends on T001.
- [X] T008 [US1] Implement `migrateV17toV18` in `src/engine/save/migrate.ts` — binding algorithm exactly per contracts/save-migration-v18.md §2 (guard `env.version !== 17` → throw; `mine.research` not a plain object → seed `{ points: 0, researchedNodeIds: [] }`; everything else rides the spreads 1:1 — zero transformation, SC-002; return `{ version: 18, savedAt, state }`); register `MIGRATIONS[17]` — the walker chains every older save (v1–v16) through it automatically; no existing migration function is edited (research R9). Depends on T006, T007.
- [X] T009 [US1] Engine — create `src/engine/research.ts` (new, small) with `convertCreditsToResearch(state, content)` per contracts/research-engine.md §1: bundle = `content.tuning.researchConversion`; absent research slice → treat as the seeded empty slice (the reducer never writes through `undefined`); `state.mine.credits.lt(bundle.creditsCost)` → return `state` the SAME reference (US1 sc.2); else `credits.sub(creditsCost)` + `points.add(pointsGain)` (Decimal — Constitution III); PURE — no clock, no RNG, no I/O (Constitution IV); same-reference reject convention (research R11). `buyResearchNode` (§2), `researchYieldFactor` (§3.1), `researchUnlockState` (§3.2), `researchNodeViews` (§3.3) land in their story phases (same file, sequential). Depends on T005, T006.
- [X] T010 [US1] Store action `{ type: "convertCreditsToResearch" }` (no payload) in `src/state/store.ts` delegating to T009; `Action` union widened (data-model.md §4, contracts/research-engine.md §6.4). Clock-free — research has no time-based element; no tick/settle wiring (data-model.md §4). Depends on T009.
- [X] T011 ⚠ XII [US1] Create `src/ui/screens/ResearchScreen.tsx` — US1 surface per contracts/research-engine.md §6.2: balance header (current `research.points` + the conversion bundle rate); conversion row — button labeled from `tuning.researchConversion` (never hardcoded; "Convert — 10,000 cr → 25 RP" at the authored values), DISABLED when `credits.lt(creditsCost)` with the mirror predicate `credits.gte(creditsCost)` for enablement (`coversCost` precedent), dispatches `{ type: "convertCreditsToResearch" }`; visible reason, nothing silently consumed (US1 sc.2, FR-010). `formatInt` for quantities; existing `OreIcon`/`icons.tsx` conventions; no new icon library. The node-list section lands in US4 (T029 — same file, sequential). Requires T002 (⚠ XII gate). Depends on T010.
- [X] T012 ⚠ XII [US1] App.tsx per contracts/research-engine.md §6.1: local widen `type AppScreen = NavScreen | "furnace" | "research"` (029 precedent — the exported union and legacy Sidebar stay untouched); `NAV_ENTRIES` gains `{ screen: "research", label: "Research" }`; conditional render in `.screen-area`; research-points wallet chip beside the credits chip, formatted with the existing `formatInt` (FR-010 — balance visible next to credits). Requires T002 (⚠ XII gate). Depends on T011 (imports the screen).
- [X] T013 ⚠ XII [P] [US1] Research styles in `src/ui/styles.css` per the T002 gate output: balance header, conversion row, disabled-vs-enabled button states, wallet chip, node-row styles for US4. Requires T002. Parallel with T011/T012 (different file).

**Checkpoint**: MVP (conversion surface) — ≥ 10,000 credits convert → 25 RP, repeatable; the chip shows the balance beside credits; unaffordable → visibly disabled, nothing consumed; pre-030 saves load with research seeded empty, zero delta (SC-002/SC-006 via CI T003/T004 + quickstart manual scenarios 1, 5).

---

## Phase 4: User Story 2 — Buy a research node and its effect takes hold (Priority: P1)

**Goal**: The player buys an available node — research points are spent, the node becomes researched, its effect takes hold immediately (FR-004/FR-005/FR-006); every reject path consumes nothing (FR-004, US2 sc.2–4); extraction bonuses fold through the mining pipeline deterministically — 0 RNG draws, replay byte-identical (FR-007/SC-003, research R3/R4); auto-miners untouched (research R7).

**Independent Test**: Buy `efficient-mining` (25 RP, root node) → points drop by 25, the node is researched, mining yields ×1.25 (same state+seed identical outcomes); `deep-drilling` before its prereq → rejected, nothing consumed; unaffordable → rejected; re-buy → rejected. Buying is impossible without §1 income. (Quickstart manual scenario 2; CI via T014/T015.)

### Tests for User Story 2

> **NOTE: CI-only per owner policy — authored alongside the implementation, never run locally.**

- [X] T014 [P] [US2] Extend `tests/unit/mining/research.test.ts` with the §2 buy scenarios per contracts/research-engine.md §2: unknown `nodeId` → same reference; already researched → same reference (US2 sc.4, FR-005); any prerequisite unresearched → same reference, nothing consumed (US2 sc.2); unaffordable → same reference (US2 sc.3); success deducts exactly `cost` and appends the id; buying is impossible without §1 income. The two-prerequisite convergence case (`neutronium-forging`) lands with the US3 content (T022). CI-only. Same file as T003 (sequential); depends on T003.
- [X] T015 [US2] Extend `tests/unit/mining/research.test.ts` with the §3.1 + §4 scenarios per contracts/research-engine.md §3.1 + §4: `researchYieldFactor` — product of researched `extractionBonus` multipliers, `d(1)` when research is undefined or no researched bonus node; via `resolve`: no research / factor 1 → yields byte-identical to today's behavior + RNG counter unchanged; `efficient-mining` researched → every breaking swing's yielded channel exactly ×1.25 of the no-bonus result for the SAME state+seed, RNG counter identical (0 draws); both bonus nodes → ×1.875 stacked; replay same state + seed twice → byte-identical `ResolveResult` (SC-003/FR-007); depleted-guard path unchanged (zeros stay zero, RNG preserved). CI-only. Same file as T014 (sequential).

### Implementation for User Story 2

- [X] T016 [US2] Content — author the extraction nodes in `src/content/mining.ts` per data-model.md §1.3 (research R8): `efficient-mining` (root — no prereqs, 25 RP, `extractionBonus` ×1.25) and `deep-drilling` (prereq `efficient-mining`, 60 RP, `extractionBonus` ×1.5) as `ResearchNodeDef` entries with constraints per data-model.md §1.1; display order — US3 inserts its three nodes around them to reach the data-model.md §1.3 table order (EM, GS, DD, RS, NF). Depends on T005.
- [X] T017 [P] [US2] Engine — add to `src/engine/research.ts`: `buyResearchNode(state, content, nodeId)` per contracts/research-engine.md §2 — reject order, each → the SAME reference (research R11): unknown `nodeId`; already researched (FR-005 at most once); any prerequisite NOT researched (FR-004); `research.points.lt(node.cost)`; success: `points.sub(cost)` + `researchedNodeIds` appends `nodeId` (id order irrelevant — views sort by authored order); effects take hold IMMEDIATELY because every consumer reads the researched set live (FR-006). `researchYieldFactor(research, content)` per §3.1 — product of `multiplier` over researched `extractionBonus` nodes; `d(1)` when `research` is undefined or no researched bonus exists; inline scan over `content.researchNodes` (≤ dozens — no index; `ponytail:` comment naming the ceiling + upgrade path). Same file as T009 (sequential). Depends on T009, T016.
- [X] T018 [P] [US2] Resolver seam per contracts/research-engine.md §4 — the ONLY edits inside `src/engine/mining/` besides the new stage file (Principle XI): (1) `resolver.ts` — `MiningAction` gains `researchYieldFactor?: Decimal` (028 `toolDurability` precedent: the store enriches the action; `undefined` = no bonus); (2) `extractable.ts` — `Extractable` gains `researchYieldFactor: Decimal`, `buildExtractable` sets it (default `d(1)`) — one-line widen in `resolve`'s context build (v6 precedent; the fold loop and `actionStages` fold semantics byte-identical); (3) `actionStages.swing` becomes `[ensureRegen, hitExtract, researchBonus]` (registry append — the sanctioned seam); (4) NEW `src/engine/mining/stages/researchBonus.ts` — `factor.eq(1)` → return `ctx` unchanged (no object churn for the common no-research case); else multiply EVERY channel of `ctx.yields` by the factor (zeros stay zero; `KeyedYield` shape preserved); **0 RNG draws** — `rng` passes through untouched, the draw-accounting guarantee holds. Accepted quirk (research R3): the bonus multiplies AFTER `hitExtract` clamps to `site.remaining` — bonus ore is not consumed from the vein (site decrements by the base roll only); deterministic. Auto-miners NOT touched (research R7 — `autoMiner.ts` never calls `resolve`). Parallel with T016/T017 (different files). Depends on T001.
- [X] T019 [US2] Store — `src/state/store.ts`: action `{ type: "buyResearchNode"; nodeId: string }` delegating to T017 (data-model.md §4); `reduceSwing` enriches the `MiningAction` with `researchYieldFactor: researchYieldFactor(state.mine.research, content)` — ONE line (028 precedent; contracts/research-engine.md §6.4). Depends on T010 (same file, sequential), T017, T018.

**Checkpoint**: US1 + US2 both hold (the viable MVP) — convert + buy live; ×1.25 / ×1.5 / ×1.875 stacked deterministic (0 RNG draws, byte-identical replay — SC-003 via CI T014/T015 + quickstart manual scenario 2); every reject same-reference consuming nothing.

---

## Phase 5: User Story 3 — Research unlocks new tools and recipes (Priority: P2)

**Goal**: Researched nodes additively unlock a new tool tier and two smelting recipes (FR-006); unlocked content appears in the existing screens as if it had always been there, gated content hidden until researched (research R5/R6); every existing tier/recipe/flow is unchanged (FR-009).

**Independent Test**: Research `gold-smelting` → "Smelt Gold" appears in the furnace list and queues under the existing rules; research `neutronium-forging` → the Neutronium Pickaxe appears craftable with Quantum equipped (prereq tier + gold/redstone materials). Existing tiers and recipes unchanged; gated rows hidden before research. (Quickstart manual scenario 3.)

### Tests for User Story 3

> **NOTE: CI-only per owner policy — authored alongside the implementation, never run locally.**

- [X] T020 [P] [US3] Extend `tests/unit/mining/economy.tool-craft.test.ts` per contracts/research-engine.md §5: locked-tier craft reject is same-reference and consumes nothing; after researching the unlocking node, craft succeeds with unchanged economics (US3 sc.1); all 7 existing tiers behave exactly as before (FR-009 regression). CI-only. Authorable in parallel with T025; must land with it.
- [X] T021 [P] [US3] Extend `tests/unit/mining/furnace.test.ts` per contracts/research-engine.md §5: locked-recipe queue reject is same-reference and consumes nothing; a researched recipe queues under the EXISTING rules unchanged (US3 sc.2); `settleFurnace`/sell/upgrade paths untouched; all 7 existing recipes behave exactly as before (FR-009 regression). CI-only. Authorable in parallel with T026; must land with it.
- [X] T022 [US3] Extend `tests/unit/mining/research.test.ts`: the two-prerequisite purchase on `neutronium-forging` requires BOTH `deep-drilling` AND `gold-smelting` (FR-004); `researchUnlockState` (§3.2) unit cases — `"ungated"` (no node declares the unlock), `"unlocked"` (a researched node does), `"locked"` (an unresearched node does). CI-only. Same file as T015 (sequential); depends on T023 (nodes authored); authorable alongside T024–T026; must land with them.

### Implementation for User Story 3

- [X] T023 [US3] Content — append the unlock payload in `src/content/mining.ts` per data-model.md §1.3: (a) the `neutronium` pickaxe tier — stats exactly per the data-model.md §1.3 block (tier 8; `maxHardnessTier`/`maxDensityTier` 8/8 covering every authored ore; `yieldMin` 96 / `yieldMax` 120 ≤ max backpack 3,100 — FR-011 invariant; `hitsPerSwing` 8; recipe gold 100 + redstone 100; `repairCost` gold 40 + redstone 40; `durabilityMax` 2,000; `wearPerSwing` 1; `prereqTierId: "quantum"` — the linear-chain invariant stays green, the chain grows by one link); (b) `gold-bars` sellPrice `d(1,700)`, `redstone-bars` `d(850)` (data-model.md §1.3); (c) `smelt-gold` gold 10 → 1 `gold-bars` and `smelt-redstone` redstone 10 → 1 `redstone-bars`, both 150,000 ms (ruby-duration precedent); SC-003 margins per the data-model.md §1.3 table (1,700 > 10 × 160 ✓; 850 > 10 × 80 ✓ — validator-enforced, invariant 8 re-checks green); (d) insert the three unlock nodes at their display positions — `gold-smelting` (prereq `efficient-mining`, 50 RP, `unlockRecipe smelt-gold`) after `efficient-mining`; `redstone-smelting` (prereq `gold-smelting`, 80 RP, `unlockRecipe smelt-redstone`) after it; `neutronium-forging` (prereqs `deep-drilling` + `gold-smelting`, 150 RP, `unlockToolTier neutronium`) last — final authored order exactly per the data-model.md §1.3 table (EM, GS, DD, RS, NF); `ResearchNodeDef` constraints per data-model.md §1.1; effect refs resolve (validator §5 invariant 5). Depends on T016.
- [X] T024 [US3] Engine — add `researchUnlockState(content, researchedIds, kind, id)` to `src/engine/research.ts` per contracts/research-engine.md §3.2: `"ungated"` — NO node declares an effect unlocking (`kind`, `id`) → ordinary existing content, always allowed/always visible (FR-009); `"unlocked"` — a RESEARCHED node declares the unlock; `"locked"` — an unresearched node declares it. Single source of truth = the node's effect, not a field on the target (research R5). Same file as T017 (sequential). Depends on T017.
- [X] T025 [P] [US3] `craftPickaxe` gate in `src/engine/economy.ts` per contracts/research-engine.md §5.1: after the existing rejects (unknown tier / starter recipe / already owned / prereq tier / materials), `researchUnlockState(content, researchedIds, "tool", tierId) === "locked"` → return `state` the SAME reference; the success path is byte-identical to today (materials down, `ownedPickaxeIds` append, no auto-equip); the appended neutronium tier follows every existing craft rule once unlocked (US3 sc.1). Parallel with T026 (different file). Depends on T024.
- [X] T026 [P] [US3] `queueBatch` gate in `src/engine/furnace.ts` per contracts/research-engine.md §5.2: same shape — after the existing rejects (unknown recipe / full queue / ore stock), the `"locked"` recipe gate → same-reference reject; a researched recipe queues under the EXISTING rules unchanged (US3 sc.2); `settleFurnace`, sell, and upgrade paths untouched. Parallel with T025 (different file). Depends on T024.
- [X] T027 ⚠ XII [US3] Gated-row hiding per contracts/research-engine.md §6.3 (research R5/R6): `src/ui/components/ToolPanel.tsx` — a tier whose `researchUnlockState` is `"locked"` is hidden from the craftable set until unlocked; `src/ui/screens/EquipmentScreen.tsx` — the same check added to the `nextPick` predicate; `src/ui/screens/FurnaceScreen.tsx` — `"locked"` recipe rows filtered from the recipe list; `"ungated"`/`"unlocked"` rows render exactly as today. Requires T002 (⚠ XII gate). Depends on T024.

**Checkpoint**: All unlocks live — Smelt Gold / Redstone Smelting appear after research and queue under existing rules; Neutronium Pickaxe craftable after `neutronium-forging`; gated rows hidden until researched; existing tiers/recipes/flows unchanged (FR-009; quickstart manual scenario 3).

---

## Phase 6: User Story 4 — Navigate the research tree (Priority: P2)

**Goal**: The player sees the whole tree at a glance — per node: name, cost, effect description, and state (researched / available / locked with the missing prerequisites named); progression reads as a tree — branches depend on earlier nodes (FR-010, SC-005, US4 sc.1–3).

**Independent Test**: With a mixed set of researched/unresearched nodes, each node shows the correct state and names the unmet prerequisites, without extra clicks (SC-005). (Quickstart manual scenario 4.)

### Tests for User Story 4

> **NOTE: CI-only per owner policy. The UI suites for this story land in Polish (T032) per the 029 precedent — one pass over the screen tests after all UI tasks are done.**

### Implementation for User Story 4

- [X] T028 [P] [US4] Engine — add `researchNodeViews(state, content): NodeView[]` to `src/engine/research.ts` per contracts/research-engine.md §3.3 + data-model.md §2.2: `NodeView = { node: ResearchNodeDef; status: "researched" | "available" | "locked"; missingPrereqIds: string[] }` in AUTHORED order (display order); `status`: `researched` if the id is in the researched set; else `locked` if any prereq is unresearched (`missingPrereqIds` = those prereq ids); else `available`; affordability is NOT part of the view — the screen mirrors it for button enablement (`coversCost` precedent; research R12: engine computes, screen renders). Same file as T024 (sequential). Depends on T024.
- [X] T029 ⚠ XII [US4] Node list in `src/ui/screens/ResearchScreen.tsx` per contracts/research-engine.md §6.2, rendered from `researchNodeViews` (authored order): per node — displayName, cost, effect description, status badge — `researched` (NO buy action, US4 sc.3), `available` (Buy enabled iff also affordable), `locked` (names the missing prerequisites by displayName, US4 sc.2); Buy dispatches `{ type: "buyResearchNode", nodeId }`; SC-005 — status + missing prereqs visible without extra clicks; the branch-and-converge tree treatment per the T002 gate output (layout is the gate's decision; the contract fixes behavior only). Requires T002 (⚠ XII gate). Depends on T011 (same file, sequential), T019 (buy action), T028.

**Checkpoint**: All four stories functional — the tree reads at a glance; a researched node offers no buy action; locked nodes name what is missing (SC-005 via CI T032 + quickstart manual scenario 4).

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Ledger, UI test suites, debt sweep, scope audit, ship flow.

- [X] T030 [P] Update the Feature Ledger `.specify/memory/roadmap.md`: row M-013 → ✅ Implemented (quality gate #4; Principle VIII retired — no claude-mem, Constitution v3.0.0).
- [X] T031 [P] Create or extend `tests/unit/content/mining-content.test.ts` with the data-model.md §1.4 validator invariants per the quickstart table: fixture-based rejections — prereq ref to a missing id, prerequisite cycle (DFS fails loudly), self-prereq, cost ≤ 0, `extractionBonus.multiplier` ≤ 0, conversion values ≤ 0, duplicate/non-kebab ids; the full authored 5-node set passes clean; invariant 8 re-checks (linear chain with the appended tier, top-tier yieldMax ≤ backpack, SC-003 margins) green. CI-only. Depends on T005, T023.
- [X] T032 [P] Create `tests/unit/ui/ResearchScreen.test.tsx` per contracts/research-engine.md §6 (tests) + the quickstart table: smoke nav — the pill renders the screen; node badges per status (researched/available/locked); locked node names the missing prerequisites (US4 sc.2); conversion button enablement mirrors affordability (US1 sc.2, FR-010); Buy dispatches `buyResearchNode`; the wallet chip shows the balance (FR-010). CI-only. Depends on T011, T029.
- [X] T033 [P] Create `tests/unit/ui/research-gating.test.tsx` per the quickstart table: the gated tier/recipe are hidden before research and present after (research R5/R6, US3 sc.1–2); existing tiers/recipes render unchanged (US3 sc.3, FR-009). CI-only. Depends on T027.
- [X] T034 Run `/ponytail-debt` over all files changed by this feature; resolve and remove every introduced `ponytail:` comment or promote it to a tracked TODO (quality gate #6, Principle X).
- [X] T035 Verify the scope gates: `git diff --stat` shows changes ONLY in the plan's file set (`src/content/mining.ts`, `src/engine/{model,state,research}.ts`, `src/engine/mining/{resolver,extractable}.ts`, `src/engine/mining/stages/researchBonus.ts`, `src/engine/{economy,furnace}.ts`, `src/engine/save/{schema,migrate}.ts`, `src/state/store.ts`, `src/ui/App.tsx`, `src/ui/screens/ResearchScreen.tsx`, `src/ui/components/ToolPanel.tsx`, `src/ui/screens/{EquipmentScreen,FurnaceScreen}.tsx`, `src/ui/styles.css`, the test files above, the ledger) — no new dependencies (plan: ponytail rung 4), no resolver fork, no auto-miner/market changes (research R7); `npm run typecheck` and `npm run lint` green locally (quality gate #2, local half — tests are CI-only). Depends on T030–T034.
- [X] T036 Commit on `030-research-tree` (message style `tasks(030)`/`feat(030)`; the mandatory after-implement hook `speckit.git.commit-push` commits/pushes), then watch CI: GitHub Actions must run `npm test` green for this feature's suites. **The inherited OreIcon snapshot failure stays red by owner waiver — do NOT fix it here (queued separately, out of scope for 030); the criterion is: no NEW failures beyond the waived one.** **The implement step creates the PR (pre-approved in this Linear flow; merge ONLY on explicit owner request)**, owns it until ready to merge (watch checks + reviews, fix what fails or is asked), comments the PR link on Linear HOT-12 (PR created = in review per the owner Linear rule), and hands off to the coordinator chat so the next roadmap row can start. Never two tasks at once. Depends on T035.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend-design gate) — after T001; **blocks every ⚠ XII task** (T011–T013, T027, T029).
- **US1 (Phase 3)**: after T001 — T003 ∥ T004 authored; T005 → T008; T006 ∥ T005 ∥ T007; T009 after T005 + T006; T010 after T009; T011 after T010 + T002; T012 after T011 + T002; T013 ∥ after T002.
- **US2 (Phase 4)**: after US1 engine (T009) + content (T005) — T014 authored in parallel with T017; T016 → T017; T018 ∥ T016/T017; T015 after T014; T019 after T010 + T017 + T018.
- **US3 (Phase 5)**: after T016 — T023 → T024 → {T025 ∥ T026} → T027; T020 ∥ T021 ∥ T022 authored alongside the implementation (T022 needs T023's nodes).
- **US4 (Phase 6)**: after T024 (same-file sequential) + T019 — T028 → T029.
- **Polish (Phase 7)**: after all stories — T030 ∥ T031 ∥ T032 ∥ T033; T034; T035; T036 last.

### User Story Dependencies

- **US1**: foundation — the research state model (T006), save schema + migration (T007/T008), and `research.ts` (T009) are consumed by US2/US3/US4; the v18 migration ships here with the state work (per the handoff: migration alongside state work).
- **US2**: needs US1's content schema (T005) + `research.ts` (T009); its extraction nodes (T016) are consumed by US3's display-order insertion (T023); independently testable once buy + the seam land (Constitution VI — the feature is playable with US1+US2 alone).
- **US3**: needs US2's nodes (T016) and the same-file `research.ts` after T017; additive — US1/US2 hold without it (FR-009; research never gates existing content).
- **US4**: needs US2's buy action (T019) + the full authored node set (T016, T023) + the same-file `research.ts` after T024; the screen shell comes from US1 (T011).

### Within Each User Story

- TDD-style: implementation first where the API must exist to type the test, tests authored in the same increment — CI-only means fail-first is not locally observable; every story's tests land before the story is reported complete.
- Content/state before engine reducers before the resolver seam before store wiring before UI.

### Parallel Opportunities

- T003 ∥ T004 ∥ T006 ∥ T007 (different test/source files); T014 ∥ T017 ∥ T018; T020 ∥ T021 ∥ T022; T025 ∥ T026; T013 ∥ T011/T012; T030 ∥ T031 ∥ T032 ∥ T033.
- A single worker implements strictly in dependency order; the [P] pairs only matter if the work is split.

---

## Implementation Strategy

### MVP First (US1 + US2, Phases 1–4)

1. T001 setup; T002 `/frontend-design` gate (unblocks ⚠ XII only — engine/content work may proceed).
2. T005/T006/T007 content schema + state + save schema → T008 migration; T009 convert reducer; T010 store → T011–T013 UI (conversion row, nav, chip).
3. T016 extraction nodes → T017 buy + factor → T018 resolver seam + stage → T019 store wiring.
4. **STOP and VALIDATE**: SC-001/SC-002/SC-003 — quickstart manual scenarios 1, 2, 5 + CI via T003/T004/T014/T015.

### Incremental Delivery

5. US3: T023 content → T024 helper → T025/T026 gates → T027 UI hiding → quickstart manual scenario 3.
6. US4: T028 views → T029 node list → quickstart manual scenario 4.
7. Polish: T030–T036 — ledger, validator + UI test suites, debt sweep, scope audit, commit + CI, PR.

---

## Notes

- **Owner decisions are baked in** (spec.md, item 29 / HOT-12): dedicated research-points currency; earned by conversion at an authored fixed rate (spending competes with upgrades); additive unlocks only — existing crafting (M-004.1) and smelting (M-012) flows stay exactly as they are; NO hazard mitigations (deferred to M-015, FR-011). Do NOT re-litigate.
- **Constraints**: stacked branch (`030-research-tree` from `029-smelting` head `26e8762`; PR #39 open/in review — untouched, as are 027/028/029 branches and PRs #38/#39; NO rebase onto main); npm, never pnpm; tests CI-only (local gates typecheck + lint); ponytail skill full for ALL code tasks (Principle X) with `/ponytail-debt` after implementation (T034); `/frontend-design` before any ⚠ XII task (Principle XII); no new dependencies (plan: ponytail rung 4); implementation routes to a Sonnet-tier worker in its workspace (Principle IX) — one worker owns the whole diff and its PR.
- **OreIcon snapshot test**: stays red by owner waiver — queued separately, out of scope for 030; do NOT fix it in this feature's diff (T036).
- **Numbers are first-pass tuning** (data-model.md §1.3 / §5): the implement step may retune costs/multipliers/stats without engine changes (FR-003/SC-004) — the validator bounds (data-model.md §1.4) are the hard rules; the invariants are pinned, not the numbers.
- **No retired requirements**: claude-mem RETIRED (Constitution v3.0.0) — no memory-capture task; the Feature Ledger (T030) replaces it.
- **Linear flow**: HOT-12 is the research-tree issue; a created PR = in review (Linear has no review status) — comment the PR link on HOT-12 (T036); merge ONLY on explicit owner request.
- **UI validation policy**: programmatic checks FIRST (owner rule); screenshots only as a last resort via a fresh-context subagent — at most two (before/after), text verdict only; more → ask the owner.
- Check off each task in this file as it completes; docs commit style `docs(030)`.