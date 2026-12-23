# Data Model: Drills (MVP Step 2 — coal era)

**Feature**: 063 · **Branch**: `coal-era` · **Date**: 2026-12-23
Sources: [spec.md](./spec.md) (Key Entities, FR-001…FR-014, owner answers 2026-12-23),
[research.md](./research.md) R1–R9. All quantities are `Decimal` via `src/lib/decimal.ts`
(FR-009); native `number` only for bounded counters and time anchors (062 R9 precedent).

## §1. Content entities (src/content/mining.ts)

### 1.1 `DrillDef` (NEW — `MiningContent.drills: DrillDef[]`, ≥ 1 validated)

| Field | Type | Authored value | Validation |
|---|---|---|---|
| `id` | string | `"coal-drill"` | lowercase kebab, unique |
| `displayName` | string | `"Drill"` | required |
| `digsOreId` | string | `"coal"` | ∈ `oreTypes[*].id` |
| `priceOreId` | string | `"coal"` | ∈ `oreTypes[*].id` |
| `powerDrawPerSec` | Decimal | `d(1)` | > 0 |
| `digPerSec` | Decimal | `d(3)` | > 0 |
| `basePrice` | Decimal | `d(10)` | > 0 |
| `priceGrowth` | number | `1.15` | > 1 (bounded ratio — `costGrowth`/`GeneratorDef` precedent) |

One data entry; the parameters are the tuning knobs (FR-008; research R2). No `fuelOreId` —
a drill burns no fuel, it claims power (§2.5). Engine reads `content.drills[0]` as THE
drill (scalar slice). Rows 064–065 tune/extend by data edit only; "drill types for different
ores" (owner: improve later) is a second entry plus the keyed-slice upgrade path (§2.1).

### 1.2 `MiningTuning` addition (1 knob)

| Field | Type | Authored value | Validation |
|---|---|---|---|
| `starterDrills` | number | `0` | integer ≥ 0 (the generator knob's ≥ 1 does NOT transfer — the roadmap's start line names only 20 coal + 1 generator) |

### 1.3 Reused, unchanged (owner answer 1 — FR-011)

The coal `OreType` entry keeps its 062 `fuelBound: true` flag (mining.ts:488) — drill-dug
coal lands in the SAME fuel-bound channel: the era's currency (fuel + purchases), never
sold by any sell path. No new flag, no per-unit earmarking, no new protection code; the
062 channel-level guards cover drill output by construction (research R7).

## §2. State entities (src/engine/model.ts, src/engine/state.ts)

### 2.1 `PowerState.drillCount` (NEW — optional field on the EXISTING slice)

| Field | Type | Seed | Notes |
|---|---|---|---|
| `drillCount` | number (bounded native counter) OPTIONAL | `tuning.starterDrills` (0) | purchase-only increment; default 0 on every degrade path |

- OPTIONAL within `PowerState` exactly as spec scope decision 4 records: absent = graceful
  default. Read idiom: `state.mine.power?.drillCount ?? content.tuning.starterDrills`.
  Every runtime path seeds it (fresh state, deserialize); pre-row in-branch saves and
  hand-built fixtures legitimately lack it (research R6).
- The slice stays OPTIONAL on `MineState` (062 shape unchanged); no Decimal fields, no time
  anchor, no power stock, no cumulative total (power is a flow — 062 data-model §2.5).
- **Preservation rule (the trap, research R6)**: both buy success paths reconstruct the slice
  with BOTH counters — `buyGenerator` preserves `drillCount`, `buyDrill` preserves
  `generatorCount` (a single-field rebuild silently drops the sibling).
- `ponytail:` ceiling for `/ponytail-debt`: scalar `drillCount` assumes one drill type;
  keyed `Record<drillId, number>` is the upgrade path (same ceiling mining.ts:395-398
  records for generators).

### 2.2 Coal stock — the EXISTING `coal` channel (reused, not duplicated)

- `MineState.inventory["coal"]` (Decimal) — tap income (062), generator burn (062), drill
  deposits (this row), purchases (both rows) and crafting spends all route through it.
- Invariants this row: drill deposits are never clamped (FR-012 — no storage limit); the
  channel is never negative (generator burn clamps as 062 shipped); never sold by any sell
  path (FR-011 — SC-008 drill-output regression test proves it).

### 2.3 Settlement anchor — `MiningState.lastTick` (EXISTING, unchanged)

The tick reducer computes `elapsedMs = nowMs − lastTick` before the overwrite spread
(store.ts:461-465); `settleDrills` consumes the SAME elapsed input as `settleGenerators`,
chained after it (research R5). No slice-local anchor, no elapsed cap (FR-010 — row 067
owns offline rules).

### 2.4 Save slice (src/engine/save/schema.ts — NO version bump, NO migration)

- `SerializedMineState.power?: { generatorCount: number; drillCount?: number }` — serialize
  maps the field explicitly (024 lesson; schema.ts:648-652 grows one mapped field, defaulting
  via `tuning.starterDrills`).
