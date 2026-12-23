# Research: Labs and the Power Split (MVP Step 3 — coal era)

**Feature**: 064 · **Branch**: `coal-era` (sandbox — artifacts commit directly, no per-feature branch) · **Date**: 2026-12-23
**Spec**: [spec.md](./spec.md) (commit `b6b8602` — Q1–Q3 confirmed by the owner 2026-12-23; every recorded scope decision stands as written)

Every unknown below was resolved against the branch code (verified at `b6b8602`; the spec's
`file:line` anchors were re-checked, not trusted blindly) and against the three binding owner
confirmations of 2026-12-23: (1) supply-split allocation with the 063 floor rule per side (Q1),
(2) default 0% — regression-safe (Q2), (3) science as a Decimal on the power slice + persisted
slider percent (Q3). No NEEDS CLARIFICATION remains — the owner answered every question before
this step.

## R1. Lab math and the split extend `src/engine/power.ts` — the power system stays one module

**Decision**: lab settlement, purchase, the derived lab helpers and the supply-split arithmetic all
live in `src/engine/power.ts` beside the generator and drill functions. No new engine module, no
resolver edit, no `autoMiner.ts` edit.

**Rationale**: 062's research R1 and 063's R1 both recorded exactly this plan — "one module = one
seam for the whole power system, so rows 063–065 extend a file, not scatter edits" (this row IS
row 064 of that sentence). The split is allocation logic over the SAME derived supply the drills
already read (`powerMadePerSec`, power.ts:110-114); labs are the supply's second consumer; the
three passes (burn, dig, science) form one closed loop that must stay in one file to stay honest.
FR-009's "pure module helpers beside the existing power engine" is satisfied — the lab math IS the
power engine module. The resolver (`src/engine/mining/resolver.ts`) is untouched; labs bypass
extraction entirely (no vein/site/RNG/inventory contact).

**Alternatives considered**: (a) a new `src/engine/labs.ts` — rejected: it would import the supply
and split helpers anyway, and splitting supply arithmetic (drills side) from lab math would put
the one ratio that matters (supply ÷ draw, per side) across two files; (b) a resolver stage —
rejected twice over: settlement is not an extraction action and labs must touch NO site/RNG state
(the 062 R2 / 063 R1 reasoning, unchanged).

## R2. Lab content: `content.labs: LabDef[]` + two tuning knobs — the DrillDef mirror

**Decision** (FR-009 — every parameter declarative; rebalance = data edit):

```ts
export interface LabDef {
  id: string;
  displayName: string;
  priceOreId: string;
  powerDrawPerSec: Decimal;
  sciencePerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}
```

One authored entry — `id: "coal-lab"`, `displayName: "Lab"`, `priceOreId: "coal"`,
`powerDrawPerSec: d(2)`, `sciencePerSec: d(1)`, `basePrice: d(50)`, `priceGrowth: 1.15` (owner
numbers adopted unchanged, scope decision 6). `MiningContent` gains `labs: LabDef[]`; the engine
reads `content.labs[0]` as THE lab (scalar slice, the `theGenerator`/`theDrill` pattern,
power.ts:23-25, 161-163). A `LabDef` carries NO `fuelOreId` and NO `digsOreId` — a lab burns no
fuel and digs nothing; it claims power and produces science, so its only channel reference is the
price channel.

