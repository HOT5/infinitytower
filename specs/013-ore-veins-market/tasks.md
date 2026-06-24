---
description: "Task list for feature 013-ore-veins-market — Multi-Ore Veins & Periodic Market (Tier 1)"
---

# Tasks: Multi-Ore Veins & Periodic Market (Tier 1)

**Input**: Design documents from `/specs/013-ore-veins-market/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/{mining-resolver,market,economy,mining-content,save-migration}.md, quickstart.md

**Tests**: Tests are REQUIRED for this feature. The spec, contracts, and quickstart all bind specific unit + smoke + bench tests as the validation surface for SC-001…SC-013 and US1.1–US3.5.

**Organization**: Tasks are grouped by user story (US1 → US2 → US3, P1 → P2 → P3). Each story is independently shippable per plan.md § User Story Slice Plan. Foundational work is broken out into Phase 2 so all three slices can begin once it lands.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]`, `[US2]`, or `[US3]` (mapped to spec.md user stories; absent for Setup/Foundational/Polish)
- Exact file paths in every task

## Path Conventions

Single project — TS + React + Vite. Sources under `src/`, tests under `tests/`, content under `src/content/`. All paths below are repo-root-relative.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm pre-conditions for the slice; no new dependencies (Principle X rung 4).

- [X] T001 Confirm `git status` is clean on branch `013-ore-veins-market` and `npm install` is a no-op (Principle X — zero new dependencies for this slice per plan.md Technical Context)
- [X] T002 Run `npm run typecheck && npm run lint && npm run test` against the current v5 main as a baseline; record the pass count so regressions are detectable mid-slice

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Type definitions, content authoring, save migration. **These edits land before any user-story-specific behavior** so the three slices can implement against the v6 shape without re-editing.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete. The v6 state shape, content schema, and migration walker MUST be in place for any subsequent slice to compile.

- [X] T003 Add v6 type definitions in `src/engine/model.ts`: new `OreType`, `MarketTuning`, `MarketState` interfaces; generalize `KeyedYield` to `Record<string, Decimal>` (remove hardcoded `{ ore }`); update `SiteState.remaining` to `Record<string, Decimal>` and add `SiteState.regenCount: number`; update `MineState.inventory` to `Record<string, Decimal>`; add `MiningState.market: MarketState`; update `NodeTypeDef` to include `regenMix: Record<string, { startMin: Decimal; startMax: Decimal }>`; remove `SiteDef.startingRemaining`; remove `MiningTuning.sellPrice`; extend `MiningContent` shape with `oreTypes: OreType[]` and `marketTuning: MarketTuning` (per data-model.md §1–§2 + contracts/mining-content.md §1–§7)
- [X] T004 Update `src/engine/mining/extractable.ts`: `Extractable.yields` and `ExtractionContext.yields` typed over `Record<string, Decimal>` keyed by `oreTypeId` (per data-model.md §3 + contracts/mining-resolver.md §2)
- [X] T005 Author v6 content in `src/content/mining.ts`: add `oreTypes` (3 entries — `copper`/`tin`/`iron-ore` with **P1 collapsed-range prices** `{1,1}`, `{2,2}`, `{5,5}` per contracts/mining-content.md §3); add `regenMix` to the `ore-vein` `NodeTypeDef` (`copper:{40,80}`, `tin:{20,60}`, `iron-ore:{10,40}` per contracts/mining-content.md §5); add top-level `marketTuning: { tickIntervalMs: 1_800_000, seedSalt: "v6-market" }`; remove `tuning.sellPrice` and `SiteDef.startingRemaining` references
- [X] T006 Extend `validateMiningContent` in `src/content/mining.ts` with v6 invariants 9–14 (oreTypes count ≥ 1; oreType id uniqueness; `sellPriceMin > 0` and `sellPriceMin ≤ sellPriceMax`; every `regenMix` key references a real `OreType.id`; `regenMix` `startMin > 0` and `startMin ≤ startMax`; `marketTuning.tickIntervalMs > 0` AND non-empty `seedSalt`) — dev throws, prod logs (per contracts/mining-content.md §8)
- [X] T007 Bump `CURRENT_SAVE_VERSION` from 5 to 6 in `src/engine/save/schema.ts`; update `SerializedV6State` shape (per-channel `inventory` keyed map, per-channel `sites[*].remaining` keyed map, new `sites[*].regenCount`, new top-level `market` field); update serializer/deserializer to round-trip Decimals as strings via the existing `parseDecimal` helper; enforce channel-key completeness on deserialize (per contracts/save-migration.md §3 + data-model.md §6)
- [X] T008 Implement `seedMarketAtMigration(rngSeed, savedAt, content)` helper in `src/engine/save/migrate.ts` using the binding seed-string format `${seed}|market|${finalTickCount}|${oreId}|${seedSalt}` with `finalTickCount = 1` so the synthetic-tick prices match `settleMarket` byte-for-byte (per contracts/save-migration.md §6)
- [X] T009 Implement `migrateV5toV6(env)` (preserving lift) in `src/engine/save/migrate.ts`: lift `inventory.ore → inventory[firstOreId]`; lift `site.remaining → site.remaining[firstOreId]`; zero-init every other channel for both maps; init `site.regenCount = 0` per site; seed `market` via `seedMarketAtMigration(v5.rng.seed, env.savedAt, miningContent)`; preserve `rng`, `credits`, `equippedPickaxeId`, `activeMineId`, `lastTick`; register as `MIGRATIONS[5]` so the chain walker now goes v1/v2/v3/v4 → `discardAndSeed` → v5 → `migrateV5toV6` → v6 (per contracts/save-migration.md §4–§5 + data-model.md §7)
- [X] T010 [P] Write `tests/unit/mining/migrate.v5tov6.test.ts` covering: v5→v6 preserves rng/credits/equippedPickaxeId/activeMineId/lastTick; v5→v6 lifts `inventory.ore` to first ore slot; v5→v6 lifts site `remaining` and inits `regenCount = 0`; v5→v6 seeds market deterministically (assert `lastTickMs === savedAt + tickIntervalMs`, `tickCount === 1`); v5→v6 seeded prices in `[sellPriceMin, sellPriceMax]`; v4/v3/v2/v1 → v6 chain; unknown future version → fresh; corrupt JSON → fresh; malformed Decimal → fresh; v6 round-trip byte-identical; `migrateV5toV6` purity; `seedMarketAtMigration` matches `settleMarket` (per contracts/save-migration.md §9)

