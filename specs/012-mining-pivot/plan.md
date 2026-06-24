# Implementation Plan: Mining Pivot MVP — Broke Miner (Tier 0)

**Branch**: `012-mining-pivot` | **Date**: 2026-06-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-mining-pivot/spec.md`

## Summary

This plan executes the **hard-reset pivot** from combat RPG to mining game per
Constitution v2.0.0. It ships Tier 0 MVP (roadmap §3 — M-001…M-006): one mine,
one depleted vein, one resource channel (`ore`), three pickaxe tiers, click-to-swing
extraction through a single pure pipeline, sell-for-credits, tool upgrades, and the
**v4 → v5 save migration** that discards all legacy combat state and seeds a fresh
starter mine.

The implementation is a **HARD RESET**: combat engine + content + UI files are
**DELETED**, not parked side-by-side. Every legacy save (v1/v2/v3/v4) routes through a
single shared `discardAndSeed` step to land on a fresh v5 starter state — this is the
documented pivot semantics per FR-018 (Constitution V's "never lose progress" is
intentionally rescoped for this one migration). The deterministic engine plumbing
(seeded RNG, Decimal wrapper, save envelope shape, autosave loop, whiteboard CSS
theme) is **reused as-is**.

Three vertical slices, P1 → P2 → P3 (Constitution VI):

- **US1 (P1)** — Click-to-swing extracts ore from a depleting vein via one pure
  `resolve(action, site, content, rng)` over an ordered list of pure stages with
  **exactly one stage today (`extract`)** (Principle XI).
- **US2 (P2)** — Sell all ore + buy next pickaxe tier; two pure reducers in
  `src/engine/economy.ts`.
- **US3 (P3)** — v4 → v5 migration discards legacy combat, seeds fresh starter mine,
  with graceful degradation for corrupt / unknown-version saves.

UI implementation is **gated by Principle XII**: `/frontend-design` MUST be invoked
**once, before any UI component code is written**; output captured verbatim in
`specs/012-mining-pivot/design-notes.md` as the binding design decision.
**Post-implementation `/ponytail-debt` MUST run** (Principle X gate 7); every
`ponytail:` comment introduced by this feature is either resolved + comment deleted,
or promoted to a tracked TODO referencing the future spec that will close it.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) — unchanged.

**Primary Dependencies**: React 18, Vite 5, break_infinity.js 2 — **no new dependency**
added or removed (Principle X rung 4: zero npm additions). Testing: Vitest 2.

**Storage**: Browser `localStorage`, single JSON save envelope; **bump
`CURRENT_SAVE_VERSION` 4 → 5**. New `migrateV4toV5(env)` discards combat state and
seeds a fresh starter mine; the chain registers the same shared discard step for
v1/v2/v3 so any legacy save lands on v5 in one hop.

**Testing**: Vitest. The existing 178 combat tests are **DELETED** in implementation
(legacy code is being removed, not preserved). New mining tests:
`tests/unit/mining/{resolver,extract.stage,economy,migrate.v4tov5}.test.ts`.
Smoke test rewritten at `tests/smoke/app.test.tsx` for the MineScreen.

**Target Platform**: Web (evergreen browsers); offline-capable single-player; unchanged.

**Project Type**: Single project — TS + React + Vite (existing layout).

**Performance Goals**: 60 fps UI maintained; per-swing extraction is O(1); no
per-frame game loop in MVP (one click = one swing, no auto-mining). Save load +
migration is constant time (the discard step ignores legacy input entirely).

**Constraints**: Pure deterministic engine — **no `Date.now()` and no `Math.random()`
anywhere in `src/engine/`**; time is the `nowMs` input, randomness flows through
`RngState` from `src/engine/rng.ts` (Principle IV). All gameplay numbers are
`Decimal` (Principle III); native `number` only for tier indices and UI formatting.
No `Math.*` arithmetic on gameplay values.

**Scale/Scope**: ~17 source files added (engine/mining + content + UI), ~24 source
files DELETED (combat engine + content + UI), ~5 source files REWRITTEN (model,
state, save/schema, save/migrate, store), ~2 files EDITED (save/storage, App). 14
combat unit tests + 1 smoke test deleted/replaced; 4 mining unit tests added; 1
smoke test rewritten. **Net diff shrinks** (the codebase is smaller after this
slice than before).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see end).*

| # | Principle | Status | Rationale |
|---|-----------|--------|-----------|
| I | Spec-Driven Development | ✅ PASS | `spec.md` frozen (FR-001–024, SC-001–010, requirements checklist clean); this plan precedes code; no behavior change without a spec. |
| II | Data-Driven, Open-Ended Content | ✅ PASS | The starter mine, depleted-ore-vein node type, three pickaxe tiers (id, displayName, yieldMin, yieldMax, upgradeCost, prereq), and 1-credit-per-ore sell price are authored in **`src/content/mining.ts`**. Adding a new tier, vein, or yield channel is a data-only edit; **zero per-tier or per-resource branches** in `src/engine/`. |
| III | Arbitrary-Precision Numbers Everywhere | ✅ PASS | `ore`, `credits`, `remaining`, `yieldMin`/`Max`, `upgradeCost`, `sellPrice` are all `Decimal` via `src/lib/decimal.ts` (the sole break_infinity.js importer). Native `number` only for content tier indices and UI display formatting via `src/lib/format.ts` (FR-024). |
| IV | Deterministic, Seedable, Testable Engine | ✅ PASS | One pure `resolve(action, site, content, rng)` in `src/engine/mining/resolver.ts`; `rng: RngState` threaded through state. **No `Math.random()` / `Date.now()` inside any pure function**; existing seeded `src/engine/rng.ts` reused for `rollDecimal(rng, min, max)`. Yields are bounded by content `[yieldMin, yieldMax]` and clamped by vein `remaining` (FR-003/004). Same `(state, swing-sequence, seed)` → byte-identical outcome (SC-003). |
| V | Save Compatibility & Versioned State | ✅ PASS | `CURRENT_SAVE_VERSION` bumped 4 → 5. New `migrateV4toV5(env)` discards legacy combat state and seeds a fresh mine; v1/v2/v3 route through the same shared discard step so the chain still accepts every previously-shipped version without crashing (FR-018). Corrupt JSON / missing fields / unknown future versions degrade gracefully to a fresh v5 starter state via the existing `storage.ts` try/catch boundary (FR-019 / SC-009). **FR-018 intentionally re-scopes "never lose progress" for this one migration step only**, per the Constitution v2.0.0 pivot ADR and roadmap Decision Log (2026-06-21); downstream migrations (v5 → v6 and beyond) revert to the standard rule. Not a violation — a constitutional amendment in effect. |
| VI | Incremental, Independently-Shippable Slices | ✅ PASS | Three prioritized user stories. **US1 alone is a viable MVP**: click extracts ore from a depleting vein, payoff is visible without sell/upgrade. **US2** adds the sell + upgrade loop on top of US1's state. **US3** adds returning-player safety (independent of US1/US2 which work from a fresh state). Each is independently testable per the Independent Test sections in `spec.md`. |
| VII | Player-Respecting Design | ✅ PASS | No dark patterns; honest numbers (yields bounded; sell math exact; upgrade costs from content with no hidden multipliers); offline-capable; single-player; no monetization; no tracking. The v4 wipe is documented pivot semantics announced in the constitution + roadmap ADRs — the player retains no progress because the game itself has changed, and the change was governance-amended at v1.6.0 → v2.0.0. |
| VIII | Project Knowledge Lives in Obsidian | ✅ PASS | Optional `obsidian-mind.log-plan` hook surfaces after this plan (deferred to user trigger). Per-user-story vault updates and any decision/pattern/gotcha notes captured at implement time per the `work/active/012-mining-pivot.md` cadence. |
| IX | Model-Tiered Agent Delegation | ✅ PASS | Planning authored at Opus tier (this file). Implementation routes content-data and test-edit work to Sonnet; mechanical `npm run typecheck` / `lint` / `test` runs to Haiku. No constitutional impact. |
| X | Ponytail — Lazy-by-Default Minimalism | ✅ PASS | Hard reset **deletes** legacy code rather than parking it side-by-side (smallest active surface; fewest files; shortest diff). Migration chain **collapses v1/v2/v3/v4 → v5 into one shared discard step** (the intermediate combat shapes those legacy migrations used to produce would be discarded by v4 → v5 anyway — ponytail rung 1: YAGNI). **No new dependency** (rung 4). Reuses `src/engine/rng.ts`, `src/lib/{decimal,format,viewport}.ts`, the save envelope shape, the autosave cadence, and `src/ui/styles.css` (whiteboard theme) unmodified. Deliberate shortcuts marked with `ponytail:` comments naming the ceiling + upgrade path. **Post-implementation `/ponytail-debt` MUST run** over every changed file; introduced `ponytail:` comments are either resolved + comment deleted, or promoted to tracked TODOs referencing a future spec. The feature does not close while unresolved `ponytail:` comments remain in code it introduced. |
| XI | Composable, Data-Driven Extraction (Mining) | ✅ PASS | One pure `resolve(action, site, content, rng)` over an **ordered list of pure stages** — **exactly ONE stage today (`extract`)**. Tools, nodes, sell price, costs, yield ranges are **declarative content** in `src/content/mining.ts`. Extractable yield is a **keyed channel map** with one channel today (`ore`); future channels (gas, crystal, isotope) add as **additive keys**, never schema rewrites. Inventory shares the same keyed-map shape (Principle XI seam). **No combat code anywhere in the active codepath**: zero HP / attack / defence / enemy / AI / tower / floor symbols reachable from the v5 mount path. |
| XII | Frontend-Design Skill Gate | ✅ PASS | **`/frontend-design` MUST be invoked once, before any UI component or CSS code is written**, covering MineScreen + VeinPanel + SwingButton + Inventory + ToolPanel in a single pass. Output captured **verbatim** in `specs/012-mining-pivot/design-notes.md` as the binding design decision for this slice's UI work. No component file lands before the gate runs; any UI code authored without the gate active MUST be reverted. The whiteboard CSS theme tokens from spec 002 are reused unmodified (FR-021), so no theme/typography work is in this slice. |

**Result: PASS** — no violations. Complexity Tracking left empty.

## Hard Reset Scope (deletes + rewrites)

A hard reset is what the user mandated; this is the smallest active surface that
satisfies the pivot. Files are grouped by action:

**DELETED** (combat engine):
`src/engine/combat.ts`, `encounters.ts`, `resolver.ts`, `leveling.ts`,
`progression.ts`, `stats.ts`, `skills.ts`, `preview.ts`, `tick.ts`, `actions.ts`,
`validate.ts`.

**REWRITTEN** (engine + state + save):
- `src/engine/model.ts` → mining types only (`MiningState`, `MineState`, `SiteState`,
  `KeyedYield`; re-export `RngState`).
- `src/engine/state.ts` → `createInitialMiningState(content, nowMs)`.
- `src/engine/save/schema.ts` → `CURRENT_SAVE_VERSION = 5`; `SerializedMiningState`;
  `(de)serialize`.
- `src/engine/save/migrate.ts` → `MIGRATIONS = { 1: ..., 2: ..., 3: ..., 4: migrateV4toV5 }`
  via shared `discardAndSeed`. Existing `reconcileWithContent` DELETED (was combat-only;
  MVP mining state needs no content reconciliation).
- `src/content/index.ts` → exports `MiningContent` built from `./mining`.
- `src/state/store.ts` → `Action = { swing | sellAll | buyUpgrade | tick | reset }`.

**EDITED**:
- `src/engine/save/storage.ts` → drop `settleSkills` / `reconcileWithContent` imports;
  load uses `createInitialMiningState`. Try/catch graceful degradation unchanged.
- `src/ui/App.tsx` → mounts MineScreen only (no NavRail / no settings / no other screens
  for this single-surface MVP). Whiteboard `.sketch-frame` wrapper + viewport scale logic
  reused.
- `src/main.tsx` → no change (still mounts `<App/>`).

**DELETED** (combat content): `src/content/{archetypes,enemies,skills,tower,tuning}.ts`.

**DELETED** (combat UI components):
`src/ui/components/{AttributeAllocator,CharacterPanel,CombatView,CompactPlayerStatus,NavRail,ResourceSummary,SettingsMenu,SkillsPanel,SpiritStonesCounter,ZoneBanner,ZonePreview}.tsx`.

**DELETED** (combat UI screens):
`src/ui/screens/{HomeScreen,SkillsScreen,StatsScreen,TowerScreen,types}.tsx`.

**KEPT verbatim**:
`src/engine/rng.ts`, `src/lib/{decimal,format,viewport}.ts`, `src/ui/styles.css`.

**Tests — DELETED**:
`tests/unit/{actions,combat,content,encounters,leveling,preview,progression,resolver.seam,resolver,skills,stats,validate,migrate}.test.ts` and
`tests/unit/fixtures/{dynamicContent,saveStates}.ts`.

**Tests — KEPT**:
`tests/setup.ts`, `tests/unit/{format,rng,viewport}.test.ts`.

**Tests — REWRITTEN / ADDED**:
- `tests/smoke/app.test.tsx` — REWRITTEN for MineScreen.
- `tests/unit/mining/resolver.test.ts` — seeded RNG → bounded yield; depletion behavior.
- `tests/unit/mining/extract.stage.test.ts` — stage purity; content-driven yields; clamp logic.
- `tests/unit/mining/economy.test.ts` — sell math; upgrade purchase math (Decimal-safe).
- `tests/unit/mining/migrate.v4tov5.test.ts` — rich v4 → fresh mine; v1/v2/v3 same;
  corrupt JSON; future-version > v5 → fresh starter.

## Project Structure

### Documentation (this feature)

```text
specs/012-mining-pivot/
├── plan.md              # This file (/speckit.plan)
├── research.md          # Phase 0 — resolver shape, migration scope, hard-reset boundaries
├── data-model.md        # Phase 1 — v5 state shape, mining content schema, runtime extraction context
├── quickstart.md        # Phase 1 — validation scenarios mapped to SC-001..SC-010
├── design-notes.md      # Phase XII gate output (created at /frontend-design invocation — implement phase)
├── contracts/
│   ├── mining-resolver.md   # Phase 1 — resolve(action, site, content, rng); stage interface
│   ├── economy.md           # Phase 1 — sellAll, buyUpgrade reducers
│   ├── save-migration.md    # Phase 1 — migrateV4toV5; v5 envelope + state shape
│   └── mining-content.md    # Phase 1 — declarative content schema (Mine, NodeType, PickaxeTier)
├── checklists/
│   └── requirements.md  # Spec quality checklist (complete)
└── tasks.md             # Phase 2 (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── index.ts          # REWRITTEN: re-exports MiningContent built from ./mining
│   └── mining.ts         # NEW: starter mine, depleted-ore-vein, 3 pickaxe tiers, yield ranges,
│                         #      sell price — all expressed as Decimal-typed authoring helpers
├── engine/
│   ├── rng.ts            # KEPT: seeded PRNG reused verbatim
│   ├── model.ts          # REWRITTEN: MiningState, MineState, SiteState, KeyedYield, RngState (re-export)
│   ├── state.ts          # REWRITTEN: createInitialMiningState(content, nowMs)
│   ├── economy.ts        # NEW: sellAll(state, content), buyUpgrade(state, content) — pure reducers
│   ├── mining/
│   │   ├── extractable.ts        # NEW: SiteState, Extractable runtime view, KeyedYield types
│   │   ├── resolver.ts           # NEW: resolve(action, site, content, rng); EffectStage type;
│   │   │                         #      actionStages: { swing: [extract] }
│   │   └── stages/
│   │       └── extract.ts        # NEW: the one MVP stage (rollDecimal → clamp → decrement)
│   └── save/
│       ├── schema.ts     # REWRITTEN: SAVE_VERSION = 5; SerializedMiningState; (de)serialize
│       ├── migrate.ts    # REWRITTEN: MIGRATIONS = { 1: discardAndSeed, 2: discardAndSeed,
│       │                 #            3: discardAndSeed, 4: migrateV4toV5 } — all share the same body
│       └── storage.ts    # EDITED: drop combat imports; load uses createInitialMiningState;
│                         #         try/catch graceful degradation unchanged
├── state/
│   └── store.ts          # REWRITTEN: Action = { swing | sellAll | buyUpgrade | tick | reset }
├── lib/
│   ├── decimal.ts        # KEPT
│   ├── format.ts         # KEPT
│   └── viewport.ts       # KEPT
├── ui/
│   ├── App.tsx           # REWRITTEN: mounts MineScreen only; whiteboard wrapper + viewport reused
│   ├── styles.css        # KEPT verbatim (FR-021)
│   ├── components/
│   │   ├── VeinPanel.tsx      # NEW: vein remaining count + depletion indicator (XII gate)
│   │   ├── SwingButton.tsx    # NEW: big swing button + last-swing yield display (XII gate)
│   │   ├── Inventory.tsx      # NEW: ore counter + credits + Sell All button (XII gate)
│   │   └── ToolPanel.tsx      # NEW: current pickaxe + next-tier upgrade + Buy or top-tier affordance (XII gate)
│   └── screens/
│       └── MineScreen.tsx     # NEW: composes VeinPanel + SwingButton + Inventory + ToolPanel
└── main.tsx              # KEPT: still mounts <App/>

