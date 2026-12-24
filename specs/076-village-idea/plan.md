# Implementation Plan: Village Jobs & Population (Item 76 — village idea, coal era)

**Branch**: `076-village-idea` (already created for the specify step; this plan step
adds no branch, no PR, no source edits — dispatch constraints for this step).
**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md) | **Idea**: [idea.md](./idea.md)

**Scope decisions binding from the spec** (do not re-litigate in tasks/implement):
anonymous villagers (counts only), 12-house coal-era limit, ascension carry-over =
extra shafts only (ascension itself unbuilt), PixiJS 8 **vanilla** mount in React 18
(no React 19 upgrade, no `@pixi/react` unless a React-18-compatible version is
verified at implement time), optional save fields with **no version bump / no
migration** (v21 stays), staffing gates production (the one deliberate shipped-
behaviour change). Numbers are first guesses needing playtest, not balance
guarantees.

## Summary

The shipped game has a complete coal/power loop with no people in it: generators,
drills and labs run on owned count + power alone (`src/engine/power.ts`), and the
centre of the screen is a milestone `VillageGrid` scoreboard. This feature makes
machines work only when staffed, grows a population through purchasable houses,
and replaces the grid with a PixiJS 8 village view — without changing prices,
burn/dig/science rates, the power-split slider, research, or the Steelworks era
goal. Technical shape, following the 062–066 precedent: one new declarative
content block (`content.village`) → pure staffing/house/population functions
extending `src/engine/power.ts` on the existing `mine.power` slice (optional
fields, graceful defaults, no migration) → three store actions (`assign`,
`buyHouse`, plus the existing tick fan-out gains a population step inside the
existing 8-hour-capped `settleProducers`) → UI: a vanilla-PixiJS `VillageView`
in the Control Room centre column, a new DOM `VillagePanel` in the right column
carrying job `+`/`−` controls and the house buy, and `VillageGrid` deleted.
Animation is cosmetic only; production never waits for a sprite.

Phase 0/1 artefacts are folded into this plan (Technical Context, Constitution
Check, Data Model, Contracts, Quickstart sections below) rather than split into
`research.md` / `data-model.md` / `quickstart.md` — this dispatch asked for
`plan.md` only, and the design is small enough that one document stays
reviewable. The tasks step may split them out if it helps.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4.
No React upgrade (spec Scope decision 8).

**Primary Dependencies**: `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only. **One new dependency**: `pixi.js` v8 (vanilla, no React peer —
`@pixi/react` 8 targets React 19 and is explicitly NOT added). `@pixi/tilemap`
is out: ground is drawn with plain `Graphics` rects (ponytail rung 4 — no new
dependency for what a few lines do). No other new packages.

**Storage**: localStorage, `SAVE_KEY = "infinity-tower/070-save"`,
`CURRENT_SAVE_VERSION` stays **21**. New village fields are optional fields on
the existing `SerializedPowerState` with graceful defaults (0 houses, population
2, all jobs 0, accumulator 0) — the 062–066 optional-slice precedent. No
migration entry, no version bump (spec Scope decision 9). `loadGame()` never
throws (unchanged).

**Testing**: Vitest, **CI-only per owner policy — the suite never runs
locally** (CLAUDE.md). Local gates: `typecheck`, `lint`, `build`. Browser
verification: Playwright DOM checks against `npm run dev` (see Verification
below). No Playwright config exists in the repo today; the check is a
throwaway script run by the implementer, not a committed suite.

**Target Platform**: browser, fixed 1280×720 stage scaled to fit
(`src/lib/viewport.ts`); Control Room grid `296px | 640px | 296px`
(`src/ui/styles.css:723`).

**Project Type**: web app (idle mining game), all four layers touched
downward: `content/` → `engine/` → `state/` → `ui/`.

**Performance Goals**: 60 fps unchanged. Settlement stays O(1) per 1-second
step (scalar counters; population step is a bounded `while` over arrivals,
≤ 24 over a full 8-hour offline window). Pixi ticker does only sprite lerp /
smoke particles — no gameplay math per frame.

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/`
(elapsed time enters only as `elapsedMs` inputs); no hard-coded ore/machine id
in engine logic (content refs only); Decimal everywhere for coal, prices,
rates (native `number` only for bounded counters — house/population/job
counts, accumulator ms — the existing `lastTick` / `labSharePercent`
precedent); no combat vocabulary anywhere (standing smoke-gate regex);
no persisted running/stopped flags (derivation, as today); `resolver.ts`,
`stages/`, `migrate.ts` untouched; no countdowns or buried goals (XIII).