**Checkpoint**: Foundation ready — v6 types compile, content validates, v5 saves migrate, fresh v6 state is constructable. User story implementation can now begin.

---

## Phase 3: User Story 1 - Multi-channel veins + per-channel inventory + static per-channel prices (Priority: P1) 🎯 MVP

**Goal**: Every vein holds ≥ 2 ore channels; one swing picks a channel weighted by remaining; the equipped pickaxe rolls against the picked channel; Sell All converts every channel at its current per-channel price.

**Independent Test**: Boot a fresh v6 game. Vein panel shows ≥ 2 channel rows with authored starting remainders. 30 swings each yield on exactly one positive-remaining channel; replay with the same seed is byte-identical (per spec.md US1 Independent Test).

### Engine + content for User Story 1

- [X] T011 [US1] Channel-aware `extract` stage in `src/engine/mining/stages/extract.ts`: implement `pickChannel(remaining, rng)` via partial-sum scan (one PRNG draw, fallback to last positive channel on FP edge); roll yield in `[pickaxe.yieldMin, pickaxe.yieldMax]` on the picked channel only; clamp to `min(roll, remaining[picked])`; accumulate on `yields[picked]`; defensive `Σremaining = 0` short-circuit returns ctx unchanged with RNG preserved (per contracts/mining-resolver.md §3.2 + research.md §R1)
- [X] T012 [US1] Update `src/engine/mining/resolver.ts`: initial `ctx.yields = Object.fromEntries(content.oreTypes.map((o) => [o.id, ZERO]))` (keyed map of all authored oreTypes, not hardcoded `{ ore }`); keep `actionStages.swing = [extract]` (US2 adds `ensureRegen`); resolver fold function itself unedited (per contracts/mining-resolver.md §2)
- [X] T013 [US1] Create `src/engine/market.ts` with the **full** `settleMarket(state, content, nowMs): MiningState` implementation: `Math.floor(elapsedMs / tickIntervalMs)` ticks; clock-regression (`nowMs < lastTickMs`) returns same-reference state; per-channel reseed via `createRng(\`${seed}|market|${finalTickCount}|${oreId}|${seedSalt}\`)` and `rollDecimal`; update `market.prices` keyed by oreType, `market.tickCount += ticks`, `market.lastTickMs += ticks × tickIntervalMs` (NOT `nowMs` — tick-grid preservation); `state.rng.counter` NOT advanced (per contracts/market.md §1)
- [X] T014 [US1] Update `createInitialMiningState` in `src/engine/state.ts`: seed per-channel `remaining` from `regenMix` first-tick draws (or midpoints) per channel; zero-init per-channel `inventory` for every authored `oreType`; init `market` with `tickCount = 0`, `lastTickMs = nowMs`, and prices seeded from `OreType.sellPriceMin` (P1 static-price snapshot per plan.md Slice 1 step 6)
- [X] T015 [US1] Multi-channel `sellAll` in `src/engine/economy.ts`: compute `totalGain = Σ inventory[c] × market.prices[c]` over `content.oreTypes`; return same-reference state if `totalGain.lte(0)` (empty inventory no-op); else clear EVERY authored channel to `d(0)` and credit `totalGain`; `buyUpgrade` unchanged (per contracts/economy.md §1–§2)
- [X] T016 [US1] Wire `loadGame` in `src/engine/save/storage.ts` to call `settleMarket(state, content, Date.now())` after `deserialize` and before returning to UI (P1 is a no-op under collapsed-range prices; P3 activates automatically when content widens) (per contracts/market.md §4.1)
- [X] T017 [US1] Wire the `sellAll` reducer in `src/state/store.ts` to call `settleMarket(state, content, Date.now())` FIRST then `economy.sellAll(settled, content)` so the sell uses post-settlement prices (per contracts/market.md §4.2 + contracts/economy.md §1 Settle-then-sell)

