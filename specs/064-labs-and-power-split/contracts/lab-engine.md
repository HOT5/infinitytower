# Contract: Lab Engine (`src/engine/power.ts` — labs extension)

**Feature**: 064 · **Date**: 2026-12-23 · Pure, deterministic, clock-free (Constitution III/IV):
every function takes its time inputs as parameters; no `Math.random()`, no `Date.now()`, no I/O.
Reject/no-op paths return the SAME state reference (store convention). Content refs are resolved
from `MiningContent` — no hard-coded ore ids in engine logic (Principle II). The split arithmetic
this contract builds on is [power-split.md](./power-split.md) §1; the 062/063 contracts stay
binding for their surfaces, amended only where power-split.md says so.

## §1. Content contract

- `content.labs: LabDef[]` — ≥ 1 entry; fields + validation per data-model §1.1 (`priceOreId` ∈
  oreTypes; `powerDrawPerSec > 0`; `sciencePerSec > 0`; `basePrice > 0`; `priceGrowth > 1`; unique
  kebab id). NO `fuelOreId`, NO `digsOreId` — a lab burns no fuel and digs nothing. The engine
  reads `content.labs[0]` as THE lab (scalar slice, the `theGenerator`/`theDrill` pattern; a second
  authored type is out of contract until the slice becomes keyed — `ponytail:` marker written at
  implement, research R2).
- `content.tuning.starterLabs` (integer ≥ 0, authored `0`) and `content.tuning.defaultLabSharePercent`
  (integer ∈ [0, 100], authored `0`) — validation per data-model §1.2.
- The implement step writes NO code comments (FR-016) — self-documenting code only; the mandatory
  `ponytail:` scalar-ceiling marker on `LabDef` is the sanctioned exception (invariant 8), resolved
  via `/ponytail-debt` before "done".

## §2. `settleLabs(state, content, elapsedMs): MiningState`

The science pass — chained in the tick fan-out AFTER `settleDrills` with the SAME elapsed input
(power-split §3; research R5 — order vs drills is immaterial, disjoint writes):

1. `lab = content.labs[0]`; `owned = state.mine.power?.labCount ?? tuning.starterLabs`.
   `!lab` or `elapsedMs ≤ 0` or `owned ≤ 0` → return `state` (same reference).
2. `labPower` from power-split §1 (reads the same derived post-burn supply; ZERO when starved).
3. `capacity = labPower.div(lab.powerDrawPerSec).floor()` — `Decimal.floor()` (the 063 allocation
   pattern). `running = capacity.lt(owned) ? capacity.toNumber() : owned` — the native crossing is
   reached only when `capacity < owned` (bounded counter ⇒ exact); no other native arithmetic on
   gameplay quantities (FR-010).
4. `running ≤ 0` → return `state` (same reference — a fractional allocation below one draw stops
   ALL labs; no reduced-rate lab).
5. `gain = d(running).mul(lab.sciencePerSec).mul(d(elapsedMs)).div(d(1000))` — every operation a
   Decimal wrapper call (ms→s conversion INSIDE Decimal; the 062 contract §2 pattern).
