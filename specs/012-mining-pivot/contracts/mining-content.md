# Contract: Mining Content Schema

**Module**: `src/content/mining.ts` (authored data) + `src/content/index.ts` (export point)
**Consumed by**: `src/engine/state.ts`, `src/engine/mining/resolver.ts`, `src/engine/economy.ts`, UI components
**Constitution**: Principles II, III, X, XI

This contract defines the **authored content schema** for Tier 0 mining. Adding
a new tier, mine, node type, or yield channel MUST be a data-only edit
(possibly plus one new stage handler for genuinely new effect kinds, per
Principle XI). The engine consumes this content via generic handlers; per-tier
or per-resource bespoke engine branches are FORBIDDEN.

## 1. Aggregate shape

```ts
export interface MiningContent {
  tuning: MiningTuning;
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];
}
```

Exported from `src/content/index.ts` as:

```ts
import { miningContent } from "./mining";
export const content: MiningContent = miningContent;
```

(No second indirection layer — the existing `index.ts` runs inline validation
on import, matching the existing `validateTower` pattern.)

## 2. `MiningTuning`

```ts
export interface MiningTuning {
  sellPrice: Decimal;             // credits per unit of ore at the sell desk
  starterPickaxeId: string;       // must match a PickaxeTier.id
  starterMineId: string;          // must match a MineDef.id
}
```

**MVP values**:
- `sellPrice: d(1)` (FR-008 — 1 credit per ore unit)
- `starterPickaxeId: "rusty"`
- `starterMineId: "abandoned-mine"`

## 3. `MineDef`

```ts
export interface MineDef {
  id: string;
  displayName: string;
  sites: SiteDef[];
}

export interface SiteDef {
  id: string;
  nodeTypeId: string;             // must reference a NodeTypeDef.id
  startingRemaining: Decimal;     // initial vein size
}
```

**MVP entries** (one mine, one site):
- `MineDef("abandoned-mine")` → displayName `"Abandoned Mine"`, sites
  `[{ id: "depleted-ore-vein", nodeTypeId: "ore-vein", startingRemaining: d(150) }]`

The `startingRemaining` is tuned so the rusty pickaxe (yield 1–2) depletes the
vein in **50 – 100 swings** (FR-008 / SC-004): expected swings ≈
`150 / mean(1, 2) = 100`; the SC-004 band is satisfied with margin.

## 4. `NodeTypeDef`

```ts
export interface NodeTypeDef {
  id: string;
  displayName: string;
  // Tier 1+ adds: hazards?, depletionCurve?, requiredTool? — additive fields.
}
```

**MVP entries** (one node type):
- `NodeTypeDef("ore-vein")` → displayName `"Ore Vein"`

The node type is intentionally minimal in MVP — depletion is just a linear
`remaining -= yielded` (no curve), there are no hazards yet, every pickaxe can
mine any node. Tier 1+ fields are *additive* (optional) — no node type ever
needs to be retroactively edited.

## 5. `PickaxeTier`

```ts
export interface PickaxeTier {
  id: string;
  displayName: string;
  yieldMin: Decimal;
  yieldMax: Decimal;              // ≥ yieldMin
  upgradeCost?: Decimal;          // undefined for the starter tier
  prereqTierId?: string;          // undefined for the starter tier
}
```

**MVP entries** (three tiers, geometric ~2–3× cost ladder per SC-007):

| id | displayName | yieldMin | yieldMax | upgradeCost | prereqTierId |
|----|-------------|---------:|---------:|------------:|-------------:|
| `rusty` | Rusty Pickaxe | `d(1)` | `d(2)` | — | — |
| `iron`  | Iron Pickaxe  | `d(3)` | `d(5)` | `d(10)` | `"rusty"` |
| `steel` | Steel Pickaxe | `d(8)` | `d(12)` | `d(30)` | `"iron"` |

Cost-curve ratios: `10 / (implicit 1ish baseline)` and `30 / 10 = 3.0` —
satisfies SC-007's `[2.0, 3.0]` band on the only adjacent pair that has costs
(rusty has none).

> The exact numeric tuning above is illustrative; implementation may adjust
> values within FR-008's quantitative bounds (50–100 rusty swings, ~2–3×
> geometric, 1 credit/ore) without revisiting this contract.

## 6. Validation (`validateMiningContent`)

Runs at content module load. Throws in dev, logs in prod (matches existing
`validateTower` pattern).

**Invariants** (binding):
1. `tuning.starterPickaxeId` matches some `pickaxes[i].id`.
2. `tuning.starterMineId` matches some `mines[i].id`.
3. Every `SiteDef.nodeTypeId` matches some `nodeTypes[i].id`.
4. Every `PickaxeTier.yieldMin.lte(yieldMax)`.
5. Every `PickaxeTier.upgradeCost` (if present) is `> d(0)`.
6. The `prereqTierId` chain is linear (no cycles, exactly one starter tier
   with `prereqTierId === undefined`, exactly one top-tier with no
   downstream).
7. Adjacent upgrade costs (ordered by chain) are **monotonically increasing**
   and the ratio is in `[2.0, 3.0]` (SC-007).
8. Every `SiteDef.startingRemaining.gt(0)`.

Failures are reported as a list of human-readable strings; dev builds
`throw new Error("Invalid mining content:\n - ...")` so a typo never ships.

## 7. Adding content (post-MVP examples — non-binding)

Showing the seam works:

- **Add a fourth tier** (Tier 1): add a new `PickaxeTier` entry with
  `prereqTierId: "steel"`, a yield range, and an upgrade cost in
  `[60, 90]` credits. **Zero engine edits.** Tests in
  `tests/unit/mining/economy.test.ts`'s "cost-curve invariant" still pass
  unchanged.
- **Add a deeper shaft** (Tier 1): add a second `SiteDef` to the existing
  `MineDef`, referencing a new `NodeTypeDef("deep-ore-vein")`. Add the new
  node type to `nodeTypes`. **Zero engine edits.** UI picks the active site
  from `state.mine` (Tier 1 adds a site-selector component).
- **Add a gas channel** (Tier 2): extend `KeyedYield` with
  `gas?: Decimal`; add a new pickaxe tier (or a hazardous-zone modifier
  stage) that produces gas. The `extract` stage stays one stage; the merge
  helper iterates `Object.entries(yields)` and additive keys flow through.

These are roadmap entries — *not* shipped by this spec. The contract above
binds the MVP only.

## 8. Out of scope (MVP)

- Multiple mines, multiple sites per mine.
- Recipes, refining, smelting (Tier 1).
- Research-gated unlocks (Tier 1).
- Hazards, environmental modifiers (Tier 1).
- Multiple yield channels (Tier 1+).
- Auto-mining, automation rates (Tier 1).