**Scale/Scope**: ~9 source files + 4 test files. New: `VillageView.tsx`,
`VillagePanel.tsx`. Deleted: `VillageGrid.tsx`. Extended: `power.ts`,
`model.ts`, `state.ts`, `save/schema.ts`, `store.ts`, `mining.ts`,
`MineScreen.tsx`, `PowerPanel.tsx`, `styles.css`. Content deletion:
`villageMilestones` (superseded by purchasable houses, spec Assumptions).

## Constitution Check

*GATE: evaluated pre-design; re-evaluated after the design below — all pass.*

| Principle | Check |
|---|---|
| I. Spec-Driven | Spec exists (`spec.md`, owner idea doc as input); this plan follows it. No implementation before tasks. |
| II. Data-Driven | House price curve, beds, arrival interval, house limit, starter population, house power draw all in `content.village` + load-time validation. Staffing is generic count math, not per-machine bespoke logic. |
| III. Decimal Everywhere | Prices, burns, rates stay `Decimal` via `src/lib/decimal.ts`. Population/job counts are bounded counters (`number`), same precedent as machine counts today. |
| IV. Deterministic Engine | All new functions pure, elapsed-as-input only, no RNG needed (arrivals are deterministic interval math, not rolls). |
| V. Save Compatibility | Optional fields, graceful defaults, no version bump, no migration; old saves load as a fresh camp (FR / SC-006). |
| VI. Independent Slices | P1 staffing → P1 houses → P1 view → P2 dilemma: each independently testable (spec User Stories). |
| VII. Player-Respecting | No dark patterns; offline growth within the existing honest 8-hour cap; assignment free/instant. |
| VIII. RETIRED | N/A. |
| IX. Model-Tiered Delegation | Plan authored at orchestration tier; implement/verify routed per matrix at dispatch time. |
| X. Ponytail | Extend `power.ts` instead of a new engine module; one generic `assignVillager`; no `@pixi/react`, no tilemap, no asset pipeline (procedural `Graphics` sprites); one new dependency only. Deliberate shortcuts marked with `ponytail:` in code at implement time and cleared by `/ponytail-debt` before "done". |
| XI. Composable Extraction | No resolver change. Village functions are pure helpers on the power module; no combat code anywhere. |
| XII. Frontend-Design Gate | **Mandatory pre-implement gate**: the Pixi view, Control Room centre layout, and `VillagePanel` must go through `/frontend-design` before any UI code is written. This plan does not satisfy the gate; it schedules it. |
| XIII. Power Allocated | Houses become a third power consumer (1 spare power each) via the existing `powerUnusedPerSec` derivation — allocation, not accumulation. Era goal stays visible from the start. |

**Complexity Tracking**: none — no constitution violations requiring
justification. One justified dependency addition (`pixi.js`), recorded in
Technical Context.

## Research (Phase 0 — decisions)

**R1 — PixiJS mount: vanilla `pixi.js` 8 in `useEffect`, not `@pixi/react`.**
`@pixi/react` 8.0.5 targets React 19; the game is React 18.3 and upgrading
React for this feature is out of scope (spec Scope decision 8). Vanilla mount
has no peer risk and keeps React as the sole state owner: the component reads
the store with `useSyncExternalStore` (the pattern every existing panel uses),
writes a plain render-state ref, and lets Pixi's ticker animate. If a
React-18-compatible `@pixi/react` is verified at implement time, switching is
an isolated change inside `VillageView.tsx` only.

**R2 — Engine placement: extend `src/engine/power.ts`, no new module.**
All existing settlement (`settleGenerators`/`settleDrills`/`settleLabs`,
`powerMadePerSec`, `drillsRunning`, `labsRunning`) lives there and the
staffing gate must thread through all of it. A separate `village.ts` would
need to import `power.ts` for counts and `power.ts` would need staffing
counts back — a cycle for zero benefit. `power.ts` already holds
`villageView`/`VillageMilestoneView`; the village helpers stay beside it.
New exports: `staffedGenerators`, `assignVillager`, `housePrice`, `buyHouse`,
`villageBeds`, `litHouses` (or one `villageView` re-implementation),
`settleVillage`, plus `stokerCount`/`minerCount`/`researcherCount` readers
following the existing private `generatorCount`/`drillCount` idiom.