### Tests for User Story 1

- [X] T018 [P] [US1] Update `tests/unit/mining/extract.stage.test.ts`: channel-pick weighting empirical band (`remaining = {copper: 80, tin: 20}` over 10,000 swings → copper pick freq in `[0.78, 0.82]`); per-channel clamp (`remaining[copper] = d(1)` + rusty pickaxe → `yields[copper] ≤ d(1)`, `remaining[copper] = d(0)`, never negative); zero-remaining channels never picked; exactly one positive entry in `yields` per swing; `extract` is pure (input ctx not mutated) (per contracts/mining-resolver.md §5 + quickstart.md Phase A Slice 1)
- [X] T019 [P] [US1] Update `tests/unit/mining/resolver.test.ts`: fold goes through `[extract]` only in US1 scope; per-swing `(pickedChannel, amount)` byte-identical across two seeded runs (SC-003); RNG counter advances by exactly `+2` per swing on a non-depleted site; 50–100 swings to deplete the starter mix on a fixed seed (SC-004); initial `ctx.yields` map contains a `ZERO` entry for every authored oreType
- [X] T020 [P] [US1] Update `tests/unit/mining/economy.test.ts`: promote single-channel cases to first-channel (`copper`); empty multi-inventory returns same-reference state; cost-curve invariant (`upgradeCost` ratios in `[2.0, 3.0]`) retained; grep gate for `Math.random()`/`Date.now()` retained; `sellAll(s,c) !== s` on positive gain, `=== s` on zero gain (per contracts/economy.md §4.3–§4.4)
- [X] T021 [P] [US1] New `tests/unit/mining/economy.multi-channel.test.ts`: multi-channel sum (`inventory = {copper:10, tin:5, iron-ore:2}`, prices `{1,2,5}` → `totalGain = 30`); sparse inventory (some channels zero) clears ALL channels; tested at `N ∈ {d(0), d(1), d(10), d(1e9), d("1e30")}` for no drift; same inventory + different prices → different gain (dynamic-price honor — works in P1 too via the data path); `state.market` reference-preserved by `sellAll` (per contracts/economy.md §4.1–§4.2)

### UI for User Story 1