6. Return `{ ...state, mine: { ...state.mine, power: { ...powerSlice(state, content), science:
   slice.science.add(gain) } } }` where `slice = powerSlice(state, content)` (§4) — the ONLY write
   is `power.science`. Science NEVER enters an inventory channel (FR-007); nothing else is read or
   written: no vein, site, shaft, backpack, robot, durability, market or RNG state; `state.rng`
   stays byte-identical. Labs deplete nothing — an inexhaustible surface (063 drills' posture).

**Auto-restart is derivation, not machinery (FR-005)**: no per-lab enabled flag exists, is stored,
or may be added — the running count is recomputed from supply + the slider every settle, so labs
resume on their own the moment their allocation covers their draw.

## §3. Derived lab helpers (read-only; the UI renders them, never computes gameplay)

| Helper | Semantics |
|---|---|
| `labsRunning(state, content): number` | `min(owned, floor(labPower ÷ powerDrawPerSec))` — §2 steps 1–3 |
| `labsStopped(state, content): number` | `max(0, owned − labsRunning)` — never negative |
| `labStopReason(state, content): "starved" \| "no-allocation" \| "short" \| null` | `"starved"` if `isGeneratorStarved` (PRECEDENCE — outranks every allocation reason); `"no-allocation"` if fueled and `p = 0`; `"short"` if fueled, `p > 0` and the allocation is below the draw; `null` if nothing stopped — including `owned = 0` (no stopped copy for unowned machines, 063 US2 scenario 5). FR-005's three lab reasons are DISTINCT and queryable; never persisted |
| `labSciencePerSec(state, content): Decimal` | `labsRunning × sciencePerSec` — FR-006c readout |

All helpers degrade gracefully at `owned = 0` / absent slice / invalid content (0 / `null` / ZERO;
no throws — the 063 §3 pattern).

## §4. `powerSlice` — the read helper every write path reconstructs through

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

Engine-internal (not exported); research R6 — it generalizes 063's two hand-picked sibling reads
into one helper so FR-013's three-way preservation is structural.

## §5. `labPrice(content, count): Decimal` and `buyLab(state, content): MiningState`

- Price curve (FR-001/SC-003; the 062/063 curve pattern): `k = max(0, count − tuning.starterLabs)`;
  `price = lab.basePrice.mul(d(lab.priceGrowth).pow(k))` — Decimal pow through the wrapper (no
  native `Math.pow`). Starter 0 ⇒ seed state gives `k = 0` ⇒ first purchase costs EXACTLY 50;
  second 57.5; third 66.125 (tests assert the exact Decimals).
- `buyLab` reject paths (same reference, nothing spent): absent lab content;
  `inventory[priceOreId] < price` (**affordable at equality** — strict `lt`, Decimal comparison, no
  float drift; the 062 contract §4 pattern).
- Success: deduct the price EXACTLY from `inventory[lab.priceOreId]`; `labCount += 1`; reconstruct
  via `powerSlice` — **ALL other slice fields PRESERVED** (§6).

**Preservation rule generalized to all three buy paths (FR-013)**: `buyGenerator` and `buyDrill`
are amended to reconstruct their slices as `{ ...powerSlice(state, content), <own field incremented> }`
(same for `setLabSharePercent` with its clamped field). Buying a generator, a drill or a lab
preserves the other two counts, `science` AND `labSharePercent` — three regression tests prove it
(§7). Behavior at 063 defaults is identical for the 063 h1/h2 pair.

## §6. Store wiring (src/state/store.ts)

- Action union gains `| { type: "buyLab" }` and `| { type: "setLabSharePercent"; percent: number }`
  — cases delegating to §5 and to power-split §4's clamp (one line each, the `buyDrill` case
  precedent).
- `tick` case: the append-only chain per power-split §3.
- `createInitialMiningState` (state.ts:97-101) seeds all five slice fields:
  `{ generatorCount: tuning.starterGenerators, drillCount: tuning.starterDrills, labCount:
  tuning.starterLabs, science: ZERO, labSharePercent: tuning.defaultLabSharePercent }` (FR-007
  "seeded on fresh start").
- **Do-not-touch list (FR-012, absolute)**: `src/engine/autoMiner.ts` (all exports),
  resolver/stages, shaft/vein/backpack/durability logic, market math, `migrate.ts`,
  `CURRENT_SAVE_VERSION`, 062's fuel-bound sell guards. The implement sweep must not rewire
  auto-miner semantics.

## §7. Save slice contract (src/engine/save/schema.ts)

- `SerializedMineState.power` grows `labCount?: number`, `science?: string`,
  `labSharePercent?: number` (data-model §2.3). Serialize maps ALL fields explicitly (024 lesson —
  `science` is a `Decimal`; a `{ ...m }` spread leaks it into JSON): `labCount ??
  tuning.starterLabs`, `science: (power.science ?? ZERO).toString()`, `labSharePercent ??
  tuning.defaultLabSharePercent`.
- `parsePower` extends per-field, each defaulting with a `console.warn`, never throwing (the
  `drillCount`/`parseMiningXp` patterns): `labCount` missing/malformed (non-number / non-finite /
  negative) → `tuning.starterLabs` + warn; `science` absent/malformed → `ZERO` + warn (validated as
  a Decimal-compatible value); `labSharePercent` well-formed finite ≥ 0 → `Math.min(100,
  Math.trunc(...))`, else default + warn. Whole-slice absence seeds all five defaults + warn.
  `loadGame` never throws to the UI (Constitution V / SC-005).
- NO `CURRENT_SAVE_VERSION` bump, NO `migrate.ts` change (FR-008 — owner sandbox decision;
  migration deferred to merge time).

## §8. Determinism & test contract (SC-006; CI-only per owner policy)