**R3 — Staffing model: `min(owned, staffed, power capacity)` everywhere.**
`settleGenerators` demand uses `min(owned, stokerCount)` (unstaffed generator
burns nothing, makes nothing). `drillsRunning`/`labsRunning` cap by
`minerCount`/`researcherCount` in addition to the existing power floor.
`settleDrills`/`settleLabs` switch to calling the `*Running` helpers instead
of recomputing capacity (one source of truth, as `powerUsedPerSec` already
assumes). `powerMadePerSec` returns `ZERO` when staffed generators are 0 or
starved; `totalPowerCapacity` becomes staffed-based (it feeds `powerMadePerSec`
only — `villageView` no longer uses it). `isGeneratorStarved` stays
fuel-only; `drillStopReason`/`labStopReason` gain an `"unstaffed"` variant
checked after `"starved"` and before the power reasons, so the existing
starved/diverted/supply + no-allocation/short semantics survive untouched.
`generatorBurnPerSec` uses staffed count.

**R4 — Assignment: one generic action, `±1`, same-reference no-ops.**
Store action `{ type: "assign"; job: "stoker" | "miner" | "researcher"; delta: 1 | -1 }`
→ engine `assignVillager(state, content, job, delta)`. `+1` is a no-op (same
reference) when `assigned[job] >= population - totalAssigned` (idle pool) or
`assigned[job] >= machineCount(job)` (generators/drills/labs, starter-aware).
`−1` is a no-op when `assigned[job] <= 0`. Free and instant; no cost, no RNG,
no partial move (FR-002). Idle is derived: `population − stokers − miners −
researchers`. No auto-assign default in v1 (spec Scope decision 2 — later
tuning knob).

**R5 — Population: accumulator in the slice, stepped inside `settleProducers`.**
`arrivalAccumulatorMs` (native number, bounded counter) accumulates elapsed
time; one newcomer per `arrivalIntervalSec` (30 s) while `population <
villageBeds`; accumulator resets to 0 when beds are full (no burst on the
next house purchase — next newcomer lands a full interval after the buy).
`settleVillage` is called inside the existing 1-second `settleProducers`
loop after `settleLabs`, so live ticks, `loadGame`, and `importSave` all get
growth for free and the 8-hour `PRODUCER_OFFLINE_CAP_MS` applies unchanged
(FR-006). The loop's step granularity makes arrival timing exact to the
second — no fractional drift.

**R6 — Houses: price curve + derived lit state.**
`housePrice(content, houseCount) = basePrice × priceGrowth^houseCount`
(Decimal `.pow()`, the `generatorPrice` idiom — first house exactly 30 coal).
`buyHouse`: same-reference no-op when `houseCount >= maxHouses` (12) or
balance < price; otherwise deduct exactly and increment (FR-005). Beds =
`starterPopulation + houseCount × bedsPerHouse` (2 + 2n, max 26). Lit
houses are derived, never persisted: `litHouses = min(houseCount,
floor(powerUnusedPerSec / housePowerDraw))` — newest houses unlit on spare
power shortfall, beds unaffected (FR-007, Scope decision 5). Purchase
requires only coal; the power draw is ongoing and derived.

**R7 — Save: optional fields on the power slice, no version bump.**
`PowerState` gains `houseCount`, `population`, `stokerCount`, `minerCount`,
`researcherCount`, `arrivalAccumulatorMs` (required fields, seeded by
`state.ts`, defaulted by `parsePower` and `powerSlice`). `SerializedPowerState`
gains the same as optional fields; `parsePower` reads them with the existing
`count(v, fallback)` helper (fallbacks: 0, `starterPopulation`, 0, 0, 0, 0)
and clamps job counts to population and total assigned ≤ population
(defensive — a hand-edited save must never crash `loadGame`). `serialize`
writes them always. `CURRENT_SAVE_VERSION` stays 21, `migrate.ts` untouched.
This mirrors how `drillCount`/`labCount` landed in 063/064.

**R8 — View: procedural sprites, no asset pipeline.**
Original art only (idea doc). Villagers, buildings, campfire, smoke are
`Graphics` rects/circles in a flat top-down layout — no image files, no
`@pixi/tilemap`, no sprite frames for idle/walk/work beyond a bobbing offset
and a job marker (shovel/pickaxe/flask as small `Graphics` shapes). Layout
anchors are a constant array in `VillageView.tsx`: camp, engine house, mine
entrance, lab, Steelworks plot, houses in a row/grid sized to `houseCount`.
Villager position = lerp toward its job anchor in the ticker (cosmetic only,
FR-011). Smoke particles only while generators are staffed and fuelled;
window fill only for lit houses. Canvas click on a building hit area dispatches
`assign` (+1 if an idle villager and a free machine slot, else −1) — the
same action the DOM buttons dispatch. WebGL/init failure: `try/catch` around
`app.init`, render a DOM fallback (job counts + lit state as text) and keep
controls working — play is never blocked (FR-011).