tests/
├── setup.ts              # KEPT
├── smoke/
│   └── app.test.tsx      # REWRITTEN: MineScreen renders; swing increments ore + decrements vein;
│                         #            sell zeroes ore + adds credits; upgrade swaps pickaxe + deducts
└── unit/
    ├── format.test.ts    # KEPT
    ├── rng.test.ts       # KEPT
    ├── viewport.test.ts  # KEPT
    └── mining/
        ├── resolver.test.ts          # NEW: seeded RNG → bounded yield, depletion to zero, no negatives
        ├── extract.stage.test.ts     # NEW: stage purity, content-driven yields, clamp on near-empty vein
        ├── economy.test.ts           # NEW: sellAll round-trip exact; buyUpgrade affordable/insufficient/top-tier
        └── migrate.v4tov5.test.ts    # NEW: rich v4 → fresh starter; v1/v2/v3 → same; corrupt JSON →
                                       #      fresh; > v5 → fresh; deterministic seed
```

**Structure Decision**: Single-project TS + React + Vite (existing layout). The
mining engine is a **sub-namespace** at `src/engine/mining/` so the resolver + stages
co-locate while cross-cutting pure reducers (`economy.ts`, `state.ts`, `model.ts`,
`save/`) stay at the top level — mirroring how feature 009 introduced the combat
resolver next to actions.ts. **UI is one screen, four panels**: per Constitution X
the MVP needs no nav rail, no settings menu re-mount, no second screen — the entire
playable surface (Mine view + Tool panel) fits inside MineScreen. The
`src/engine/mining/` subfolder is the **seam for future tiers**: Tier 1 adds stages
under `mining/stages/` (`refine.ts`, `hazard.ts`, `automation.ts`), never edits the
resolver shape.

## User Story Slice Plan

Implementation follows the spec's P1 → P2 → P3 ordering. Each slice is
independently shippable, each closes a contract, each gets at minimum one unit test.
The UI work for **all three slices** is preceded by the **single `/frontend-design`
invocation** in Slice 1 — one gate covers the whole MVP UI surface; no second gate
is required for US2/US3 because they extend the same screen the gate authored.

### Slice 1 — US1 (P1) Click-to-swing → ore from depleting vein

Engine before UI. Build the resolver + content + save shape so the swing intent has
a destination before any pixel is committed.

1. `src/engine/rng.ts` — verified reused as-is (no change).
2. `src/engine/model.ts` — REWRITE to mining types only.
3. `src/engine/mining/extractable.ts` — `SiteState`, `Extractable` runtime view, `KeyedYield`.
4. `src/engine/mining/resolver.ts` — `resolve(action, site, content, rng)` over ordered stages.
5. `src/engine/mining/stages/extract.ts` — the one MVP stage.
6. `src/content/mining.ts` — starter mine, vein, three pickaxe tiers, sell price.
7. `src/content/index.ts` — export `MiningContent`.
8. `src/engine/state.ts` — `createInitialMiningState`.
9. `src/engine/save/schema.ts` — REWRITE to v5; `SerializedMiningState`; `(de)serialize`.
10. `src/engine/save/migrate.ts` — REWRITE: chain collapse (Slice 3 leans on this too).
11. `src/engine/save/storage.ts` — EDIT: drop combat imports.
12. `src/state/store.ts` — REWRITE: `Action` union; `swing` dispatch.
13. Tests: `tests/unit/mining/{resolver,extract.stage}.test.ts`.
14. **GATE: invoke `/frontend-design` ONCE** — produce
    `specs/012-mining-pivot/design-notes.md` covering MineScreen + VeinPanel +
    SwingButton + Inventory + ToolPanel layout, typography, and interaction patterns
    in one pass. **NO UI code before this gate.**
15. UI: `src/ui/screens/MineScreen.tsx`, `src/ui/components/{VeinPanel,SwingButton,Inventory}.tsx`,
    `src/ui/App.tsx` REWRITE. Atomic with legacy UI delete.
16. Delete legacy combat engine + content + UI files in the same diff (the new files
    landing make them unreachable; deleting them keeps the active surface honest).
17. Smoke: `tests/smoke/app.test.tsx` REWRITTEN.

**Done when**: SC-001 (5s to first swing), SC-002 (yield bounds), SC-003
(deterministic replay), SC-004 (50–100 swings to deplete), SC-008 (no combat UI
reachable) pass. US1 Acceptance Scenarios 1–4 + Edge cases (over-roll clamp, vein 0
no-op) green.

### Slice 2 — US2 (P2) Sell ore + buy upgrade

Engine work is small (two pure reducers). UI extends the design produced in Slice 1's
gate — no second `/frontend-design` invocation required because the MVP UI was
designed end-to-end in one pass.

1. `src/engine/economy.ts` — `sellAll(state, content)`, `buyUpgrade(state, content)`.
   Pure; no RNG; reject paths (empty inventory; insufficient credits; top-tier owned)
   return state unchanged.
2. `src/state/store.ts` — wire the `sellAll` and `buyUpgrade` action cases (action
   union already in place from Slice 1).
3. UI: `src/ui/components/ToolPanel.tsx`; `Inventory.tsx` gets the Sell All button
   (drafted in Slice 1's design notes).
4. Tests: `tests/unit/mining/economy.test.ts`.

**Done when**: SC-006 (sell math round-trip; no drift even at large N), SC-007
(monotonic, ratio in `[2.0, 3.0]`), and all US2 Acceptance Scenarios 1–5 + Edge cases
(empty-inventory sell no-op; exact-cost upgrade; top-tier no-Buy) green.

### Slice 3 — US3 (P3) v4 → v5 migration + graceful degradation

No UI work. Engine + tests only. Migration is already wired in Slice 1 (the chain
collapse is one change made atomically with the schema rewrite); Slice 3 is **the
test slice** that proves the migration behaves correctly across every legacy version
and corruption case.

1. Migration code: already in place from Slice 1 (`src/engine/save/migrate.ts`).
2. Tests: `tests/unit/mining/migrate.v4tov5.test.ts`. Test envelopes:
   - Rich v4 (populated `activeRun`, allocated `skills`, accrued `spiritStones`, dao
     attributes, lifetime stats) — verify the loaded state is byte-identical to a
     fresh starter mine, with no legacy fields present.
   - v1, v2, v3 envelopes — verify the chain accepts each and lands on the same
     fresh starter state.
   - Corrupt JSON blob — verify `loadGame` falls back to `createInitialMiningState`.
   - Envelope with `version: 99` — same graceful fallback.
   - v5 round-trip — `toEnvelope(state, t) → JSON → loadGame(now)` is
     byte-identical for a mid-game state (partially-depleted vein, mid-inventory,
     some credits, mid-tier pickaxe, non-zero RNG counter).

**Done when**: SC-005, SC-009, SC-010 pass; US3 Acceptance Scenarios 1–4 green; the
existing `storage.ts` load boundary swallows every failure to fresh state with no
error propagated past the boundary.

### Post-implementation gates (Constitution VIII + X + ledger)

1. **`/ponytail-debt` MUST run** over all changed files (Principle X gate 7). Every
   `ponytail:` comment introduced by this feature is either:
   - (a) resolved → simplification applied → comment deleted, or
   - (b) promoted to a tracked `// TODO(<future-spec>):` referencing the spec that
     will close it, preserving the original ceiling + upgrade-path text.
   The feature **does not close** while unresolved `ponytail:` comments remain in
   code it introduced. Pre-existing `ponytail:` comments in files this feature did
   not touch are out of scope.
