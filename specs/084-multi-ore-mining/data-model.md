# Data Model: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Feature**: 084 · **Branch**: `HOT5/multi-ore-mining` · **Date**: 2026-12-25
Sources: [spec.md](./spec.md) (Key Entities, FR-001…FR-018), [research.md](./research.md) R1–R10.
All gameplay quantities are `Decimal` via `src/lib/decimal.ts` (FR-008); native `number` only
for bounded counters and time anchors (the established pattern).

## §1. Content entities (src/content/mining.ts)

### 1.1 `oreTypes` additions — three stockpile channels (FR-001, decision 1)

| Entry | id | displayName | Role this slice |
|---|---|---|---|
| existing | `coal` | `"Coal"` | fuel + currency + price channel (unchanged, FR-012) |
| NEW | `iron` | `"Iron"` | stockpile good (FR-006) |
| NEW | `copper` | `"Copper"` | stockpile good (FR-006) |
| NEW | `gold` | `"Gold"` | stockpile good (FR-006) |

The `OreType` interface (mining.ts:12–15) is unchanged — id + displayName only. No ore id is
hard-coded anywhere in engine/store/UI logic (FR-001; the power.ts header invariant stands).

### 1.2 `drills` — one fleet entry per ore, authored order = rationing priority (FR-002/FR-003, decisions 5/6)

`content.drills: DrillDef[]` grows from 1 to 4 entries. The `DrillDef` interface
(mining.ts:28–37) is UNCHANGED — every fleet field already exists. Authored order is
load-bearing: coal first (distribution priority, R1/R3).

| # | id | digsOreId | priceOreId | powerDrawPerSec | digPerSec | basePrice | priceGrowth |
|---|---|---|---|---|---|---|---|
| 0 (starter fleet) | `coal-drill` (existing, unchanged) | `coal` | `coal` | `d(1)` | `d(3)` | `d(10)` | `1.15` |
| 1 | `iron-drill` | `iron` | `coal` | `d(1)` | `d(2)` | `d(25)` | `1.15` |
| 2 | `copper-drill` | `copper` | `coal` | `d(1)` | `d(2)` | `d(40)` | `1.15` |
| 3 | `gold-drill` | `gold` | `coal` | `d(1)` | `d(2)` | `d(60)` | `1.15` |

Decision-6 first guesses adopted verbatim (research R9). `tuning` is unchanged — `tapYield`
stays `{ oreId: "coal", qty: d(1) }` as the DEFAULT target + flat quantity for any target
(R6); `starterDrills: 0` keeps seeding the starter fleet (R2).

### 1.3 Validator rules (FR-011; the load-time problem-list pattern, mining.ts:182–236)

Existing checks already binding: fleet/tap ore refs ∈ oreTypes (:185, :202–203), positive
draw/dig/basePrice (:204–206), `priceGrowth > 1` (:207), `drills.length >= 1` (:191).
Changes: (a) NEW — **one fleet per `digsOreId`** (uniqueness across `content.drills`; §2.1's
keyed record depends on it); (b) fix the :202 message bug — print `drill.digsOreId`, not
`drill.id` (research R1).

## §2. State entities (src/engine/model.ts, src/engine/state.ts)

### 2.1 `PowerState` changes (model.ts:8–21)

| Field | Change | Type | Seed | Notes |
|---|---|---|---|---|
| `drillCount: number` | REPLACED by `drillCounts` | `Record<string, number>` | `{ [content.drills[0].digsOreId]: tuning.starterDrills }` (authored 0) | keyed by `digsOreId`; one fleet per ore (§1.3 uniqueness) makes the key unambiguous; bounded native counters |
| — | NEW `tapOreId: string` | `string` | `content.tuning.tapYield.oreId` (coal) | the persisted tap-target choice (FR-005); ∈ oreTypes at every write |
| all others | UNCHANGED | — | — | generator/lab counts, science, share, research, village fields (FR-013/FR-014) |

In-memory fields stay REQUIRED (the model.ts pattern); optionality lives in the serialized
shape (§2.4) and the defensive runtime reads (`powerSlice`, power.ts:287–303, seeds both new
fields with graceful defaults). `totalDrillsOwned(state, content): number` (sum over the
record) is the single read for the miner machine cap (`assignVillager`, power.ts:512), the
village display (`VillageView.tsx:194`), and the test fixture (`fixtures.ts:7`) — research R2.

### 2.2 Inventory — the stockpile IS the keyed map (FR-006; no new entity)

`MineState.inventory: Record<string, Decimal>` (model.ts:24) already keys by ore id and
already tolerates missing keys at read (`?? ZERO` — the graceful idiom used throughout).
Iron/copper/gold stocks appear as new keys the moment content adds the ores (§1.1);
`createInitialMiningState` seeds every `oreTypes` key at ZERO (state.ts:8–9 — unchanged code,
wider set). Stockpile semantics: non-coal stocks only GROW this slice (fleet digs + taps);
nothing consumes them — no selling, market, trade, dynamic price, or auto-sell exists
anywhere (FR-006/SC-003; owner decision 2026-12-25). Coal invariants unchanged (FR-012):
burn clamps to stock, never negative, fuel + currency + price channel.

### 2.3 Derived, never persisted (FR-004/FR-007)

