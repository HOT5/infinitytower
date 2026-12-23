# Implementation Plan: Labs and the Power Split (MVP Step 3 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task; the implement step follows the
row shape: feature branch `HOT5/064-labs-and-power-split` + PR into `coal-era`) | **Date**: 2026-12-23 |
**Spec**: [spec.md](./spec.md) (commit `b6b8602` — Q1–Q3 resolved)

**Owner resolutions (binding, 2026-12-23)** — recorded per the dispatch ("where an Open
Question matches an owner answer, the owner answer WINS"): **Q1** (allocation semantics) —
CONFIRMED: the slider splits power SUPPLY by percent; each side keeps the 063 full-speed-or-stop
floor rule within its share; the fractional remainder is unused and shown as unused power/s.
Continuous proportional sharing rejected (the spec's recorded choice stands).
**Q2** (default slider position) — CONFIRMED: 0% to labs; shipped 063 behavior and its test
suites stay regression-safe at the default. **Q3** (science placement + slider persistence) —
CONFIRMED: science lives as a `Decimal` on the optional power slice (`mine.power.science`, not an
OreType; the slice's no-Decimal doc invariant is amended per spec) and the slider percent
persists in the save as a bounded 0–100 integer, default 0. All three recorded scope decisions
stand as written in the spec.

## Summary

Row 064 puts the roadmap's main choice into the player's hands: labs turn power into science, and
ONE slider splits the generator supply between drills (coal) and labs (science). The lab system
extends the 062/063 power module (`src/engine/power.ts`) — one authored `LabDef` entry (2 power/s
draw, 1 science/s, price `50 × 1.15^labs owned`, starter 0) plus `starterLabs` and
`defaultLabSharePercent` tuning knobs; the split is exact Decimal arithmetic on the derived
post-generation supply (`labPower = supply × p/100`, `drillPower = supply − labPower`), each side
applying 063's floor rule within its allocation — so at `p = 0` the outcome is byte-identical to
shipped 063. Three new fields ride the optional `mine.power` slice (`labCount`, `science: Decimal`,
`labSharePercent`) with graceful defaults, explicit serialize mapping and per-field parse warnings
(NO schema bump, NO migration — FR-008); stop states stay derived with an extended drill reason
taxonomy ("diverted") and a new lab reason taxonomy, keeping auto-restart automatic by
construction. The UI extends PowerPanel: the slider, the lab buy control, the science readout and
the unused power/s cell (pixels are the `/frontend-design` gate's call). Design decisions R1–R9
are recorded in [research.md](./research.md); the binding contracts are
[contracts/power-split.md](./contracts/power-split.md) and [contracts/lab-engine.md](./contracts/lab-engine.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts` wrapper
only (Decimal `.pow()` for the price curve, `.floor()` for the allocations, `.mul()/.div()/.sub()`
for the percent split — all already used in `power.ts`, verified); no new npm packages (Ponytail
rung 4)

**Storage**: localStorage save, `SAVE_KEY = "infinity-tower/coal-era-save"`,
`CURRENT_SAVE_VERSION` stays **20** — `labCount`, `science` (string) and `labSharePercent` join
the existing OPTIONAL `mine.power` slice with graceful per-field parse defaults; explicit
serialize mapping (the 024 Decimal-leak lesson); NO migration, NO version bump (FR-008; fresh-key
sandbox decision, migration deferred to merge time)

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. New suite
`tests/unit/mining/labs.test.ts` (split math, lab buy/settle, three-way preservation, save
round-trip, science isolation, determinism) + ADDITIVE cases in `tests/unit/ui/PowerPanel.test.tsx`
(slider + science information content) and `tests/unit/content/mining-content.test.ts` (validator
branches); `tests/unit/mining/drills.test.ts` needs EXACTLY ONE named adaptation — the
fresh-state key-list assertion at :343 (see research R6); every other 063 assertion stays green
unmodified at the default. Local gates: `typecheck`, `lint`, `build`; optional dev-server
observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged

**Project Type**: web app (idle mining game) — touches all four layers downward: `content/`
(LabDef, `content.labs`, `starterLabs` + `defaultLabSharePercent` knobs, validators) →
`engine/` (`power.ts` split + lab extension; `model.ts` slice fields; `state.ts` seeding;
`save/schema.ts` parse/serialize) → `state/` (tick fan-out chain, `buyLab` +
`setLabSharePercent` actions, buy-path preservation generalization) → `ui/` (PowerPanel slider +
lab buy + science + unused readouts, strip styles)

**Performance Goals**: 60 fps unchanged — settlement is O(1) per tick (scalar counters); the split
adds a handful of Decimal ops per settle; the UI adds read-only helper reads to the existing strip
render

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (elapsed is an input); no
hard-coded ore id in engine logic (content refs only); no combat vocabulary (standing smoke regex
gate); science never enters an inventory channel and no sell/spend/transfer path can reach it
(FR-007); `loadGame` never throws; no persisted enabled/stopped flags — auto-restart is
derivation (FR-005); the two sides' allocations always sum to ≤ supply (exact Decimal complement);
`autoMiner.ts`, resolver/stages, shaft/vein/backpack/durability, market math, `migrate.ts`,
`CURRENT_SAVE_VERSION` untouched (FR-012); no code comments in new code or artifact code examples
(FR-016 — the mandatory `ponytail:` scalar-ceiling marker on `LabDef` is the sanctioned exception,
invariant 8 / FR-009)

**Scale/Scope**: ~8 files — `power.ts` (split + lab settlement + helpers), `model.ts`, `state.ts`,
`schema.ts`, `store.ts`, `mining.ts` (content + validators), `PowerPanel.tsx`, `styles.css`; 1 new
test file + 2 test files with additive cases + 1 named one-line adaptation in `drills.test.ts`. No
save-data migration, no content removal (49 ore entries pinned, unchanged), no autoMiner edit

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.1.0 — Principles I–XIII, VIII retired).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (commit `b6b8602`, all owner questions confirmed 2026-12-23); this plan + contracts + tasks follow the mandated flow on the row's branch shape |
| II | Data-Driven Content | ✓ lab parameters are one `LabDef` entry + two tuning knobs (research R2); rebalance = data edit; zero hard-coded ore ids in engine logic (contract §1) |
| III | Decimal Everywhere | ✓ coal, prices, science amounts, split power amounts are Decimal via the wrapper — the price-curve pow, the percent split (`mul`/`div`/`sub`) and the allocation floors all reach Decimal through the wrapper; native `number` only for the bounded counters (labCount, slider percent) and time anchors (FR-010) |
| IV | Deterministic Engine | ✓ split/settle/price/purchase are pure; elapsed is an input riding `lastTick`; no wall-clock or `Math.random()` under `engine/`; labs consume NO RNG (`state.rng` byte-identical); the split is exact Decimal arithmetic with the sum-to-supply invariant (research R3); seeded tests assert exact outcomes (contract §7) |
| V | Save Compatibility | ✓ optional slice fields + graceful per-field `parsePower` defaults + console.warn, never throws (FR-007/SC-005); explicit serialize mapping — `science` is a Decimal and MUST NOT leak via spread (024 lesson); no version bump / no migration is the owner's binding sandbox decision (FR-008); `loadGame` never throws; migration deferred to merge time |
| VI | Incremental Shippable Slices | ✓ US1 alone is the MVP core (labs exist and run); US2 makes the split honest (the done-when); US3 adds scale feedback; each independently testable (spec Constitution row VI) |
| VII | Player-Respecting Design | ✓ FR-005/FR-006 — every stop is visible with its stated reason (three drill reasons, three lab reasons); unused power is displayed, not hidden; the slider position persists and is never silently reset (FR-004); the numbers shown are the numbers computed |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = orchestrator tier (this chat); implementation routes per the matrix at the tasks step (Sonnet-tier code/tests, CI carries mechanical checks) |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: extend `power.ts` and `PowerPanel.tsx` — the seams 062 R1/063 R1 recorded for exactly these rows (R1/R8); reuse the supply helper, the tick fan-out, the price-curve/counter/bounded-native patterns and the `powerSlice` read idiom generalized once (R6); the slider is a native range input behind one persisted integer; a `powerSlice` helper replaces three hand-rebuilt spreads instead of tripling the reconstruction code; research spending, extra power users, lab types, offline settlement and legacy removal are row-scoped deferrals, not shortcuts; the `ponytail:` scalar-ceiling marker (R2) resolves via `/ponytail-debt` at implement |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — labs bypass extraction entirely (FR-002: no vein/site/RNG/inventory contact); lab settlement is a pure pass beside the generator/drill passes in `power.ts`, not a resolver stage; the do-not-touch list takes zero diff (FR-012); no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-015 — the gate runs BEFORE any UI edit at implement time; this plan names the components and data (research R8: slider control, lab buy control, science readout, unused/s cell) but deliberately does not pre-decide pixels; engine/content-only parts are exempt |
| XIII | Power Allocation, Era Progression, Always-Visible Goals | ✓ this row IS the allocation mechanic's first UI: one visible slider decides what gets the power, the coal/s-vs-science/s trade-off is displayed in real time with honest unused power, and the era's goal (science toward the next era) stays always visible — nothing buried, no countdown |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 064 updated at implement;
ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before UI work; the
recovery-loop continuity check (research R9) green in CI.

## Project Structure

### Documentation (this feature)

```text
specs/064-labs-and-power-split/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, commit b6b8602 — owner answers recorded in this plan)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — content entities, state slice, transitions (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass)
├── contracts/
│   ├── power-split.md   # Phase 1 — the split arithmetic + amended drill-helper contract (binding)
│   └── lab-engine.md    # Phase 1 — lab content/settle/buy/save/test contract (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + LabDef + content.labs (1 entry: coal-lab); + tuning.starterLabs (0)
│                                #   and tuning.defaultLabSharePercent (0); validator blocks (labs, knobs)
├── engine/
│   ├── power.ts                 # split helpers (research R3) + settleLabs / labsRunning / labsStopped /
│   │                            #   labStopReason / labSciencePerSec / powerUnusedPerSec (contracts),
│   │                            #   drill-side amendments (settleDrills reads drillPower; drillStopReason
│   │                            #   gains "diverted"; powerUsedPerSec includes labs), powerSlice read
│   │                            #   helper + generalized preservation on all three buy paths,
│   │                            #   labPrice / buyLab
│   ├── model.ts                 # PowerState += labCount?, science?: Decimal, labSharePercent?;
│   │                            #   the "no Decimal fields" doc invariant amended (FR-007)
│   ├── state.ts                 # fresh seed: power { generatorCount, drillCount, labCount, science,
│   │                            #   labSharePercent }
│   └── save/schema.ts           # SerializedMineState.power += labCount?, science?: string,
│                                #   labSharePercent?; parsePower per-field defaults + warns; explicit
│                                #   serialize mapping. NO version bump, NO migrate.ts change
├── state/store.ts               # + buyLab and setLabSharePercent actions/cases (clamp at the trust
│                                #   boundary); tick: settleLabs chained after settleDrills (same elapsedMs)
└── ui/
    ├── components/PowerPanel.tsx  # slider + split readout; lab row (count, running, stopped reason,
    │                              #   science stock + Science/s); unused/s cell; lab buy control
    └── styles.css                 # slider + lab-row treatments (gate's call)

tests/
├── unit/mining/labs.test.ts        # NEW — US1–US3, split math at boundaries, reasons, preservation ×3,
│                                   #   save round-trip, science isolation, recovery continuity, determinism
├── unit/ui/PowerPanel.test.tsx     # ADDITIVE — slider information content (existing cases untouched)
├── unit/content/mining-content.test.ts  # ADDITIVE — validator branches (labs, starterLabs, knob)
├── unit/mining/drills.test.ts      # ONE named adaptation: the fresh-state key-list assertion at :343
│                                   #   (research R6) — every other assertion stays unmodified
└── (audited, expected green) unit/mining/power.test.ts, fuel-bound-sell.test.ts, autoMiner.test.ts,
    economy suites, smoke test (combat-regex gate + /Buy a generator/i label uniqueness)
```

**Structure Decision**: single-project web app (existing layout); the four-layer dependency flow
is respected — content entries first, the pure engine extension next, store wiring after, UI last.
NO new engine module and NO new component beyond edits at existing seams (research R1/R8): the lab
system extends `power.ts`, the split amends the drill helpers in the same file, and the UI extends
`PowerPanel.tsx` — the surfaces 062/063 already own.

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-015 — before any UI edit; it decides the
   slider placement/labeling inside or beside the strip, the lab-row treatment, the science and
   unused/s readouts, the lab buy control) → content (LabDef + labs + knobs + validators) →
   `power.ts` (split helpers, drill amendments, lab functions, powerSlice generalization) +
   model/state/schema slice → store wiring (tick chain, buyLab, setLabSharePercent clamp) → UI →
   tests → gates. Engine/content-only tasks may precede the gate result; UI tasks may not.
2. **Binding contracts**: [contracts/power-split.md](./contracts/power-split.md) and
   [contracts/lab-engine.md](./contracts/lab-engine.md) are the implement step's spec — the split
   arithmetic, reason taxonomies, helper semantics, reject paths, save-slice rules and the test
   list are decided there; do not re-litigate without an owner decision. The 062/063 contracts
   stay binding for their surfaces, AMENDED only where power-split.md says so.
3. **The regression contract (named, per the dispatch)**: at the default 0% split the shipped 063
   behavior is reproduced exactly — `drills.test.ts` and `PowerPanel.test.tsx` stay green
   UNMODIFIED with exactly ONE exception: the fresh-state key-list assertion at `drills.test.ts:343`
   (`Object.keys(dug.mine.power)` — the fresh seed now writes five fields; the expected list becomes
   the five sorted keys). That is a fixture-shape consequence of FR-007's "seeded on fresh start",
   not a behavior change; every 063 behavioral assertion (rationing counts, reasons, rates, prices,
   recovery loop, save degradation) holds at the default. The 063 recovery-by-tapping scenario also
   holds WITH labs present at the default split (labs owned but `p = 0` → labs stop with
   "no-allocation", drills take the full supply — research R9).
4. **The split invariant**: `drillPower + labPower = supply` exactly (complement-by-subtraction),
   each side floors within its allocation, so used ≤ supply always and the remainder is displayed
   as unused power/s. Do NOT compute the two sides independently with rounding (research R3).
5. **Preservation is now three-way (FR-013)**: all three buy success paths reconstruct the slice
   through the `powerSlice` read helper (research R6) — buying any machine preserves the other two
   counts, science and the slider percent. Three regression tests are mandatory (contract §4).
6. **Auto-restart stays derivation (FR-005)**: never persist an enabled/stopped flag for drills or
   labs; both running counts are recomputed from supply + the slider every settle. The slider move
   is fully derived — no hysteresis, the next settle reflects the new split immediately.
7. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/build
   (+ optional dev-server observation, quickstart §3). CI carries SC-001…SC-009.
8. **Branch mechanics**: this step's artifacts commit directly to `coal-era` and push (no PR —
   sandbox row); the implement step cuts `HOT5/064-labs-and-power-split` + PR into `coal-era`,
   auto-merge on green (SC-009). Commit-message conventions per branch history (`plan(064): …` for
   this step). Feature Ledger row 064 updated at implement time; `/ponytail-debt` runs before
   "done" (the scalar `labCount` ceiling comment, research R2, is the expected `ponytail:` marker).
9. **Do not touch (FR-012, absolute)**: `autoMiner.ts` (all exports), resolver/stages,
   shaft/vein/backpack/durability logic, market math, `migrate.ts`, `CURRENT_SAVE_VERSION`,
   062's fuel-bound sell guards. Labs touch `power.science` and nothing else; science never enters
   an inventory channel, so no sell path needs new protection — but the isolation is asserted
   (SC-007).