2. Update `.specify/memory/roadmap.md`: mark M-001…M-006 ✅ Implemented; bump the
   header "Save/Schema version" to 5; advance "Current spec" to the next-up
   feature.
3. Update `kb/click-kb` vault per Constitution VIII: write
   `work/active/012-mining-pivot.md` with per-user-story completion notes; append any
   new decisions to `brain/Key Decisions.md`, patterns to `brain/Patterns.md`, and
   gotchas to `brain/Gotchas.md`.
4. `.specify/extensions.yml` `after_implement` hooks fire as registered
   (obsidian-mind `log-implement` + git `commit-push` forced).

## Complexity Tracking

> No Constitution violations — Complexity Tracking left empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

**FR-018 note** — the intentional re-scoping of Principle V's "never lose progress"
for the v4 → v5 step is recorded as the Constitution v2.0.0 pivot ADR and roadmap
Decision Log entry (2026-06-21). It applies to this one migration step only; v5 → v6
and beyond revert to the standard rule. This is **not a constitutional violation**,
it is a **constitutional amendment in effect** — documented in the ADR, not here.

## Post-Design Constitution Re-Check

Re-evaluated after Phase 1 (data-model, contracts, quickstart): **still PASS**. No
new dependencies introduced. Engine remains pure, `Decimal`-typed, and seeded-RNG-only.
Save shape is small (one envelope field per mine + tool + inventory + credits +
rng) and migratable. Content schema is **additive** by construction — new yield
channels are additive keys in `KeyedYield`; new stages are additive entries in
`actionStages`; new pickaxe tiers / mines / nodes are additive content entries.
Principle XII sequencing is preserved — `design-notes.md` is created at gate
invocation **before** any component edit. Principle X post-implement debt sweep is
scheduled as a mandatory pre-close step. No new complexity to justify.
