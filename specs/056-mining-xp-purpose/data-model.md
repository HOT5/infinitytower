# Data Model: Mining XP Purpose — Research Level Gates + Prestige

## 1. Content (src/content/mining.ts)

### 1.1 `ResearchNodeDef` — gains optional `minMiningLevel`

```ts
export interface ResearchNodeDef {
  id: string;
  displayName: string;
  description: string;
  cost: Decimal;
  prereqNodeIds: string[];
  /** Optional mining-level gate. Absent = ungated. Integer 1–99 (validated). */
  minMiningLevel?: number;
  effect: ResearchEffect;
}
```

Pinned authored values:

| Node | `minMiningLevel` |
|---|---|
| `efficient-mining` | *(absent)* |
| `gold-smelting` | 8 |
| `deep-drilling` | 10 |
| `redstone-smelting` | 15 |
| `neutronium-forging` | 20 |

`validateMiningContent` adds: when present, `minMiningLevel` must be an
integer in [1, 99] (else a problem entry, load-time failure like other
authored invariants).

### 1.2 `AutomationUpgradeDef` — new array `MiningContent.automationUpgrades`

```ts
export type AutomationEffect =
  | { kind: "auto-sell" }
  | { kind: "speed"; intervalFactor: number }   // 0 < factor < 1
  | { kind: "yield"; multiplier: Decimal };      // > 1

export interface AutomationUpgradeDef {
  id: "auto-sell" | "speed" | "yield";
  displayName: string;
  description: string;
  /** Prestige-point cost (integer ≥ 1). */
  cost: number;
  effect: AutomationEffect;
}
```

Pinned authored values:

| id | cost | effect |
|---|---|---|
| `auto-sell` | 1 | sell robot backpack when full (current market prices) |
| `speed` | 1 | `intervalFactor: 0.75` (25% faster fill) |
| `yield` | 2 | `multiplier: d(1.5)` |

Validation: ≥ 1 entry; unique ids; cost integer ≥ 1; `speed.intervalFactor`
∈ (0, 1); `yield.multiplier` > 1; exactly one entry per `kind` (the three
kinds above). No new dependencies; the array lives beside `researchNodes`.

## 2. Engine state (src/engine/model.ts, src/engine/save/schema.ts)

### 2.1 `MineState.prestige` — OPTIONAL slice (bars/furnace/research precedent)

```ts
export interface PrestigeState {
  /** Unspent Prestige Points. Integer ≥ 0. */
  points: number;
  /** Owned automation-tree upgrade ids (one-time purchases). */
  ownedUpgradeIds: string[];
}
```

- Absent on the type = `{ points: 0, ownedUpgradeIds: [] }` (seeded empty);
  reads use `state.mine.prestige ?? EMPTY_PRESTIGE`.
- **Not** a `Decimal`: prestige points are a small bounded integer pool
  (bounded-count precedent: `hitsLanded`, `rareFreq`).
- Serialized as `SerializedMineState.prestige?: { points: number; ownedUpgradeIds: string[] }`.

### 2.2 Save version: **19 → 20**

- `CURRENT_SAVE_VERSION = 20`; `migrateV19toV20(env)` seeds
  `mine.prestige = { points: 0, ownedUpgradeIds: [] }` and sets `version: 20`,
  preserving every other field verbatim (walker registration `19: migrateV19toV20`).
- Deserialize: absent/malformed `prestige` → seeded empty + `console.warn`,
  never throws (Constitution V). Fresh state seeds the slice.
- See `contracts/save-migration-v20.md`.

## 3. Engine API (src/engine/research.ts, new src/engine/prestige.ts)

### 3.1 Research gates

- `buyResearchNode`: reject order (1) unknown, (2) already researched,
  (3) missing prereq, **(4) `minMiningLevel` > derived level** (new, between
  prereqs and cost), (5) insufficient RP. Level via `miningLevelFromXp`.
- `NodeView` gains `requiredLevel: number | null` and `levelBlocked: boolean`
  (`requiredLevel !== null && level < requiredLevel`). `status` remains
  prereq-driven (`researched` / `available` / `locked`); `researchNodeViews`
  computes the new fields for every node. UI renders prereq reason first,
  then the level reason: `Requires Mining level X — you are Y`.

### 3.2 Prestige (new module `src/engine/prestige.ts`)

- `prestigePointsForLevel(level: number): number` — `Math.floor((level - 20) / 5)`.
- `prestige(state): MiningState` — reject (same reference) when derived
  level < 25; otherwise `miningXp = ZERO`, `points += prestigePointsForLevel(level)`,
  everything else untouched. First prestige = first time `points` becomes
  positive / `prestige` slice gains a grant; the tree is unlocked iff
  `ownedUpgradeIds` may be bought, i.e. a grant has ever been made — tracked
  implicitly: tree unlocked iff `state.mine.prestige` has ever been granted
  (implement as: unlocked iff `points + spent > 0` OR a `hasPrestiged` flag —
  pin: add `hasPrestiged: boolean` to `PrestigeState`, set on first grant).
  *Decision: `hasPrestiged: boolean` is the explicit unlock flag.*
- `buyAutomationUpgrade(state, content, upgradeId): MiningState` — reject
  (same reference) when: unknown id, tree locked (`!hasPrestiged`),
  already owned, or `points < cost`. On success: deduct cost, append id.
- `automationViews(state, content): AutomationView[]` — per upgrade:
  `{ upgrade, owned, affordable, locked }` for UI.

### 3.3 Auto-miner hooks (src/engine/autoMiner.ts)

- `effectiveSwingIntervalMs(miner, tier, prestige?)` — when `speed` owned,
  multiply by `intervalFactor` (0.75) *after* the existing per-miner
  `swing-speed` reduction, floor still `tier.swingIntervalMs / 2`.
- `effectiveYieldMultiplier(miner, tier, prestige?)` — when `yield` owned,
  multiply by `d(1.5)` on top of the existing per-miner `yield-bonus`.
- `advanceRobotMiner` takes the prestige slice (or a small derived
  `AutomationModifiers` object) so both `tickMiner` and `offlineCatchUpMiner`
  apply the same modifiers; auto-sell: after an advance, if `auto-sell`
  owned and the backpack is full (headroom ≤ 0) and non-empty, sell the
  whole backpack via the existing `sellMinerOre` pricing path (credits added,
  inventory emptied). No mining XP is ever granted by robots (unchanged).

## 4. Store actions (src/state/store.ts)

```ts
| { type: "prestige" }
| { type: "buyAutomationUpgrade"; upgradeId: string }
```

Both delegate to the pure engine functions above. Research screen renders
`requiredLevel`/`levelBlocked`; a new Automation panel (or section) renders
`automationViews` and the prestige button (disabled with required level
shown below 25, showing the points the prestige will grant).

## 5. State transitions

- Prestige: `miningXp → ZERO` (level → 1), `points += floor((level-20)/5)`,
  `hasPrestiged → true`. All other state unchanged.
- Tree purchase: `points -= cost`, `ownedUpgradeIds += id`. Effects apply
  immediately (derived at fill time).
- Re-prestige: grants accumulate; owned upgrades persist.