**R9 — Existing-test blast radius (flagged, not hidden).**
The staffing gate breaks every existing engine test that ticks an unstaffed
machine: `tests/unit/mining/power.test.ts`, `drills.test.ts`, `labs.test.ts`,
`coal-research.test.ts`, `save.storage.test.ts`, `village.test.ts` all build
from `createInitialMiningState` (2 idle villagers) and expect power/drills/
labs to run. Implement must add a shared fixture helper (e.g. `staffAll(state)`
assigning stokers/miners/researchers to match owned machines) and use it in
those suites — or seed assignments in each `fresh()` helper. This is the
highest regression risk of the feature; the plan's verification section
requires a green CI run before merge, and implement must not "fix" the tests
by weakening the gate.

## Data Model (Phase 1)

**Content — `src/content/mining.ts`**: new `VillageDef` block on
`MiningContent`:

```ts
interface VillageDef {
  housePriceOreId: string;      // "coal"
  basePrice: Decimal;           // d(30)
  priceGrowth: number;          // 1.3
  bedsPerHouse: number;         // 2
  arrivalIntervalSec: number;   // 30
  housePowerDraw: Decimal;      // d(1)
  maxHouses: number;            // 12
  starterPopulation: number;    // 2
}
```

`villageMilestones` / `VillageMilestoneDef` are deleted (superseded).
`validateMiningContent` gains: `housePriceOreId` in `oreTypes`, `basePrice > 0`,
`priceGrowth > 1`, `bedsPerHouse >= 1`, `arrivalIntervalSec > 0`,
`housePowerDraw > 0`, `maxHouses >= 1`, `starterPopulation >= 1`; the
milestone loop is removed. Re-tuning = data edit only (FR-008).

**State — `src/engine/model.ts`**: `PowerState` gains (all bounded counters):

```ts
houseCount: number;            // 0
population: number;            // starterPopulation (2)
stokerCount: number;           // 0
minerCount: number;            // 0
researcherCount: number;       // 0
arrivalAccumulatorMs: number;  // 0
```

Idle is derived (never stored): `population − stokerCount − minerCount −
researcherCount`. Lit/unlit, beds, running counts, and stop reasons stay
derived, never persisted (data-model precedent §2.5 from 062).

**Derived views**: `villageView(state, content)` is re-implemented to return
`{ houses, population, beds, idle, stokers, miners, researchers, litHouses,
nextHousePrice: Decimal | null, maxHouses }` (`nextHousePrice` null at the
12-house cap). `VillageMilestoneView` / `milestones` / `nextThreshold` are
deleted.

**Transitions**: `assign` (free, ±1, clamped, no-op same-reference) →
`buyHouse` (coal-deducting, cap/affordability no-op) → `settleVillage`
(+1 population per interval while beds remain, accumulator reset when full)
→ derived lit/running counts change automatically. No other state shape
changes; `MineState`/`MiningState` envelopes unchanged.

## Contracts (Phase 1)

Internal interfaces only — no external API. The binding contracts are the
engine function signatures and store actions:

| Contract | Signature / shape |
|---|---|
| Assignment | `assignVillager(state, content, job: "stoker" \| "miner" \| "researcher", delta: 1 \| -1): MiningState` — no-op same-reference on any clamp breach. |
| Staffing gates | `staffedGenerators(state, content): number`; `drillsRunning` / `labsRunning` cap by staffed count in addition to power. |
| Houses | `housePrice(content, houseCount): Decimal`; `buyHouse(state, content): MiningState` (no-op same-reference at cap / unaffordable). |
| Growth | `settleVillage(state, content, elapsedMs): MiningState` — called only from the `settleProducers` 1-second loop. |
| View derivation | `villageView(state, content): VillageView` (shape above); `litHouses` derived from `powerUnusedPerSec`. |
| Store actions | `{ type: "assign"; job; delta }`, `{ type: "buyHouse" }` added to `Action`; existing `tick` fan-out unchanged in shape. |
| Save | Optional `houseCount` / `population` / `stokerCount` / `minerCount` / `researcherCount` / `arrivalAccumulatorMs` on `SerializedPowerState`; version stays 21. |