- `parsePower` (schema.ts:487-504): a missing/malformed `drillCount` on an otherwise-valid
  slice (the 062-era save shape) → `tuning.starterDrills` + `console.warn`; well-formed
  finite ≥ 0 → `Math.trunc`. Whole-slice absence keeps the 062 seeded-default behavior, now
  seeding `{ generatorCount: starterGenerators, drillCount: starterDrills }`. Never throws
  (Constitution V / FR-006); `loadGame` never throws to the UI.
- `CURRENT_SAVE_VERSION` stays **20**; `migrate.ts` untouched (FR-007 — owner sandbox
  decision; fresh `SAVE_KEY`; migration decision deferred to merge time).
- SC-005: drill count survives export/import and reload; malformed slice degrades to the
  seeded default with a warning.

### 2.5 Derived, never persisted (FR-004 — the allocation result is a computation, not state)

| Derived value | Formula | Consumer |
|---|---|---|
| `drillsRunning` | `min(owned, floor(supply ÷ powerDrawPerSec))` — `supply = powerMadePerSec` (062 helper: `count × powerPerSec`, ZERO when starved); floor via `Decimal.floor()`, native crossing guarded (§ research R3) | settleDrills deposit rate; UI running readout |
| `drillsStopped` | `owned − drillsRunning` (never negative — running is capped by owned) | FR-005a stopped indication |
| `drillStopReason` | `"starved"` if `isGeneratorStarved`; else `"supply"` if `drillsStopped > 0`; else `null` (owned = 0 → null — US2 scenario 5) | FR-005a stated reason on screen |
| `powerUsedPerSec` | `drillsRunning × powerDrawPerSec` — power "consumption" is an allocation claim on the flow, NOT a stock deduction | FR-005b Used/s cell (replaces the 062 placeholder, PowerPanel.tsx:58-64) |
| `drillDigPerSec` | `drillsRunning × digPerSec` | FR-005c coal dug per second |
| `drillPrice` | `basePrice × d(priceGrowth).pow(max(0, owned − tuning.starterDrills))` — Decimal pow through the wrapper (062 R4 pattern); starter 0 ⇒ first purchase exactly 10, second 11.5, third 13.225 | buy control (FR-001 / SC-003) |

## §3. State transitions

```
fresh seed ──► inventory.coal = 20, power = { generatorCount: 1, drillCount: 0 }, lastTick = nowMs
   │
   ├─ buyDrill ──► price = §2.5 curve; coal ≥ price (AT equality)?
   │               ( deduct price exactly; drillCount += 1; generatorCount PRESERVED )
   │               : same-reference no-op
   │
   ├─ buyGenerator (062, amended) ──► same as 062 PLUS drillCount PRESERVED on the
   │                                   reconstructed slice (research R6 trap)
   │
   ├─ tick (rAF) ──► elapsed = now − lastTick; lastTick = now
   │                 miners → settleFurnace → settleGenerators(elapsed)   [062, unchanged]
   │                 ──► settleDrills(elapsed)                             [NEW, chained — research R5]
   │                       owned ≤ 0 | elapsed ≤ 0 | running ≤ 0 → same reference
   │                       supply = powerMadePerSec(post-burn state)  ← drills read the POST-BURN state
   │                       running = min(owned, floor(supply ÷ draw))
   │                       inventory[digsOreId] += running × digPerSec × elapsed/1000
   │                       (deposit never clamped — FR-012; no vein/site/robot/RNG contact — FR-002)
   │
   ├─ starve ──► generator burns stock to 0 (062 clamp) → isGeneratorStarved true
   │             → supply 0 → running 0 → every drill stopped, reason "starved", nothing dug
   │
   └─ recovery loop (owner addition 4 — automatic, no manual re-enable exists)
         tap → coal += 1 → not starved → supply > 0 → next settle: running > 0 again
         → drills dig at rated rate (proven end-to-end, contract §7)
```

Reject paths everywhere return the SAME state reference (store convention). Determinism:
every transition is pure; elapsed is an input; no `Math.random()` / `Date.now()` under
`src/engine/`; drills consume NO RNG (FR-002 / SC-006).

## §4. Relationship map

```
DrillDef (content) ──digsOreId──► oreTypes["coal"].fuelBound = true (062, unchanged)
       │                                     │
       │ powerDrawPerSec / digPerSec         ▼
       ▼                            inventory["coal"] (Decimal, existing channel)
  supply ◄── powerMadePerSec (062: count × powerPerSec, ZERO starved)      ▲ ▲ ▲
       │                                     │ │ │ │
       ▼                              applyTap (062)  settleGenerators (062 burn)
  floor(supply ÷ draw) = drillsRunning ──► sell guards (FR-011 — channel-level, unchanged)
       │                                           ▲
       ▼                                           │
  settleDrills ── deposit running × digPerSec ─────┘
       │
       ▼
  drillsStopped / drillStopReason / powerUsedPerSec / drillDigPerSec (derived, §2.5)
       ──► PowerPanel (UI reads only — FR-005)

PowerState.drillCount (state, OPTIONAL field) ──► drillPrice (derived) ──► buyDrill
PowerState.generatorCount (062) ◄──► drillCount: both preserved on every buy path (R6)
```