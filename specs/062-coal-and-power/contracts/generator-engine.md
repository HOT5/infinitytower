# Contract: Generator Engine (`src/engine/power.ts`)

**Feature**: 062 · **Date**: 2026-12-23 · Pure, deterministic, clock-free (Constitution III/
IV): every function takes its time inputs as parameters; no `Math.random()`, no `Date.now()`,
no I/O. Reject/no-op paths return the SAME state reference (store convention). Content refs
are resolved from `MiningContent` — no hard-coded ore/generator ids in engine logic
(Principle II; data-model §1).

## §1. Content contract

- `content.generators: GeneratorDef[]` — ≥ 1 entry; fields + validation per data-model §1.1
  (`fuelOreId`, `priceOreId` ∈ oreTypes; `burnPerSec > 0`; `powerPerSec > 0`; `basePrice > 0`;
  `priceGrowth > 1`; unique kebab ids).
- `content.tuning` gains `tapYield { oreId, qty }`, `starterCoalGrant { oreId, qty }`,
  `starterGenerators` (integer ≥ 1) — validation per data-model §1.2.
- Engine reads `content.generators[0]` as THE generator (scalar slice, research R6); a second
  authored type is out of contract until the slice becomes keyed (ponytail ceiling noted).

## §2. `settleGenerators(state, content, elapsedMs): MiningState`

The burn/make pass — the ONLY place coal is consumed by generators (FR-003):

1. `count = state.mine.power?.generatorCount ?? tuning.starterGenerators`; `elapsedMs ≤ 0`
   or `count ≤ 0` → return `state` (same reference).
2. `demand = d(count).mul(burnPerSec).mul(d(elapsedMs)).div(d(1000))` — every operation a
   Decimal wrapper call (ms→s conversion inside Decimal, no native division of gameplay
   quantities; FR-010). Native values enter only via `d(...)` at the boundary (precedent:
   robot fill `rate.mul(d(creditedMs))` — autoMiner.ts:212).
3. `balance = state.mine.inventory[fuelOreId] ?? ZERO`; `burned = min(demand, max(balance, 0))`
   — coal NEVER goes negative (FR-004); `burned ≤ 0` → return `state` (same reference; this
   is the starved no-op).
4. Return `{ ...state, mine: { ...state.mine, inventory: { ...inv, [fuelOreId]: balance − burned } } }`.
   **Nothing else is stored** — power made is a flow (data-model §2.5); no cumulative field.

Proportionality (Edge Cases): a settle that cannot cover demand burns all of it and the
displayed rate collapses to 0 only when the stock reaches 0 — continuous, no cliff.

## §3. `applyTap(state, content): MiningState`

The flat tap (FR-001/FR-012; research R2): `inventory[tapYield.oreId] += tapYield.qty`.
Always succeeds (no reject path — a tap is never blocked). No RNG consumption (`state.rng`
byte-identical), no backpack clamp, no vein/site contact, no XP, no wear, no unlock
evaluation. `reduceSwing` (store.ts:288) becomes a one-line delegation to this; the resolver
and its stages are not called on the tap path (legacy machinery inert — scope decision 1).

## §4. `generatorPrice(content, count): Decimal` and `buyGenerator(state, content): MiningState`

- Price curve (FR-005/SC-003, research R4): `k = max(0, count − tuning.starterGenerators)`;
  `price = gen.basePrice.mul(d(gen.priceGrowth).pow(k))` — Decimal pow through the wrapper
  (spec Edge Cases: "1.15^k stays a Decimal computation"); `k` is the native bounded counter
  input. Seed state ⇒ `k = 0` ⇒ first purchase costs EXACTLY 15 (owner-confirmed reading).
- `buyGenerator` reject paths (same reference, nothing spent): unknown/absent generator
  content; `inventory[priceOreId] < price` (**affordable at equality** — strict `lt` check,
  Edge Cases; no float drift — Decimal comparison). Success: deduct the price EXACTLY from
  `inventory[priceOreId]`, `generatorCount += 1`. Purchase currency is the coal channel, not
  credits (scope decision 2 — coal prices NEW purchases on this branch).

## §5. Derived display helpers (read-only; UI renders them, never computes gameplay)

| Helper | Semantics |
|---|---|
| `isGeneratorStarved(state, content): boolean` | `count > 0 ∧ inventory[fuelOreId] ≤ 0` — FR-004 "distinct, queryable state"; FR-007 drives the visible starvation + fix communication. NEVER persisted. |
| `generatorBurnPerSec(state, content): Decimal` | `count × burnPerSec` — coal demand rate (SC-004: +1/s per generator). |
| `powerMadePerSec(state, content): Decimal` | `starved ? ZERO : count × powerPerSec` — SC-002 (fuelled: 2/s per generator; starved: 0). |
| power used /s | NO helper this row — the constant 0 is displayed with honest copy ("no consumers yet"); the helper becomes real in row 063 when drills exist (YAGNI, rung 1). |

## §6. Store wiring (src/state/store.ts)

- Action union gains `| { type: "buyGenerator" }` → `buyGenerator` case delegates to §4.
- `tick` case (store.ts:527): compute `elapsedMs = action.nowMs − state.lastTick` BEFORE the
  existing `{ ...state, lastTick: action.nowMs }` spread; after the miner fan-out and
  `settleFurnace`, return `settleGenerators(furnaceSettled, content, elapsedMs)` (research
  R5 — ordering immaterial, disjoint state; append-only minimal diff).
- `swing` case → `reduceSwing` → `applyTap` (§3). No other action changes; `sellAll`/`sellOre`/
  `sellMiner` cases keep their `evaluateShaftUnlocks` wrappers untouched.
- `createInitialMiningState` (state.ts:49): inventory all-zero channels, THEN
  `inventory[starterCoalGrant.oreId] = starterCoalGrant.qty`; slice seeded
  `power: { generatorCount: tuning.starterGenerators }` (FR-002).

## §7. Save slice contract (src/engine/save/schema.ts)

- `SerializedMineState.power?: { generatorCount: number }`; serialize maps the field
  explicitly (024 lesson — no spread of raw state).
- `parsePower(raw)`: absent / non-object / negative / non-finite → seeded default +
  `console.warn`; well-formed finite ≥ 0 → `Math.trunc` (prestige-points precedent). Never
  throws; `loadGame` never throws to the UI (Constitution V / SC-005).
- NO `CURRENT_SAVE_VERSION` bump, NO `migrate.ts` change (FR-009).

## §8. Determinism & test contract (SC-006, research R9)

Seeded states reproduce exact burn/power/price outcomes; CI-only Vitest (owner policy — the
suite never runs locally). Required coverage in `tests/unit/mining/power.test.ts`:
SC-001 drain-to-zero + starved + tap-resume; partial-burn proportionality; never-negative
clamp; SC-004 (3 generators, 20 coal starves ≤ 7 s); tap flatness (exactly +1, no clamp at a
full backpack, `rng.counter` unchanged, vein untouched); SC-003 price exactness (15 / 17.25 /
19.8375 = 15 × 1.15², compared against the same wrapper ops as §4); purchase rules (exact
deduct, count+1, same-reference below price, affordable at equality); SC-005 save
round-trip + malformed-slice degradation (console.warn spy); seeded-replay determinism.
Unchanged-system guarantee: furnace/market/robot suites stay green (the tick fan-out is
append-only; no smelt recipe consumes coal — verified).