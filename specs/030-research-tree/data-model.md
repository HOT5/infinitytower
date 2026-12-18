# Phase 1 Data Model — M-013 Research tree (research points, nodes, effects)

**Feature**: `030-research-tree` | **Date**: 2026-12-18

## §1. Content model changes (`src/content/mining.ts`)

### 1.1 New types

```ts
/** What a researched node grants (030 — FR-006). One effect per node; the
 *  engine interprets each kind generically (research R3/R5/R6). */
export type ResearchEffect =
  | { kind: "extractionBonus"; multiplier: Decimal }   // folded via the researchBonus stage
  | { kind: "unlockToolTier"; tierId: string }         // must reference content.pickaxes[*].id
  | { kind: "unlockRecipe"; recipeId: string };        // must reference content.smeltRecipes[*].id

/** A declarative research node (030 — FR-003). */
export interface ResearchNodeDef {
  /** Unique id; lowercase kebab (validated). */
  id: string;
  displayName: string;
  /** Player-facing effect description shown on the research screen. */
  description: string;
  /** Research-point cost. Decimal > 0 (validated, FR-012). */
  cost: Decimal;
  /** Prerequisite node ids — every one must be researched to buy (FR-004).
   *  Each id must resolve to a declared node; the graph must be acyclic
   *  (validated, FR-012). Empty array = root node. */
  prereqNodeIds: string[];
  effect: ResearchEffect;
}
```

### 1.2 `MiningContent` diff

| Field | Change | Notes |
|---|---|---|
| `researchNodes: ResearchNodeDef[]` | **ADDED** | ≥ 0 entries (≥ 1 authored); ordered = UI display order (026 R7 precedent) |
| `tuning.researchConversion` | **ADDED** | `{ creditsCost: Decimal; pointsGain: Decimal }`, both > 0 (validated) |

No existing `MiningContent` field changes shape; `pickaxes`, `bars`,
`smeltRecipes` gain ENTRIES (additive, FR-009).

### 1.3 Authored content (research R8 — first-pass tuning)

**tuning.researchConversion**: `{ creditsCost: d(10_000), pointsGain: d(25) }`
(400 cr per RP; one bundle per conversion click).

**researchNodes** (authored order = display order):

| # | id | displayName | prereqNodeIds | cost | effect |
|---|---|---|---|---|---|
| 1 | `efficient-mining` | Efficient Mining | — | 25 | extractionBonus ×1.25 |
| 2 | `gold-smelting` | Gold Smelting | `efficient-mining` | 50 | unlockRecipe `smelt-gold` |
| 3 | `deep-drilling` | Deep Drilling | `efficient-mining` | 60 | extractionBonus ×1.5 |
| 4 | `redstone-smelting` | Redstone Smelting | `gold-smelting` | 80 | unlockRecipe `smelt-redstone` |
| 5 | `neutronium-forging` | Neutronium Forging | `deep-drilling`, `gold-smelting` | 150 | unlockToolTier `neutronium` |

Stacked extraction product (both bonus nodes researched): ×1.875. Full-tree
cost: 365 RP ≈ 146,000 cr at rate.

**New pickaxe tier** (appended after `quantum`; `prereqTierId: "quantum"`
keeps validator invariant (6) linear — the chain grows by one link):

```ts
{
  id: "neutronium", displayName: "Neutronium Pickaxe", tier: 8,
  maxHardnessTier: 8, maxDensityTier: 8,          // covers every authored ore
  yieldMin: d(96), yieldMax: d(120),              // 120 ≤ max backpack 3,100 (FR-011 invariant)
  hitsPerSwing: 8,
  recipe: [{ oreId: "gold", qty: d(100) }, { oreId: "redstone", qty: d(100) }],
  repairCost: [{ oreId: "gold", qty: d(40) }, { oreId: "redstone", qty: d(40) }],
  durabilityMax: d(2000), wearPerSwing: d(1),
  prereqTierId: "quantum",
}
```

**New bars + recipes** (SC-003 margin vs band MAX, validator-enforced):

| id | input | qty | output bar | bar sellPrice | margin check | durationMs |
|---|---|---|---|---|---|---|
| `gold-bars` | — | — | — | d(1,700) | — | — |
| `smelt-gold` | gold 10 | → 1 | `gold-bars` | — | 1,700 > 10 × 160 ✓ | 150,000 |
| `redstone-bars` | — | — | — | d(850) | — | — |
| `smelt-redstone` | redstone 10 | → 1 | `redstone-bars` | — | 850 > 10 × 80 ✓ | 150,000 |

Durations match the ruby recipe (both inputs are late-vein materials).

### 1.4 Validator §5 invariants (added to `validateMiningContent`)

1. Every `researchNodes[i].id` is lowercase kebab and unique.
2. Every `cost` is Decimal > 0 (FR-012).
3. Every `prereqNodeIds` entry resolves to a declared node id (FR-012);
   no self-prerequisite.
4. The prerequisite graph is ACYCLIC (DFS over `prereqNodeIds`; a cycle
   fails loudly at load — FR-012 edge case).
