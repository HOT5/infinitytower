# Implementation Plan: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Branch**: `HOT5/multi-ore-mining` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)
(revised per owner decision 2026-12-25 — no selling, stockpile semantics; decisions accepted;
spec tip `2607bcf`)

## Summary

Row 084 widens the coal-era operation from one fixed track to parallel tracks — the owner's
breadth goal — with **no selling anywhere** (owner decision 2026-12-25: ores stockpile toward
the improvement sinks the follow-on slices open). The drill seam generalizes BY DATA: three
new `DrillDef` fleet entries (iron/copper/gold, decision-6 numbers verbatim) appended to
`content.drills` in authored order (coal first = the rationing priority), three new `oreTypes`
channels, and one new validator rule (one fleet per dug ore). The engine's scalar drill slice
becomes keyed: `PowerState.drillCount` → `drillCounts: Record<string, number>` + a persisted
`tapOreId` (076 optional-fields precedent — **no save-version bump, no migration**, and one
critical fix: `deserializeMine` must seed missing ore keys ZERO instead of throwing, or adding
ores would destroy every existing v21 save). `settleDrills` becomes one allocation pass in
authored order threading remaining power + miners (the shipped 063 formula per fleet — coal
first protects the fuel line by construction); the stop-reason taxonomy goes per-fleet
(`starved | unstaffed | diverted | power-short`; `supply` retires); the tap yields the
player-selected ore at the flat authored quantity; and the mine screen gains the production
overview — stock + rate + fleet status per channel, visible without navigation. The Better
drill bit override scopes to the starter fleet (FR-013 keeps the trio's effects as-is); the
fuel-critical invariant holds structurally (research R9). Design decisions R1–R10 are recorded
in [research.md](./research.md); the binding contracts are
[contracts/multi-fleet-engine.md](./contracts/multi-fleet-engine.md) (§§1–9) and
[contracts/production-overview-ui.md](./contracts/production-overview-ui.md) (§§1–5 —
information content only; pixels are the `/frontend-design` gate's, FR-017).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only (Decimal `.pow()` for the per-fleet price curves, 062 R4 idiom); no new npm
packages (Ponytail rung 4)

**Storage**: localStorage save, `SAVE_KEY = "infinity-tower/070-save"`, `CURRENT_SAVE_VERSION`
stays **21** — OPTIONAL serialized fields (`drillCounts?`, `tapOreId?`) with graceful defaults
(the 076 precedent), legacy scalar `drillCount` mapped to the coal fleet at parse; NO
migration, NO version bump (FR-009, research R7). Plus the load-loss fix: `deserializeMine`
seeds missing `oreTypes` inventory keys ZERO instead of throwing

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally** (FR-018).
FIVE existing suites updated, no parallel new ones (research R10): `tests/unit/mining/drills.test.ts`,
`power.test.ts`, `save.storage.test.ts`, `coal-research.test.ts` (override-scope expectations),
`tests/unit/content/mining-content.test.ts`, `tests/unit/ui/PowerPanel.test.tsx`, plus
`fixtures.ts` (`staffAll` → `totalDrillsOwned`). Local gates: `typecheck`, `lint`, `build`;
optional dev-server observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`)

**Project Type**: web app (idle mining game) — touches all four layers downward: `content/`
(3 ore entries + 3 fleet entries + validator) → `engine/` (model, state seeding, power.ts
allocation pass + fleet views + tap target, save schema) → `state/` (two store actions) →
`ui/` (overview, fleet cards, tap selector — gate-decided presentation)

**Performance Goals**: 60 fps unchanged — settlement is O(fleets) per 1 s step inside the
existing 8 h-capped fan-out (4 fleets ≈ the shipped scalar cost ×4 on a path that runs once
per second of simulated time); the derived views are one pass per render

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (elapsed is an input);
no hard-coded ore id in engine/store/UI logic (FR-001 — content refs only); no combat
vocabulary (standing smoke regex gate); coal never negative, never sold, fuel + currency +
price channel (FR-012); NO selling/market/price machinery anywhere (FR-006/SC-003); `loadGame`
never throws; no new dependencies; no per-fleet enabled flags (063 §2 rule); village behavior
untouched (FR-014)

**Scale/Scope**: ~9 files — edits in content, model, state seeding, power.ts (the bulk), save
schema, store, PowerPanel, MineScreen, VillageView (one read); one possibly-new UI component
(`ProductionOverview.tsx` — gate's call); 6 test files updated. No save-data migration, no
content removal (coal-drill entry unchanged), no resolver/migrate/storage-boundary edits

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against `.specify/memory/constitution.md`
(v3.1.0, Principles I–XIII; VIII retired 2026-12-17).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (revised `2607bcf`, owner decisions accepted 2026-12-25); this plan + research + data-model + contracts + tasks follow the mandated flow on `HOT5/multi-ore-mining` |
| II | Data-Driven Content | ✓ fleets are `content.drills` entries, ores are `oreTypes` entries, order = priority is authored data (R1); the engine keeps reading ore ids ONLY from content (the power.ts header invariant); the starter-fleet anchor is `content.drills[0]`, never a literal; adding a fleet later = one data entry + the existing validator |
| III | Decimal Everywhere | ✓ stocks, rates, power, prices are Decimal via the wrapper; per-fleet price curves use Decimal `.pow()` (062 R4 idiom); affordability is exact Decimal `lt`; native `number` only for bounded fleet counters and time anchors (FR-008) |
| IV | Deterministic Engine | ✓ the allocation pass, settle, tap, purchase, and views are pure; elapsed is an input riding `lastTick`; no wall-clock or `Math.random()` under `engine/`; this feature introduces NO new randomness (taps stay flat/RNG-free — `state.rng` byte-identical); seeded tests assert exact outcomes (contract §9) |
| V | Save Compatibility | ✓ 076 optional-fields precedent — no bump, no migration; legacy scalar maps to the coal fleet at parse (content-read, Principle II); THE load-loss trap fixed: `deserializeMine` seeds missing ore keys ZERO instead of throwing (R7 — without it, growing `oreTypes` destroys every v21 save via `loadGame`'s catch); malformed data still degrades with warns; `loadGame` never throws to the UI; SC-005 proven in `save.storage.test.ts` + one real-save check (quickstart §4) |
| VI | Incremental Shippable Slices | ✓ US1 (parallel mining P1) alone delivers the breadth MVP; US2 (tap target P2) deepens manual play; the follow-on slices (energy → resource production → mine development → settlement) each get their own full SDD cycle (spec Direction roadmap) |
| VII | Player-Respecting Design | ✓ every stopped fleet shows its reason in its own row — no silent stalls (FR-004/US1 #5); the whole operation is readable at one glance without navigation (FR-007/SC-002); no hidden gating — every target visible from frame one (decision 4); honest rates (displayed = computed); the owner's no-selling decision is honored as a hard UI prohibition (SC-003) |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = Opus tier (this chat); implementation routes per the matrix at the tasks step (Sonnet-tier code/tests; CI carries the mechanical checks) |
| X | Ponytail Minimalism | ✓ ladder applied throughout: reuse the keyed inventory (stockpile = the map itself, no new entity), the drill seam, the 063 allocation idiom, the parse idioms, the `machine-card` UI patterns; scalar exports RETIRE with no shims; no new deps or abstractions; deferred at rung 1 — per-fleet priority fields, per-fleet enabled flags, per-target tap quantities, fleet-blame reasons (R1/R3/R4/R6 name the upgrade paths); `/ponytail-debt` runs before "done" |
| XI | Composable Extraction Resolver | ✓ no resolver exists on this build and none is added; fleet settlement extends the established pure-`settle*` module pattern inside `power.ts` (the fan-out wiring is untouched); no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-017 — the gate runs BEFORE any UI edit at implement time; this plan binds information content only ([contracts/production-overview-ui.md](./contracts/production-overview-ui.md)); engine/content-only parts are exempt and may precede the gate result |
| XIII | Power Allocated, Not Accumulated | ✓ coal-first rationing protects the fuel line under scarcity — the core fantasy; parallel tracks make allocation decisions always visible (tap target, fleet mix, share slider, purchase timing — SC-006); no countdowns or buried goals; stockpiles wait for the visible future sinks (Direction roadmap), nothing is buried or sold off-screen; no combat |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/build green locally (tests CI-only); Feature Ledger updated at implement;
ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before UI work; CI
green on the implement commit (SC-007).

## Project Structure

### Documentation (this feature)

```text
specs/084-multi-ore-mining/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (revised per owner decision 2026-12-25, tip 2607bcf)
├── research.md          # Phase 0 — design decisions R1–R10
├── data-model.md        # Phase 1 — content entities, state changes, transitions (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass)
├── contracts/
│   ├── multi-fleet-engine.md      # Phase 1 — engine/content/save/store contract §§1–9 (binding)
│   └── production-overview-ui.md  # Phase 1 — UI information-content contract §§1–5 (gate decides pixels)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step — revised pass green)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + 3 oreTypes entries (iron/copper/gold); + 3 DrillDef fleet
│                                #   entries (decision-6 numbers, authored order coal-first);
│                                #   validator: one-fleet-per-digsOreId uniqueness + :202
│                                #   message fix (print digsOreId, not drill.id). DrillDef /
│                                #   OreType / tuning interfaces UNCHANGED
├── engine/
│   ├── model.ts                 # PowerState: drillCount → drillCounts: Record<string, number>;
│   │                            #   + tapOreId: string (in-memory required; seeded everywhere)
│   ├── state.ts                 # createInitialMiningState: seed drillCounts (starter fleet =
│   │                            #   tuning.starterDrills) + tapOreId (tuning.tapYield.oreId)
│   ├── power.ts                 # settleDrills → the R3 allocation pass (authored order,
│   │                            #   remainders threaded); fleetViews + shared allocation helper;
│   │                            #   RETIRE drillsRunning/drillsStopped/drillStopReason/
│   │                            #   drillDigPerSec/drillPrice (no shims); powerUsed/UnusedPerSec
│   │                            #   generalized (names kept); + totalDrillsOwned; applyTap reads
│   │                            #   the persisted target; + setTapTarget; buyDrill(state,
│   │                            #   content, oreId) + fleetPrice (per-fleet curve); drillDig
│   │                            #   override scoped to content.drills[0]; assignVillager miner
│   │                            #   cap → totalDrillsOwned
│   └── save/schema.ts           # SerializedPowerState: drillCount optional + drillCounts? +
│                                #   tapOreId?; parsePower prefers the record, maps legacy scalar
│                                #   via content.drills[0]; deserializeMine SEEDS ZERO for missing
│                                #   oreTypes keys (the load-loss fix) instead of throwing;
│                                #   serialize writes drillCounts + tapOreId. NO version bump,
│                                #   NO migrate.ts change
├── state/store.ts               # buyDrill → { oreId }; + setTapTarget { oreId } action/case;
│                                #   swing/tick fan-out call sites UNCHANGED
└── ui/
    ├── components/PowerPanel.tsx    # fleet-aware drill surface (per-fleet cards / fleet panel /
    │                                #   overview rows — gate's shape); per-fleet stop-reason copy
    │                                #   (power-short replaces the supply copy)
    ├── components/ProductionOverview.tsx  # NEW if the gate wants a separate component — the
    │                                #   overview surface (FR-007); placement gate-decided
    ├── screens/MineScreen.tsx       # renders the overview + tap-target selector; hint copy
    │                                #   refresh = gate's call
    └── components/VillageView.tsx   # miner machine-count read → totalDrillsOwned (one line)

tests/
├── unit/mining/drills.test.ts        # fleet rationing / reasons / prices / purchases /
│                                     #   recovery loop / legacy isolation (contract §9)
├── unit/mining/power.test.ts         # applyTap target cases + fuel-critical invariant
├── unit/mining/save.storage.test.ts  # legacy v21 load-lossless + round-trip + 8h-cap carries fleets
├── unit/mining/coal-research.test.ts # drillDig override-scope expectations (contract §6)
├── unit/mining/fixtures.ts           # staffAll miners → totalDrillsOwned
├── unit/content/mining-content.test.ts  # uniqueness rule + message-fix branches
└── unit/ui/PowerPanel.test.tsx       # overview information content + SC-003 prohibitions
```

**Structure Decision**: single-project web app (existing layout); the four-layer dependency
flow is respected — content entries first, the pure engine changes next, store wiring after,
UI last (and behind the FR-017 gate). No new engine module: the fleet system extends the
existing `power.ts` seam (062/063 precedent); no new UI file is mandated (the gate decides
whether the overview lives inside `PowerPanel.tsx` or a new component).

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-017 — before any UI edit; it decides
   overview placement/structure, fleet-card shape, tap selector, stop-reason copy) → content
   (ore entries + fleet entries + validator) → **the `deserializeMine` seed-ZERO fix must land
   in the SAME commit series as the `oreTypes` additions, before or with them** (adding ores
   without the fix breaks loading of every existing save — the one ordering constraint that
   matters) → engine (model/state/power/schema) → store wiring → UI → tests → gates.
   Engine/content-only tasks may precede the gate result; UI tasks may not.
2. **Binding contracts**: [contracts/multi-fleet-engine.md](./contracts/multi-fleet-engine.md)
   and [contracts/production-overview-ui.md](./contracts/production-overview-ui.md) are the
   implement step's spec — allocation formulas, reason taxonomy, override scope, save rules,
   and the UI prohibitions are decided here; do not re-litigate without an owner decision.
3. **Real-save check** (quickstart §4): once at implement, load an actual pre-084 save
   (browser localStorage or an exported save string) — the unit fixture proves the shape, the
   real save proves the row (SC-005).
4. **CI-only policy**: never run the Vitest suite locally; local gates are
   typecheck/lint/build (+ optional dev-server observation, quickstart §3). CI carries
   SC-001…SC-007 and every acceptance scenario (quickstart §2 map).
5. **Branch mechanics**: commits land directly on `HOT5/multi-ore-mining` and push; NO PR per
   the dispatch convention. The Feature Ledger (`.specify/memory/roadmap.md`) is updated at
   implement time. `/ponytail-debt` runs before "done".
6. **Do not touch**: `migrate.ts`, `CURRENT_SAVE_VERSION`, `save/storage.ts` (the load
   boundary — its catch-and-reseed is the safety net), `rng.ts`, `settleGenerators` /
   `settleLabs` / village settlement, research effects + `CoalResearchPanel` (FR-013), village
   behavior (FR-014), any sell/market surface (none exists — FR-006: do not add one).