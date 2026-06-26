# Data Model: Auto Miner Redesign (021)

**Produced by**: `/speckit-plan` Phase 1
**Date**: 2026-06-26

---

## 1. State model changes (`src/engine/model.ts`)

### 1.1 New: `OwnedMinerState`

```typescript
export interface OwnedMinerState {
  /** References an AutoMinerTier.id in content. */
  tierId: string;
  /** The shaft (mine id) this miner is working. null = idle. */
  assignedShaftId: string | null;
  /** Per-upgrade current level. Key = AutoMinerUpgradeDef.id. */
  upgradeLevels: Record<string, number>;
  /** Epoch ms of the last swing this miner fired. Used for catch-up. Native number. */
  lastSwingMs: number;
}
```

### 1.2 Modified: `MineState`

Remove `autoMinerTierId?: string`.
Add `ownedMiners: OwnedMinerState[]`.

```typescript
export interface MineState {
  // ... existing fields unchanged ...
  /** Owned auto miner instances (one per purchased tier). */
  ownedMiners: OwnedMinerState[];
  // autoMinerTierId removed
}
```

---

## 2. Content schema changes (`src/content/mining.ts`)

### 2.1 New: `AutoMinerUpgradeDef`

```typescript
export interface AutoMinerUpgradeDef {
  id: string;
  displayName: string;
  upgradeType: "swing-speed" | "yield-bonus";
  /** Fractional effect per level (e.g. 0.15 = 15% per level). */
  effectPerLevel: number;
  baseCost: Decimal;
  /** Geometric multiplier per level: cost(L) = baseCost × costGrowth^L */
  costGrowth: number;
  maxLevel: number;
}
```

### 2.2 Modified: `AutoMinerTier`

Remove `creditsPerSecond`. Add `swingIntervalMs`, `pickaxeId`, `upgrades`.

```typescript
export interface AutoMinerTier {
  id: string;
  displayName: string;
  /** Base time between auto-swings in ms (before speed upgrades). */
  swingIntervalMs: number;
  /** References a PickaxeTier.id — used as the miner's tool in resolve(). */
  pickaxeId: string;
  cost: Decimal;
  prereqTierId?: string;
  upgrades: AutoMinerUpgradeDef[];
}
```

### 2.3 Authored content updates

| Tier | swingIntervalMs | pickaxeId | Swing-speed upgrade | Yield-bonus upgrade |
|------|----------------|-----------|---------------------|---------------------|
| Crawler Drone | 10 000 | rusty | base 15%, max 5L | base 20%, max 3L |
| Mining Bot | 6 000 | iron | base 15%, max 5L | base 20%, max 3L |
| Industrial Rig | 3 000 | steel | base 15%, max 5L | base 25%, max 3L |
| Quantum Array | 1 500 | (highest tier) | base 20%, max 5L | base 30%, max 3L |

Upgrade base costs scale with tier cost (e.g. Crawler swing-speed L0→1 costs 25 cr; Quantum swing-speed L0→1 costs ~5 000 cr).

---

## 3. Save schema changes (`src/engine/save/schema.ts`)

### 3.1 `CURRENT_SAVE_VERSION`: `10 → 11`

### 3.2 New: `SerializedOwnedMinerState`

```typescript
export interface SerializedOwnedMinerState {
  tierId: string;
  assignedShaftId: string | null;
  upgradeLevels: Record<string, number>;
  lastSwingMs: number;
}
```

### 3.3 Modified: `SerializedMineState`

Replace `autoMinerTierId?: string` with `ownedMiners: SerializedOwnedMinerState[]`.

---

## 4. Migration (`src/engine/save/migrate.ts`)

### 4.1 `migrateV10toV11(env: RawEnvelope): RawEnvelope`

```
if mine.autoMinerTierId (string) exists:
  ownedMiners = [{ tierId: mine.autoMinerTierId, assignedShaftId: null, upgradeLevels: {}, lastSwingMs: env.savedAt }]
else:
  ownedMiners = []

delete mine.autoMinerTierId
set mine.ownedMiners = ownedMiners
bump version to 11
```

---

## 5. Engine: `src/engine/autoMiner.ts` (new file)

### 5.1 `effectiveSwingIntervalMs(miner, tier) → number`

```
speedLevel = miner.upgradeLevels["swing-speed"] ?? 0
speedUpgrade = tier.upgrades.find(u => u.upgradeType === "swing-speed")
reduction = speedUpgrade ? speedUpgrade.effectPerLevel * speedLevel : 0
effective = tier.swingIntervalMs * (1 - reduction)
return Math.max(effective, tier.swingIntervalMs / 2)  // floor at 50%
```

### 5.2 `effectiveYieldMultiplier(miner, tier) → Decimal`