5. `unlockToolTier.tierId` resolves to a `pickaxes` id;
   `unlockRecipe.recipeId` resolves to a `smeltRecipes` id.
6. `extractionBonus.multiplier` is Decimal > 0.
7. `tuning.researchConversion.creditsCost` and `.pointsGain` are Decimal > 0.
8. (Existing invariants re-checked, not changed): the appended neutronium
   tier keeps invariant (6) linear-chain green; top-tier yieldMax 120 ≤ max
   backpack capacity keeps the FR-011 invariant green; the two new recipes
   keep the SC-003 margin green.

## §2. State model (`src/engine/model.ts`)

### 2.1 New slice

```ts
/** Research progression (030 — FR-001/FR-008). OPTIONAL on MineState so
 *  legacy fixtures and hand-edited saves degrade gracefully (029 furnace/
 *  bars precedent); every runtime path seeds it. */
export interface ResearchState {
  /** Persistent research-point balance (FR-001, Constitution III). */
  points: Decimal;
  /** Ids of researched nodes — at most once each (FR-005). Strings, bounded
   *  by the authored node count; not Decimal (identity set, not a quantity). */
  researchedNodeIds: string[];
}
```

`MineState` diff: `research?: ResearchState` (no other field changes).
`MiningState`/`MarketState`/site shapes untouched.

### 2.2 Seed + transitions

- `createInitialMiningState` seeds `research: { points: ZERO,
  researchedNodeIds: [] }` (new games).
- Node lifecycle (derived, never stored as status): **unavailable** (a prereq
  unresearched) → **available** (all prereqs researched; buyable iff also
  affordable) → **researched** (id in `researchedNodeIds`; no buy action).
  `researchNodeViews` computes it per render (research R12).
- Transitions are reducer-only: `buyResearchNode` appends the id + deducts
  `cost`; `convertCreditsToResearch` moves credits → points. No passive
  accrual path exists (US1 sc.3).
- Balance invariant: `points ≥ 0` always (rejections are same-reference;
  no path deducts from points except an affordable buy).

### 2.3 Save shape (v18)

```jsonc
{
  "version": 18,
  "state": {
    "mine": {
      // …all existing fields unchanged…
      "research": { "points": "<decimal>", "researchedNodeIds": ["efficient-mining"] }
    }
  }
}
```

Serialize writes `research` explicitly (Decimal → the existing decimal
string form; never spread raw state — 024 ownedMiners lesson). Deserialize
graceful parse per contracts/save-migration-v18.md §3.

## §3. Engine surface (`src/engine/research.ts` — new, small)

| Export | Signature | Contract |
|---|---|---|
| `convertCreditsToResearch` | `(state, content) => MiningState` | research-engine.md §1 |
| `buyResearchNode` | `(state, content, nodeId) => MiningState` | research-engine.md §2 |
| `researchYieldFactor` | `(research: ResearchState \| undefined, content) => Decimal` | §3.1 — product of researched extractionBonus multipliers; `d(1)` when none/absent |
| `researchUnlockState` | `(content, researchedIds, kind: "tool" \| "recipe", id) => "ungated" \| "locked" \| "unlocked"` | §3.2 |
| `researchNodeViews` | `(state, content) => NodeView[]` | §3.3 — `{ node, status, missingPrereqIds }` in authored order |

Existing reducers gain gate checks only: `craftPickaxe` (economy.ts) rejects
`researchUnlockState(...) === "locked"`; `queueBatch` (furnace.ts) likewise.
No other existing engine function changes.

## §4. Store actions (`src/state/store.ts`)

| Action | Payload | Reducer |
|---|---|---|
| `convertCreditsToResearch` | — | `convertCreditsToResearch` |
| `buyResearchNode` | `{ nodeId: string }` | `buyResearchNode` |

`reduceSwing` enriches the `MiningAction` with
`researchYieldFactor: researchYieldFactor(state.mine.research, content)`
(one line; the resolver widens read it). Naming follows the existing
verb-first camelCase convention; no tick/settle wiring is needed (research
has no time-based element).

## §5. Tuning table (first-pass values — invariants pinned by validator + CI, not the numbers)

| Knob | Value | Grounding |
|---|---|---|
| Conversion bundle | 10,000 cr → 25 RP | ≈ one Industrial Rig (6,000 cr); full tree ≈ Quantum Array (100,000 cr) scale |
| Node costs | 25 / 50 / 60 / 80 / 150 RP | root affordable after ~1 conversion; convergence node ≈ 6 conversions |
| Extraction multipliers | ×1.25, ×1.5 (×1.875 stacked) | comparable to miner-upgrade yield bonuses (0.20–0.30 per level, 021) |
| Neutronium stats | yield 96–120, 8 hits/swing, dur 2,000 | one step above quantum (64–80, 7, 1,500) — same +~40% cadence as the chain |
| Gold bar / recipe | 1,700 / gold 10 → 1, 150 s | SC-003 margin 6% over band max (ruby precedent 8%) |
| Redstone bar / recipe | 850 / redstone 10 → 1, 150 s | SC-003 margin 6% over band max |