> **GATE — Principle XII**: T022 below is the single `/frontend-design` invocation that covers the entire new UI surface for this spec. **No UI component or CSS edit (T023–T029) may land before T022 completes.** Any code authored without the gate active MUST be reverted (per plan.md User Story Slice Plan + spec.md FR-026).

- [X] T022 [US1] **GATE: Invoke `/frontend-design` ONCE** — produce `specs/013-ore-veins-market/design-notes.md` covering: multi-channel `VeinPanel` layout (per-channel row + composition bar + `regenCount` badge placeholder); multi-channel `Inventory` layout (per-channel rows); new `MarketPanel` layout (price rows + countdown + Sell All button); channel-aware swing receipt format (`"+3 COPPER"`); reuse the whiteboard theme tokens from spec 002 unchanged. **NO UI code below this line may be authored before this file exists.**
- [X] T023 [US1] Multi-channel `VeinPanel` in `src/ui/components/VeinPanel.tsx`: render one row per authored `oreType` with display name + current `remaining` (via `format` helper) + per-channel composition bar; render a `regenCount` badge placeholder (active in US2); **remove** the MVP "Vein depleted" indicator (FR-022) (per spec.md FR-022)
- [X] T024 [US1] Multi-channel `Inventory` in `src/ui/components/Inventory.tsx`: render one row per authored `oreType` with display name + balance; remove the Sell All button from this component (it moves to `MarketPanel`) (per spec.md FR-023)
- [X] T025 [US1] Channel-aware swing receipt in `src/ui/components/SwingButton.tsx`: format "+N CHANNEL" using the picked channel's `displayName` (scan `yields` for the single positive entry); reuse the existing +N float-pop animation (per spec.md FR-025)
- [X] T026 [US1] New `MarketPanel` in `src/ui/components/MarketPanel.tsx`: render one row per authored `oreType` with display name + current `market.prices[oreId]` (via `format`); single Sell All button below the rows (disabled when every inventory channel is `d(0)`); static "30:00" countdown placeholder (live rAF lands in US3); colocate a `formatCountdown(ms): string` helper (~3 lines, Principle X rung 5 — no new dependency) (per spec.md FR-024 + FR-027)
- [X] T027 [US1] Compose `MarketPanel` into `src/ui/screens/MineScreen.tsx` alongside the existing `VeinPanel` / `Inventory` / `SwingButton` / `ToolPanel`; layout per `design-notes.md` from T022
- [X] T028 [US1] Update `src/ui/App.tsx` header per design-notes: per-channel ore mini-tally line + Σcredits (exact shape decided by T022)
- [X] T029 [US1] Append `/* ===== Ore Veins & Market (013) ===== */` block to `src/ui/styles.css` with new `.market-*`, `.vein-channel-*`, `.inventory-channel-*` selectors; **extend, never delete** existing whiteboard tokens (per spec.md FR-029)
- [X] T030 [US1] Update `tests/smoke/app.test.tsx`: multi-channel inventory render (≥ 2 channel rows); `MarketPanel` render + Sell All button present; channel-aware swing receipt (`"+N CHANNEL"` regex); combat-regex gate retained and passing (zero matches for `HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone`); first-paint timing within Vitest default timeout (SC-001) (per quickstart.md Phase B + spec.md FR-028)

**Checkpoint**: User Story 1 is fully functional and testable independently. SC-001, SC-002, SC-003, SC-004, SC-006, SC-012 pass. US1.1–US1.5 + edge cases (over-roll clamp per channel, multi-zero Sell All no-op, single-positive-channel pick) green. **This is a shippable MVP slice** — richer than the v5 mining loop, multi-channel veins, multi-channel inventory, multi-channel sellAll, no regen yet, no dynamic prices yet.

---

## Phase 4: User Story 2 - Depleted veins auto-regenerate with a different mix (Priority: P2)

**Goal**: When `Σremaining = 0`, the next swing automatically regenerates the vein with a fresh per-channel mix and extracts on the new mix in the same atomic action; `regenCount` is persisted and shown.

**Independent Test**: Force-deplete the starter vein; one more swing → every channel `remaining > 0` ≤ authored `startMax`, `regenCount = 1`, swing yielded on the new mix; replay deterministic across seeds (per spec.md US2 Independent Test).

### Engine for User Story 2

