# Phase 1 Data Model — M-004.1 Tool rework

**Feature**: `028-tool-rework` | **Date**: 2026-12-17

## §1. Content model changes (`src/content/mining.ts`)

### 1.1 New shared type

```ts
/** One material line of a craft recipe or repair cost (research R3). */
export interface OreCost {
  /** Must reference `content.oreTypes[*].id` (validated at load, FR-012). */
  oreId: string;
  /** Amount consumed at craft/repair time. Decimal > 0 (validated). */
  qty: Decimal;
}
```

### 1.2 `PickaxeTier` diff

| Field | Change | Notes |
|---|---|---|
| `id` | `rusty` → `wood` on the tier-1 entry | displayName "Wooden Pickaxe"; stats unchanged (H2/D2, yield 1–2, hits 1) |
| `upgradeCost?: Decimal` | **REMOVED** | Credit purchase gone (FR-003, research R2) |
| `recipe?: OreCost[]` | **ADDED** | Craft cost. ABSENT (validated) for the starter; ≥ 1 entry for every non-starter (FR-012) |
| `repairCost: OreCost[]` | **ADDED, required on every tier** | Flat cost per repair attempt (research R7); present on the starter too |
| `durabilityMax: Decimal` | **ADDED, required** | Full durability. > 0 (validated) |
| `wearPerSwing: Decimal` | **ADDED, required** | Durability lost per PLAYER swing. > 0 (validated). Auto-miners never wear (FR-010) |
| `prereqTierId`, tier stats | unchanged | Chain rule (validator 6) unchanged: exactly one starter |

### 1.3 `MiningTuning` diff

| Field | Change | Notes |
|---|---|---|
| `starterPickaxeId` | value `"rusty"` → `"wood"` | |
| `wornThresholdFraction: number` | **ADDED** | Penalty active when `durability < fraction × durabilityMax`. Native bounded ratio ∈ (0, 1] (research R6; precedent `rareFreq`) |
| `wornHitsFactor: number` | **ADDED** | Effective hits/swing while worn = `hitsPerSwing × factor`. Native bounded ratio ∈ (0, 1] |

### 1.4 Auto-miner retarget

Crawler Drone `pickaxeId: "rusty"` → `"wood"` (FR-010; research R1). No other
auto-miner field changes; robot purchases stay credit-based (spec Assumption).

### 1.5 Initial authored tuning (retunable content — FR-013)

Pacing rules: a recipe's materials must be mineable by the PREREQUISITE tier
(no chicken-and-egg); quantities come from channels the prerequisite vein set
actually yields; starter veins (wood-minable) yield chalcopyrite, copper,
lignite, coal only. Repair ≈ ⅓ of the craft recipe, rounded. All numbers are
first-pass tuning — tasks/implement may retune without engine changes.

| Tier | id | durabilityMax | wearPerSwing | recipe (craft) | repairCost (flat) |
|---|---|---|---|---|---|
| 1 | wood | 200 | 1 | — (free starter) | lignite × 5 |
| 2 | iron | 400 | 1 | chalcopyrite × 30, coal × 15 | copper × 10, coal × 5 |
| 3 | steel | 600 | 1 | iron × 40, coal × 25 | iron × 15, coal × 8 |
| 4 | tungsten | 800 | 1 | magnetite × 40, vanadium-magnetite × 20 | magnetite × 15, vanadium-magnetite × 8 |
| 5 | diamond | 1000 | 1 | ruby × 40, vanadium-magnetite × 40 | ruby × 15, vanadium-magnetite × 15 |
| 6 | plasma | 1200 | 1 | gold × 30, redstone × 30 | gold × 12, redstone × 12 |
| 7 | quantum | 1500 | 1 | gold × 80, redstone × 80 | gold × 30, redstone × 30 |

Channel availability check (each recipe mineable by the prerequisite tier):
iron ← chalcopyrite/coal (T1 ✓); steel ← iron/coal (T2 ✓); tungsten ←
magnetite (T2 ✓) / vanadium-magnetite (T3 ✓); diamond ← ruby +
vanadium-magnetite (H4, T3+ ✓); plasma ← gold/redstone (H6, T5 ✓); quantum ←
gold/redstone (T6 ✓). Global knobs: `wornThresholdFraction: 0.25`,
`wornHitsFactor: 0.5`.

## §2. State model changes (`src/engine/model.ts`)

```ts
export interface MineState {
  // ... unchanged fields ...
  /** Durability per owned pickaxe id (028). Absent key = FULL durability
   *  (graceful default; Constitution V). Decremented by `wearPerSwing` on
   *  player swings only; restored to `durabilityMax` by repair. */
  pickaxeDurability?: Record<string, Decimal>;
}
```

Invariants (enforced by reducers + deserialize, not by the validator):
keys ⊆ owned ∪ {equipped}; values ∈ [0, tier `durabilityMax`]; absent key
reads as full.

## §3. Save schema v16 (`src/engine/save/schema.ts`)

- `CURRENT_SAVE_VERSION`: 15 → **16**.
- `SerializedMineState` gains `pickaxeDurability?: Record<string, string>`
  (Decimal → string; optional like `ownedPickaxeIds`).
- `serialize` writes the map; `deserializeMine` seeds missing/malformed
  entries to full for owned+equipped ids with a `console.warn`, never throws
  (v12/v13 precedent).
- Migration: `MIGRATIONS[15] = migrateV15toV16` — binding algorithm in
  [contracts/save-migration-v16.md](./contracts/save-migration-v16.md).

## §4. Validator invariants (replaces contracts/mining-content.md §8 items)

**REMOVED**: (5) `upgradeCost > 0 when present`; (7) credit-cost monotonic +
ratio ≥ 4 (SC-007 legacy).

**ADDED** (FR-012):
1. Starter tier (no `prereqTierId`) has NO `recipe`.
2. Every non-starter tier has `recipe` with ≥ 1 entry.
3. Every `recipe`/`repairCost` entry: `oreId` ∈ `oreTypes`, `qty > 0`.
4. Every tier: `durabilityMax > 0`, `wearPerSwing > 0`.
5. `tuning.wornThresholdFraction ∈ (0, 1]`, `tuning.wornHitsFactor ∈ (0, 1]`.

**UNCHANGED**: chain rule (exactly one starter, linear, no cycles/orphans),
FR-011 capacity rule, vein/ore/mine invariants, auto-miner `pickaxeId`
resolution (the retargeted "wood" resolves as before).