# Contract: Drill Engine (`src/engine/power.ts` — drills extension)

**Feature**: 063 · **Date**: 2026-12-23 · Pure, deterministic, clock-free (Constitution
III/IV): every function takes its time inputs as parameters; no `Math.random()`, no
`Date.now()`, no I/O. Reject/no-op paths return the SAME state reference (store convention).
Content refs are resolved from `MiningContent` — no hard-coded ore/drill ids in engine logic
(Principle II; data-model §1). This contract is the implement step's spec for the drill
system; the 062 contracts (generator-engine, fuel-bound-sell) remain binding for their
surfaces and are NOT re-litigated here.

## §1. Content contract

- `content.drills: DrillDef[]` — ≥ 1 entry; fields + validation per data-model §1.1
  (`digsOreId`, `priceOreId` ∈ oreTypes; `powerDrawPerSec > 0`; `digPerSec > 0`;
  `basePrice > 0`; `priceGrowth > 1`; unique kebab ids). The engine reads `content.drills[0]`
  as THE drill (scalar slice, the 062 `theGenerator` pattern — a second authored type is out
  of contract until the slice becomes keyed; ponytail ceiling noted, research R6).
- `content.tuning.starterDrills` (integer ≥ 0, authored `0`) — validation per data-model
  §1.2.
- The coal channel keeps 062's `fuelBound: true`; drill deposits ride the existing sell
  guards with NO new protection code (owner answer 1 / FR-011).

## §2. `settleDrills(state, content, elapsedMs): MiningState`

The dig pass — chained in the tick fan-out AFTER `settleGenerators` with the SAME elapsed
input (research R5; generation feeds consumption, FR-002):

1. `drill = content.drills[0]`; `owned = state.mine.power?.drillCount ?? tuning.starterDrills`.
   `!drill` or `elapsedMs ≤ 0` or `owned ≤ 0` → return `state` (same reference).
2. `supply = powerMadePerSec(state, content)` — read from the POST-GENERATOR-SETTLE state
   (the fan-out chain guarantees it): ZERO when starved, else `generatorCount × powerPerSec`.
3. `capacity = supply.div(drill.powerDrawPerSec).floor()` — `Decimal.floor()` (break_infinity
   method, verified). `running = capacity.lt(owned) ? capacity.toNumber() : owned` — the
   native crossing is reached only when `capacity < owned` (bounded counter ⇒ exact); no
   other native arithmetic on gameplay quantities (FR-009).
4. `running ≤ 0` → return `state` (same reference — fractional supply below one draw stops
   ALL drills; scope decision 1, confirmed by the owner).
5. `dug = d(running).mul(drill.digPerSec).mul(d(elapsedMs)).div(d(1000))` — every operation
   a Decimal wrapper call (ms→s conversion INSIDE Decimal; the 062 contract §2 pattern).
6. Return `{ ...state, mine: { ...state.mine, inventory: { ...inv, [drill.digsOreId]:
   balance.add(dug) } } }` where `balance = inventory[digsOreId] ?? ZERO`. The deposit is
   NEVER clamped (FR-012 — no storage limit). Nothing else is written: no vein, site,
   shaft, backpack, robot, durability, market or RNG state is read or touched; `state.rng`
   stays byte-identical (FR-002 / owner answer 3 — research R7 boundary).

**Auto-restart is derivation, not machinery (owner addition 2)**: no per-drill enabled flag
exists, is stored, or may be added — the running count is recomputed from supply every
settle (§3), so drills resume on their own the moment supply returns. Any implementation
that persists a stopped/enabled flag violates this contract.

## §3. Derived allocation + display helpers (read-only; the UI renders them, never computes gameplay)

| Helper | Semantics |
|---|---|
| `drillsRunning(state, content): number` | `min(owned, floor(powerMadePerSec ÷ powerDrawPerSec))` — §2 steps 1–3; purchase-order full-speed allocation in its scalar form (one drill type ⇒ order is unobservable; research R3) |
| `drillsStopped(state, content): number` | `max(0, owned − drillsRunning)` — never negative |
| `drillStopReason(state, content): "starved" \| "supply" \| null` | `"starved"` if `isGeneratorStarved` (no power made at all); `"supply"` if fueled but `drillsStopped > 0` (supply exhausted by the drills ahead); `null` if nothing stopped — including `owned = 0` (US2 scenario 5: no stopped copy for unowned machines). FR-004's two reasons are DISTINCT and queryable; never persisted |
| `powerUsedPerSec(state, content): Decimal` | `drillsRunning × powerDrawPerSec` — power "consumption" is an allocation claim on the flow, NOT a stock deduction (no power ledger exists). Replaces the 062 placeholder Used/s cell (PowerPanel.tsx:58-64) |
| `drillDigPerSec(state, content): Decimal` | `drillsRunning × digPerSec` — FR-005c coal-dug-per-second readout |

