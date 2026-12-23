# Research: Drills (MVP Step 2 — coal era)

**Feature**: 063 · **Branch**: `coal-era` (sandbox — artifacts commit directly, no per-feature branch) · **Date**: 2026-12-23
**Spec**: [spec.md](./spec.md) (commit `6d2d309` — Q1–Q3 resolved by the owner 2026-12-23; all recorded scope decisions confirmed, plus two binding additions)

Every unknown below was resolved against the branch code (verified at `6d2d309`; the spec's
`file:line` anchors were re-checked, not trusted blindly) and against the four binding owner
answers of 2026-12-23: (1) drill coal stays in the fuel-bound coal channel — FR-015 holds,
(2) floor allocation in purchase order WITH automatic restart when power returns, (3) drills
coexist with the untouched legacy auto-miner/shaft machinery, (4) a recovery-loop test is
required (tap → coal → generator fuel → power → drills auto-restart → dig). No NEEDS
CLARIFICATION remains — the owner answered every question before this step.

## R1. Drill math extends `src/engine/power.ts` — the power system is one module

**Decision**: drill settlement, purchase and the derived allocation helpers live in
`src/engine/power.ts` beside the generator functions. No new engine module, no resolver
edit, no `autoMiner.ts` edit.

**Rationale**: 062's research R1 recorded exactly this plan — "one module = one seam for the
whole generator system, so rows 063–065 (drills/labs/research consumers) extend a file, not
scatter edits". A drill's only dependency is the power engine's supply derivation
(`powerMadePerSec`, `isGeneratorStarved` — already exported, power.ts:89-114); the rationing
rule is power-allocation logic (Constitution XIII: "generic pure production math"). Rows
064–065 (labs, research) extend the same seam again. FR-008's "a pure module beside the
existing power engine (furnace/generator precedent)" is satisfied: the drill math IS the
power engine module; the resolver (`src/engine/mining/resolver.ts`) is untouched — drills
bypass extraction entirely (FR-002, owner answer 3).

**Alternatives considered**: (a) a new `src/engine/drills.ts` — rejected: it would have to
import the supply/starved helpers anyway, and splitting supply (power.ts) from demand
(drills.ts) scatters the one ratio that matters (supply ÷ draw) across two files; (b) a new
resolver stage/action kind — rejected twice over: settlement is not an extraction action,
and drills must touch NO vein/site/RNG state (FR-002); forking the pipeline for a non-
extraction mechanic violates Principle XI's spirit the same way 062's flat tap did (062
research R2).

## R2. Drill content: `content.drills: DrillDef[]` + one tuning knob — the GeneratorDef mirror

**Decision** (FR-008 — every parameter declarative; rebalance = data edit):

```ts
export interface DrillDef {
  id: string;
  displayName: string;
  digsOreId: string;
  priceOreId: string;
  powerDrawPerSec: Decimal;
  digPerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}
```