- [X] T031 [US2] Create `src/engine/mining/stages/ensure-regen.ts` exporting `ensureRegen: EffectStage`: compute `total = Σ remaining` via Decimal `reduce`; if `total.gt(0)` return ctx unchanged (RNG NOT advanced — short-circuit); otherwise iterate `Object.entries(nodeType.regenMix)` in authored order, one `rollDecimal(rng, bounds.startMin, bounds.startMax)` draw per channel, threading `rng` through each draw; replace `site.remaining` with the resulting keyed map; increment `site.regenCount` by 1; return updated ctx (per contracts/mining-resolver.md §3.1 + research.md §R2)
- [X] T032 [US2] Edit `src/engine/mining/resolver.ts` one line: `actionStages.swing = [ensureRegen, extract]` (registry edit only — resolver fold function unchanged; this is the Principle XI seam working as designed) (per contracts/mining-resolver.md §2)

### Tests for User Story 2

- [X] T033 [P] [US2] New `tests/unit/mining/stages.ensure-regen.test.ts`: short-circuit path (`Σremaining > 0` → ctx returned unchanged including RNG reference, `===` check); regen path (`Σremaining = 0` → every authored regenMix channel ends in `[startMin, startMax]`); `regenCount` bumped by exactly 1 on regen; deterministic across runs; iteration order matches authored `regenMix` order (reseed-comparison check); 5 successive regens — every channel always in bounds AND no two consecutive regen mixes byte-identical (SC-005) (per contracts/mining-resolver.md §5 + quickstart.md Phase A Slice 2)
- [X] T034 [P] [US2] Update `tests/unit/mining/resolver.test.ts`: depleted vein + one more swing → `regenCount` incremented AND `yields[c] > 0` for some picked channel (US2.1 atomicity); RNG counter accounting `+(C + 2) = +5` per regen swing (3 regen draws + 1 channel-pick + 1 yield roll) and `+2` per normal swing; deterministic regen replay across two seeded runs (US2.2)

### UI for User Story 2

- [X] T035 [US2] Activate `regenCount` badge in `src/ui/components/VeinPanel.tsx`: render small "resurveyed × N" label (only when `regenCount > 0`); slot already laid out by T023's design-notes placeholder; no CSS-architecture changes needed (selectors live in the labeled block from T029) (per spec.md FR-022)

**Checkpoint**: User Stories 1 AND 2 both work independently. SC-005 passes. US2.1–US2.4 + edge case (`Σremaining = 0` + `regenCount > 0` swing → regen then extract atomically) green. The MVP loop is now **indefinite** — deplete → regen → deplete → regen.

---

## Phase 5: User Story 3 - Periodic market re-prices every 30 real-time minutes (Priority: P3)

**Goal**: All per-channel prices re-roll within authored bounds every 30 minutes; offline catch-up is O(1) in elapsed time; the UI shows a live `MM:SS` countdown.

**Independent Test**: Fresh v6 game; capture initial per-channel prices; advance `nowMs` by `30 × 60 × 1000`; assert every channel price re-rolled inside `[sellPriceMin, sellPriceMax]`; 4-hour jump matches 8 single-tick advances; save + clock-jump + reload preserves byte-identical settlement (per spec.md US3 Independent Test).

### Content + engine + state for User Story 3

- [X] T036 [US3] Widen `OreType.sellPriceMin/Max` ranges in `src/content/mining.ts` to the **P3 dynamic values** (`copper: {0.5, 1.5}`, `tin: {1.5, 3.5}`, `iron-ore: {3.5, 8.5}` per contracts/mining-content.md §3 P3 table); same data path that worked in P1 — zero engine edits (R4 — content-only flip)
- [X] T037 [US3] Add a `settleMarket` action reducer in `src/state/store.ts`: calls `settleMarket(state, content, Date.now())` and re-seats `state.market`; same-reference returns are treated as no-op re-render skip; the rAF in `MarketPanel` (T038) dispatches this action on cross-zero (per contracts/market.md §4.3)

### UI for User Story 3

- [X] T038 [US3] Replace the static "30:00" placeholder in `src/ui/components/MarketPanel.tsx` with a live rAF loop in a `useEffect` (deps `[state.market.lastTickMs]`): compute `remainingMs = state.market.lastTickMs + tickIntervalMs - Date.now()`; re-render the countdown each frame; dispatch `{ type: "settleMarket" }` exactly when `remainingMs ≤ 0`; cleanup `cancelAnimationFrame` on unmount (per contracts/market.md §4.3 + spec.md FR-014.c)

