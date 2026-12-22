# Contract: Vein-Model Deposit Generation

**Feature**: 025-gtnh-ore-deposits · **Binding for**: `src/engine/mining/veins.ts`,
`src/content/mining.ts` (types + validators), and every call site listed in §6.

Types per data-model.md §1. Algorithms below are the exact contract —
implementations must match draw-for-draw (SC-003).

---

## 1. `selectVein(veins, rng)` — FR-003

- Precondition: `veins.length ≥ 1`, every `spawnWeight > 0` (content
  validation guarantees; helper may assume).
- Algorithm: `total = Σ spawnWeight`; `roll = nextRng(rng)`; walk veins in
  **authored array order**, accumulating; pick the first vein whose
  cumulative weight `> roll.value × total` (strict `>` on the float in
  `[0,1)`; the last vein is the fallback when float error lands on the
  boundary).
- Draws: exactly **1**. Returns `{ vein, rng }` with the advanced rng.

## 2. `rollDeposit(vein, rng)` — FR-001 / FR-002

- Iterate `vein.materials` in **authored array order** (two-stage presence,
  058):
  - `primary`: always — `rollDecimal(rng, startMin, startMax)` (1 draw;
    bounded inclusive band, Constitution IV).
  - Every non-primary (`secondary` / `in-between` / `sporadic`): presence
    check first — percent roll via `nextRng`:
    `roll.value × 100 < presenceChance` → hit. On hit, roll the band (1 more
    draw); on miss, the material is **absent from `remaining`** (not zero —
    absent keys match the `regenMix` subset convention today).
- Draws: 1 per primary; 1 (+1 on hit) per non-primary material. **Total per
  fresh deposit** = 1 (selectVein) + Σ per §4 table.
- Output `remaining` keys = hit materials only; values Decimals.
- Independence: no input other than `(vein, rng)` — the new composition
  never depends on the previous deposit (spec edge case).

## 3. `expectedDeposit(veins)` — no RNG

Expected composition for stock quotes (`computeMineStockValue`) and robot
fill weights (`robotFillRates`):

- `w_avg = Σ spawnWeight`; for each vein `p_v = spawnWeight / w_avg`.
- For each material: presence probability `q` = 1 (primary) or
  `presenceChance / 100` (every non-primary slot); expected amount
  `q × (startMin + startMax) / 2`.
- Merge per `oreId` across veins (a channel in several veins sums; if one
  vein lists an ore as primary and another as sporadic, both contributions
  count). Output keyed per `oreId`, Decimals. Draws: **0**.

## 4. RNG draw accounting (determinism contract — SC-003)

| Operation | Draws | Order |
|---|---|---|
| `selectVein` | 1 | — |
| `rollDeposit`, primary | 1 | authored material order |
| `rollDeposit`, non-primary miss | 1 | authored material order |
| `rollDeposit`, non-primary hit | 2 | check, then band |
| Full fresh deposit (`selectVein` + `rollDeposit`) | 1 + Σ above | veins-first |
| `expectedDeposit` / `veinMaterialIds` | 0 | — |

`rng.counter` advances by exactly the draws performed (resolver purity
guarantee). Tests seed the RNG and assert exact outcomes + counter deltas.

## 5. Content validators (replace invariants 12/13 — data-model §5)

`validateMiningContent` gains (vein-scoped, per node type): material ids
resolve; ≥ 1 primary per vein; `spawnWeight > 0`; non-primary
`presenceChance` present and in `(0, 100]`; `presenceChance` absent on
primary; bands well-formed (`startMin > 0`, `startMin ≤ startMax`); `veins`
non-empty; vein ids unique within the node type. Dev throws / prod logs
(existing pattern). Inherited validators 1–11, 14–17 unchanged.

## 6. Call-site contract (what changes where)

| File | Change | Constraint |
|---|---|---|
| `engine/state.ts::rollFreshRemaining` | internals → `selectVein` + `rollDeposit` | signature `(nodeType, rng)` unchanged; seeding + `refreshMineRuntimeState` (Resurvey) share it |
| `engine/mining/stages/ensure-regen.ts` | fresh-draw loop → helper call | stage position in `actionStages.swing` unchanged; short-circuit + paid-mine guards unchanged; `regenCount + 1` unchanged |
| `engine/mining/resolver.ts::buildExtractable` | `allowedInMine` + `missingThresholds` filter → `veinMaterialIds(nodeType.veins)` | **fold and `actionStages` registry untouched** (Principle XI); 2 expression edits |
| `engine/economy.ts::computeMineStockValue` | regenMix midpoint loop → `expectedDeposit` midpoints × price | refresh-cost semantics (percent-of-value) unchanged (FR-007) |
| `engine/autoMiner.ts::robotFillRates` | weight source → `expectedDeposit` | continuous-fill semantics unchanged (024 owner override — research R5) |
| `state/store.ts::selectActiveMineOreRows` | `regenMix` filter → `veinMaterialIds` | output `MineOreRow[]` shape unchanged; UI components untouched (FR-011) |

Forbidden: per-ore or per-vein bespoke engine branches; `Math.random` /
`Date.now` under `src/engine/`; resolver-registry edits; UI rendering of
vein identity (`displayName` of a vein is internal only).