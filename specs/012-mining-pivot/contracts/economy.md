# Contract: Economy (Sell + Upgrade)

**Module**: `src/engine/economy.ts`
**Consumed by**: `src/state/store.ts` (the `sellAll` and `buyUpgrade` action reducers)
**Constitution**: Principles III, IV, X

This contract defines the two pure reducers that turn ore → credits → tool
tiers. Both are deterministic, RNG-free, and reject invalid inputs by returning
state unchanged (no throws).

## 1. `sellAll`

```ts
export function sellAll(state: MiningState, content: MiningContent): MiningState;
```

**Semantics** (FR-011 / SC-006):
- Computes `gain = state.mine.inventory.ore × content.tuning.sellPrice` as
  `Decimal.mul`.
- Returns a new state with:
  - `mine.inventory.ore = ZERO`
  - `mine.credits = state.mine.credits.add(gain)`
- All other fields preserved (structural sharing; only `mine.inventory` and
  `mine.credits` are replaced).

**Reject path** (US2 Acceptance Scenario 2 / Edge case):
- If `state.mine.inventory.ore.lte(0)`: return `state` unchanged. No-op.

**Purity guarantees**:
- No RNG, no clock, no I/O.
- `gain` is computed once via `Decimal.mul`; no floating-point intermediates.
- Same `(state, content)` → identical output, every time.

## 2. `buyUpgrade`

```ts
export function buyUpgrade(state: MiningState, content: MiningContent): MiningState;
```

**Semantics** (FR-012):
- Resolves the next tier: `nextTier = content.pickaxes.find(t => t.prereqTierId === state.mine.equippedPickaxeId)`.
- If `nextTier` exists AND `state.mine.credits.gte(nextTier.upgradeCost)`:
  returns a new state with:
  - `mine.credits = state.mine.credits.sub(nextTier.upgradeCost)`
  - `mine.equippedPickaxeId = nextTier.id`
- Otherwise: returns `state` unchanged.

**Reject paths**:
- **No next tier** (current is top-tier, FR-013 / US2.5): return state.
- **Insufficient credits** (FR-012 / US2.4): return state.

**Purity guarantees**:
- No RNG, no clock, no I/O.
- Cost lookup is data-driven (`nextTier.upgradeCost` is authored content);
  the engine performs zero cost arithmetic (SC-007).

## 3. Implementation notes (binding)

- **Tier ordering is by `prereqTierId` chain, not array index**. The starter
  tier (`rusty`) has no `prereqTierId`. `iron.prereqTierId = "rusty"`,
  `steel.prereqTierId = "iron"`. Reordering or inserting a tier MUST work
  data-only.
- **Exact-cost purchase succeeds** (Edge case): `credits.gte(upgradeCost)` (not
  `.gt`); a player with exactly the cost can buy and lands at zero credits.
- **No partial purchases**: the deduction and the tier swap happen in a single
  state transition (one returned object). UI cannot observe a half-applied
  state.
- **Idempotence of reject**: deep-equality of `state` and `buyUpgrade(state,
  content)` holds in both reject paths (used by economy tests).

## 4. Required tests (`tests/unit/mining/economy.test.ts`)

- **Sell math (SC-006)**:
  - `sellAll({ inventory.ore: d(N), credits: d(C), ... }, content)` →
    `{ inventory.ore: d(0), credits: d(C + N × sellPrice) }`.
  - Tested at `N ∈ {0, 1, 10, 1e9, "1e30"}` for no drift.
  - Empty inventory case: `N = 0` → state unchanged (deep equal).

- **Upgrade math (SC-007)**:
  - Affordable case: `credits = nextCost`, tier swaps, credits → 0.
  - Affordable case: `credits = nextCost × 2`, tier swaps, credits halve.
  - Insufficient case: `credits = nextCost - d(1)` → state unchanged.
  - Top-tier case: `equippedPickaxeId = "steel"` → state unchanged (no next).
  - Cost-curve invariant: for every consecutive tier pair `(t, t+1)` in
    `content.pickaxes` ordered by chain, assert
    `nextCost / prevCost ∈ [2.0, 3.0]` and monotonically increasing.

- **Purity**:
  - `sellAll(s, c) !== s` when `s.mine.inventory.ore.gt(0)` (new object).
  - `sellAll(s, c) === s` when `s.mine.inventory.ore.lte(0)` (same ref OR
    deep-equal — caller MUST treat both as no-op).
  - No `Math.random()` / `Date.now()` calls (grep gate).

## 5. Out of scope

- Multiple currencies (Tier 3+ prestige).
- Tier downgrades, refunds, undo (FR-012: upgrades are irreversible in MVP).
- Bulk-buy multiple tiers in one click (Tier 1+ research/automation UX).
- Sell-individual-channel (Tier 1 once `gas`, `crystal` channels exist).
