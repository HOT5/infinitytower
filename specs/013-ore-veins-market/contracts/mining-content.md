# Contract: Mining Content Schema — v6 (multi-ore + regen mix + market tuning)

**Module**: `src/content/mining.ts` (authored data) + `src/content/index.ts` (export point)
**Consumed by**: `src/engine/state.ts`, `src/engine/mining/resolver.ts`,
  `src/engine/market.ts`, `src/engine/economy.ts`, UI components
**Constitution**: Principles II, III, X, XI

This contract supersedes spec 012's `contracts/mining-content.md` for v6.
Adding a new ore, mine, node type, or pickaxe tier MUST remain a **data-only**
edit (possibly plus one new stage handler for genuinely new effect kinds, per
Principle XI). The engine consumes this content via generic handlers keyed by
`oreType.id`; per-channel or per-resource bespoke engine branches are
**FORBIDDEN**.

## 1. Aggregate shape

```ts
export interface MiningContent {
  tuning: MiningTuning;
  oreTypes: OreType[];              // NEW in v6 — must be ≥ 1
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];         // EDITED: gains regenMix per ore type
  pickaxes: PickaxeTier[];
  marketTuning: MarketTuning;       // NEW in v6
}
```

Exported from `src/content/index.ts` as:

```ts
import { miningContent } from "./mining";
export const content: MiningContent = miningContent;
```

(The existing inline-validation-on-import pattern is preserved; no new
indirection layer.)

## 2. `MiningTuning` (EDITED in v6 — `sellPrice` removed)

```ts
export interface MiningTuning {
  starterPickaxeId: string;         // must match a PickaxeTier.id
  starterMineId: string;            // must match a MineDef.id
  // REMOVED in v6: `sellPrice: Decimal` — per-channel prices live on
  //                OreType + MarketState (FR-003 / FR-011).
}
```

### Migration note (binding)

The v5 single-price field is **GONE** from `MiningTuning`. The migration
(`migrateV5toV6`) does not preserve it; the lifted state seeds
`MarketState.prices` from a synthetic tick instead (see
`contracts/save-migration.md` §5). The v5 `tuning.sellPrice` value is
intentionally not surfaced anywhere in v6 — the dynamic per-channel price
fully replaces it.

## 3. `OreType` (NEW in v6 — the universe of channels)

```ts
export interface OreType {
  /** Stable id. Used as the key in `inventory`, `remaining`, `prices`,
   *  `regenMix`. Matches `/^[a-z][a-z0-9-]*$/` (lowercase kebab). */
  id: string;
  /** Human-readable name for the UI ("Copper", "Iron Ore"). */
  displayName: string;
  /** Inclusive lower bound on the per-tick sell price (credits per unit). */
  sellPriceMin: Decimal;
  /** Inclusive upper bound. Must be ≥ sellPriceMin. */
  sellPriceMax: Decimal;
}
```

**P1 / P3 difference is content-only** (R4 — same engine data path):
- **P1** authors `sellPriceMin === sellPriceMax` (degenerate collapsed range
  → static price across ticks).
- **P3** widens to `sellPriceMin < sellPriceMax` (dynamic price; varies
  tick-to-tick). Authoring change only; no engine code changes.

### MVP authored values (binding for the v6 ship)

| id | displayName | P1 sellPriceMin / sellPriceMax | P3 sellPriceMin / sellPriceMax |
|---|---|---:|---:|
| `copper`   | Copper    | `d(1)` / `d(1)` | `d(0.5)` / `d(1.5)` |
| `tin`      | Tin       | `d(2)` / `d(2)` | `d(1.5)` / `d(3.5)` |
| `iron-ore` | Iron Ore  | `d(5)` / `d(5)` | `d(3.5)` / `d(8.5)` |

P3 widening keeps the midpoints aligned with P1 prices (1, 2.5, 6) so
average gains are roughly comparable across slices.

## 4. `MineDef` + `SiteDef` (EDITED in v6 — `startingRemaining` removed)

```ts
export interface MineDef {
  id: string;
  displayName: string;
  sites: SiteDef[];
}

export interface SiteDef {
  id: string;
  nodeTypeId: string;                // must reference a NodeTypeDef.id
  // REMOVED in v6: `startingRemaining: Decimal` — per-channel starting
  //                amounts now derive from nodeType.regenMix (R6 — single
  //                source of truth). One draw per channel on first init
  //                AND every regen, same authored ranges drive both.
}
```

