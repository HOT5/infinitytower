# Contract: Mine Refresh Economy

## Purpose

Define refresh pricing, blocking, and restock behavior by mine tier.

## Inputs

- Active mine id and current depletion status
- Authored refresh policy for that mine
- Current mine total stock value
- Player credits

## Behavioral Contract

1. Refresh is valid only when the mine is depleted.
2. Mine 1 refresh:
   - cost = 0
   - unlimited usage
   - always succeeds when depleted
3. Mine 2+ refresh:
   - cost = `refreshPercent * totalMineValue`
   - `refreshPercent` must be within [25%, 30%]
   - blocked when `credits < cost`
4. On successful refresh:
   - deduct cost (if any)
   - restock the same mine level/type
   - reset mine depletion state
5. On blocked refresh:
   - no currency change
   - no mine stock change

## Invariants

- Refresh cost is deterministic from current authored mine stock/value.
- “Refresh” never rerolls into a different mine identity.
- Insufficient-funds attempts are side-effect free.