### Tests for User Story 3

- [X] T039 [P] [US3] New `tests/unit/mining/market.test.ts`: tick math (0 ticks → same-reference no-op; 1 tick → counters +1; N ticks → counters +N; tick-grid preservation: `lastTickMs += ticks × tickIntervalMs`, NOT `nowMs`); clock-regression (`nowMs < lastTickMs`) → same-reference no-op (FR-016); reseed equivalence (one big-jump settlement deep-equal to N step-by-step settlements for N ∈ {1, 2, 10, 100, 10_000}) (FR-012 / SC-008); per-channel price bounds across 20 successive ticks (SC-007); P1 collapsed-range → constant prices across ticks; P3 widened → prices actually vary; `state.rng.counter` untouched by settlement; `state.mine === state.mine` after settlement (structural sharing); channel-key completeness; grep gate on `src/engine/market.ts` for `Math.random()`/`Date.now()` returns zero matches; **bench block**: 10,000-tick settlement median < 5 ms over 100 runs (SC-011) (per contracts/market.md §5 + quickstart.md Phase A Slice 3)
- [X] T040 [P] [US3] New `tests/unit/mining/save.storage.test.ts`: seed `localStorage` with a v6 save where `lastTickMs + tickIntervalMs < nowMs`; call `loadGame(content, nowMs)`; assert returned state has `market.tickCount` advanced (FR-014.a); 4-hour offline catch-up → exactly 8 ticks, byte-identical to 8 step-by-step settlements (SC-008)
- [X] T041 [P] [US3] New `tests/unit/ui/MarketPanel.test.tsx`: render `<MarketPanel/>` with fake timers; fast-forward past `lastTickMs + tickIntervalMs`; assert `settleMarket` action dispatched exactly once on cross-zero (FR-014.c); countdown decrements each animation frame; new prices render after cross-zero
- [X] T042 [P] [US3] Update `tests/smoke/app.test.tsx` for US3: fake-timer advance past `tickIntervalMs`; assert displayed prices changed AND countdown reset; "Next market update in MM:SS" text present in the rendered DOM (SC-007)

**Checkpoint**: All three user stories independently functional. SC-007, SC-008, SC-011, SC-013 pass. US3.1–US3.5 green. The loop is now infinite AND dynamic — players have the first genuine economic decision (sell now or hold for the next tick).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Constitutional gates, vault hygiene, ponytail debt, manual playtest.

