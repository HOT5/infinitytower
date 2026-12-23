# Implementation Plan: Drills (MVP Step 2 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task; the implement step follows the
row shape: feature branch `HOT5/063-drills` + PR into `coal-era`) | **Date**: 2026-12-23 |
**Spec**: [spec.md](./spec.md) (commit `6d2d309` — Q1–Q3 resolved)

**Owner resolutions (binding, 2026-12-23)** — recorded per the dispatch ("where an Open
Question matches an owner answer, the owner answer WINS"): **Q1** (coal sellability) — drill-dug
coal goes into the SAME fuel-bound coal channel and is never sold; 062's FR-015 sell-safety
stays (the spec's recorded choice stands; the specify brief's "sellable" note was wrong).
**Q2** (rationing) — full-speed in purchase order until supply runs out, surplus drills stop
with a stated reason (the spec's recorded choice stands) PLUS the owner's addition: stopped
drills MUST auto-restart when power returns, no manual re-enable. **Q3** (legacy) — drills
coexist with the untouched auto-miner/shaft machinery: no vein contact, no depletion, no shaft
assignment, robots unchanged. **Addition 4** — a test proving the recovery loop (tap → coal →
generator fuel → power → drills auto-restart → dig) is REQUIRED (named in contract §7,
research R9, quickstart §2).

## Summary

Row 063 closes the coal era's loop: drills claim power and dig coal, so the mine keeps mining
without taps, and a drill with no power visibly stops and says why on screen. The drill system
extends the 062 power module (`src/engine/power.ts`) — one authored `DrillDef` entry (1 power/s
draw, 3 coal/s dig, price `10 × 1.15^drills owned`, starter 0) plus a `starterDrills` tuning
knob; settlement is a pure `settleDrills` chained after `settleGenerators` in the existing rAF
`tick` fan-out with the same elapsed input; rationing is the owner-confirmed floor rule —
running = min(owned, floor(supply ÷ draw)) over the derived post-burn supply — and the stopped
state is DERIVED, never persisted, which makes auto-restart automatic by construction (owner
addition 2). `drillCount` rides the existing OPTIONAL `mine.power` slice as an optional field
with graceful default 0 (no schema bump, no migration — FR-007); drill coal lands in the
fuel-bound coal channel behind 062's unchanged sell guards (a regression test proves it,
SC-008); the UI extends PowerPanel (real Used/s, drill count, dug/s, stopped-drill state with
its reason, drill buy control — pixels are the `/frontend-design` gate's call). Design
decisions R1–R9 are recorded in [research.md](./research.md); the binding contract is
[contracts/drill-engine.md](./contracts/drill-engine.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only (Decimal `.pow()` for the price curve, `.floor()` for the allocation — both
verified present, research R3/R4); no new npm packages (Ponytail rung 4)

**Storage**: localStorage save, `SAVE_KEY = "infinity-tower/coal-era-save"`, `CURRENT_SAVE_VERSION`
stays **20** — `drillCount` joins the existing OPTIONAL `mine.power` slice with a graceful
parse default; NO migration, NO version bump (FR-007; fresh-key sandbox decision, migration
deferred to merge time)

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. New suites
`tests/unit/mining/drills.test.ts` (incl. the REQUIRED recovery-loop test, owner addition 4)
+ `tests/unit/ui/PowerPanel.test.tsx` (FR-005a information content); validator branches in
`tests/unit/content/mining-content.test.ts`; `power.test.ts` audited (expected green
unmodified — `drillCount` optional, no 062 fixture owns a drill). Local gates: `typecheck`,
`lint`, `build`; optional dev-server observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged

**Project Type**: web app (idle mining game) — touches all four layers downward: `content/`
(DrillDef, `content.drills`, `starterDrills` knob, validators) → `engine/` (`power.ts` drill
extension; `model.ts` slice field; `state.ts` seeding; `save/schema.ts` parse/serialize) →
`state/` (tick fan-out chain, `buyDrill` action, `buyGenerator` preservation fix) → `ui/`
(PowerPanel readouts + stopped state + buy control, strip styles)

**Performance Goals**: 60 fps unchanged — settlement is O(1) per tick (scalar counters);
allocation is a handful of Decimal ops per settle; the UI adds read-only helper reads to the
existing strip render

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (elapsed is an input);
no hard-coded ore/drill id in engine logic (content refs only); no combat vocabulary (standing
smoke regex gate); coal never negative, never clamped on deposit, never sold by any sell path;
`loadGame` never throws; no persisted drill enabled/stopped flags (auto-restart is derivation —
contract §2); `autoMiner.ts`, resolver/stages, shaft/vein/backpack/durability/market math,
`migrate.ts` untouched (owner answer 3 / FR-013)

**Scale/Scope**: ~8 files — `power.ts` (drill settlement + helpers), `model.ts`, `state.ts`,
`schema.ts`, `store.ts`, `mining.ts` (content + validators), `PowerPanel.tsx`, `styles.css`;
2 new test files + 1 validator-case addition. No save-data migration, no content removal (49
ore entries pinned, unchanged), no autoMiner edit

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.1.0 — Principles I–XIII, VIII retired; the docs merge landed on `coal-era`, so this row
checks the full current set with no divergence note).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (commit `6d2d309`, all owner questions answered 2026-12-23); this plan + contract + tasks follow the mandated flow on the row's branch shape |
| II | Data-Driven Content | ✓ drill parameters are one `DrillDef` entry + one tuning knob (research R2); rebalance = data edit; drill coal reuses 062's authored `fuelBound` flag as-is — zero hard-coded ids in engine logic (contract §1) |
| III | Decimal Everywhere | ✓ coal, prices, dig rates, power amounts are Decimal via the wrapper, incl. the price-curve pow (062 R4 pattern) and the allocation floor (`Decimal.floor()`, research R3); native `number` only for the bounded drill count and time anchors |
| IV | Deterministic Engine | ✓ settlement/allocation/price/purchase are pure; elapsed is an input riding `lastTick`; no wall-clock or `Math.random()` under `engine/`; drills consume NO RNG (`state.rng` byte-identical); the floor allocation is exact Decimal arithmetic with a guarded native crossing (research R3); seeded tests assert exact outcomes (contract §7) |
| V | Save Compatibility | ✓ optional `drillCount` + graceful `parsePower` default + console.warn, never throws (FR-006); no version bump / no migration is the owner's binding sandbox decision on a fresh `SAVE_KEY` (FR-007); explicit serialize mapping (024 lesson); `loadGame` never throws; migration decision deferred to merge time |
| VI | Incremental Shippable Slices | ✓ US1 alone is the MVP (done-when: the mine runs without taps); US2 makes starvation/rationing honest (done-when: stopped + why on screen); US3 adds the spend sink; each independently testable (spec Constitution row VI) |
| VII | Player-Respecting Design | ✓ FR-004/FR-005 — stopped drills are visible with the reason stated (two distinct reasons), no silent zeros; auto-restart needs no player action (owner addition 2); honest numbers (Used/s reads the real helper); FR-011 keeps 062's fuel-stock protection over drill output |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = orchestrator tier (this chat); implementation routes per the matrix at the tasks step (Sonnet-tier code/tests, CI carries mechanical checks) |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: extend `power.ts` (062 R1's recorded seam) instead of a new module (R1); reuse the supply helper, the tick fan-out, the price-curve/counter/bounded-native patterns, the starved-strip precedent (R3/R4/R8); auto-restart is derivation — zero restart machinery (R3); one tuning knob, one content entry, no new deps; deferred-by-spec items (slider, drill types, offline settlement, legacy removal) are row-scoped, not shortcuts; `ponytail:` comments (scalar `drillCount` ceiling, R6) resolved via `/ponytail-debt` at implement |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — drills bypass extraction entirely (FR-002: no vein/site/RNG contact; contract §2 step 6); drill settlement is a pure pass beside the generator settlement in `power.ts`, not a resolver stage; no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-014 — the gate runs BEFORE any UI edit at implement time; this plan names the components and data (research R8: PowerPanel readouts, stopped-drill state + reason copy, Used/s real cell, drill buy control) but deliberately does not pre-decide pixels; engine/content-only parts are exempt |
| XIII | Power Allocation, Era Progression, Always-Visible Goals | ✓ this row makes allocation REAL: supply is finite (generator output, ZERO when starved), demand grows with every drill purchase, and the floor rule + stated stop reasons put "who gets the power" on screen — the choice the slider (row 064) formalizes. Power stays a flow (nothing stock-like stored). The goal (drill output → more power → the era's loop) stays always visible; nothing is buried or countdown-driven |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 063 updated at
implement; ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before UI
work; the recovery-loop test (owner addition 4) green in CI.

## Project Structure

### Documentation (this feature)

```text
specs/063-drills/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, commit 6d2d309 — owner answers recorded in this plan)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — content entities, state slice, transitions (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass)
├── contracts/
│   └── drill-engine.md  # Phase 1 — power.ts drill contract §§1–7 (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + DrillDef + content.drills (1 entry: coal-drill);
│                                #   + tuning.starterDrills (0); validator blocks (drills, knob)
├── engine/
│   ├── power.ts                 # drill extension: settleDrills (contract §2), drillsRunning /
│   │                            #   drillsStopped / drillStopReason / powerUsedPerSec /
│   │                            #   drillDigPerSec (§3), drillPrice / buyDrill (§4),
│   │                            #   + buyGenerator preservation fix (§4 rule)
│   ├── model.ts                 # PowerState.drillCount?: number (OPTIONAL field, FR-006)
│   ├── state.ts                 # fresh seed: power { generatorCount, drillCount: starterDrills }
│   └── save/schema.ts           # SerializedMineState.power.drillCount?; parsePower default +
│                                #   warn; explicit serialize mapping. NO version bump, NO migrate.ts change
├── state/store.ts               # + buyDrill action/case; tick: settleDrills chained after
│                                #   settleGenerators (same elapsedMs — research R5)
└── ui/
    ├── components/PowerPanel.tsx  # Used/s real helper; drill count / dug/s / stopped state +
    │                              #   reason; drill buy control (gate-decided look)
    └── styles.css                 # stopped-drill + drill-buy treatments (gate's call)

tests/
├── unit/mining/drills.test.ts        # NEW — US1–US3, recovery loop (owner addition 4),
│                                     #   preservation rule, SC-008 drill variant, save, isolation, determinism
├── unit/ui/PowerPanel.test.tsx       # NEW — FR-005a information content (reason visible, not layout)
├── unit/content/mining-content.test.ts  # + validator branches (drills, starterDrills)
└── (audited, expected green) unit/mining/power.test.ts (withCount fixtures compile — drillCount
    optional; settleDrills same-ref no-ops), fuel-bound-sell.test.ts, autoMiner.test.ts, smoke test
```

**Structure Decision**: single-project web app (existing layout); the four-layer dependency
flow is respected — content entries first, the pure engine extension next, store wiring after,
UI last. NO new engine module and NO new component beyond edits at existing seams (research
R1/R8): the drill system extends `power.ts` and `PowerPanel.tsx`, the slices they already own.

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-014 — before any UI edit; it decides
   drill readout placement inside the strip, the stopped-drill state treatment + reason copy,
   the Used/s real-cell wording, the drill buy control) → content (DrillDef + drills +
   starterDrills + validators) → `power.ts` drill functions + model/state/schema slice →
   store wiring (tick chain, buyDrill case, **buyGenerator preservation fix**) → UI → tests →
   gates. Engine/content-only tasks may precede the gate result; UI tasks may not.
2. **Binding contract**: [contracts/drill-engine.md](./contracts/drill-engine.md) is the
   implement step's spec — allocation math, helper semantics, reject paths, the save-slice
   rules and the test list are decided there; do not re-litigate without an owner decision.
   The 062 contracts stay binding for their surfaces.
3. **The preservation trap (research R6)**: `buyGenerator`'s success path rebuilds the power
   slice (`power.ts:152`) — it MUST be amended to preserve `drillCount`, and `buyDrill` must
   preserve `generatorCount`. Two regression tests are mandatory (contract §7).
4. **Auto-restart is derivation (owner addition 2)**: never persist a per-drill enabled/
   stopped flag — the running count is recomputed from supply every settle (contract §2). The
   recovery-loop test (owner addition 4) is the row's signature proof and must assert the
   whole chain: tap → coal → fuel → power → auto-restart → dig.
5. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/build
   (+ optional dev-server observation, quickstart §3). CI carries SC-001…SC-008.
6. **Branch mechanics**: this step's artifacts commit directly to `coal-era` and push (no PR —
   sandbox row); the implement step cuts `HOT5/063-drills` + PR into `coal-era`, auto-merge on
   green (SC-007). Commit-message conventions per branch history (`plan(063): …` for this
   step). Feature Ledger row 063 updated at implement time; `/ponytail-debt` runs before
   "done" (the scalar `drillCount` ceiling comment, research R6, is the expected `ponytail:` marker).
7. **Do not touch (owner answer 3 / FR-013)**: `autoMiner.ts` (all exports), resolver/stages,
   shaft/vein/backpack/durability logic, market math, `migrate.ts`, `CURRENT_SAVE_VERSION`,
   062's fuel-bound sell guards — drills never contact them; the implement sweep must not
   rewire auto-miner semantics.