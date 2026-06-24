# Tasks: Mining Pivot MVP — Broke Miner (Tier 0)

**Feature**: `012-mining-pivot` · **Branch**: `012-mining-pivot` · **Date**: 2026-06-21

**Input**: Design documents from `/specs/012-mining-pivot/`

**Prerequisites**: `plan.md` ✅, `spec.md` ✅, `research.md` ✅, `data-model.md` ✅,
`contracts/{mining-resolver,economy,save-migration,mining-content}.md` ✅,
`quickstart.md` ✅, `.specify/memory/constitution.md` (v2.0.0) ✅,
`.specify/memory/roadmap.md` ✅.

**Tests**: REQUIRED. Per Constitution IV (deterministic engine MUST be unit-tested)
and Constitution X gate 6 (one runnable check per non-trivial logic). Vitest only;
no new test frameworks (Principle X rung 4).

**Organization**: Tasks are grouped by user story (US1 → US2 → US3, matching the
plan's slice order). A mandatory hard-reset phase precedes US1 to physically delete
all legacy combat code (per Constitution v2.0.0 pivot + user mandate).

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Different files, no dependency on incomplete tasks — can run in parallel
- **[Story]**: User story this task belongs to (US1 / US2 / US3); omitted on
  setup, hard-reset, and polish tasks
- Every task references exact file path(s) from `plan.md` §"Project Structure"

## Files Kept Verbatim (do NOT delete or modify)

- `src/lib/decimal.ts`
- `src/lib/format.ts`
- `src/lib/viewport.ts`
- `src/engine/rng.ts`
- `src/ui/styles.css`
- `src/main.tsx`
- `tests/setup.ts`
- `tests/unit/format.test.ts`
- `tests/unit/rng.test.ts`
- `tests/unit/viewport.test.ts`

## Files Extended (kept and rewritten/edited — do NOT delete)

- `src/engine/save/schema.ts` — rewritten in T015 (bump `CURRENT_SAVE_VERSION = 5`)
- `src/engine/save/migrate.ts` — rewritten in T016 (chain-collapse to `discardAndSeed`)
- `src/engine/save/storage.ts` — edited in T017 (drop combat imports; reuse try/catch)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the branch is ready and no dependency churn is needed.

- [ ] T001 Verify the working tree is on branch `012-mining-pivot` and clean
      (`git status --porcelain` returns empty); confirm `package.json` has not
      added or removed any dependency vs `main` (Principle X rung 4 — zero npm
      additions in this slice)
- [ ] T002 Run `npm install` (no-op confirming `node_modules` matches lockfile);
      verify Vitest, TypeScript 5.5, React 18, Vite 5, and `break_infinity.js` 2
      are present and unchanged

---

## Phase 2: Hard Reset — DELETE legacy combat code (Foundational)

**Purpose**: Physically remove every combat/RPG/tower file from the codebase. The
new game has no combat (Constitution XI v2.0.0 + Principle XI: "no combat anywhere");
keeping the legacy code on disk as inert dead weight would inflate the active surface
and violate Principle X. The user explicitly mandated a hard reset, not side-by-side
parking. This phase MUST complete before US1 begins.

**⚠️ CRITICAL**: At the end of this phase the build is **intentionally broken** —
`src/content/index.ts`, `src/state/store.ts`, `src/engine/save/{schema,migrate,storage}.ts`,
`src/ui/App.tsx`, and `tests/smoke/app.test.tsx` still import deleted modules. Phase 3
(US1) restores compilation by rewriting / replacing those files. No checkpoint runs
between Phase 2 and Phase 3; treat the two phases as one atomic hard-reset increment.

- [ ] T003 [P] Delete all combat engine modules (13 files):
      `src/engine/combat.ts`, `src/engine/resolver.ts`, `src/engine/encounters.ts`,
      `src/engine/leveling.ts`, `src/engine/progression.ts`, `src/engine/stats.ts`,
      `src/engine/skills.ts`, `src/engine/preview.ts`, `src/engine/tick.ts`,
      `src/engine/actions.ts`, `src/engine/validate.ts`, `src/engine/state.ts`,
      `src/engine/model.ts` — `state.ts` and `model.ts` are recreated from scratch
      in US1 (T008 / T014); leave the `src/engine/save/` subdirectory untouched
- [ ] T004 [P] Delete all combat content modules (5 files):
      `src/content/archetypes.ts`, `src/content/enemies.ts`,
      `src/content/skills.ts`, `src/content/tower.ts`, `src/content/tuning.ts` —
      `src/content/index.ts` is rewritten in US1 (T013), not deleted here
- [ ] T005 [P] Delete all combat UI components (11 files):
      `src/ui/components/AttributeAllocator.tsx`,
      `src/ui/components/CharacterPanel.tsx`,
      `src/ui/components/CombatView.tsx`,
      `src/ui/components/CompactPlayerStatus.tsx`,
      `src/ui/components/NavRail.tsx`,
      `src/ui/components/ResourceSummary.tsx`,
      `src/ui/components/SettingsMenu.tsx`,
      `src/ui/components/SkillsPanel.tsx`,
      `src/ui/components/SpiritStonesCounter.tsx`,
      `src/ui/components/ZoneBanner.tsx`,
      `src/ui/components/ZonePreview.tsx`
- [ ] T006 [P] Delete all combat UI screens (5 files):
      `src/ui/screens/HomeScreen.tsx`, `src/ui/screens/SkillsScreen.tsx`,
      `src/ui/screens/StatsScreen.tsx`, `src/ui/screens/TowerScreen.tsx`,
      `src/ui/screens/types.tsx` — the entire `src/ui/screens/` directory is
      recreated with only `MineScreen.tsx` in US1 (T025)
- [ ] T007 [P] Delete all legacy combat tests and fixtures (15 files):
      `tests/unit/actions.test.ts`, `tests/unit/combat.test.ts`,
      `tests/unit/content.test.ts`, `tests/unit/encounters.test.ts`,
      `tests/unit/leveling.test.ts`, `tests/unit/migrate.test.ts`,
      `tests/unit/preview.test.ts`, `tests/unit/progression.test.ts`,
      `tests/unit/resolver.seam.test.ts`, `tests/unit/resolver.test.ts`,
      `tests/unit/skills.test.ts`, `tests/unit/stats.test.ts`,
      `tests/unit/validate.test.ts`, `tests/unit/fixtures/dynamicContent.ts`,
      `tests/unit/fixtures/saveStates.ts` — `tests/smoke/app.test.tsx` is
      rewritten in US1 (T027), not deleted; `tests/setup.ts` and
      `tests/unit/{format,rng,viewport}.test.ts` are kept verbatim

**Checkpoint**: All legacy combat code is gone from disk. The build is broken
(known and expected). Proceed immediately to Phase 3; do NOT attempt
`npm run typecheck`/`test`/`build` between phases — the next phase repairs the
build atomically.

---

## Phase 3: User Story 1 — Click-to-swing extracts ore from a depleting vein (Priority: P1) 🎯 MVP

**Goal**: A click on the swing button extracts ore from the starter vein through
one pure `resolve(action, site, content, rng)` over an ordered list of pure stages
(one stage today: `extract`). Yields are bounded by the equipped pickaxe's authored
`[yieldMin, yieldMax]`, clamped by the vein's `remaining`, and drawn from the
seeded PRNG. Inventory ore increases by the yielded amount; vein `remaining`
decreases by the same amount; depletion is a visible no-op state.

**Independent Test**: Boot a fresh game (no save). The Mine view shows the starter
vein at full authored remaining, the rusty pickaxe equipped, and zero inventory.
Click swing repeatedly: each click increases ore by a value in `[rustyMin, rustyMax]`
and decreases vein remaining by the same value. After 50–100 swings the vein hits
zero; further swings yield zero and the "vein depleted" indicator appears. Replaying
the same swing-sequence with the same seed produces byte-identical yields.

### Engine layer (engine before UI — per plan §Slice 1)

- [ ] T008 [US1] Create `src/engine/model.ts` — define `MiningState`, `MineState`,
      `SiteState`, `KeyedYield`; re-export `RngState` from `./rng`. Field shapes
      per `data-model.md` §1. All gameplay values typed `Decimal` (Principle III)
- [ ] T009 [US1] Create `src/engine/mining/extractable.ts` — define `Extractable`
      runtime view, `ExtractionContext`, `EffectStage` types per
      `contracts/mining-resolver.md` §1–2 and `data-model.md` §3 (no `KeyedYield`
      duplication — import from `engine/model.ts`)
- [ ] T010 [US1] Create `src/engine/mining/stages/extract.ts` — the one MVP stage;
      `rollDecimal(ctx.rng, pickaxe.yieldMin, pickaxe.yieldMax)` → `Decimal.min`
      clamp against `site.remaining` → decrement remaining → accumulate yield.
      Depleted-site fast path returns `ctx` unchanged including RNG (FR-015 +
      `contracts/mining-resolver.md` §3). No `Math.random()`, no `Date.now()`
- [ ] T011 [US1] Create `src/engine/mining/resolver.ts` — `resolve(action, site,
      content, rng, equippedPickaxeId)` builds `ExtractionContext`, folds
      `actionStages[action.kind]` left-to-right, returns `{ yields, nextSite, rng }`.
      Register `actionStages = { swing: [extract] }` (one stage today; new mechanics
      add new stage files + registry keys — never edit `resolve`). Per
      `contracts/mining-resolver.md` §1–2

### Content layer (parallel with engine model types)

- [ ] T012 [P] [US1] Create `src/content/mining.ts` — author `MiningContent`
      with `MiningTuning` (`sellPrice: d(1)`, `starterPickaxeId: "rusty"`,
      `starterMineId: "abandoned-mine"`), one `MineDef("abandoned-mine")` with one
      `SiteDef("depleted-ore-vein", "ore-vein", d(150))`, one `NodeTypeDef("ore-vein")`,
      three `PickaxeTier` entries (`rusty 1–2 / —`, `iron 3–5 / d(10) / prereq rusty`,
      `steel 8–12 / d(30) / prereq iron`). Inline `validateMiningContent` runs at
      module load and enforces the 8 invariants in `contracts/mining-content.md` §6
      (throws in dev, logs in prod — matches former `validateTower` pattern)
- [ ] T013 [US1] Rewrite `src/content/index.ts` — replace combat re-exports with
      `import { miningContent } from "./mining"; export const content: MiningContent
      = miningContent;` per `contracts/mining-content.md` §1

### State + save layer (depends on engine model + content)

- [ ] T014 [US1] Create `src/engine/state.ts` — `createInitialMiningState(content,
      nowMs): MiningState`; deterministic seed `"mine-${nowMs}"`; full starter
      vein from `content.mines[starterMineId].sites[0].startingRemaining`; empty
      `inventory.ore = ZERO`; `credits = ZERO`; `equippedPickaxeId =
      content.tuning.starterPickaxeId`; `version = CURRENT_SAVE_VERSION` (= 5);
      `lastTick = nowMs`. Per `data-model.md` §7
- [ ] T015 [US1] Rewrite `src/engine/save/schema.ts` — bump
      `CURRENT_SAVE_VERSION = 5`; define `SerializedMiningState`; rewrite
      `serialize(state) → SerializedMiningState` and `deserialize(raw) →
      MiningState` to walk `Decimal ↔ string` field-by-field (`mine.sites[*].remaining`,
      `mine.inventory.ore`, `mine.credits`), reusing the existing `parseDecimal`
      malformed-input safety helper. Envelope shape unchanged. Per
      `contracts/save-migration.md` §1–3
- [ ] T016 [US1] Rewrite `src/engine/save/migrate.ts` — implement `discardAndSeed(env)`
      that ignores legacy `state` and returns `{ version: 5, savedAt: env.savedAt,
      state: serializeFreshMiningState(env.savedAt) }`; register
      `MIGRATIONS = { 1: discardAndSeed, 2: discardAndSeed, 3: discardAndSeed,
      4: discardAndSeed }`; export `migrateV4toV5 = discardAndSeed` for the
      contract-named reference; preserve the existing chain-walker loop
      (`while (current.version < CURRENT_SAVE_VERSION) ...`). DELETE the old
      `reconcileWithContent` helper (combat-only; MVP mining has no
      content-coupled invariants to reconcile). Per `contracts/save-migration.md` §4
- [ ] T017 [US1] Edit `src/engine/save/storage.ts` — drop the
      `settleSkills` and `reconcileWithContent` imports (now-deleted symbols);
      change the load path's fresh-state factory call to
      `createInitialMiningState(content, nowMs)`; preserve the existing try/catch
      graceful-degradation boundary (corrupt JSON, missing fields,
      `version > CURRENT_SAVE_VERSION` all fall back to fresh state with
      `console.warn`). Per `contracts/save-migration.md` §5
- [ ] T018 [US1] Rewrite `src/state/store.ts` — define
      `Action = { type: "swing" } | { type: "sellAll" } | { type: "buyUpgrade" }
      | { type: "tick" } | { type: "reset" }` per `data-model.md` §4. Wire the
      `swing` case to call `resolve` for the active site + equipped pickaxe, merge
      `yields` into `inventory` field-by-field (`addYield` helper iterating
      `Object.entries`), persist `nextSite` + new RNG. `tick` returns state
      unchanged (inert seam per research §R8). `reset` clears save + re-seeds
      (existing behavior). `sellAll` / `buyUpgrade` cases dispatch to placeholder
      no-ops returning state unchanged — wired for real in US2 (T029)

### Engine + content tests (depend on T010 / T011 existing)

- [ ] T019 [P] [US1] Create `tests/unit/mining/resolver.test.ts` — seeded
      `resolve` over 100 consecutive swings: every per-swing yield ∈
      `[rustyMin, rustyMax]` or the clamped vein remainder or 0 (SC-002); same
      `(initial state, seed, swing count)` twice → byte-identical
      `{ yields, nextSite, rng }` (SC-003); fixed-seed depletion loop completes
      in `[50, 100]` swings (SC-004); once `remaining = 0`, further `resolve`
      calls return `{ yields: { ore: d(0) }, nextSite: { remaining: d(0) },
      rng }` with `rng` unchanged (FR-015)
- [ ] T020 [P] [US1] Create `tests/unit/mining/extract.stage.test.ts` — purity:
      `extract(ctx, content)` does not mutate input `ctx`; content-driven:
      doubling `pickaxe.yieldMax` shifts the distribution upward with no engine
      edit; clamp: `remaining = d(1)` with rusty tier → `yielded ≤ d(1)` and
      `remaining` becomes exactly `d(0)`, never negative (FR-004); depleted:
      `remaining = d(0)` → `ctx` returned unchanged including RNG (FR-015 +
      `contracts/mining-resolver.md` §3)

### 🚨 HARD GATE — Principle XII Frontend Design (blocks T022–T027)

- [ ] T021 [US1] **GATE — `/frontend-design`**: Invoke the `/frontend-design` skill
      ONCE for the entire MVP UI surface — `MineScreen` + `VeinPanel` +
      `SwingButton` + `Inventory` + `ToolPanel` in a single pass (per research §R7;
      mirrors feature 011's single-invocation precedent). Capture the skill's
      output **verbatim** in `specs/012-mining-pivot/design-notes.md` as the
      binding design decision for every UI task in this feature (US1 + US2).
      Decisions cover: layout hierarchy, typography scale, whiteboard-theme reuse
      points, swing-button affordance, depletion indicator, sell-all affordance,
      tool-tier-row affordance, top-tier end-of-content affordance.
      **NO UI component file (T022–T026) or smoke test (T027) may be created or
      edited before this task completes and `design-notes.md` is committed.** Any
      UI code authored without the gate active MUST be reverted before the next
      task starts (Principle XII enforcement; plan §Slice 1 step 14)

### UI layer (gated by T021)

- [ ] T022 [P] [US1] Create `src/ui/components/VeinPanel.tsx` — render vein
      `remaining` count via `formatDecimal` from `src/lib/format.ts` (no
      `.toFixed()` / `.toLocaleString()` per FR-024); render the depletion
      indicator + "more nodes coming in a future update" hint when `remaining =
      d(0)` (FR-015); binding decisions from `specs/012-mining-pivot/design-notes.md`
- [ ] T023 [P] [US1] Create `src/ui/components/SwingButton.tsx` — big swing
      button dispatching `{ type: "swing" }` on click (no cooldown, no rate
      limit — FR-010); render last-swing yield via `formatDecimal`; binding
      decisions from `design-notes.md`
- [ ] T024 [P] [US1] Create `src/ui/components/Inventory.tsx` — render ore counter
      + credits balance via `formatDecimal`. Render a Sell All button slot in the
      design-notes layout but leave it disabled / no-op in US1 (US2 T030 wires
      the dispatch). Binding decisions from `design-notes.md`
- [ ] T025 [US1] Create `src/ui/screens/MineScreen.tsx` — compose `<VeinPanel />
      <SwingButton /> <Inventory />` per the design-notes layout; reserve the
      slot for `<ToolPanel />` (added in US2 T032). Subscribe to the store;
      forward dispatched actions
- [ ] T026 [US1] Rewrite `src/ui/App.tsx` — mount `<MineScreen />` as the sole
      screen (no NavRail, no SettingsMenu, no second screen — FR-020); reuse the
      whiteboard `.sketch-frame` wrapper + the viewport-scale logic from
      `src/lib/viewport.ts`; DROP the existing `setInterval(1000, dispatch({
      type: "tick" }))` per research §R14 (nothing to settle per second in MVP)
- [ ] T027 [US1] Rewrite `tests/smoke/app.test.tsx` — render `<App />`; assert
      the Mine view + swing button are synchronously present (SC-001); fire one
      click; assert ore counter increments by 1 or 2 and vein remaining
      decrements by the same value (US1.1); assert no rendered text matches
      `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit|stones|tower|floor|zone/i`
      (FR-022 / SC-008); leave sell/upgrade assertions to US2 (T034)

**Checkpoint US1**: `npm run typecheck && npm run lint && npm run test && npm run
build` all exit 0. SC-001 / SC-002 / SC-003 / SC-004 / SC-008 satisfied. FR-001
through FR-010, FR-014, FR-015, FR-020 through FR-024 satisfied. US1 Acceptance
Scenarios 1–4 + edge cases (over-roll clamp, vein 0 no-op) green. **US1 ships as
a viable demo without US2 or US3** — click-to-deplete loop is fully playable.

---

## Phase 4: User Story 2 — Sell ore for credits, buy pickaxe upgrades (Priority: P2)

**Goal**: Convert ore inventory to credits at the authored sell price (1c/ore),
then buy the next pickaxe tier (rusty → iron → steel) when credits ≥ cost. Reject
paths (empty inventory, insufficient credits, top-tier owned) return state
unchanged. Upgrades are irreversible in MVP.

**Independent Test**: From any state with `inventoryOre > 0` and `credits = 0`,
click Sell All — `credits = inventoryOre × sellPrice` and `inventoryOre = 0`.
With credits ≥ iron upgrade cost, click Buy on iron — credits decrease by
exactly the iron cost, equipped pickaxe becomes iron, Tool panel now shows steel
as the next upgrade. With credits < next cost, Buy is disabled and no state
changes. UI gate already covered by T021's single-pass design.

### Engine layer

- [ ] T028 [US2] Create `src/engine/economy.ts` — pure reducers
      `sellAll(state, content): MiningState` and `buyUpgrade(state, content):
      MiningState` per `contracts/economy.md` §1–3. No RNG, no clock, no I/O.
      `sellAll` computes `gain = state.mine.inventory.ore.mul(content.tuning.sellPrice)`,
      zeroes inventory, adds `gain` to credits; rejects (returns state) when
      `inventory.ore.lte(0)`. `buyUpgrade` resolves the next tier via
      `content.pickaxes.find(t => t.prereqTierId === state.mine.equippedPickaxeId)`,
      checks `credits.gte(nextTier.upgradeCost)` (`.gte`, not `.gt` — exact-cost
      succeeds per Edge case), then swaps tier + deducts cost; rejects on
      no-next-tier (top-tier owned, FR-013) OR insufficient credits (FR-012)
- [ ] T029 [US2] Edit `src/state/store.ts` — replace the US1 no-op stubs for
      `sellAll` and `buyUpgrade` action cases with calls to `economy.sellAll(state,
      content)` and `economy.buyUpgrade(state, content)` respectively; no other
      changes (the action union shape was already established in US1 T018)

### UI layer (T021 design gate already covers all of US2's UI)

- [ ] T030 [US2] Edit `src/ui/components/Inventory.tsx` — wire the Sell All
      button (drafted in US1 T024) to dispatch `{ type: "sellAll" }`; disable
      the button when `state.mine.inventory.ore.lte(0)` (cosmetic; engine reject
      is the safety net). Binding decisions from `specs/012-mining-pivot/design-notes.md`
- [ ] T031 [US2] Create `src/ui/components/ToolPanel.tsx` — render current
      pickaxe display name; if a next tier exists in content + the player is
      below top-tier, render the next-tier row (display name + cost via
      `formatDecimal` + Buy button dispatching `{ type: "buyUpgrade" }`; button
      disabled when `credits.lt(nextTier.upgradeCost)`); if the player is on the
      top tier, render the end-of-tier affordance ("more pickaxes coming in a
      future update", FR-013) and render NO Buy button. Binding decisions from
      `design-notes.md`
- [ ] T032 [US2] Edit `src/ui/screens/MineScreen.tsx` — slot `<ToolPanel />`
      into the layout position reserved in US1 T025; no other changes

### Tests

- [ ] T033 [P] [US2] Create `tests/unit/mining/economy.test.ts` — sell math at
      `N ∈ {0, 1, 10, 1e9, 1e30}` for no drift (SC-006); empty-inventory case
      returns state unchanged (deep equal); affordable upgrade swaps tier and
      deducts exact cost (US2.3); exact-cost upgrade succeeds and credits → 0;
      insufficient credits returns state unchanged (US2.4); top-tier
      `equippedPickaxeId = "steel"` returns state unchanged (US2.5); cost-curve
      invariant — iterate every adjacent pair `(t, t+1)` in the chain order,
      assert `nextCost / prevCost ∈ [2.0, 3.0]` and monotonically increasing
      (SC-007); purity grep gate — assert source has no `Math.random()` or
      `Date.now()` (Constitution IV). Per `contracts/economy.md` §4
- [ ] T034 [US2] Extend `tests/smoke/app.test.tsx` — accumulate ore via N
      swings, click Sell All, assert credits = (prior ore × 1) and inventory =
      0 (US2.1); from credits ≥ 10, click Buy on iron, assert credits drop by
      exactly 10 and pickaxe display reflects "Iron Pickaxe"; assert subsequent
      swing yields fall in `[3, 5]` (the iron tier's authored range, US2.3)

**Checkpoint US2**: typecheck/lint/test/build still green. SC-006, SC-007
satisfied. FR-011 through FR-013 satisfied. US2 Acceptance Scenarios 1–5 + edge
cases (empty-inventory sell no-op, exact-cost upgrade, top-tier no-Buy) green.
**US1 + US2 together is the full extract → sell → upgrade loop** demoable on a
fresh state.

---

## Phase 5: User Story 3 — Returning player's legacy save wipes + reseeds (Priority: P3)

**Goal**: A v4 save (with `activeRun`, allocated `skills`, accrued `spiritStones`,
dao attributes, lifetime stats) loads without crashing into a fresh starter mine.
The migration chain still accepts v1/v2/v3 and walks them forward to v5 in one
hop via the shared `discardAndSeed` step. Corrupt JSON and unknown future
versions degrade gracefully to a fresh v5 starter. A round-trip of a non-trivial
v5 mid-game state restores byte-identically.

**Independent Test**: Seed `localStorage` with each of: representative v1 / v2 /
v3 / v4 (rich) / v5 / corrupt JSON / `{ version: 99, ... }`. Load the game in
each scenario. Verify no throw past the load boundary; every legacy → fresh
starter mine identical to a brand-new game; corrupt / unknown → same; v5 →
byte-identical restore.

**Implementation note**: The migration code is already shipped in US1
(T016 `migrate.ts` + T017 `storage.ts` + T015 `schema.ts` + T014 `state.ts`).
US3 is the **test slice** that proves the chain behaves correctly across every
legacy version + corruption case. No new source files.

- [ ] T035 [US3] Create `tests/unit/mining/migrate.v4tov5.test.ts` covering:
      **(a)** rich v4 envelope (populated `activeRun.roster`, allocated
      `skills`, `spiritStones: "1e9"`, dao attributes, lifetime stats) → run
      through `migrate`; assert the result deep-equals
      `serialize(createInitialMiningState(content, env.savedAt))` (SC-005 /
      US3.1); **(b)** minimal v1, v2, v3 envelopes → each produces the same v5
      fresh-starter state as case (a) when `savedAt` matches (US3.2); **(c)**
      `localStorage` seeded with `"{not json"` → `loadGame(content, now)`
      returns a fresh `MiningState`, emits `console.warn`, throws nothing past
      the boundary (SC-009 / US3.3); **(d)** `{ version: 99, savedAt: ..., state:
      {} }` → same graceful fallback (SC-009 / US3.3); **(e)** non-trivial v5
      mid-game state (partially-depleted vein at `remaining = d(73)`,
      `inventory.ore = d(42)`, `credits = d(17)`, `equippedPickaxeId = "iron"`,
      `rng.counter > 0`) → `toEnvelope → JSON.stringify → JSON.parse → migrate
      → deserialize` deep-equals the original (SC-010 / US3.4). Per
      `contracts/save-migration.md` §8

**Checkpoint US3**: typecheck/lint/test/build still green. SC-005, SC-009,
SC-010 satisfied. FR-016 through FR-019 satisfied. US3 Acceptance Scenarios 1–4
green. **All three user stories independently testable and shippable.**

---

## Phase 6: Polish & Constitution Gates

**Purpose**: Run every Constitution v2.0.0 gate before the final ledger update.
The roadmap update (T042) is the last task; it MUST NOT land until typecheck +
lint + test + build are green AND `/ponytail-debt` (T041) has been swept.

### Constitution gates 1–4 (typecheck / lint / test / build)

- [ ] T036 Run `npm run typecheck` — must exit 0 (Constitutional gate 2; `tsc
      --noEmit` green across all rewritten + new modules)
- [ ] T037 Run `npm run lint` — must exit 0 (ESLint with the existing config; no
      new rules added)
- [ ] T038 Run `npm run test` — all tests green: kept `format` / `rng` /
      `viewport` + smoke (US1+US2 rewrites) + new `mining/{resolver, extract.stage,
      economy, migrate.v4tov5}` (4 unit test files). Net test count should be
      lower than legacy (178 combat tests gone; 4 mining unit tests + 1 smoke
      added; net shrink is expected and intended — plan §"Scale/Scope")
- [ ] T039 Run `npm run build` — production Vite build exits 0; no unused-import
      warnings from the rewritten files

### Quickstart Phase C — manual playtest

- [ ] T040 Run `npm run dev`; perform the 7-step manual playtest in
      `specs/012-mining-pivot/quickstart.md` §"Phase C — Manual playtest":
      first-paint within ~1s, first swing US1.1, depletion in 50–100 SC-004 /
      US1.3, sell + buy iron US2.1 + US2.3, top-tier affordance FR-013 / US2.5,
      v4-legacy returning-player SC-005 / US3.1, save round-trip SC-010. Any
      failure here is a release blocker

### 🚨 HARD GATE — Principle X gate 7 (`/ponytail-debt`)

- [ ] T041 **GATE — `/ponytail-debt`**: Run the `/ponytail-debt` skill over every
      file changed by this feature (the new + rewritten + edited set:
      `src/engine/{model,state,economy,mining/**,save/{schema,migrate,storage}}`,
      `src/content/{mining,index}`, `src/state/store`, `src/ui/{App,screens/MineScreen,
      components/{VeinPanel,SwingButton,Inventory,ToolPanel}}`, all new test
      files). For every `ponytail:` comment introduced by this feature: either
      **(a)** resolve → apply the simplification → DELETE the comment, or **(b)**
      promote to `// TODO(<future-spec>):` referencing the spec id that will
      close it, preserving the original ceiling + upgrade-path text. The feature
      **does not close** while unresolved `ponytail:` comments remain in code it
      introduced. Pre-existing `ponytail:` comments in untouched files (e.g.
      `src/engine/rng.ts`, `src/lib/format.ts`) are OUT OF SCOPE for this gate
      (Principle X gate 7 scoping rule)

### Final ledger update (gated by T036–T041)

- [ ] T042 Update `.specify/memory/roadmap.md`:
      **(i)** Header line — change `Schema/Save version: 4 (v5 reserved for the
      mining pivot migration)` to `Schema/Save version: 5` and advance the
      "Current spec" pointer to the next-up Tier 1 mining feature (or set to
      "(awaiting next spec)" if none queued);
      **(ii)** §3 Mining Tier 0 table — mark M-001, M-002, M-003, M-004, M-005,
      M-006 status column from `📋` to `✅ Implemented`; add the spec column
      `012-mining-pivot` next to each;
      **(iii)** §3 Legacy table — change every combat-only F-* row's Status from
      `🗄️ Frozen` to `🗄️ Frozen + 🗑️ Deleted` (or equivalent), specifically:
      F-001 (Click-to-earn Essence), F-002 (Passive Tower Floors), F-003 (Skill
      tree), F-008 (RPG character UI), F-030 (Player attributes), F-031
      (Leveling), F-032 (Active combat), F-033 (Floors→Zones→Enemies), F-034
      (Sequential unlock), F-035 (Spirit Stones), F-037 (Idle auto-attack, was
      ❌ Cancelled — keep as-is), F-038 (Dynamic enemy system), F-041
      (Composable combat resolver), F-042 (Skill token allocation). Add a
      footnote: "Files physically removed by spec 012-mining-pivot. The
      F-* row remains in the ledger for historical traceability only; no code
      backs it.";
      **(iv)** §3 Legacy table — leave the ✅ Reused rows (F-004 Decimal, F-005
      saves, F-006 deterministic tick, F-007 whiteboard theme, F-036 / F-039 /
      F-040 migration chain + seeded RNG) unchanged (they're still alive,
      extended by this spec);
      **(v)** §6 Decision Log — append a new 2026-06-21 ADR row titled "Mining
      Pivot MVP shipped (012)" summarizing: hard reset of combat code (~24 src
      files + 15 test files deleted), v4→v5 chain-collapse migration via shared
      `discardAndSeed`, one `/frontend-design` invocation gated UI work (results
      in `design-notes.md`), `/ponytail-debt` swept the changed-files set,
      `npm run test` green, Constitution v2.0.0 fully realized in code

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — can start immediately
- **Phase 2 (Hard Reset)**: Depends on Phase 1; **BLOCKS** every user story
  (deletions clear the surface; the build is intentionally broken across the
  Phase 2 → Phase 3 boundary)
- **Phase 3 (US1 — P1)**: Depends on Phase 2; engine before UI; UI gated by
  T021 `/frontend-design`
- **Phase 4 (US2 — P2)**: Depends on Phase 3 (uses `MineScreen`, the store
  action union from T018, the `MiningState` shape from T008, and the mining
  content from T012)
- **Phase 5 (US3 — P3)**: Depends on Phase 3 (the migration code under test was
  written in T015 / T016 / T017; `createInitialMiningState` deep-equality target
  was written in T014)
- **Phase 6 (Polish)**: Depends on US1 + US2 + US3 all complete; T042 (roadmap)
  is gated by T041 (`/ponytail-debt`) which is gated by T036–T040 (typecheck /
  lint / test / build / playtest)

### Within Phase 3 (US1)

- Engine chain: T008 → T009 → T010 → T011 (sequential — each depends on the
  prior's types)
- Content: T012 [P] with the engine chain (depends only on `src/lib/decimal.ts`,
  which is kept verbatim)
- T013 depends on T012 (`content/index.ts` re-exports `miningContent`)
- T014 depends on T008 + T013 (state factory uses model types + content lookup)
- T015 depends on T008 (schema uses `MiningState` shape)
- T016 depends on T014 + T015 (migration emits serialized fresh state)
- T017 depends on T016 (storage calls the migration chain)
- T018 depends on T008 + T011 + T013 (store uses model + resolver + content)
- Tests T019 + T020 [P] depend on T010 + T011 (test the resolver + extract
  stage)
- **HARD GATE T021** blocks all UI tasks below
- UI components T022 + T023 + T024 [P] (different files; all need T021's
  design-notes.md)
- T025 depends on T022 + T023 + T024 (composes them)
- T026 depends on T025 (App mounts MineScreen)
- T027 depends on T026 (smoke test renders App)

### Within Phase 4 (US2)

- T028 depends on Phase 3 complete (uses `MiningState` + `MiningContent`)
- T029 depends on T028 (store wires the new reducers)
- T030 depends on T029 + US1 T024 (extends Inventory.tsx with Sell All dispatch)
- T031 (new file) — independent of T030 (different file); depends on T028
- T032 depends on T031 (MineScreen slots ToolPanel)
- T033 [P] depends on T028 (different file from T029–T032)
- T034 depends on T032 (smoke test exercises sell + buy flows end-to-end)

### Within Phase 5 (US3)

- T035 depends on T014 + T015 + T016 + T017 (single test file exercising the
  existing migration code from US1)

### Within Phase 6

- T036, T037, T038, T039 can run sequentially (they're verification steps)
- T040 depends on T036–T039 (no point playtest-ing a broken build)
- T041 (HARD GATE) depends on T036–T040 (don't sweep debt on a broken codebase)
- T042 (final ledger) depends on T041 (don't claim ✅ Implemented while debt
  is unswept)

### Parallel Opportunities

- All 5 Phase 2 deletions (T003–T007) — different files, no order dependency,
  all marked [P]
- T012 [P] with T008–T011 in US1 (content authoring runs alongside engine
  types)
- T019 + T020 [P] (different test files in US1)
- T022 + T023 + T024 [P] (different UI component files in US1, after T021)
- T033 [P] (different file from T029–T032 in US2)

---

## Parallel Example: Phase 2 — Hard Reset

```bash
# All five deletion tasks touch disjoint file sets — run concurrently:
T003: git rm src/engine/{combat,resolver,encounters,leveling,progression,stats,skills,preview,tick,actions,validate,state,model}.ts
T004: git rm src/content/{archetypes,enemies,skills,tower,tuning}.ts
T005: git rm src/ui/components/{AttributeAllocator,CharacterPanel,CombatView,CompactPlayerStatus,NavRail,ResourceSummary,SettingsMenu,SkillsPanel,SpiritStonesCounter,ZoneBanner,ZonePreview}.tsx
T006: git rm src/ui/screens/{HomeScreen,SkillsScreen,StatsScreen,TowerScreen,types}.tsx
T007: git rm tests/unit/{actions,combat,content,encounters,leveling,migrate,preview,progression,resolver.seam,resolver,skills,stats,validate}.test.ts tests/unit/fixtures/{dynamicContent,saveStates}.ts
```

## Parallel Example: User Story 1 — Engine + Content + Tests

```bash
# After T011 lands, run resolver and stage tests in parallel:
T019: npm run test -- tests/unit/mining/resolver.test.ts
T020: npm run test -- tests/unit/mining/extract.stage.test.ts

# After T021's design-notes.md is committed, draft the three leaf UI components in parallel:
T022: src/ui/components/VeinPanel.tsx
T023: src/ui/components/SwingButton.tsx
T024: src/ui/components/Inventory.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 (Setup) → Phase 2 (Hard Reset) → Phase 3 (US1)
2. **STOP and VALIDATE**: typecheck + lint + test + build all green; smoke test
   confirms swing → ore + vein deltas; replay determinism verified
3. **Demoable surface**: a fresh game where the player can click → swing → see
   ore accumulate → see vein deplete in 50–100 swings. No sell, no upgrade —
   but the architectural seams (pure resolver, seeded RNG, Decimal math,
   keyed-yield seam, v5 save shape) are all in place

### Incremental Delivery

1. Setup + Hard Reset + US1 → Tier 0 click loop is demoable (MVP)
2. + US2 → Tier 0 progression loop is demoable (extract → sell → upgrade)
3. + US3 → Returning-player safety verified; no-crash guarantee across every
   legacy save version + corrupt input
4. + Polish (Phase 6) → All Constitution v2.0.0 gates green; roadmap reflects
   shipped reality; M-001…M-006 ✅

### Sequential by Default

This feature has only one developer-of-record per task ordering; parallel
team scaling is not required. The `[P]` markers are advisory for the rare
case where two unrelated [P] tasks could be hand-batched in one tool turn.

---

## Notes

- `[P]` = different files, no dependency on incomplete tasks
- `[Story]` label = US1 / US2 / US3 (omitted on setup, hard-reset, polish
  tasks) for traceability
- **Tests are mandatory** per Constitution IV (deterministic engine MUST be
  unit-tested) and X gate 6 (one runnable check per non-trivial logic). The
  unit test set is exactly what `plan.md` §"Scale/Scope" enumerates: 4 new
  mining test files (`resolver`, `extract.stage`, `economy`, `migrate.v4tov5`)
  + 1 rewritten smoke (`tests/smoke/app.test.tsx`)
- **No new dependencies** — Vitest, TypeScript 5.5, React 18, Vite 5,
  `break_infinity.js` 2 are the entire stack (Principle X rung 4)
- **Files kept verbatim**: `src/lib/{decimal,format,viewport}.ts`,
  `src/engine/rng.ts`, `src/ui/styles.css`, `src/main.tsx`, `tests/setup.ts`,
  `tests/unit/{format,rng,viewport}.test.ts`
- **Files extended (kept and rewritten/edited, NOT deleted)**:
  `src/engine/save/schema.ts` (T015), `src/engine/save/migrate.ts` (T016),
  `src/engine/save/storage.ts` (T017)
- **HARD GATE T021** (`/frontend-design`) is BINDING: no UI code (T022–T027
  in US1; T030–T032 + T034 in US2) may land before `design-notes.md` exists.
  Git history MUST show `design-notes.md` committed before any of those files
- **HARD GATE T041** (`/ponytail-debt`) is BINDING: the roadmap update
  (T042) MUST NOT land while unresolved `ponytail:` comments remain in
  code this feature introduced
- **Post-implementation extension hooks** (`obsidian-mind log-implement` +
  `git commit-push`) fire automatically via `.specify/extensions.yml` after
  `/speckit.implement` completes — not separately tasked here
- **Constitution v2.0.0 compliance**: every principle is satisfied by the task
  ordering — I (SDD: tasks follow spec + plan); II (data-driven: T012 authors
  content, engine consumes generically); III (Decimal everywhere: T008 / T012 /
  T015 enforce); IV (determinism: T010 / T019 enforce; no `Math.*` / `Date.*`
  in pure engine); V (versioned saves: T015 / T016 / T017 / T035 enforce); VI
  (slices: US1 / US2 / US3 ship independently); VII (player-respect: no dark
  patterns introduced); VIII (vault: handled by extension hooks); IX (tiered
  agents: planning at Opus, implementation at Sonnet, mechanical commands at
  Haiku per plan); X (ponytail: hard reset deletes legacy; chain-collapse
  migration; T041 sweeps debt); XI (extraction: T010 / T011 enforce one pure
  resolver over ordered stages; no combat anywhere); XII (frontend gate: T021
  enforces)
