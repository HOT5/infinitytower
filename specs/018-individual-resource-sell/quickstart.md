# Quickstart Validation Guide: Individual Resource Selling

## Prerequisites

```bash
npm install
npm run dev   # Vite dev server on http://localhost:5173
```

## Automated Tests

```bash
npm run test  # run all unit tests (Vitest)
```

Expected: all existing tests green + new `sellOre` tests in `economy.test.ts` covering:
1. Sells the correct single ore channel at current price
2. Leaves all other channels unchanged
3. No-ops on zero balance
4. No-ops on unknown oreId
5. `sellAll` after per-ore sells equals selling each individually at the same prices

## Manual Validation Scenarios

### Scenario 1: Sell a single ore (happy path)
1. Open Market screen
2. Mine some ore (multiple types if possible)
3. Observe the market grid — each ore card with stock shows a **Sell** button
4. Click Sell on one ore card
5. **Expect**: that ore's "in stash" count drops to zero; credits increase; other ore cards unchanged

### Scenario 2: Zero-stock button state
1. On the Market screen with an empty stash
2. **Expect**: per-ore sell buttons are disabled or absent on all cards

### Scenario 3: Sell All coexistence
1. Mine some ore (multiple types)
2. Click Sell on one ore type
3. Then click Sell All
4. **Expect**: all remaining ores sold; total credits equal sum of all individual payouts (at prices that held constant)

### Scenario 4: Price shown on button
1. Look at any mkt-card with stock
2. **Expect**: per-ore sell button shows the payout for that ore, e.g. "Sell · +42 cr"

## References

- [data-model.md](./data-model.md) — state invariants and function signatures
- [contracts/sell-ore.md](./contracts/sell-ore.md) — action pre/postconditions and UI button contract
