# Data Model: Individual Resource Selling

## 1. State Shape

No changes to `MiningState`. This feature only mutates existing fields:

| Field | Type | Mutation |
|-------|------|----------|
| `mine.inventory[oreId]` | `Decimal` | Set to `d(0)` after per-ore sell |
| `mine.credits` | `Decimal` | Incremented by `inventory[oreId] × market.prices[oreId]` |

All other state is read-only from the perspective of `sellOre`.

## 2. New Action

Added to the `Action` union in `src/state/store.ts`:

```ts
{ type: "sellOre"; oreId: string }
```

`oreId` must be a valid key in `content.oreTypes` (validated at dispatch: unknown ore id → no-op, state returned unchanged).

## 3. New Engine Function

```ts
// src/engine/economy.ts
sellOre(state: MiningState, content: MiningContent, oreId: string): MiningState
```

**Behaviour**:
- Looks up `balance = state.mine.inventory[oreId] ?? ZERO`
- Looks up `price = state.market.prices[oreId] ?? ZERO`
- `gain = balance.mul(price)`
- If `gain.lte(0)` → return `state` unchanged (same reference, no re-render)
- Otherwise return new state with `inventory[oreId] = ZERO` and `credits += gain`
- All other inventory channels are **untouched**

**Reject paths** (return state unchanged):
- `oreId` not in `content.oreTypes` → no-op
- `balance` is zero → no-op
- `price` is zero → no-op (unreachable under valid content; defense-in-depth)

## 4. Store Dispatch Ordering

The store `case "sellOre"` follows the same settle-then-sell ordering as `sellAll`:

1. `settleMarket(state, content, Date.now())` → ensures current prices
2. `sellOre(settled, content, action.oreId)` → converts one channel to credits

## 5. UI Contract

`MarketPanel` gains one new prop:

```ts
onSellOre: (oreId: string) => void
```

Called by a per-card button when `hasStock` is true. Disabled (or absent) when `hasStock` is false.

## 6. Invariants

- After `sellOre(oreId)`: `state.mine.inventory[oreId] === ZERO`
- All other `inventory[k]` for `k !== oreId` are identical to pre-sell state
- `credits` increases by exactly `balance × price` (Decimal precision)
- `sellAll` after individual sells produces the same credits total as selling each ore individually (given prices unchanged)
