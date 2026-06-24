# Contract: Economy (Sell + Upgrade) — v6 multi-channel

**Module**: `src/engine/economy.ts`
**Consumed by**: `src/state/store.ts` (the `sellAll` and `buyUpgrade` action reducers)
**Constitution**: Principles III, IV, X

This contract supersedes spec 012's `contracts/economy.md` for v6. **`sellAll`
becomes multi-channel** (iterates every authored `oreType`, uses the
**current** dynamic price from `state.market.prices` rather than a single
static `tuning.sellPrice`). **`buyUpgrade` is UNCHANGED**. Both reducers
remain pure, RNG-free, clock-free, and reject invalid inputs by returning
state unchanged (no throws).

## 1. `sellAll` (v6 — multi-channel)

```ts
export function sellAll(state: MiningState, content: MiningContent): MiningState;
```

### Semantics (FR-002 / FR-010 / FR-011)

1. Compute `totalGain = Σ over oreTypes` of `inventory[oreId] × market.prices[oreId]`
   as Decimal sums (no native-number intermediates).
2. If `totalGain.lte(0)` (every channel is zero — empty inventory): **return
   `state` unchanged** (same reference). No-op.
3. Otherwise, return a new state with:
   - `mine.inventory[oreId] = ZERO` for **every** authored `oreType` (clears
     every channel, including any that was already zero).
   - `mine.credits = state.mine.credits.add(totalGain)`.
4. All other fields preserved (structural sharing; only `mine.inventory`
   and `mine.credits` are replaced).

### Reference implementation

```ts
export function sellAll(state: MiningState, content: MiningContent): MiningState {
  let totalGain = ZERO;
  for (const ore of content.oreTypes) {
    const balance = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    totalGain = totalGain.add(balance.mul(price));
  }
  if (totalGain.lte(0)) return state;                  // FR-002 reject path (same reference)

  const clearedInventory: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) clearedInventory[ore.id] = ZERO;

  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: clearedInventory,
      credits: state.mine.credits.add(totalGain),
    },
  };
}
```

### Reject path (US2 reject scenarios / Edge cases)

- **Empty inventory (every channel zero)**: returns `state` unchanged
  (same reference). The store's dispatch uses `next === state` to suppress
  the no-op re-render.
- **Mixed inventory with zero prices**: if every authored ore's
  `market.prices[oreId] === d(0)` (a pathological content + market state),
  `totalGain = 0` → reject path. (This case is unreachable in normal
  content because all authored `OreType.sellPriceMin > 0` per the
  validators in `contracts/mining-content.md` §6; the guard is
  defense-in-depth.)

### Settle-then-sell ordering (binding — see `contracts/market.md` §4.2)

`economy.sellAll` itself does **NOT** call `settleMarket`. The ordering is
the store-dispatch's responsibility:

```ts
// src/state/store.ts (sellAll action reducer)
case "sellAll": {
  const settled = settleMarket(state, content, Date.now());
  return economy.sellAll(settled, content);
}
```

This separation keeps `economy.sellAll` pure (no clock read; no market
dependency beyond the already-present `state.market.prices`) and makes the
settle-then-sell contract testable at the store layer (not at the economy
layer). The economy contract here ONLY guarantees: given
`state.market.prices` AS THEY ARE, `sellAll` honors them.

### Purity guarantees

- No `Math.random()`, no `Date.now()`, no I/O.
- All sums and products via `Decimal.add` / `Decimal.mul`; no floating-point
  intermediates.
- Same `(state, content)` → identical output, every time.

## 2. `buyUpgrade` (v6 — UNCHANGED from v5)

```ts
export function buyUpgrade(state: MiningState, content: MiningContent): MiningState;
```

### Semantics (FR-012 from spec 012 — preserved in v6)

- Resolves the next tier:
  `nextTier = content.pickaxes.find(t => t.prereqTierId === state.mine.equippedPickaxeId)`.
- If `nextTier` exists AND `state.mine.credits.gte(nextTier.upgradeCost)`:
  return a new state with:
  - `mine.credits = state.mine.credits.sub(nextTier.upgradeCost)`
  - `mine.equippedPickaxeId = nextTier.id`
- Otherwise: return `state` unchanged.

### Reject paths

- **No next tier** (current is top-tier): return state.
- **Insufficient credits**: return state.

### Purity guarantees

- No RNG, no clock, no I/O.
- Cost lookup is data-driven (`nextTier.upgradeCost` is authored content);
  the engine performs zero cost arithmetic (SC-007 from spec 012).

## 3. Implementation notes (binding)

- **Tier ordering is by `prereqTierId` chain, not array index**. UNCHANGED
  from v5 — reordering or inserting a tier MUST work data-only.