All helpers degrade gracefully at `owned = 0` / absent slice / invalid content (read 0 /
`null` / ZERO; no throws).

## §4. `drillPrice(content, count): Decimal` and `buyDrill(state, content): MiningState`

- Price curve (FR-001 / SC-003; the 062 generator-curve pattern):
  `k = max(0, count − tuning.starterDrills)`; `price = drill.basePrice.mul(d(drill.priceGrowth).pow(k))`
  — Decimal pow through the wrapper (no native `Math.pow` on the curve, 062 R4 / spec Edge
  Cases). Starter 0 ⇒ seed state gives `k = 0` ⇒ first purchase costs EXACTLY 10; second
  11.5; third 13.225 (tests assert the exact Decimals).
- `buyDrill` reject paths (same reference, nothing spent): absent drill content;
  `inventory[priceOreId] < price` (**affordable at equality** — strict `lt`, Decimal
  comparison, no float drift; the 062 contract §4 pattern).
- Success: deduct the price EXACTLY from `inventory[drill.priceOreId]`; `drillCount += 1`;
  **`generatorCount` PRESERVED** on the reconstructed slice (§5 preservation rule).

**Preservation rule (both buy paths — research R6, the silent-data-loss trap)**: `buyGenerator`
(062, power.ts:139-156) currently rebuilds the slice as `power: { generatorCount: count + 1 }`.
Amended: every buy success path reconstructs the power slice with BOTH counters —
`buyGenerator` keeps `drillCount` (graceful-default read of the sibling), `buyDrill` keeps
`generatorCount`. Two regression tests prove it (§7).

## §5. Store wiring (src/state/store.ts)

- Action union gains `| { type: "buyDrill" }` → a case delegating to §4 (one line, the
  `buyGenerator` case precedent, store.ts:508-512).
- `tick` case (store.ts:461-488): the final `return settleGenerators(furnaceSettled,
  content, elapsedMs)` becomes a two-step chain — `settleGenerators` first, then
  `settleDrills(generatorsSettled, content, elapsedMs)` with the SAME `elapsedMs`
  (research R5 — append-only minimal diff; no sub-window splitting).
- `swing`/`applyTap`, `sellAll`/`sellOre`/`sellMiner` cases, the miner fan-out and
  `settleFurnace` are untouched. `createInitialMiningState` (state.ts:97-98) seeds
  `power: { generatorCount: tuning.starterGenerators, drillCount: tuning.starterDrills }`.
- **Do-not-touch list (owner answer 3 / FR-013)**: `src/engine/autoMiner.ts` (all exports —
  `tickMiner`, `minerBackpackValue`, `sellMinerOre`, `assignMinerShaft`, upgrade math),
  resolver/stages, shaft/vein/backpack/durability logic, market math, `migrate.ts`,
  `CURRENT_SAVE_VERSION`. The implement sweep must not rewire auto-miner semantics; robots
  keep running unchanged.

## §6. Save slice contract (src/engine/save/schema.ts)

- `SerializedMineState.power` grows `drillCount?: number`; serialize maps it explicitly
  (024 lesson — no spread of raw state; default via `miningContent.tuning.starterDrills`
  when the field is absent on a hand-built state).
- `parsePower`: `drillCount` missing or malformed (non-number / non-finite / negative) on an
  otherwise-valid slice → `tuning.starterDrills` + `console.warn` (the 062-era save shape
  degrades with a warning, per the spec Edge Cases); well-formed finite ≥ 0 → `Math.trunc`.
  Whole-slice absence keeps the 062 seeded-default behavior, now seeding both counters.
  Never throws; `loadGame` never throws to the UI (Constitution V / SC-005).