**MVP entries** (one mine, one site — UNCHANGED structure):
- `MineDef("abandoned-mine")` → displayName `"Abandoned Mine"`, sites
  `[{ id: "depleted-ore-vein", nodeTypeId: "ore-vein" }]`

The starter vein composition (~125 ore midpoint sum) keeps the rusty
pickaxe in the 50–100 swing depletion band (SC-004 — preserved from MVP).

## 5. `NodeTypeDef` (EDITED in v6 — gains `regenMix`)

```ts
export interface NodeTypeDef {
  id: string;
  displayName: string;
  /** Per-channel regeneration bounds (NEW in v6). The keys MUST be a
   *  subset of `content.oreTypes[*].id` (validator 2). On first init AND
   *  on every regen, each channel's starting amount is drawn inclusively
   *  in `[startMin, startMax]` from the seeded PRNG. The set of keys
   *  defines what channels this node type *can* yield — a channel absent
   *  from `regenMix` is never present in this site's `remaining`. */
  regenMix: Record<string, { startMin: Decimal; startMax: Decimal }>;
  // Tier 1+ adds: hazards?, depletionCurve?, requiredTool? — additive fields.
}
```

**MVP entries** (one node type — sum-of-midpoints chosen to preserve
SC-004's 50–100 rusty-swing depletion band):

| oreId | startMin | startMax | midpoint |
|---|---:|---:|---:|
| `copper`   | `d(40)` | `d(80)` | 60 |
| `tin`      | `d(20)` | `d(60)` | 40 |
| `iron-ore` | `d(10)` | `d(40)` | 25 |
| **Σ midpoints** | | | **125** |

Rusty pickaxe yield mean ≈ 1.5 ore/swing → expected swings to deplete a
freshly-seeded vein ≈ 125 / 1.5 ≈ 83 swings. Comfortably inside the SC-004
[50, 100] band (worst case Σ = 180 → 120 swings; best case Σ = 70 → 47
swings — both edges plausibly land out-of-band, so the empirical test in
`extract.stage.test.ts` runs against a fixed seed and asserts a single
sample, not a band statistic).

## 6. `PickaxeTier` (UNCHANGED from v5 — kept for clarity)

```ts
export interface PickaxeTier {
  id: string;
  displayName: string;
  yieldMin: Decimal;
  yieldMax: Decimal;
  upgradeCost?: Decimal;
  prereqTierId?: string;
}
```

**MVP entries** (UNCHANGED from v5 — `rusty / iron / steel` tier ladder,
costs `— / 10 / 30`, ratios `30/10 = 3.0` in SC-007's `[2.0, 3.0]` band).

## 7. `MarketTuning` (NEW in v6)

```ts
export interface MarketTuning {
  /** Real-time interval between price re-rolls, in milliseconds. MUST equal
   *  1_800_000 (= 30 minutes) per FR-003. Authored so a future spec can
   *  flip it (e.g. 1-hour mid-game ticks) by changing one value. */
  tickIntervalMs: number;
  /** Content-authored string mixed into per-channel price-PRNG reseeding
   *  so the market walk doesn't coincidentally collide with the
   *  extraction PRNG walk (R3 — settleMarket reseeds from
   *  `(seed, tickCount, channelId, salt)`). MUST be a non-empty string. */
  seedSalt: string;
}
```

**MVP values**:
- `tickIntervalMs: 1_800_000` (30 min, FR-003).
- `seedSalt: "v6-market"` (any non-empty string; choosing a version-tagged
  string makes a future "market 2.0 rebalance" spec's salt change visually
  greppable in PR diffs).

## 8. Validation (`validateMiningContent`) — 3 new invariants on top of v5's 8

Runs at content module load. Throws in dev, logs in prod (matches the
existing v5 pattern).

### Invariants 1–8 (UNCHANGED from spec 012's `contracts/mining-content.md` §6)

1. `tuning.starterPickaxeId` matches some `pickaxes[i].id`.
2. `tuning.starterMineId` matches some `mines[i].id`.
3. Every `SiteDef.nodeTypeId` matches some `nodeTypes[i].id`.
4. Every `PickaxeTier.yieldMin.lte(yieldMax)`.
5. Every `PickaxeTier.upgradeCost` (if present) is `> d(0)`.
6. The `prereqTierId` chain is linear (no cycles, exactly one starter tier,
   exactly one top-tier).
7. Adjacent upgrade costs are **monotonically increasing** and the ratio is
   in `[2.0, 3.0]` (SC-007).
8. **REMOVED in v6** (was: every `SiteDef.startingRemaining > 0`).
   Replaced by validator 11 below: regen-mix bounds are positive.

### Invariants 9–13 (NEW in v6 — binding)

9. **At least one OreType is authored**: `content.oreTypes.length ≥ 1`.
   (FR-001 binds the *active starter content* to ≥ 2 for multi-channel
   gameplay; the schema permits 1 as a valid future "tutorial node" shape.)
10. **OreType id uniqueness**: every `content.oreTypes[i].id` is unique.
11. **OreType price bounds well-formed**: for every `OreType`,
    `sellPriceMin.gt(0)` (free ore breaks the economy) AND
    `sellPriceMin.lte(sellPriceMax)` (inverted range invalid; degenerate
    range OK).
12. **NodeType regenMix keys are real ores**: for every `nodeType` and
    every key `oreId` in `nodeType.regenMix`, `oreId` matches some
    `content.oreTypes[i].id`.
13. **NodeType regenMix bounds well-formed**: for every regenMix channel,
    `startMin.gt(0)` (zero-start channel is indistinguishable from a
    non-mix entry; if a channel shouldn't be in the mix, omit the key) AND
    `startMin.lte(startMax)`.
14. **MarketTuning sanity**: `marketTuning.tickIntervalMs > 0` AND
    `typeof marketTuning.seedSalt === "string"` AND `seedSalt.length > 0`.

Failures are reported as a list of human-readable strings; dev builds
`throw new Error("Invalid mining content:\n - ...")` so a typo never ships.

### Implementation note (binding)

The v5 starter-vein-positive invariant (formerly #8) is **subsumed** by
invariant 13 (regenMix bounds well-formed). Both fresh init AND regen
derive the starting `remaining[oreId]` from the same `regenMix.[oreId]`
ranges; a positive lower bound guarantees both init and regen produce
strictly positive starting amounts.

## 9. Adding content (post-MVP examples — non-binding, sketches only)

Showing the seam works:

- **Add a fourth ore** (Tier 1): add a new `OreType` entry (`id: "gold"`,
  `displayName: "Gold"`, `sellPriceMin: d(20), sellPriceMax: d(50)`). Add
  a corresponding key to the relevant `NodeTypeDef.regenMix`
  (`gold: { startMin: d(2), startMax: d(8) }`). **Zero engine edits.**
  The migration's "every authored channel gets an inventory entry" rule
  zero-inits the new channel for existing saves; the next regen produces
  a positive `remaining[gold]` value. The UI's "one row per oreType"
  render automatically gains a Gold row.
- **Add a hazardous-zone modifier** (Tier 1+): write a new
  `hazardCheck: EffectStage` that may zero a swing's yield in a "cave-in"
  event; insert it between `ensureRegen` and `extract`. The new stage
  reads new content fields off `nodeType.hazards` (additive optional
  field). **Zero edit to `resolve` or to `extract`.**
- **Flip the market interval to 1-hour ticks** (Tier 1+ tuning): edit
  `marketTuning.tickIntervalMs = 3_600_000` in `mining.ts`. **Zero engine
  edits.** Tests in `market.test.ts` that pin to 30-minute math use the
  content constant rather than literal `1_800_000`, so they still pass.

These are roadmap entries — *not* shipped by this spec. The contract above
binds v6 only.

## 10. Out of scope (v6)

- Multiple mines, multiple sites per mine (UI work for Tier 1+).
- Refining recipes, smelting (Tier 1+).
- Research-gated unlocks for new ore types (Tier 1+).
- Hazards, environmental modifiers (Tier 1+; the additive-field plan
  above is the seam).
- Buy orders, auction-house listings (Tier 2+ economy depth).
- Player-tunable market parameters (interval, salt) — these stay content.
