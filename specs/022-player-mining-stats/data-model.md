# Phase 1 Data Model: Player Base Stats & Upgrade Bonuses

References the binding rules in [contracts/player-stats.md](./contracts/player-stats.md)
and [contracts/save-migration-v12.md](./contracts/save-migration-v12.md). Types are
illustrative TypeScript; exact numeric tuning is an implementation detail within the
spec's bounds.

## 1. Content types (`src/content/mining.ts`)

### 1.1 Stat vocabulary (NEW)

```ts
/** Stat keys the extraction math consumes. Additive: hitPower, yieldMin, yieldMax,
 *  luck. Capability (best-of): hardnessCap, densityCap. */
export type StatKey = "hitPower" | "yieldMin" | "yieldMax" | "luck" | "hardnessCap" | "densityCap";

/** flat = add to base sum; pct = add to the percent accumulator (0.15 = +15%);
 *  cap = best-of candidate for a capability stat. */
export type StatOp = "flat" | "pct" | "cap";

export interface StatModifier {
  stat: StatKey;
  op: StatOp;
  value: Decimal;   // Principle III — one modifier value type
}
```

### 1.2 Base stats (NEW)

```ts
/** Authored player baseline. Functional with zero upgrades (US1/SC-001). */
export interface BaseStats {
  hitPower: Decimal;      // ≥ 1
  yieldMin: Decimal;      // ≤ yieldMax, > 0
  yieldMax: Decimal;
  luck: Decimal;          // MVP 0 (neutral)
  luckCap: Decimal;       // upper clamp for effective luck (MVP 1)
  hardnessCap: Decimal;   // ≥ smallest starter ore hardnessTier
  densityCap: Decimal;    // ≥ smallest starter ore densityTier
}
```

### 1.3 `PickaxeTier` (CHANGED)

```ts
export interface PickaxeTier {
  id: string;
  displayName: string;
  tier: number;
  modifiers: StatModifier[];   // REPLACES yieldMin/yieldMax/hitsPerSwing/maxHardnessTier/maxDensityTier
  upgradeCost?: Decimal;       // absent for starter
  prereqTierId?: string;       // absent for starter
}
```

*Removed*: `yieldMin`, `yieldMax`, `hitsPerSwing`, `maxHardnessTier`,
`maxDensityTier` (now expressed as `modifiers`). Only the **equipped** pickaxe's
modifiers are active.

### 1.4 Stat upgrades (NEW — the non-pickaxe source, FR-012)

```ts
export interface StatUpgradeDef {
  id: string;
  displayName: string;
  stat: StatKey;
  op: "flat" | "pct";          // capability upgrades are pickaxe-gated; stat upgrades are additive only
  valuePerLevel: Decimal;      // modifier value at level L = valuePerLevel × L
  baseCost: Decimal;
  costGrowth: number;          // > 1; next-level cost = baseCost × costGrowth^currentLevel
  maxLevel: number;
}
```

### 1.5 `MiningContent` (CHANGED)

```ts
export interface MiningContent {
  tuning: MiningTuning;
  baseStats: BaseStats;          // NEW
  oreTypes: OreType[];
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];       // now modifier-carrying
  statUpgrades: StatUpgradeDef[]; // NEW (≥ 1 entry; MVP ≥ 2)
  marketTuning: MarketTuning;
  autoMiners: AutoMinerTier[];
}
```

## 2. Runtime types

### 2.1 `PlayerStats` (NEW — `src/engine/mining/stats.ts`)

```ts
/** Effective stats after folding base + active modifiers. Not persisted. */
export interface PlayerStats {
  hitPower: number;     // ≥ 1 (bounded counter → number, R9)
  yieldMin: Decimal;
  yieldMax: Decimal;    // ≥ yieldMin
  luck: Decimal;        // [0, base.luckCap]
  hardnessCap: number;  // best-of (tier int)
  densityCap: number;   // best-of (tier int)
}

export function computePlayerStats(
  content: MiningContent,
  sources: { equippedPickaxeId: string; statUpgradeLevels: Record<string, number> },
): PlayerStats;
```

Behavior is binding per [contracts/player-stats.md](./contracts/player-stats.md).

### 2.2 `Extractable` (CHANGED — `src/engine/mining/extractable.ts`)