UI contract: `VillageView` exposes `role="img"` with an aria-label stating
population, job counts, and lit houses; `VillagePanel` exposes per-job `+`/`−`
buttons (aria-labels naming job and direction) and a Buy House button —
all DOM, operable without the canvas (FR-010).

## Project Structure

```text
specs/076-village-idea/
├── spec.md            # Done
├── idea.md            # Owner design doc (input)
└── plan.md            # This file

src/
├── content/mining.ts          # + VillageDef, − villageMilestones, validators
├── engine/
│   ├── model.ts               # PowerState: + 6 village fields
│   ├── power.ts               # staffing gates, assignVillager, houses, settleVillage, new villageView
│   ├── state.ts               # seed village fields
│   └── save/schema.ts         # optional village fields in SerializedPowerState/parsePower/serialize
├── state/store.ts             # + assign, buyHouse actions
├── ui/
│   ├── screens/MineScreen.tsx # centre: VillageGrid → VillageView; right: VillageStatusCard → VillagePanel
│   ├── components/
│   │   ├── VillageView.tsx    # NEW — vanilla PixiJS 8 mount (centre column)
│   │   ├── VillagePanel.tsx   # NEW — DOM job controls + house buy + population/era goal (right column)
│   │   ├── PowerPanel.tsx     # staffed counts + "unstaffed" stop reasons
│   │   └── VillageGrid.tsx    # DELETED
│   └── styles.css             # village-grid styles → village-view / village-panel styles
tests/unit/
├── mining/village.test.ts     # rewritten: staffing, assignment, houses, growth, lit, offline
├── mining/power|drills|labs|coal-research|save.storage.test.ts  # staffed fixtures (R9)
├── content/mining-content.test.ts  # village validator cases
└── ui/VillagePanel.test.tsx   # DOM controls + fallback; VillageGrid tests removed
```

**Structure Decision**: existing four-layer layout, no new directories.
Village logic stays in `power.ts` (R2); the view splits into a Pixi mount
(centre) and a DOM panel (right column) so the Control Room keeps its
`296 | 640 | 296` shape — the canvas gets the full centre column, controls
stay in the scrollable side columns where every other control lives.

## File-by-File Change Plan

1. **`src/content/mining.ts`** — add `VillageDef` + `village` entry (values
   above); delete `VillageMilestoneDef`, `villageMilestones` field and its
   validator loop; add village validators. No other content edits.
2. **`src/engine/model.ts`** — six fields on `PowerState` (above).
3. **`src/engine/state.ts`** — seed the six fields in `createInitialMiningState`.
4. **`src/engine/power.ts`** — the core. Staffing readers + gates (R3);
   `assignVillager` (R4); `housePrice`/`buyHouse`/`villageBeds` (R6);
   `settleVillage` + hook into `settleProducers` loop (R5); `powerSlice`
   extended with defaults; `villageView` re-implemented, milestone types
   deleted; `drillStopReason`/`labStopReason` gain `"unstaffed"`.
   `settleDrills`/`settleLabs` use the `*Running` helpers.
5. **`src/engine/save/schema.ts`** — optional fields on
   `SerializedPowerState`; `parsePower` defaults + job-count clamping (R7);
   `serialize` writes them; version untouched.
6. **`src/state/store.ts`** — `assign` and `buyHouse` in `Action` and
   `reduceAction`. Tick fan-out shape unchanged (`settleProducers` now
   includes `settleVillage` internally).
7. **`src/ui/components/VillageView.tsx`** (new) — vanilla PixiJS 8 mount
   (R1, R8): host div, `useEffect` init with unmount guard, ticker lerp,
   smoke/window states, building hit areas dispatching `assign`, DOM
   fallback on init failure, aria-label summary. Reads via
   `useSyncExternalStore` like every other panel.
8. **`src/ui/components/VillagePanel.tsx`** (new) — DOM panel: population /
   beds / houses, per-job `+`/`−` buttons + counts, idle count, next house
   price + Buy House button, era-goal block absorbed from
   `VillageStatusCard`. Replaces `VillageStatusCard` in the right column.
9. **`src/ui/components/PowerPanel.tsx`** — head shows staffed count
   (`Generators ×N · M staffed`, etc.); new `"unstaffed"` stop-reason copy
   ("stopped — no miner assigned." / "no researcher assigned.").
10. **`src/ui/screens/MineScreen.tsx`** — centre: `<VillageView />`;
    right column: `<VillagePanel />` instead of `<VillageStatusCard />`.