Seeded states reproduce exact science/coal/allocation outcomes; elapsed is an INPUT everywhere.
Required coverage — new `tests/unit/mining/labs.test.ts` (fixtures mirror drills.test.ts's
`fresh`/`withFuel`/`withGenerators`/`withDrills` pattern plus `withLabs`/`withLabShare` siblings;
power-split §5–6 carries the split-math tests and the regression expectation):

- **US1 / SC-001 (done-when, labs half)**: funded state → `buyLab` deducts EXACTLY 50 (coal 20 →
  fixture-funded), count 1, next price 57.5, third 66.125; buy control disabled below price,
  affordable AT equality; at a share covering the draw (2 fueled generators, `p = 50`): the lab
  runs, science grows exactly 1/s per running lab over N settle windows; at `p = 0`: labs stopped
  `"no-allocation"`, science stays ZERO (US1 scenario 2).
- **US2 / SC-002**: the boundary table at supply 4 (power-split §6 — 0 / 25 / 26 / 50 / 100);
  starved at any `p` → everything `"starved"`, the split irrelevant; slider move mid-run changes
  the next settle immediately (no hysteresis); `p = 100` → all drills `"diverted"`, labs take the
  supply (US2 scenario 2).
- **Recovery-loop continuity**: the 063 recovery-by-tapping scenario with labs OWNED at the
  default split — starved + labs + `p = 0` → tap → coal → fuel → power → drills auto-restart and
  dig; labs stay `"no-allocation"`, science ZERO (power-split §5).
- **US3 / SC-003**: three consecutive buys deduct exactly (50 / 57.5 / 66.125); supply 8 at `p =
  50` with 2 labs → both run (4 power/s, 2 science/s), drills floor(4/1); fractional remainder
  displayed (supply 3 at 50% → used 1, unused 2).
- **Three-way preservation (FR-013)**: `buyGenerator` / `buyDrill` / `buyLab` each preserve the
  other two counts + `science` + `labSharePercent` — three regression tests.
- **SC-005 save**: all five fields survive serialize→deserialize (`science` as a string — no
  Decimal leak); each new field missing/malformed on a valid slice → seeded default + `console.warn`
  spy, never throws; `labSharePercent` out of range clamps, fractional truncates; whole-slice
  absence seeds all five defaults.
- **SC-007 science isolation**: science never appears in any `inventory` key after settlement;
  every sell surface (manual `sellAll`, `sellOre`, robot `sellMinerOre`/auto-sell) leaves science
  and the untouched channels as they were — nothing can reach it (FR-014: coal's fuel-bound
  behavior is unchanged; lab purchases deduct coal through the buy path only).
- **Legacy isolation (FR-012)**: a settle with labs running leaves site remaining totals,
  `ownedMiners`, `rng.counter` and shaft state untouched (the drills.test.ts :187-205 probe
  pattern).
- **Determinism (SC-006)**: seeded replay reproduces exact outcomes; no wall-clock or
  `Math.random()` under `src/engine/`.
- **No-ops**: `owned = 0` / `elapsed ≤ 0` / `running = 0` / invalid content → same reference;
  helpers read 0/`null`/ZERO gracefully.

`tests/unit/ui/PowerPanel.test.tsx` — ADDITIVE cases only (existing 063 cases untouched;
presentation is the `/frontend-design` gate's call, so assert information content, not layout —
FR-006): the slider control exists with its current split visible; moving it (dispatch through the
store) changes the displayed running counts and the coal/s and science/s rates; the lab buy
control is enabled AT the price and disabled below it, with an accessible name that does not
collide with the existing buy labels or the smoke test's `/Buy a generator/i` (063 lesson); the
science stock and Science/s render; the unused/s cell renders the remainder.

`tests/unit/content/mining-content.test.ts` — ADDITIVE validator branches (§1/data-model §1.2):
authored-clean + corrupted-copy cases for `labs` (entries, ids, channel refs, positive rates,
growth > 1), `starterLabs` (integer ≥ 0) and `defaultLabSharePercent` (integer ∈ [0, 100]) per the
file's established pattern.

**Unchanged-system guarantee**: `power.test.ts`, `fuel-bound-sell.test.ts`, economy/autoMiner
suites and the smoke test stay green unmodified (power-split §5); the tick fan-out is append-only;
the combat-regex gate passes with the new UI copy ("Lab", "Science", "diverted", slider labels).