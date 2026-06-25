# Contract: sellOre Action

## Action Schema

```ts
{ type: "sellOre"; oreId: string }
```

## Preconditions

| # | Condition | Violation behaviour |
|---|-----------|-------------------|
| P1 | `oreId` is a key in `content.oreTypes` | no-op, return state unchanged |
| P2 | `state.mine.inventory[oreId].gt(0)` | no-op, return state unchanged |
| P3 | `state.market.prices[oreId].gt(0)` | no-op (unreachable under valid content) |

## Postconditions

| # | Condition |
|---|-----------|
| Q1 | `nextState.mine.inventory[oreId].eq(ZERO)` |
| Q2 | `nextState.mine.credits.eq(prevCredits.add(prevBalance.mul(prevPrice)))` |
| Q3 | `nextState.mine.inventory[k]` unchanged for all `k !== oreId` |
| Q4 | `nextState.market` unchanged (settle happens before this reducer) |

## Ordering constraint

The store dispatches `settleMarket` **before** calling `sellOre`. The `sellOre` function itself is clock-free — it receives already-settled state.

## UI button contract

- Button renders inside `mkt-card` when `inventory[oreId].gt(0)`
- Button is `disabled` (or absent) when `inventory[oreId].lte(0)`
- Button label: `"Sell · +{gain} cr"` where `gain = inventory[oreId] × market.prices[oreId]`
- Clicking calls `onSellOre(ore.id)`