- [X] T043 Run `/ponytail-debt` over every file touched by this slice; for each introduced `ponytail:` comment either (a) apply the simplification + delete the comment, or (b) promote to a tracked `// TODO(<future-spec>):` referencing the spec that will close it, preserving original ceiling + upgrade-path text (Principle X gate 7 — feature does NOT close while unresolved `ponytail:` comments remain in code it introduced) (per plan.md Post-implementation gates §1)
- [X] T044 Update `.specify/memory/roadmap.md`: mark **M-010 ✅ Implemented**; register the two new mechanics introduced by this slice as **M-017 (vein regen) ✅ Implemented** and **M-018 (periodic market) ✅ Implemented**; bump the header "Save/Schema version" from 5 to 6; advance "Current spec" to the next-up feature (per plan.md Post-implementation gates §2)
- [X] T045 Create `kb/click-kb/work/active/013-ore-veins-market.md` with per-user-story completion notes (what shipped, what was deferred, links to spec/plan/contracts); append any new decisions to `kb/click-kb/brain/Key Decisions.md` (especially: "Principle XI seam absorbed v6 with zero resolver edits — proof the architecture predicts future specs"); new patterns to `kb/click-kb/brain/Patterns.md` (reseed-equivalence trick; settle-then-sell ordering); new gotchas to `kb/click-kb/brain/Gotchas.md` (tick-grid preservation vs `nowMs`; clock-regression no-op rationale) (per plan.md Post-implementation gates §3 + Constitution VIII)
- [X] T046 Run the full pipeline: `npm run typecheck && npm run lint && npm run test && npm run build` — all must exit 0 (Constitutional gate 2); confirm pass count exceeds the T002 baseline by exactly the new test count
- [X] T047 Run quickstart.md Phase C manual playtest (11 steps): first-paint render ≥ 2 channels; first multi-channel swing; channel distribution sanity; depletion + regen badge; indefinite loop across 4 regens; sell + iron upgrade; market countdown; top-tier affordance on steel; v5 lift via seeded `localStorage` fixture; v6 round-trip; offline 4-hour catch-up. All 11 must pass before merge (per quickstart.md Phase C)
- [X] T048 Re-run the combat-regex gate against the production build's rendered DOM: zero matches for `HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone` (FR-028 / SC-012 / Principle XI v2.0.0); manual exploration of every clickable element finds zero combat surfaces

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup; **BLOCKS** all user stories (v6 types + content + save shape must exist)
- **User Story 1 (Phase 3, P1)**: Depends on Foundational; **independently shippable** as a richer multi-channel MVP
- **User Story 2 (Phase 4, P2)**: Depends on Foundational + US1 (regen badge reuses US1's `VeinPanel` slot); engine work is otherwise independent of US1
- **User Story 3 (Phase 5, P3)**: Depends on Foundational + US1 (countdown rAF replaces US1's static placeholder); engine work is otherwise independent of US1 + US2
- **Polish (Phase 6)**: Depends on all three user stories being complete

### Within Each User Story

- Engine + content edits before tests for that story (or in parallel for tests in different files)
- For US1 specifically: **all engine + test tasks must complete before T022 (the `/frontend-design` gate)**; **T022 must complete before T023–T029 (any UI task)** — this is the Principle XII binding sequencing
- Polish runs last (debt sweep, vault, roadmap, manual playtest)

### Cross-Story File Conflicts (sequential by phase order)

- `src/engine/mining/resolver.ts` — edited in T012 (US1, initial yields map) AND T032 (US2, actionStages line) → T032 happens after T012
- `src/state/store.ts` — edited in T017 (US1, sellAll dispatch) AND T037 (US3, settleMarket action) → T037 happens after T017
- `src/ui/components/VeinPanel.tsx` — edited in T023 (US1, multi-channel rows + badge placeholder) AND T035 (US2, activate badge) → T035 happens after T023
- `src/ui/components/MarketPanel.tsx` — edited in T026 (US1, static placeholder) AND T038 (US3, live rAF) → T038 happens after T026
- `src/content/mining.ts` — edited in T005/T006 (Foundational, P1 collapsed-range prices) AND T036 (US3, widen to P3 ranges) → T036 happens after Foundational
- `tests/smoke/app.test.tsx` — edited in T030 (US1) AND T042 (US3) → T042 happens after T030
- `tests/unit/mining/resolver.test.ts` — edited in T019 (US1) AND T034 (US2) → T034 happens after T019

### Parallel Opportunities

- **Within Foundational**: T010 ([P] test file) can be authored once the migration step lands; T004 ([P]) can run alongside T005 once T003 is done (different files, both depend only on the new types in `model.ts`)
- **Within US1 tests**: T018, T019, T020, T021 all touch different test files — all four can run in parallel once their respective engine files (T011, T012, T015, etc.) compile
- **Within US1 engine**: T011, T013, T014, T015 all touch different files — could run in parallel once T003–T009 land (data flow is via the v6 types and shape, no cross-file mutations between these tasks)
- **Within US2 tests**: T033 ([P] new file) and T034 ([P] update file) are different files
- **Within US3 tests**: T039, T040, T041, T042 all touch different test files — all four can run in parallel once T037 + T038 compile
- **Different user stories in parallel**: Once Foundational is done, a team with 3 devs could run US1, US2 (engine portions), US3 (engine portions) concurrently; US2's UI badge and US3's UI countdown both wait for US1 UI to land

---

## Parallel Example: User Story 1 Test Suite

```bash
# Once T011–T017 are merged, all four test files can be authored in parallel:
Task: "Update tests/unit/mining/extract.stage.test.ts for channel-pick weighting + clamp"
Task: "Update tests/unit/mining/resolver.test.ts for fold determinism + RNG counter accounting"
Task: "Update tests/unit/mining/economy.test.ts for promoted single-channel + grep gate"
Task: "Create tests/unit/mining/economy.multi-channel.test.ts for multi-channel sellAll"
```

## Parallel Example: User Story 3 Test Suite

```bash
# Once T035–T038 are merged, all four test files can be authored in parallel:
Task: "Create tests/unit/mining/market.test.ts (tick math + reseed equivalence + bench)"
Task: "Create tests/unit/mining/save.storage.test.ts (settleMarket called on load)"
Task: "Create tests/unit/ui/MarketPanel.test.tsx (rAF cross-zero dispatch)"
Task: "Update tests/smoke/app.test.tsx for live countdown reset + new prices"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (v6 types, content, save migration)
3. Complete Phase 3: User Story 1 (multi-channel veins + per-channel inventory + static prices)
4. **STOP and VALIDATE**: Run the quickstart Phase A Slice 1 tests + Phase B smoke + Phase C steps 1–8 (manual). Confirm SC-001/002/003/004/006/012 pass and US1 acceptance scenarios green.
5. The product is now a richer multi-channel mining loop — finite per vein, static prices. This is **shippable as v6.0.0** if the team wants to demo before P2/P3 land.

### Incremental Delivery (the plan's intended path)

1. Setup + Foundational → v6 types compile, saves migrate, fresh game boots.
2. US1 → multi-channel MVP shipped → demo / merge to main.
3. US2 → indefinite loop unlocked → demo / merge to main (engine work is small, ~5 tasks).
4. US3 → dynamic market shipped → demo / merge to main (the rAF + bench tests dominate effort here).
5. Polish (Phase 6) → ponytail-debt + roadmap + vault + manual playtest gate.

Each story adds value without breaking prior stories. The save migration in Phase 2 is the only cross-cutting irreversible change; everything after is additive.

### Parallel Team Strategy

Once Phase 2 closes:

- **Dev A**: Phase 3 US1 engine + content (T011–T017) → US1 tests (T018–T021) → invokes `/frontend-design` gate (T022) → UI (T023–T030)
- **Dev B**: Phase 4 US2 engine (T031, T032) + tests (T033, T034) — can start in parallel with Dev A's US1 engine; T035 (UI badge) waits for Dev A's T023
- **Dev C**: Phase 5 US3 content widen + store action + UI rAF (T036–T038) + tests (T039–T042) — T038 waits for Dev A's T026 (MarketPanel exists with static placeholder)
- All three converge for Phase 6 Polish; the `/ponytail-debt` sweep runs over the union of changed files.

---

## Notes

- `[P]` tasks = different files, no incomplete-task dependencies
- `[Story]` label maps task to a specific user story for traceability and slice-cut planning
- Each user story closes its own success criteria as enumerated in spec.md and validated by quickstart.md
- **Principle XI seam check**: T032 is the resolver edit — one line in `actionStages.swing`. If at any point during implementation the resolver fold function `resolve(...)` body needs to change, the seam is wrong; stop and reconsider rather than special-casing inside `resolve` (per Constitution XI + contracts/mining-resolver.md §4)
- **Principle XII binding sequence**: T022 (`/frontend-design`) MUST run before T023–T029. Any UI code authored without `design-notes.md` existing MUST be reverted
- **Principle V binding**: T009 (`migrateV5toV6`) is a **preserving** migration — no `discardAndSeed`, no hard reset. The 012 hard-reset was a one-time pivot exception per the v2.0.0 ADR; v6 does NOT repeat it
- **Principle X binding**: T043 (`/ponytail-debt`) is a mandatory pre-close gate; the slice does not ship while unresolved `ponytail:` comments introduced by this work remain
- Verify tests fail before implementing (TDD discipline where applicable; the contract tests in T018–T021, T033–T034, T039–T042 should fail against the current v5 main before T011–T038 land)
- Commit after each task or logical group; the slice plan in plan.md groups commits per user story
- Stop at any user-story checkpoint to validate the slice independently — this is the whole point of the P1/P2/P3 ordering
- Avoid: vague tasks (every task has an exact file path), same-file conflicts within a phase (resolved above), cross-story dependencies that break the independence promise (US2 and US3 each ship on top of US1 without rewriting US1's surface)