- **Exact-cost purchase succeeds**: `credits.gte(upgradeCost)` (not `.gt`).
- **No partial purchases**: the deduction and the tier swap happen in a
  single state transition (one returned object).
- **`sellAll` clears EVERY channel**, not just channels with positive
  balance. This guarantees the post-sell invariant: `for every authored ore,
  inventory[oreId] === d(0)`. Tests can assert this directly.
- **`sellAll` reads `state.market.prices` field-by-field**. If a price key
  is missing (a content/state desync bug), `?? ZERO` defaults; this means
  the missing channel contributes 0 to `totalGain` and the channel still
  gets cleared (the clear loop iterates `content.oreTypes`, not
  `state.market.prices`). The fallback is defense-in-depth; the validators
  + migration MUST ensure every authored oreType is keyed in
  `state.market.prices`.
- **Multi-channel currency is out of scope**: `credits` stays a single
  Decimal in v6 (per data-model.md §1). Tier 2+ prestige owns that
  refactor.

## 4. Required tests (`tests/unit/mining/economy.test.ts` — EDITED from v5)

### 4.1 Sell math (v6 multi-channel)

- **Multi-channel sum** (FR-010): `inventory = {copper: d(10), tin: d(5),
  "iron-ore": d(2)}`, `prices = {copper: d(1), tin: d(2), "iron-ore":
  d(5)}` → `totalGain = 10×1 + 5×2 + 2×5 = 30`; assert
  `next.mine.credits === state.mine.credits + d(30)` and every
  `next.mine.inventory[oreId] === d(0)`.
- **Sparse inventory** (some channels zero): `inventory = {copper: d(0),
  tin: d(0), "iron-ore": d(7)}`, `prices = {copper: d(1), tin: d(2),
  "iron-ore": d(5)}` → `totalGain = 35`; assert credits += 35 and ALL
  three channels are now zero (including the already-zero copper/tin).
- **Empty inventory reject** (FR-002): every channel is `d(0)` → return
  `state` (assert `next === state`).
- **Tested at `N ∈ {d(0), d(1), d(10), d(1e9), d("1e30")}` for no drift**
  on each channel (Principle III).

### 4.2 Dynamic-price honor (FR-011 / R4)

- **Same inventory, different prices, different gain**: hold inventory
  constant; vary `state.market.prices` to two different values; assert
  the two `sellAll` calls produce different `credits` totals.
- **P1 vs P3 difference is content-only**: under P1 content (collapsed
  ranges, `sellPriceMin === sellPriceMax`), `state.market.prices` is
  constant across ticks → `sellAll` gain is constant. Under P3 widened
  ranges, `state.market.prices` varies tick-to-tick → `sellAll` gain
  varies. **No engine edit** is needed to flip between P1 and P3 (R4 — same
  data path).

### 4.3 Upgrade math (UNCHANGED from v5 — kept for regression safety)

- **Affordable case**: `credits = nextCost` → tier swaps, credits → 0.
- **Affordable case**: `credits = nextCost × 2` → tier swaps, credits
  halve.
- **Insufficient case**: `credits = nextCost - d(1)` → state unchanged.
- **Top-tier case**: `equippedPickaxeId = "steel"` → state unchanged
  (no next tier).
- **Cost-curve invariant**: for every consecutive tier pair `(t, t+1)`
  in `content.pickaxes` ordered by chain, assert
  `nextCost / prevCost ∈ [2.0, 3.0]` and monotonically increasing.

### 4.4 Purity gates

- **No `Math.random()` / `Date.now()` in `economy.ts`**: grep gate
  (same pattern as v5).
- **`sellAll(s, c) !== s` when totalGain > 0** (new object).
- **`sellAll(s, c) === s` when totalGain ≤ 0** (same reference — no-op
  reject path; caller relies on reference equality to skip re-render).
- **`buyUpgrade(s, c) !== s` on success** (new object).
- **`buyUpgrade(s, c) === s` on reject** (same reference — same as v5).
- **`state.market` is untouched by `sellAll`**: assert
  `next.market === state.market` (reference equality; structural sharing).
  The settle step is the store's responsibility, not the economy's.

## 5. Out of scope for this contract

- The settle-before-sell ordering itself — that is a store-dispatch
  contract; see `contracts/market.md` §4.2. The store-level integration
  test asserts settle is called before sell on every dispatch.
- Multiple currencies (Tier 2+ prestige).
- Tier downgrades, refunds, undo (FR-012 from 012: upgrades irreversible).
- Bulk-buy multiple tiers in one click (Tier 1+ automation UX).
- Sell-individual-channel (a "sell only copper" button) — intentionally
  out of scope for v6 to keep the click count at one ("Sell All"). A
  future spec may add it as a per-row button without touching this
  contract (it would be a new `sellChannel` reducer, additive).
- Listing fees, taxes, market spreads (Tier 2+ economy depth).