**Two tuning knobs**: `starterLabs: number` (authored `0`, validated integer ≥ 0 — FR-009 names
it; the roadmap's start line names only "20 coal and 1 generator") and `defaultLabSharePercent:
number` (authored `0`, validated integer ∈ [0, 100]). The second knob follows 063 R2's reasoning
exactly: the fresh-seed (`state.ts:98-101`) and parse-default (`parsePower`) sites must stay
content-referenced, and the owner may retune the default split later as a data edit. Naming
deviates from the `starter*` prefix on purpose — the slider is a standing setting, not an owned
count; `defaultLabSharePercent` says what it is.

**Validator block** mirrors the drills one (mining.ts:1620-1641): ≥ 1 entry, unique lowercase-kebab
id, `priceOreId ∈ oreTypes`, `powerDrawPerSec > 0`, `sciencePerSec > 0`, `basePrice > 0`,
`priceGrowth > 1`, plus `starterLabs` integer ≥ 0 and `defaultLabSharePercent` integer in [0, 100].

**Ponytail marker (FR-009, mandated)**: the scalar `mine.power.labCount` slice assumes exactly ONE
lab type; the upgrade path is a keyed `Record<labId, number>` if a second type is ever authored —
the same ceiling the generator/drill markers already record (mining.ts:396-399, 420-422). Per
FR-016 the artifact code examples above carry NO comments; the implement step writes the mandatory
`ponytail:` marker above `LabDef` (invariant 8 requires it — the sanctioned exception), resolved via
`/ponytail-debt` before "done".

**Alternatives considered**: tuning-only constants — rejected: Key Entities put lab parameters in a
content entry (GeneratorDef/DrillDef precedent), and tuning would mix one entity's params with
global knobs (062 R3 / 063 R2, same reasoning).

## R3. Split arithmetic: exact Decimal complement; the floor rule per side; p = 0 is byte-identical

**Decision** (owner Q1 confirmed — supply split by percent, floor rule per side):

```
p      = state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent  // bounded native integer 0–100
supply = powerMadePerSec(state, content)                                             // existing helper — ZERO when starved
labPower   = supply.mul(d(p)).div(d(100))
drillPower = supply.sub(labPower)
```

Invariants, all testable (contract power-split §1):

1. **Sum exactness**: `drillPower + labPower = supply` — the drill side is the COMPLEMENT by
   subtraction, never an independent `supply × (100 − p)/100` computation. Independent rounding on
   two divisions could break the sum; `sub` after `mul/div` cannot (the two sides are
   definitionally complementary at Decimal precision). Both sides ≥ 0: `p ≤ 100` bounds
   `labPower ≤ supply` (mul by ≤ 100 then div by 100 cannot exceed `supply` at game magnitudes;
   and even in a pathological rounding case the complement absorbs it — the invariant is on the
   pair).
2. **Per-side floor rule (063 unchanged)**: `running = min(owned, floor(sideAllocation ÷ sideDraw))`
   — drills draw 1, labs draw 2. No machine ever runs at a reduced rate; the fractional remainder
   of each side's allocation is unused. Used power = `drillsRunning × drillDraw + labsRunning ×
   labDraw ≤ supply` always, so `powerUnusedPerSec = supply − used ≥ 0` is honest.
3. **Boundary exactness**: `p = 0` → `labPower = ZERO` (mul by `d(0)`), `drillPower = supply.sub(ZERO)`
   — the drills' allocation is the supply itself, so `settleDrills`, `drillsRunning`,
   `drillStopReason` and `powerUsedPerSec` produce values IDENTICAL to shipped 063 (the floor of
   an equal Decimal is the same Decimal). `p = 100` → `labPower = supply.mul(d(100)).div(d(100))`
   (exact for game-scale mantissas — `×100` then `÷100` round-trips), `drillPower = ZERO` → all
   drills stop with the diverted reason, labs take the whole supply.
4. **Native entry only at the boundary**: `p` is a bounded native counter (0–100, clamped at the
   store trust boundary); it enters Decimal math ONLY via `d(p)` — the autoMiner fill-rate
   precedent (062 contract §2). No native `Math.pow`/`Math.round` on gameplay quantities; the
   price curve keeps the wrapper `.pow()` (power.ts:129, 234 pattern).
5. **No float drift on the split**: `supply.mul(d(p)).div(d(100))` is pure Decimal; a percentage
   of a Decimal supply never touches a JS float (spec Edge Cases).

**Why floor-per-side and not proportional rates**: owner Q1 — continuous proportional sharing was
rejected (it contradicts the owner-confirmed 063 rationing decision, removes every fully-stopped
machine and blurs the honest integer rates the panel shows). The floor split keeps both sides'
rates exact and makes slider boundaries visible and consequential: crossing one starts/stops a
whole machine and changes coal/s and science/s together.

**Power remains a flow**: the split operates on the per-second supply; no allocation is stored, no
power stock exists (062 data-model §2.5). The unused remainder is displayed (FR-006b), never
accumulated.

**Alternatives considered**: (a) per-side independent percentages (`supply × p/100` and `supply ×
(100−p)/100` as two divisions) — rejected by invariant 1: two rounded divisions need not sum to
supply; the complement construction makes the invariant structural, not incidental; (b) splitting
the GENERATOR COUNT instead of the power flow — rejected: generators make power, machines draw
it; the split belongs on the consumer side where the draws live; (c) rounding the split UP for
the favored side — rejected: it would let a side claim power that does not exist (used > supply).

## R4. Stop reasons: drill taxonomy gains "diverted"; lab taxonomy is new; both stay derived

**Decision** (FR-005 — derived, distinct, queryable, never persisted):

`drillStopReason(state, content): "starved" | "supply" | "diverted" | null` (amends 063 contract §3):

- `"starved"` — `isGeneratorStarved` (power.ts:89-95): NO power is made at all. Precedence:
  starved outranks every allocation reason (spec Edge Cases).
- `"diverted"` — fueled (supply > 0) and stopped with `p > 0`: the supply exists but the split gave
  its drill-side share to labs. This is the spec's "power diverted to labs" reason.
- `"supply"` — fueled and stopped with `p = 0`: the drills' allocation IS the full supply and it is
  still short (063's semantics, unchanged at the default — the regression-safety requirement).
- `null` — nothing stopped (`running ≥ owned`, including `owned = 0` — no stopped copy for
  unowned machines, 063 US2 scenario 5).

`labStopReason(state, content): "starved" | "no-allocation" | "short" | null`:

- `"starved"` — generators starved (same precedence).
- `"no-allocation"` — fueled, `p = 0`: no power is allocated to labs at all (the spec's first
  FR-005 lab reason — US1's "the panel honestly says it has no power allocation").
- `"short"` — fueled, `p > 0`, but `labPower < owned × labDraw`: the allocation is short of the
  draw (the spec's third lab reason).
- `null` — nothing stopped (including `owned = 0`).

**Auto-restart stays derivation (FR-005)**: no enabled/stopped flag exists, is stored, or may be
added for either machine class — both running counts recompute from supply + the slider every
settle, so machines resume on their own the moment their allocation covers their draw. A slider
move is fully derived: no hysteresis, no settle-ordering coupling — the next settle reflects the
new split immediately (spec Edge Cases).

**Companions** (read-only, UI-ready): `labsRunning` / `labsStopped` (`owned − running`, never
negative) / `labSciencePerSec` (`running × sciencePerSec` — FR-006c) / `powerUnusedPerSec`
(`supply − powerUsedPerSec` — FR-006b) / `powerUsedPerSec` AMENDED to include the lab draw
(`drillsRunning × drillDraw + labsRunning × labDraw`; at `p = 0` with 0 labs owned the value is
identical to 063). All degrade gracefully at `owned = 0` / absent slice / invalid content (0/null/
ZERO, no throws — 063 contract §3 pattern).

**One lab type ⇒ one reason class per instant**: as with drills (063 R4), a summary count + reason
surface carries the full information content; per-machine chips are unnecessary.

## R5. Settlement order within one tick: generators → drills → labs, same elapsed window

**Decision**: the store's `tick` fan-out (store.ts:462-489) chains one more append-only line:
`settleLabs(settleDrills(settleGenerators(furnaceSettled, content, elapsedMs), content,
elapsedMs))` — all three passes read the SAME `elapsedMs` and the same derived post-burn supply.
No sub-window splitting (063 R5's reasoning carries over unchanged).

**Rationale**: the spec's Edge Cases fix the observable contract — "fueled + allocation covering
draw ⇒ rated rates; otherwise stopped with the stated reason" — and defer the intra-tick ordering
to this plan step. The chain delivers exactly it: a long hidden-tab window burns the whole stock
first; if coal hits 0, both consumer passes in that same window see `isGeneratorStarved` true and
stop (they resume on the next fueled settle — R3/R4 derivation). **Drills-vs-labs order is
immaterial**: the two passes write disjoint keys (`inventory[coal]` vs `power.science`) and both
read only derived helpers on the same post-burn state — no read-write hazard either way; drills
settle first only because the append-only history put them there (minimal diff). Splitting one
elapsed window into fuel-driven sub-steps would be new machinery with no spec demand behind it
(rung 1: does this need to exist? No — row 067 owns offline rules for the whole loop, FR-011).

**Ordering safety**: `settleGenerators` (burn), `settleDrills` (coal deposit) and `settleLabs`
(science add) compose sequentially with disjoint writes; each no-op path returns the SAME state
reference (store convention), so an inert pass costs nothing.

## R6. State: three optional slice fields; the `powerSlice` read helper; the named one-line adaptation

**Decision**: `PowerState` (model.ts:153-158) gains three OPTIONAL fields — `labCount?: number`
(read idiom `?? content.tuning.starterLabs`), `science?: Decimal` (read idiom `?? ZERO`),
`labSharePercent?: number` (read idiom `?? content.tuning.defaultLabSharePercent`) — exactly the
063 R6 optional-field rationale (pre-row in-branch saves and hand-built fixtures legitimately lack
the field; parse/seeding guarantee it on every live path). The slice's "no Decimal fields" doc
invariant (model.ts:144-152) is consciously AMENDED per FR-007/owner Q3: `science` is its first
Decimal field; the doc block is edited minimally (remove the blanket clause, note the exception).
`model.ts` and `schema.ts` are NOT on the do-not-touch list (spec Background).

**Every runtime path seeds/materializes**: `createInitialMiningState` (state.ts:97-101) writes all
five fields (`labCount: tuning.starterLabs`, `science: ZERO`, `labSharePercent:
tuning.defaultLabSharePercent` — FR-007's "seeded on fresh start"); `parsePower` fully materializes
a parsed slice (per-field defaults + warns); the three buy paths and `settleLabs` reconstruct via
the new helper below.

**The `powerSlice` read helper (generalizes 063 R6's preservation rule once)**:

```ts
function powerSlice(state: MiningState, content: MiningContent): PowerState {
  const slice = state.mine.power;
  return {
    generatorCount: slice?.generatorCount ?? content.tuning.starterGenerators,
    drillCount: slice?.drillCount ?? content.tuning.starterDrills,
    labCount: slice?.labCount ?? content.tuning.starterLabs,
    science: slice?.science ?? ZERO,
    labSharePercent: slice?.labSharePercent ?? content.tuning.defaultLabSharePercent,
  };
}
```

Every write path reconstructs through it — `buyGenerator`: `power: { ...powerSlice(state, content),
generatorCount: count + 1 }`; `buyDrill`: same shape with `drillCount: count + 1`; `buyLab`: with
`labCount: count + 1`; `setLabSharePercent`: with `labSharePercent: <clamped>`; `settleLabs`: with
`science: slice.science.add(gain)`. This replaces 063's two hand-picked sibling reads with one
helper and makes FR-013's three-way preservation structural: buying ANY machine preserves the
other two counts, science AND the slider percent — the silent-data-loss trap (063 R6) can no longer
recur when row 065 adds fields. Behavior at 063 defaults is identical for the h1/h2 regressions
(`buyGenerator` keeps `drillCount`; `buyDrill` keeps `generatorCount`).

**The named one-line adaptation in the 063 suite (the dispatch's regression expectation)**:
`drills.test.ts:343` asserts `Object.keys(dug.mine.power)` equals exactly
`["drillCount", "generatorCount"]` — a FIXTURE-SHAPE assertion on the fresh state, which the new
seed now grows to five fields. The expected list becomes the five sorted keys
`["drillCount", "generatorCount", "labCount", "labSharePercent", "science"]`. This is the ONLY
edit to either 063 suite; it is not a behavior change (rationing counts, reasons, rates, prices,
the recovery loop, save degradation all hold at the default — SC-004). It flows deterministically
from FR-007's "seeded on fresh start"; the alternative (not seeding the new fields, relying on the
lazy-default reads alone) would keep the assertion green but contradict FR-007 and the
seed-everywhere convention, for no real benefit. All other 063 assertions use tolerant matchers
(`stringContaining` warns, field-level reads) and survive the added per-field parse warnings
unmodified — verified against drills.test.ts:242-289 and power.test.ts:245-274.

**Save surface** (contract lab-engine §6): `SerializedMineState.power` (schema.ts:115-120) gains
`labCount?: number`, `science?: string`, `labSharePercent?: number`; serialize maps ALL fields
explicitly (024 lesson — `science` is a Decimal; a spread leaks it into JSON), defaulting via
tuning knobs / `ZERO.toString()` when a hand-built state lacks them; `parsePower` (schema.ts:487-519)
extends per-field: `labCount` mirrors the `drillCount` pattern (malformed → `starterLabs` + warn);
`science` mirrors `parseMiningXp` (schema.ts:455-466 — malformed/absent → `ZERO` + warn);
`labSharePercent` well-formed finite ≥ 0 → `Math.min(100, Math.trunc(...))`, else default + warn.
`CURRENT_SAVE_VERSION` stays **20**; `migrate.ts` untouched (FR-008).

## R7. Legacy isolation: science lives outside every inventory channel; the do-not-touch list takes zero diff

**Decision** (FR-007/FR-012/SC-007): `settleLabs` writes ONLY `power.science`. It reads no site,
no vein, no shaft, no backpack, no robot, no RNG (`state.rng` byte-identical), never calls `resolve`
or `tickMiner`, depletes nothing. Science is NOT an `OreType`: it appears in no `inventory` key,
no `market.prices` key, no vein material list — so no sell path (manual, auto-sell, robot) can
reach it and no new sell-guard code exists or is needed (FR-014's coal side is untouched: lab
purchases deduct coal through the buy path only). The isolation is ASSERTED, not assumed (contract
§7: science never appears in `inventory`; every sell surface leaves it and the coal balance
behaviour unchanged). `src/engine/autoMiner.ts`, resolver/stages, shaft assignment, durability,
market math, `migrate.ts` and `CURRENT_SAVE_VERSION` take zero diff (FR-012 — absolute); the
implement sweep must not rewire auto-miner semantics.

**Why not an OreType (owner Q3 confirmed)**: the inventory channels are bound to the market, veins,
backpacks and validators; science is a power-derived production channel with no mine, no price and
no seller — adding it as an OreType would drag all of that onto a resource no one mines. The power
slice is its natural home; the cost is one explicit serialize mapping (R6), which the 024 lesson
already prescribes.

## R8. UI surface: PowerPanel gains the slider, the lab row, the science readout and unused/s; the gate decides pixels

**Decision** (FR-006/FR-015 — `/frontend-design` runs at the START of the implement step; this
plan fixes the information content and the component/state names, not the layout):

- **The slider (FR-004/FR-006a)**: a native `<input type="range" min={0} max={100} step={1}>` in
  PowerPanel.tsx — value from `state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent`,
  `onChange` dispatching `{ type: "setLabSharePercent", percent: Number(event.target.value) }`
  (the store clamps — the trust boundary). A visible split readout beside it (labs share / drills
  share as percentages) so "its current split is visible" (FR-006a) holds without opening anything.
  One slider, one control — no per-machine assignment exists (FR-004). Placement (strip row vs its
  own section) and wording are the gate's call.
- **The lab row (FR-006c/d)**: lab count + running readout (`labsRunning`/`labsStopped`), the
  stopped indication with its stated reason from `labStopReason` (mirroring the 063 stopped-strip
  treatment, styles.css danger-accent precedent), the SCIENCE STOCK (`power.science`, via
  `formatInt` — the stock only grows this row) and `labSciencePerSec`, plus the lab buy control —
  price from `labPrice(content, labCount)`, disabled while coal < price (affordable AT equality),
  dispatching `buyLab`. **Accessible-name uniqueness (063 lesson / spec Edge Cases)**: the lab
  button's aria-label must not collide with "Buy a generator for …" / "Buy a drill for …" or the
  smoke test's `/Buy a generator/i` regex — "Buy a lab for N Coal" is distinct from both.
- **The unused/s cell (FR-006b)**: `powerUnusedPerSec` beside Made/s and Used/s in the supply row —
  the honest remainder that motivates the next slider move (US3 scenario 3). The Used/s cell now
  reads drills + labs (R4 amendment; identical at the default).
- **State the UI reads** (all from power.ts helpers + the slice; the UI recomputes NO gameplay —
  the 063 rule): `labSharePercent`, `labCount`, `labsRunning`, `labsStopped`, `labStopReason`,
  `labSciencePerSec`, `powerUsedPerSec`, `powerUnusedPerSec`, `labPrice(content, labCount)`,
  `power.science`, affordability against the coal stock. The drills-share display (`100 − p`) is
  presentation arithmetic on a bounded integer, not gameplay computation.
- **MineScreen.tsx**: no structural change expected — PowerPanel already renders in the action
  zone (063 R8); copy disposition stays the gate's call.
- Combat-regex smoke gate stands: the new copy ("Lab", "Science", "diverted", slider labels)
  contains no combat vocabulary.

## R9. Test strategy: CI-only; one new engine suite, additive UI + validator cases, the named one-line adaptation

**Decision** (owner policy — the suite never runs locally; CI carries it):

New `tests/unit/mining/labs.test.ts` (fixture helpers mirror drills.test.ts's `fresh` / `withFuel` /
`withGenerators` / `withDrills` pattern, :38-79, plus `withLabs` / `withLabShare` siblings):

- **US1 / SC-001 (done-when, labs half)**: fresh game → `buyLab` deducts EXACTLY 50 (coal 20 →
  needs funding: seeded 20 coal + drill output, or a funded fixture), count 1, next price 57.5,
  third 66.125; at a share covering the draw (e.g. 2 fueled generators, `p = 50`): the lab runs,
  science grows exactly 1/s per running lab; at `p = 0` it cannot run — reason "no-allocation",
  science stays ZERO.
- **US2 / SC-002 (done-when, slider half)**: split math at the boundaries — 0%, 25% (supply 4 →
  labPower 1 < draw 2 → labs stop "short"; drills keep floor(3/1) = 3), 26% (boundary ±1:
  labPower 1.04 → still 0 labs — the floor bites where expected), 50% (2 of 4 → lab runs, one drill
  stops "diverted"), 100% (all drills stop "diverted", labs take the supply); starved fixture at
  any `p` → everything stops "starved", the split is irrelevant; a slider move mid-run changes the
  next settle's counts and rates immediately (no hysteresis).
- **Recovery-loop continuity (the dispatch's requirement)**: the 063 recovery-by-tapping scenario
  (drills.test.ts (d)) holds WITH labs owned at the default split — starved + labs owned + `p = 0`
  → tap → coal → fuel → power → drills auto-restart and dig, labs stay stopped "no-allocation",
  science ZERO. Asserted step by step (a labs.test.ts sibling of the 063 test, not a modification
  of it).
- **US3 / SC-003**: three consecutive lab buys deduct exactly (50 / 57.5 / 66.125); supply 8 at
  `p = 50` with 2 labs → both run (4 power/s, 2 science/s), drills take floor(4/1); fractional
  remainder displayed (supply 3 at 50% → used 1, unused 2).
- **Three-way preservation (FR-013)**: `buyGenerator` / `buyDrill` / `buyLab` each preserve the
  other two counts, `science` and `labSharePercent` — three regression tests (the 063 h1/h2 pair
  extended).
- **SC-005 save**: lab count, science and slider percent survive serialize→deserialize (science as
  a string — no Decimal leak); missing/malformed `labCount` / `science` / `labSharePercent` on a
  valid slice → seeded defaults + `console.warn` spies, never throws; `labSharePercent` out of
  range clamps, fractional truncates; whole-slice absence seeds all five fields.
- **SC-007 science isolation**: science never appears in any `inventory` key after settlement;
  every sell surface (manual, auto-sell, robot) leaves science and the untouched channels as they
  were.
- **Legacy isolation (FR-012)**: a settle with labs running leaves site remaining totals,
  `ownedMiners`, `rng.counter` and shaft state untouched (the drills.test.ts :187-205 probe
  pattern).
- **Determinism (SC-006)**: a seeded replay reproduces exact science/coal/allocation outcomes; no
  wall-clock or `Math.random()` under `src/engine/`.
- **No-ops**: `owned = 0` / `elapsed ≤ 0` / `running = 0` / invalid content → same reference or
  graceful 0/null/ZERO reads.

`tests/unit/ui/PowerPanel.test.tsx` — ADDITIVE cases only (existing 063 cases stay untouched): the
slider control exists with its current split visible; moving it changes the displayed running
counts and rates (dispatch through the store, assert the readouts — FR-006 information content,
not layout); the lab buy control is enabled AT the price and disabled below; the science stock and
rate render; the unused/s cell renders the remainder.

`tests/unit/content/mining-content.test.ts` — ADDITIVE validator branches (R2): authored-clean +
corrupted-copy cases for `labs` (entries, ids, channel refs, positive rates, growth > 1),
`starterLabs` (integer ≥ 0) and `defaultLabSharePercent` (integer ∈ [0, 100]).

`tests/unit/mining/drills.test.ts` — ONE named adaptation: the key-list assertion at :343 (R6).
`tests/unit/mining/power.test.ts`, `fuel-bound-sell.test.ts`, economy suites: audited, expected
green unmodified (optional fields compile; new parse warns match the tolerant `stringContaining`
assertions; the tick fan-out is append-only). The smoke test renders the new strip clean
(combat-regex gate; `/Buy a generator/i` still matches the untouched generator button — R8).

**Rationale**: the row's observable contract (done-when both halves + the split invariant) lives in
pure settle/allocation math — one engine suite proves it without a browser; the "slider visible,
moving it changes the rates" half needs render-level assertions, which are additive to the existing
PowerPanel test file.