| Derived value | Formula | Consumer |
|---|---|---|
| per-fleet `running_f` | R3 allocation loop: `min(owned_f, remainingMiners_f, floor(remainingPower_f ÷ draw_f))`, remainders threaded in authored order | settle + views |
| per-fleet `digRate_f` | starter fleet: `rateOverride("drillDig") ?? digPerSec`; others: `digPerSec` (R5) | settle + views |
| per-fleet `digPerSec_f` | `running_f × digRate_f` | overview rate readout |
| per-fleet `nextPrice_f` | `basePrice × d(priceGrowth).pow(k)`, `k = max(0, owned_f − (starter fleet ? tuning.starterDrills : 0))` — Decimal pow through the wrapper (062 R4 idiom) | buy control |
| per-fleet `stopReason_f` | R4 order: `starved` → `unstaffed` → `diverted` (share > 0) → `power-short`; `null` when nothing stopped | overview status line |
| `powerUsedPerSec` | `Σ running_f × draw_f + labsRunning × labDraw` (name/signature kept, generalized internals) | GeneratorCard KPI |
| `powerUnusedPerSec` | `powerMadePerSec − powerUsedPerSec` (unchanged formula) | GeneratorCard KPI |
| `isGeneratorStarved` | unchanged (power.ts:104–110) | starved reason, StarvedBanner |

The aggregate `fleetViews` (contract §3) packages the per-fleet rows for the UI; stock is read
from `inventory` directly at the UI (the existing idiom) — the engine does not copy stocks
into derived shapes.

### 2.4 Save slice (src/engine/save/schema.ts — NO version bump, NO migration; FR-009, research R7)

`CURRENT_SAVE_VERSION` stays **21**; `SAVE_KEY` unchanged (`infinity-tower/070-save`);
`migrate.ts` untouched.

| Serialized field | Change | Parse behavior |
|---|---|---|
| `drillCount: number` (:14) | → OPTIONAL (legacy read only; no longer written) | — |
| `drillCounts?: Record<string, number>` | NEW | preferred when present: per-key `count()` idiom (finite ≥ 0 → `Math.trunc`, else 0), keys filtered to authored `digsOreId`s; absent → legacy mapping `{ [content.drills[0].digsOreId]: count(obj.drillCount, tuning.starterDrills) }`; both absent/malformed → seeded default + warn |
| `tapOreId?: string` | NEW | string ∈ oreTypes ? value : `tuning.tapYield.oreId` (the researchedIds filter idiom, :124–131) |
| `mine.inventory` | UNCHANGED shape | **`deserializeMine` :155–157 stops THROWING on missing `oreTypes` keys — seeds ZERO + one `console.warn`** (the load-loss trap, research R7; malformed values for present keys keep throwing → `loadGame` starts fresh, by design) |

`serialize` (:167–189) writes the explicit mapping (024 lesson): `drillCounts` (copied) +
`tapOreId`; drops `drillCount` from the write path.

## §3. State transitions

```
fresh seed ──► inventory: coal 20, iron/copper/gold 0 (§2.2)
              power.drillCounts = { coal: 0 }, tapOreId = "coal", lastTick = nowMs

   ├─ swing (tap) ──► inventory[tapOreId] += tapYield.qty     [flat, always succeeds,
   │                                                             no RNG — FR-005/US2]
   ├─ setTapTarget ─► tapOreId = oreId (∈ oreTypes, else same-reference no-op)

   ├─ tick (rAF) ──► elapsed = now − lastTick; settleProducers (8 h cap, 1 s steps)
   │                 └─ fan-out UNCHANGED: village ∘ labs ∘ drills ∘ generators
   │                      settleDrills = the R3 allocation loop over fleets in authored
   │                      order (coal first); each fleet deposits dug_f into
   │                      inventory[digsOreId] (never clamped — FR-012/063 §2)

   ├─ buyDrill { oreId } ──► fleet = drills.find(digsOreId === oreId)   [unique — §1.3]
   │                        price = §2.3 curve; inventory[priceOreId] ≥ price ?
   │                        ( deduct EXACTLY (Decimal `lt` — affordable at equality);
   │                          drillCounts[oreId] += 1 ) : same-reference no-op

   └─ load (v21 legacy save) ──► drillCount scalar → coal fleet (§2.4); missing iron/
                                  copper/gold inventory keys → ZERO + warn; tapOreId
                                  absent → coal; no progress lost, no throw (SC-005)
```

Reject paths everywhere return the SAME state reference (store convention). Determinism: every
transition is pure; elapsed is an input; no `Math.random()` / `Date.now()` under
`src/engine/`; taps consume no RNG (FR-015). Fuel-critical invariant (decision 6): coal at
zero ⇒ generators starve ⇒ `powerMadePerSec` = 0 ⇒ every fleet's capacity = 0 ⇒ all fleets
stop with visible reasons; coal is obtainable only by tapping/coal fleet (no market exists) —
the invariant holds structurally (research R9).

## §4. Relationship map

```
oreTypes [coal, iron, copper, gold] (content)
   │ id refs — validated, never hard-coded in engine (FR-001)
   ▼                                        ▼
drills fleets (§1.2, order = priority)   inventory keys (§2.2 — the stockpile)
   │ digsOreId / priceOreId / draw / dig / curve        ▲    ▲    ▲    ▲
   ▼                                                    │    │    │    │
R3 allocation loop ◄── remainingPower (drillPower: powerMade − labShare)
   │ per-fleet running / dug                                      │
   ▼                                                             │
settleDrills deposits ──────────────────────────────────────────┘
   ▲                                     applyTap deposits ──► inventory[tapOreId]
   │                                        (target: PowerState.tapOreId, §2.1)
fleetViews (derived, §2.3) ──► ProductionOverview + fleet cards (UI reads only — FR-007)
PowerState.drillCounts / tapOreId ──► serialize (§2.4) ──► save v21 (no bump)
                                          ▲ legacy drillCount scalar maps in (§2.4)
```