# Data Model: Coal and Power (MVP Step 1 — coal era)

**Feature**: 062 · **Branch**: `coal-era` · **Date**: 2026-12-23
Sources: [spec.md](./spec.md) (Key Entities, FR-001…FR-015), [research.md](./research.md) R1–R9.
All quantities are `Decimal` via `src/lib/decimal.ts` (FR-010); native `number` only for
bounded counters and time anchors (R9 precedent).

## §1. Content entities (src/content/mining.ts)

### 1.1 `GeneratorDef` (NEW — `MiningContent.generators: GeneratorDef[]`, ≥ 1 validated)

| Field | Type | Authored value | Validation |
|---|---|---|---|
| `id` | string | `"coal-generator"` | lowercase kebab, unique |
| `displayName` | string | `"Generator"` | required |
| `fuelOreId` | string | `"coal"` | ∈ `oreTypes[*].id` |
| `priceOreId` | string | `"coal"` | ∈ `oreTypes[*].id` |
| `burnPerSec` | Decimal | `d(1)` | > 0 |
| `powerPerSec` | Decimal | `d(2)` | > 0 |
| `basePrice` | Decimal | `d(15)` | > 0 |
| `priceGrowth` | number | `1.15` | > 1 (bounded ratio — `costGrowth` precedent) |

One data entry; the parameters are the tuning knobs (FR-011). Rows 063–065 tune/extend by
data edit only. `ponytail:` ceiling — one generator type assumed by the scalar slice (§2.1);
keyed map is the upgrade path if a second type is authored.

### 1.2 `MiningTuning` additions (3 knobs)

| Field | Type | Authored value | Validation |
|---|---|---|---|
| `tapYield` | `{ oreId: string; qty: Decimal }` | `{ "coal", d(1) }` | oreId ∈ oreTypes; qty > 0 |
| `starterCoalGrant` | `{ oreId: string; qty: Decimal }` | `{ "coal", d(20) }` | oreId ∈ oreTypes; qty > 0 |
| `starterGenerators` | number | `1` | integer ≥ 1 |

### 1.3 `OreType.fuelBound?: boolean` (NEW optional flag)

Set `true` on the coal entry only (`mining.ts:433`). Semantics: the channel is **never
converted to credits by any sell path** (FR-015) — engine helpers read the flag from content;
no hard-coded ore id in engine logic. Absent/`false` = sellable (all 48 other channels,
including `lignite`). Does not affect: crafting consumption (pickaxe recipes :750–774 take
coal as a material — spend, not sell), veins, market price rolling (coal keeps its price key
— channel completeness invariant), bar paths (coal is never a bar). The pinned 49-oreTypes
validator is untouched (the flag adds no entry).

## §2. State entities (src/engine/model.ts, src/engine/state.ts)

### 2.1 `PowerState` (NEW — `MineState.power?: PowerState`, OPTIONAL)

| Field | Type | Seed | Notes |
|---|---|---|---|
| `generatorCount` | number (bounded native counter) | `tuning.starterGenerators` (1) | ≥ 1 after seed; purchase-only increment this row |

- OPTIONAL on the type like `furnace`/`prestige` (FR-008): absent = graceful default; every
  runtime path seeds it (fresh state, deserialize).