```ts
export interface Extractable {
  site: SiteState;
  nodeType: NodeTypeDef;
  stats: PlayerStats;      // REPLACES `pickaxe: PickaxeTier`
  eligibleOreIds: string[];
  allowAutoRegen: boolean;
}
```

### 2.3 `MiningAction` (CHANGED — `src/engine/mining/resolver.ts`)

```ts
export type MiningAction = {
  kind: "swing";
  stats: PlayerStats;       // NEW — computed by the store/auto-miner boundary
  siteNodeTypeId: string;
  mineId: string;
};
```

`equippedPickaxeId` is removed from the action — the caller resolves it into
`stats` before dispatch. `buildExtractable` uses `stats.hardnessCap/densityCap` to
compute `eligibleOreIds` (replacing the old `pickaxe.maxHardnessTier/…` reads) and
places `stats` on the context. **The resolver fold loop is unchanged.**

## 3. Persisted state (`src/engine/model.ts`)

### 3.1 `MineState` (CHANGED)

```ts
export interface MineState {
  // …all existing fields unchanged…
  /** v12: level per non-pickaxe stat upgrade. Key = StatUpgradeDef.id.
   *  Empty for fresh/migrated saves. */
  statUpgradeLevels: Record<string, number>;
}
```

No other persisted shape changes. `equippedPickaxeId`, `ownedPickaxeIds`,
`inventory`, `credits`, `sites`, `ownedMiners`, `market`, `rng` are untouched.

### 3.2 Save schema (`src/engine/save/schema.ts`)

- `CURRENT_SAVE_VERSION = 12`.
- `SerializedMineState` gains `statUpgradeLevels: Record<string, number>`.
- `deserializeMine` reads it (defaulting to `{}` when absent — belt-and-braces for
  a v11 payload passing through). `serialize` writes it.

## 4. Migration (`src/engine/save/migrate.ts`)

`migrateV11toV12(env)`: shallow-add `statUpgradeLevels: {}` to `mine`, bump version
to 12, preserve all else. Registered as `MIGRATIONS[11]`. See
[contracts/save-migration-v12.md](./contracts/save-migration-v12.md).

## 5. Validation additions (`validateMiningContent`)

New invariants (dev throws / prod logs, matching the existing pattern):

1. `baseStats.hitPower ≥ 1`; `baseStats.yieldMin ≤ baseStats.yieldMax`;
   `baseStats.yieldMin > 0`; `baseStats.luckCap ≥ baseStats.luck ≥ 0`.
2. `baseStats.hardnessCap ≥ min(oreTypes.hardnessTier)` and
   `baseStats.densityCap ≥ min(oreTypes.densityTier)` for the starter mine's ores
   (a bare player can break at least the starter ore — SC-001).
3. Every `StatModifier.stat` is a known `StatKey`; capability stats
   (`hardnessCap`/`densityCap`) use op `cap` only; additive stats use `flat`/`pct`
   only.
4. Each `PickaxeTier.modifiers` is non-empty and only references valid stats/ops.
5. `statUpgrades`: `valuePerLevel > 0`, `baseCost > 0`, `costGrowth > 1`,
   `maxLevel ≥ 1`; `stat` is additive (not a capability); ids unique.
6. Pickaxe `prereqTierId` chain remains linear (existing invariant retained).

## 6. Data flow (one swing)

```text
UI dispatch {type:"swing"}
  → store.reduceSwing:
        stats = computePlayerStats(content, { equippedPickaxeId, statUpgradeLevels })
        action = { kind:"swing", stats, siteNodeTypeId, mineId }
  → resolve(action, site, content, rng):
        buildExtractable → eligibleOreIds from stats.caps; ctx.extractable.stats = stats
        fold [ensureRegen, hitExtract]:
            hitExtract: hitsLanded += stats.hitPower
                        on break → rollDecimal(rng, stats.yieldMin, stats.yieldMax, stats.luck)
  → store folds yields into inventory (unchanged)
```

Auto-miner mirrors this: it computes a miner `PlayerStats` (tier pickaxe + miner
upgrades → modifiers) and calls `resolve` with the same action shape, replacing the
deleted inline pickaxe-patch hack.