- NO `CURRENT_SAVE_VERSION` bump, NO `migrate.ts` change (FR-007 — owner sandbox decision;
  migration deferred to merge time).

## §7. Determinism & test contract (SC-006; CI-only per owner policy)

Seeded states reproduce exact dig/power/price outcomes; elapsed is an INPUT everywhere.
Required coverage — new `tests/unit/mining/drills.test.ts` (fixtures mirror power.test.ts's
`fresh`/`withFuel`/`withCount` pattern plus a `withDrills` sibling; research R9):

- **US1 / SC-001 (done-when half 1)**: fresh game → `buyDrill` deducts EXACTLY 10 (coal
  20 → 10), count 1, next price 11.5; settle 10 s with ZERO taps and fuel in stock: +30
  dug, −10 burned, stock 10 → 30 (net +2/s, player idle).
- **US2 / SC-002 (done-when half 2)**: 3 drills + 1 fueled generator → exactly 2 run (6
  coal/s, 2 power/s used), third stopped with reason `"supply"` (NOT `"starved"` — the
  generators have fuel); starved fixture (coal 0) → every drill stopped, reason
  `"starved"`, nothing dug; owned 0 → `drillsStopped = 0`, reason `null` (no copy for
  unowned machines).
- **The recovery loop (owner addition 4 — REQUIRED)**: starved state (coal 0, 3 drills,
  0 running, reason `"starved"`) → `applyTap` ×5 (coal 5) → settle 1 s: generator burns 1
  (coal 4, no longer starved) → supply 2 → `drillsRunning` returns to 2 AUTOMATICALLY (no
  manual re-enable exists — assert no per-drill action is dispatched anywhere) → 6 coal dug
  in the window → coal 4 + 6 = 10. Tap gives coal → generator burns it → power returns →
  drills auto-restart and dig again, asserted step by step.
- **US3 / SC-003/SC-004**: prices exactly 10 / 11.5 / 13.225; three consecutive buys deduct
  exactly each time (US3 scenario 1: the third purchase with 1 fueled generator leaves 1 of
  3 drills stopped immediately); buying a 2nd generator lifts supply to 4 → all 3 drills run
  (9 coal/s) on the next settle (US3 scenario 2); unaffordable → same-reference reject;
  affordable AT equality.
- **Preservation rule (§4)**: `buyGenerator` with drills owned keeps `drillCount`;
  `buyDrill` keeps `generatorCount`.
- **SC-008 drill-output variant (FR-011)**: drills running, coal stock high → `sellAll`,
  `sellOre("coal")`, robot `sellMinerOre`/auto-sell all leave the coal balance unchanged
  (062's channel-level guards ride drill output; no new protection code).
- **SC-005**: drill count survives serialize→deserialize; missing/malformed `drillCount`
  (062-era slice) → seeded 0 + `console.warn` spy, never throws; whole-slice absence seeds
  `{ starterGenerators, starterDrills }`.
- **Legacy isolation (owner answer 3)**: a settle with drills running leaves site remaining
  totals, `ownedMiners`, `rng.counter` and shaft state untouched (power.test.ts's
  `siteRemainingTotal` probe pattern).
- **No-ops**: `owned = 0` / `elapsed ≤ 0` / `running = 0` → same reference; helpers read
  0/`null`/ZERO gracefully.
- **Determinism (SC-006)**: seeded replay reproduces exact outcomes; no wall-clock or
  `Math.random()` under `src/engine/`.

New `tests/unit/ui/PowerPanel.test.tsx` — FR-005a information content only (presentation is
the `/frontend-design` gate's call; assert the stopped state renders its reason and the
drill readouts, not layout): 3 drills + 1 generator → stopped indication + supply reason on
screen; starved → starved reason; 0 drills → no stopped copy anywhere.

`tests/unit/content/mining-content.test.ts` — validator branches (§1) get authored-clean +
corrupted-copy cases per the file's established pattern.

**Unchanged-system guarantee**: 062's `power.test.ts` stays green unmodified (`drillCount`
is optional — `withCount` fixtures compile; no drill in any 062 fixture ⇒ `settleDrills`
same-reference no-ops make the tick fan-out change inert for them); `fuel-bound-sell.test.ts`,
economy/autoMiner suites and the smoke test (combat-regex gate) untouched per §5's
do-not-touch list.