- Read idiom: `state.mine.power?.generatorCount ?? content.tuning.starterGenerators`.
- No Decimal fields, no time anchor (settlement rides `MiningState.lastTick`, §2.3), no
  power stock, no cumulative total (spec Assumptions — power is a flow this row; row 066 is
  cumulative's first consumer).

### 2.2 Coal stock — the EXISTING `coal` ore channel (reused, not duplicated)

- Lives in `MineState.inventory["coal"]` (Decimal) — the roadmap's "reuse the coal ore
  channel". No new storage entity.
- Fresh seed: `inventory[tapYield.oreId] = starterCoalGrant.qty` (20) applied over the
  all-zero channel-complete inventory (`createInitialMiningState`, state.ts:66–69).
- Invariants on this branch: never negative (settle clamps burn to available stock); never
  clamped by backpack headroom on tap deposits (FR-012); never sold or consumed by any sell
  path (FR-015 — `fuelBound`); consumed ONLY by generator settlement and legacy crafting
  recipes.
- Robot-carried coal (`OwnedMinerState.inventory["coal"]`) follows the same sell-safety
  rules (retention on robot sell / auto-sell).

### 2.3 Settlement anchor — `MiningState.lastTick` (EXISTING, repurposed)

Documented "reserved for Tier 1 automation" (model.ts:214–215). The tick reducer computes
`elapsedMs = nowMs − lastTick` before overwriting it; `settleGenerators` consumes elapsed as
an input. No slice-local anchor (R5 — redundant state rejected). No elapsed cap (FR-013;
gap-burn edge case accepted, row 067 owns offline rules).

### 2.4 Save slice (src/engine/save/schema.ts — NO version bump, NO migration)

- `SerializedMineState.power?: { generatorCount: number }` — explicit serialize mapping
  (024 lesson); `parsePower`: absent/malformed/negative/non-finite → `{ generatorCount:
  tuning.starterGenerators }` + `console.warn`, never throws (Constitution V / FR-008).
- `CURRENT_SAVE_VERSION` stays **20**; `migrate.ts` untouched (FR-009 — fresh `SAVE_KEY`
  `infinity-tower/coal-era-save`, no old-shape save exists under this key; migration
  decision deferred to merge time).
- SC-005: stock + count survive export/import and reload; malformed slice degrades to the
  seeded default with a warning.

### 2.5 Derived, never persisted

| Derived value | Formula | Consumer |
|---|---|---|
| `isGeneratorStarved` | `generatorCount > 0 ∧ inventory[fuelOreId] ≤ 0` | FR-007 display (post-settle stock sits at exactly 0 whenever demand exceeded it — partial burns consume down to 0 by construction) |
| coal burn rate /s | `generatorCount × burnPerSec` | US2 display |
| power made /s | `starved ? 0 : generatorCount × powerPerSec` | US2 display |
| power used /s | `0` (constant — no consumers this row) | US2 display; becomes real in row 063 |
| next generator price | `basePrice × d(priceGrowth).pow(max(0, count − starterGenerators))` | buy control (FR-005 / SC-003: 15 → 17.25 → 19.8375) |

## §3. State transitions

```
fresh seed ──► inventory.coal = 20, power.generatorCount = 1, lastTick = nowMs
   │
   ├─ tap (swing action) ──► inventory.coal += 1        [flat, no RNG, no clamp — FR-001/012]
   │
   ├─ tick (rAF) ──► elapsed = now − lastTick; lastTick = now
   │                 miners → settleFurnace → settleGenerators(elapsed)
   │                 demand = count × burnPerSec × elapsed/1000
   │                 burned = min(demand, stock);  stock −= burned   [never negative — FR-004]
   │                 (nothing stored for power — it is a flow, §2.5)
   │
   ├─ buyGenerator ──► price = §2.5 curve; stock(priceOreId) ≥ price ?
   │                   ( deduct price exactly; count += 1 ) : same-reference no-op
   │
   └─ sell paths ──► sellAll / sellOre / robot sell / auto-sell
                     non-fuel channels → credits; fuel-bound coal KEPT (§ contracts/
                     fuel-bound-sell.md)
```

Reject paths everywhere return the SAME state reference (store no-op convention).
Determinism: every transition is pure; elapsed is an input; no `Math.random()` / `Date.now()`
under `src/engine/` (FR-003/SC-006); the flat tap consumes no RNG at all.

## §4. Relationship map

```
GeneratorDef (content) ──fuelOreId──► oreTypes["coal"].fuelBound = true
       │                                      │
       │ burnPerSec/powerPerSec               ▼
       ▼                              inventory["coal"] (Decimal, existing channel)
  settleGenerators ◄── elapsed ── MiningState.lastTick        ▲ ▲
       │                                                      │ │
       ▼                                            applyTap ◄─┘ └─ sell guards (FR-015)
  starved / rates (derived, §2.5) ──► PowerPanel (UI reads only)
       ▲
PowerState.generatorCount (state, OPTIONAL slice) ──► generatorPrice (derived)
```