One authored entry — `id: "coal-drill"`, `displayName: "Drill"`, `digsOreId: "coal"`,
`priceOreId: "coal"`, `powerDrawPerSec: d(1)`, `digPerSec: d(3)`, `basePrice: d(10)`,
`priceGrowth: 1.15` (owner numbers adopted unchanged, scope decision 6). `MiningContent`
gains `drills: DrillDef[]`; the engine reads `content.drills[0]` as THE drill (scalar slice,
the `theGenerator` pattern, power.ts:23-25). `MiningTuning` gains `starterDrills: number`
(authored `0`, validated integer ≥ 0 — note the generator knob's ≥ 1 does NOT transfer: the
roadmap's start line names only "20 coal and 1 generator"). Validator block mirrors the
generators one (mining.ts:1566-1589): ≥ 1 entry, unique lowercase-kebab ids, both ore refs
∈ oreTypes, `powerDrawPerSec > 0`, `digPerSec > 0`, `basePrice > 0`, `priceGrowth > 1`,
`starterDrills` integer ≥ 0.

**Why a `starterDrills` knob and not a literal 0**: the fresh-seed and parse-default sites
must stay content-referenced (state.ts:70-73 convention: "no literal ore id / quantity in
engine code") and the read idiom stays parallel to the generator's
(`?? content.tuning.starterDrills`). It is one data line (rung 5 of the ladder) and keeps
rows 064–065 able to retune the start without an engine edit. The spec's scope decision 4
idiom `?? 0` is satisfied because the knob is authored `0`.

**Field naming**: `digsOreId` / `priceOreId` / `powerDrawPerSec` / `digPerSec` come from the
spec's own FR-008 wording ("power draw per second, coal dug per second") and the 062
`priceOreId` precedent — a drill does NOT get a `fuelOreId` (it burns no fuel; it claims
power). "Drill types for different ores" (owner: improve later) is a second data entry plus
the keyed-slice upgrade path of R6 — not this row.

**Alternatives considered**: tuning-only constants — rejected: Key Entities put drill
parameters in a content entry (GeneratorDef precedent), and tuning would mix one entity's
params with global knobs (062 research R3, same reasoning).

## R3. Allocation math: floor of Decimal supply ÷ draw; auto-restart is derivation, not state

**Decision**: the running count is DERIVED every settle/display from current supply:

```
supply  = powerMadePerSec(state, content)                 // existing helper — ZERO when starved (power.ts:110-114)
owned   = state.mine.power?.drillCount ?? content.tuning.starterDrills
capacity = supply.div(theDrill(content).powerDrawPerSec).floor()   // Decimal.floor() — exists in break_infinity.js (verified: dist/index.d.ts:158)
running = capacity.lt(owned) ? capacity.toNumber() : owned
```

`settleDrills(state, content, elapsedMs)` deposits `running × digPerSec × elapsed/1000`
into `inventory[digsOreId]` (the fuel-bound coal channel — owner answer 1; the existing
`fuelBound` flag already protects every sell path, FR-011: no new protection code). Reject /
no-op paths return the SAME state reference: `elapsedMs ≤ 0`, `owned ≤ 0`, or `running ≤ 0`.

**`toNumber()` safety**: reached only when `capacity < owned`; `owned` is a bounded native
counter, so `capacity` is in exact native range there. When `capacity ≥ owned`, `running =
owned` — no conversion at all. Every gameplay quantity stays Decimal; only the bounded count
crosses to native (FR-009; the R9-bounded-counter precedent from 062).

**Purchase order is the floor rule, stated generally**: all drills share one authored draw,
so "full speed in purchase order until supply runs out" (FR-003, owner answer 2) is exactly
`min(owned, floor(supply ÷ draw))`; order becomes observable only if heterogeneous draws ever
exist (drill types — a later row; the keyed-slice upgrade path). Fractional supply below one
draw stops ALL drills — no drill ever runs at a reduced rate (scope decision 1, confirmed).

**Auto-restart (owner addition 2) needs no restart machinery**: no per-drill "enabled" flag
exists or is persisted (FR-004: the stopped condition is derived, never persisted). When
supply returns — fuel returns, a generator is bought, drills are sold off — the next settle
recomputes `running > 0` and drills dig again with no per-drill action. The recovery loop is
therefore a test obligation, not a feature obligation: it is proven end-to-end in R9's
scenario (owner addition 4), contract §7.

**Power "consumption" is an allocation claim, not a stock deduction**: power is a flow
(062 data-model §2.5 — nothing stock-like is stored); a running drill CLAIMS its draw against
supply, and the Used/s display (`running × drawPerSec`) is the honest consumption rate. No
power ledger exists to debit.

## R4. Stop reason: a derived two-value union, UI-ready

**Decision**: `drillStopReason(state, content): "starved" | "supply" | null` —

- `"starved"` — `isGeneratorStarved(state, content)` (power.ts:89-95): generators exist and
  the fuel stock is ≤ 0, so NO power is made at all; every drill is stopped for that reason.
- `"supply"` — fueled (supply > 0) but `running < owned`: the supply is exhausted by the
  drills ahead in purchase order (FR-004's second reason; US2 scenario 2 demands this
  distinction — "not 'generators out of fuel' — the generators have fuel").
- `null` — nothing is stopped (`running ≥ owned`, including `owned = 0` → US2 scenario 5:
  no stopped-drill copy anywhere for machines the player does not own).

Companions for the UI: `drillsRunning` / `drillsStopped` (`owned − running`, never negative —
`running` is capped by `owned` in R3) / `powerUsedPerSec` (`running × drawPerSec` — replaces
the 062 placeholder Used/s cell, PowerPanel.tsx:58-64, which reserved exactly this row) /
`drillDigPerSec` (`running × digPerSec` — the FR-005c coal-dug-per-second readout). All
derived, all read-only; the UI computes no gameplay. Presentation (one summary line vs
per-drill chips) is the `/frontend-design` gate's call — with one drill type all stopped
drills share one reason class at any instant, so a count + reason surface carries the full
information content (FR-005a).

## R5. Settlement order within one tick: generators first, drills read the post-burn state

**Decision**: the store's `tick` fan-out (store.ts:461-488) chains one more append-only line
after `settleGenerators`: drills settle with the SAME `elapsedMs`, reading the post-burn
state (`settleDrills(settleGenerators(furnaceSettled, content, elapsedMs), content,
elapsedMs)`). No sub-window splitting; the generator's single-block settle (062 contract §2)
and the drill's single-block settle stay symmetric.

**Rationale**: the spec's Edge Cases fix the observable contract — "fueled + sufficient
supply ⇒ rated rates; starved ⇒ drills stop with the reason" — and the chain delivers exactly
it: a long hidden-tab window burns the whole stock first; if coal hits 0, the drill pass in
that same window sees `isGeneratorStarved` true and stops (they resume on the next fueled
settle — R3's derivation). Splitting one elapsed window into fuel-driven sub-steps would be
new machinery with no spec demand behind it (rung 1: does this need to exist? No — the
contract is stated at window granularity, and row 067 owns offline rules for the whole loop,
FR-010).

**Ordering safety**: `settleGenerators` and `settleDrills` touch disjoint writes (burn vs
deposit on the same channel key, sequentially composed) and the drill pass reads only derived
helpers — no read-write hazard. Generators-before-drills is the spec's own ordering (FR-002:
"riding the existing per-frame tick loop AFTER the generator settlement — generation feeds
consumption").

## R6. State: `drillCount` optional on the power slice; the buy-path preservation trap named

**Decision**: `PowerState` (model.ts:153-157) gains `drillCount?: number` — OPTIONAL within
the slice exactly as scope decision 4 records (read idiom `state.mine.power?.drillCount ??
content.tuning.starterDrills`, which evaluates to the seeded 0). Every runtime path seeds it:
`createInitialMiningState` (state.ts:97-98) writes `{ generatorCount, drillCount:
tuning.starterDrills }`; `parsePower` (schema.ts:487-504) defaults a missing/malformed
`drillCount` to `tuning.starterDrills` + `console.warn`, never throws; serialize (schema.ts:
648-652) maps the field explicitly (the 024 lesson — no spread of raw state; the slice has
no Decimal fields, but explicit mapping stays the convention). `CURRENT_SAVE_VERSION` stays
**20**; `migrate.ts` untouched (FR-007 — owner sandbox decision, fresh `SAVE_KEY`).

**The trap the plan must name**: `buyGenerator`'s success path currently rebuilds the slice
as `power: { generatorCount: count + 1 }` (power.ts:152) — left alone, that silently DROPS
`drillCount` on every generator purchase (read idiom → 0: the player loses all drills). Both
buy success paths must therefore reconstruct the slice with BOTH counters, reading the sibling
via the graceful-default idiom (`buyGenerator` preserves `drillCount`; `buyDrill` preserves
`generatorCount`). Two regression tests prove it (contract §7). The optional type is kept
deliberately despite the trap: the spec binds the optional-field shape, pre-row in-branch
saves and hand-built test fixtures (power.test.ts's `withCount` helper, :49-51) legitimately
lack the field, and parse/seeding guarantee it on every live path.

**No power stock, no cumulative fields, no time anchor** — carried over from 062 (power is a
flow; settlement rides `MiningState.lastTick`, 062 data-model §2.3). `ponytail:` ceiling
(for `/ponytail-debt` at implement): the scalar `drillCount` assumes one drill type — the
upgrade path is a keyed `Record<drillId, number>` (the same ceiling the `generatorCount`
comment at mining.ts:395-398 already records; drill types are the owner's "improve later").

## R7. Legacy isolation boundary: drills touch one inventory key and nothing else

**Decision** (owner answer 3, FR-013): `settleDrills` writes ONLY
`inventory[digsOreId]` (the coal channel). It reads no site, no vein, no shaft, no backpack,
no robot, no RNG (`state.rng` byte-identical), never calls `resolve` or `tickMiner`, and
depletes nothing — an inexhaustible surface coal face. `src/engine/autoMiner.ts` (its
`tickMiner` :294, `minerBackpackValue` :349, `sellMinerOre` :379, `assignMinerShaft` :433),
the resolver/stages, shaft assignment, durability and market math are NOT edited this row;
the implement sweep must not rewire auto-miner semantics. Robots keep running unchanged —
their legacy ore output stays inert sandbox residue (062 scope decision 1 acceptance), and
their coal-retention behavior (062 contract fuel-bound-sell §4) is untouched.

**The one shared surface is deliberate**: drill deposits land on the same coal channel the
generator burns and the sell guards protect — that is the closed loop the roadmap describes
(drill output feeds the generators that power the drills), and it needs zero new protection
code because 062's guard is channel-level, not source-level (FR-011: "no new protection
code, but a regression test MUST prove drill-dug coal never leaves the channel through any
sell surface" — SC-008's drill-output variant, R9).

## R8. UI surface: PowerPanel gains the drill readouts; the gate decides pixels

**Decision** (FR-005/FR-014 — `/frontend-design` runs at the START of the implement step;
this plan fixes the information content, not the layout):

- **PowerPanel.tsx** (:23-81) is the surface (062 reserved its Used/s cell for exactly this
  row — :58-64): the Used/s cell reads the real `powerUsedPerSec` (placeholder 0 + "no
  consumers yet" note go away); new readouts — drill count, dug/s (`drillDigPerSec`), and the
  stopped state: `drillsStopped > 0` renders a visible stopped indication whose stated reason
  comes from `drillStopReason` ("supply exhausted by drills ahead" vs "generators starved —
  no power made"), mirroring the 062 starved-strip treatment (styles.css:1178-1200 danger
  accent precedent); a drill buy control beside the generator's — price from `drillPrice`,
  disabled while coal < price (affordable AT equality), dispatching a `buyDrill` action.
  Whether drills get their own row/section inside the strip, or the strip splits, is the
  gate's call (spec Assumptions: information content is fixed by FR-005).
- **MineScreen.tsx**: no structural change expected — PowerPanel already renders in the
  action zone (:187); copy disposition stays the gate's call.
- **State the UI reads** (all from power.ts helpers + the slice; the UI recomputes nothing):
  `drillCount`, `drillsRunning`, `drillsStopped`, `drillStopReason`, `powerUsedPerSec`,
  `drillDigPerSec`, `drillPrice(content, drillCount)`, affordability against the coal stock.
- Combat-regex smoke gate stands: the new copy ("Drill", "stopped", "power supply exhausted",
  "generators starved") contains no combat vocabulary.

## R9. Test strategy: CI-only; one new engine suite, one UI information-content test, validator branches

**Decision** (owner policy — the suite never runs locally; CI carries it):

New `tests/unit/mining/drills.test.ts` (fixture helpers mirror power.test.ts's `fresh` /
`withFuel` / `withCount` pattern, :33-51, plus a `withDrills` sibling):

- **US1 / SC-001**: fresh game → `buyDrill` deducts EXACTLY 10 (coal 20 → 10), count 1, next
  price 11.5; settle 10 s with ZERO taps and fuel in stock: +30 dug, −10 burned, net +2/s
  (stock 10 → 30).
- **US2 / SC-002**: 3 drills + 1 fueled generator → exactly 2 run (6 coal/s, 2 power/s
  used), third stopped with reason `"supply"` (NOT `"starved"`); starved fixture (coal 0) →
  every drill stopped, reason `"starved"`, nothing dug; `drillsStopped = 0` at owned = 0
  (US2 scenario 5 — no copy for unowned machines).
- **The recovery loop (owner addition 4 — the required test)**: starved state (coal 0, 3
  drills, 0 running, reason `"starved"`) → `applyTap` ×5 (coal 5) → settle 1 s: generator
  burns 1 (coal 4, no longer starved) → supply 2 → `drillsRunning` returns to 2 AUTOMATICALLY
  (no manual re-enable exists) → 6 coal dug in the window → coal 4 + 6 = 10. Assert every
  step; this is the done-when's recovery proof: tap gives coal → generator burns it → power
  returns → drills auto-restart and dig again.
- **US3 / SC-003/SC-004**: prices exactly 10 / 11.5 / 13.225 (10 × 1.15²); three buys deduct
  exactly each time; buying a 2nd generator lifts supply to 4 → all 3 drills run (9 coal/s)
  on the next settle; unaffordable → same-reference reject; affordable AT equality.
- **Preservation trap (R6)**: `buyGenerator` with drills owned keeps `drillCount`; `buyDrill`
  keeps `generatorCount`.
- **SC-008 drill-output variant (FR-011)**: drills running, coal stock high → `sellAll`,
  `sellOre`, `sellMinerOre`/auto-sell all leave the coal balance unchanged (the 062 guards are
  channel-level — this proves drill output rides them).
- **SC-005**: drill count survives serialize→deserialize; missing/malformed `drillCount`
  (062-era slice shape) → seeded 0 + `console.warn` spy, never throws; whole-slice absence
  still seeds `{ starterGenerators, starterDrills }`.
- **Legacy isolation (owner answer 3)**: a settle with drills running leaves site remaining
  totals, `ownedMiners`, `rng.counter` and shaft state untouched (power.test.ts's
  `siteRemainingTotal` probe pattern, :54-57).
- **Zero drills / no-ops**: `owned = 0` or `elapsed ≤ 0` or `running = 0` → same reference;
  helpers read 0/absent gracefully.
- **Determinism (SC-006)**: seeded replay reproduces exact dig/power/price outcomes; no
  wall-clock or `Math.random()` under `src/engine/`.

New `tests/unit/ui/PowerPanel.test.tsx` — FR-005a information content only (the gate decides
pixels, so the test asserts the stopped state renders its reason text and the drill
readouts, not layout): 3 drills + 1 generator → the stopped indication and the supply reason
are on screen; starved → the starved reason; 0 drills → no stopped copy anywhere (US2
scenario 5). Mirrors the 062 precedent of a screen-level UI test for one SC (MarketScreen
SC-008d).

`tests/unit/content/mining-content.test.ts` — new validator branches (R2) get authored-clean +
corrupted-copy cases per the file's established pattern.

**Existing suites — audit, expected green**: `power.test.ts` (`withCount` helper compiles
unchanged — `drillCount` optional; no drill in any 062 fixture ⇒ `settleDrills` no-ops on the
same reference, the tick fan-out change is inert for them); `fuel-bound-sell.test.ts`
(062's guards unchanged); `autoMiner.test.ts` / economy suites (untouched per R7); smoke
test (renders the new strip clean; combat-regex gate). The tick fan-out is append-only — the
062 audit list's "unchanged-system guarantee" still holds.

**Rationale**: the row's observable contract (done-when both halves + the owner's recovery
requirement) lives in pure settle/allocation math — one engine suite proves it without a
browser; the "says why ON SCREEN" half needs one render-level assertion, which is the only
UI proof 062 itself did not carry for PowerPanel.