11. **`src/ui/styles.css`** — remove `.village-grid*` rules; add
    `.village-view` (host fills `.control-room__centre`, canvas 100% width,
    no overflow) and `.village-panel` rules reusing `.machine-card` tokens.
12. **`package.json`** — add `pixi.js` v8 (exact major pinned at implement
    time from the latest 8.x; no other dependency change).

## Risks & Mitigations

- **Existing tests break on the staffing gate (R9).** Highest risk. Mitigation:
  shared `staffAll` fixture helper; implement audits all six affected suites;
  CI green required before merge; never weaken the gate to green a test.
- **PixiJS 8 API churn.** `Application` init is async (`await app.init(...)`);
  an unmount-before-init race must be guarded (cancel flag checked after
  await; destroy if mounted state gone). Fallback DOM path (R8) bounds the
  blast radius of any render bug.
- **WebGL unavailable / headless.** Pixi init failure must degrade to the DOM
  fallback, not throw — verified by a Playwright DOM check with canvas
  assertions only on counts/controls, plus a unit test for the fallback
  branch if the mount seam allows it (injectable app factory is overkill —
  guard with `try/catch` and test the DOM controls, which are the real
  contract).
- **Balance feel.** 30 s arrivals, 1.3 growth, 12-house cap are first
  guesses (spec Scope decision 10); the plan fixes rules, not tuning. All
  numbers are content, so playtest re-tuning is a data edit.
- **Accumulator / offline semantics.** Reset-on-full-beds is a deliberate
  simplification (no partial-progress carry into the next house). Documented
  in R5; acceptable for coal era, revisit only if playtest complains.
- **Save hand-edits / old saves.** `parsePower` clamping (R7) + graceful
  defaults; no version bump means a bad field can never brick a save — worst
  case it loads as a fresh camp with a warning.
- **Frontend-Design gate (XII).** UI code before `/frontend-design` is
  unreviewed by definition; implement must run the gate first and treat its
  output as binding for layout/colour/typography of the village view.

## Verification (Phase 1 — quickstart)

**Local gates (implement step, before CI):** `npm run typecheck`,
`npm run lint`, `npm run build`. No `npm run test` locally — CI only.

**CI (Vitest):** new/updated suites must cover the spec acceptance
scenarios: staffing gate (0 stokers → no burn/power; +1 stoker → 2/s),
assignment clamps (population and machine limits, same-reference no-op),
house price/buy (30 coal, cap at 12, unaffordable no-op), population
arrival (30 s interval, beds full stops, offline via `settleProducers`
8-hour cap), lit houses (spare-power shortfall → newest unlit, beds full),
save round-trip + old-save fresh-camp default (SC-006), validator branches
for the new content, dilemma check (US4: shifting one villager changes
science/coal rates in opposite directions). Existing suites green with
staffed fixtures (R9).

**Playwright DOM verification (implement step, `npm run dev`):** script
drives the real DOM — (1) fresh load: assign a stoker via `+`, assert
aria-label/power readout changes and no power before assignment;
(2) buy a house, assert house count/price updates; (3) `+`/`−` controls
change job counts; (4) canvas host mounts (`canvas` element present in the
centre column) and the view's aria-label reports population/job counts;
(5) combat-regex smoke check on rendered text (standing gate). Assertions
stay DOM-level (counts, labels, buttons) — never pixel-level, per the
memory rule for visual checks. Tests themselves run in CI only; the
Playwright script is a one-off verification aid, not committed unless the
implementer judges it durable.

**Manual sanity (implement step):** fresh game → assign stoker → generator
runs, smoke visible; buy drill, assign miner → coal accrues; buy house →
population grows after 30 s; lab + researcher → science accrues; Steelworks
preview still visible from the start.

## Out of Scope (roadmap only — do not build)

Later eras (Industry → Oort Cloud), automation research, named villagers /
stories, ascension implementation (carry-over decision recorded: extra
shafts only), `@pixi/react` / React 19, `@pixi/tilemap`, asset pipeline,
auto-assign defaults, supply chains. All deferred per spec.

## Sequencing for the Tasks Step

1. Content + model + state seeds (data first).
2. Engine: staffing gates → assignment → houses → growth → `villageView`.
3. Save schema optional fields.
4. Store actions.
5. `/frontend-design` gate → UI: `VillagePanel`, `VillageView`, `PowerPanel`
   readouts, `MineScreen` swap, CSS, `VillageGrid` deletion.
6. Tests (fixtures first — R9 — then new suites) + Playwright DOM check.
7. `/ponytail-debt`, Feature Ledger update, commit/push per workflow.