```
yieldLevel = miner.upgradeLevels["yield-bonus"] ?? 0
yieldUpgrade = tier.upgrades.find(u => u.upgradeType === "yield-bonus")
bonus = yieldUpgrade ? yieldUpgrade.effectPerLevel * yieldLevel : 0
return d(1 + bonus)
```

### 5.3 `tickMiner(state, miner, nowMs, content) → { state, miner }`

**Online path** (called by store `tick` action handler):
```
tier = content.autoMiners.find(t => t.id === miner.tierId)
if !tier || !miner.assignedShaftId → return unchanged
intervalMs = effectiveSwingIntervalMs(miner, tier)
swingCount = floor((nowMs - miner.lastSwingMs) / intervalMs)
cap swingCount to maxLiveSwings = 10

for each swing:
  siteId = mines.find(m => m.id === miner.assignedShaftId).sites[0].id
  action = { kind: "swing", equippedPickaxeId: tier.pickaxeId, siteNodeTypeId, mineId: miner.assignedShaftId }
  result = resolve(action, state.mine.sites[siteId], content, state.rng)
  multiply result.yields by effectiveYieldMultiplier(miner, tier)
  fold yields into state.mine.inventory
  update state.mine.sites[siteId] = result.nextSite
  advance state.rng = result.rng

miner.lastSwingMs += swingCount * intervalMs
return { state, miner }
```

### 5.4 `offlineCatchUpMiner(state, miner, nowMs, content) → { state, miner }`

**Offline path** (called once on loadGame, then miner.lastSwingMs fast-forwarded):
```
tier = content.autoMiners.find(t => t.id === miner.tierId)
if !tier || !miner.assignedShaftId → return unchanged
elapsed = min(nowMs - miner.lastSwingMs, 8 * 3600 * 1000)  // 8h cap
intervalMs = effectiveSwingIntervalMs(miner, tier)

mine = content.mines.find(m => m.id === miner.assignedShaftId)
nodeType = content.nodeTypes.find(n => n.id === mine.sites[0].nodeTypeId)
avgHitsRequired = weighted average of (ore.densityTier × content.tuning.hitsPerDensityTier)
                  over nodeType.regenMix keys, weighted by (startMin + startMax) / 2

completedBreaks = floor(elapsed / intervalMs / avgHitsRequired)
if completedBreaks == 0 → return unchanged

// Deposit average yield per break × completedBreaks for each channel
for each oreId in nodeType.regenMix:
  pickaxe = content.pickaxes.find(p => p.id === tier.pickaxeId)
  if pickaxe can mine ore:
    avgYield = (pickaxe.yieldMin + pickaxe.yieldMax) / 2
    total = avgYield × completedBreaks × effectiveYieldMultiplier
    state.mine.inventory[oreId] += total
  // ponytail: uses average yield, not seeded RNG — deterministic O(1) but underestimates spread

miner.lastSwingMs = min(miner.lastSwingMs + completedBreaks * intervalMs * avgHitsRequired, nowMs)
```

### 5.5 `buyMinerUpgrade(state, content, minerTierId, upgradeId) → MiningState`

```
miner = state.mine.ownedMiners.find(m => m.tierId === minerTierId)
tier = content.autoMiners.find(t => t.id === minerTierId)
upgrade = tier.upgrades.find(u => u.id === upgradeId)
currentLevel = miner.upgradeLevels[upgradeId] ?? 0
if currentLevel >= upgrade.maxLevel → return state (no-op)
cost = upgrade.baseCost × upgrade.costGrowth^currentLevel
if state.mine.credits < cost → return state (no-op)
deduct cost, increment level
```

### 5.6 `assignMinerShaft(state, content, minerTierId, shaftId | null) → MiningState`

```
if shaftId != null && !state.mine.unlockedShaftIds.includes(shaftId) → return state
update miner.assignedShaftId
```

---

## 6. Store action additions (`src/state/store.ts`)

New action variants:
```typescript
| { type: "buyMinerUpgrade"; minerTierId: string; upgradeId: string }
| { type: "assignMinerShaft"; minerTierId: string; shaftId: string | null }
```

Modify `buyAutoMiner`: push a new `OwnedMinerState` into `ownedMiners[]` instead of setting `autoMinerTierId`.

Modify `tick`: call `tickMiner()` for each owned miner (O(M) where M = count of owned miners, bounded at 4).

---

## 7. Validation invariants added (`validateMiningContent`)

- `autoMiner.pickaxeId` must reference a valid `PickaxeTier.id`.
- `autoMiner.swingIntervalMs > 0`.
- `upgrade.costGrowth > 1`.
- `upgrade.maxLevel >= 1`.
- `upgrade.effectPerLevel` in `(0, 1)` for swing-speed; `(0, ∞)` for yield-bonus.
