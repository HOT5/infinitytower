/**
 * Economy reducer tests (contracts/economy.md §4 binding) — v6 multi-channel.
 *
 * v6 changes:
 *  - `tuning.sellPrice` removed; per-ore prices live in `state.market.prices`.
 *  - `inventory` is keyed over every authored `OreType.id` (every channel
 *    present, zero balances explicit).
 *  - `sellAll` clears EVERY channel + credits += Σ inventory[c] × prices[c].
 *
 * 028 note: the buyUpgrade suite + cost-curve invariant (SC-007) were
 * removed with the tier — credit purchase of tool tiers is gone (crafting
 * replaces it); recipe/repair coverage lives in economy.tool-craft.test.ts
 * and the FR-012 content invariants in tests/unit/content/mining-content.test.ts.
 *
 * Covers:
 *  - sell math at integer / 0 / 1e9 / 1e30 magnitudes for no drift (SC-006)
 *    on a single seeded channel → equivalent to v5 sellPrice path
 *  - sellAll empty inventory → state unchanged (ref-equal)
 *  - sellAll clears EVERY channel (post-sell invariant)
 *  - purity: same input → same output, no RNG drift
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const oreIds = miningContent.oreTypes.map((o) => o.id);
const firstId = oreIds[0];

/** Helper: set a single channel's inventory while keeping every other channel at d(0). */
function withInventoryOn(
  state: MiningState,
  channelId: string,
  amount: Decimal,
): MiningState {
  const inventory: Record<string, Decimal> = {};
  for (const id of oreIds) inventory[id] = ZERO;
  inventory[channelId] = amount;
  return {
    ...state,
    mine: { ...state.mine, inventory },
  };
}

function withCredits(state: MiningState, credits: Decimal): MiningState {
  return { ...state, mine: { ...state.mine, credits } };
}

/** Force a deterministic price grid (overrides whatever the synthetic-tick seed produced). */
function withFixedPrice(state: MiningState, channelId: string, price: Decimal): MiningState {
  const prices: Record<string, Decimal> = { ...state.market.prices };
  prices[channelId] = price;
  return { ...state, market: { ...state.market, prices } };
}

describe("sellAll — v6 multi-channel", () => {
  it.each([
    ["1", d(1)],
    ["10", d(10)],
    ["1000000000", d("1e9")],
    ["1e30", d("1e30")],
  ])("converts a seeded channel=%s at price=1 with no drift (SC-006)", (_label, ore) => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, firstId, d(1));
    const seeded = withInventoryOn(withPrice, firstId, ore);
    const fuelId = miningContent.oreTypes.find((o) => o.fuelBound)!.id;
    const state = withCredits(
      { ...seeded, mine: { ...seeded.mine, inventory: { ...seeded.mine.inventory, [fuelId]: d(4) } } },
      d(7),
    );
    const next = sellAll(state, miningContent);
    for (const o of miningContent.oreTypes) {
      expect(next.mine.inventory[o.id].eq(o.fuelBound ? d(4) : ZERO)).toBe(true);
    }
    const expectedCredits = d(7).add(ore); // ore × 1 = ore
    expect(next.mine.credits.toString()).toBe(expectedCredits.toString());
  });

  it("returns state unchanged on a fresh save: the coal grant is fuel-bound and never valued, even at a price (reject path)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const fuel = miningContent.oreTypes.find((o) => o.fuelBound)!;
    expect(state.mine.inventory[fuel.id].eq(miningContent.tuning.starterCoalGrant.qty)).toBe(true);
    for (const o of miningContent.oreTypes) {
      if (!o.fuelBound) expect(state.mine.inventory[o.id].eq(0)).toBe(true);
    }
    const priced = withFixedPrice(state, fuel.id, d(5));
    const next = sellAll(priced, miningContent);
    expect(next).toBe(priced);
  });

  it("treats all-negative inventory as no-op (defensive)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, firstId, d(1));
    const state = withInventoryOn(withPrice, firstId, d(-1));
    const next = sellAll(state, miningContent);
    expect(next).toBe(state);
  });

  it("sums across MULTIPLE channels at their respective prices", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    // Lock in known prices over the SELLABLE channels (fuel-bound coal is never sold).
    const sellableIds = miningContent.oreTypes.filter((o) => !o.fuelBound).map((o) => o.id);
    let state = base;
    state = withFixedPrice(state, sellableIds[0], d(1));
    state = withFixedPrice(state, sellableIds[1], d(2));
    state = withFixedPrice(state, sellableIds[2], d(5));
    // Inventory: 10 + 5×2 + 2×5 = 10 + 10 + 10 = 30 credits.
    const inventory: Record<string, Decimal> = {};
    inventory[sellableIds[0]] = d(10);
    inventory[sellableIds[1]] = d(5);
    inventory[sellableIds[2]] = d(2);
    state = { ...state, mine: { ...state.mine, inventory, credits: ZERO } };
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("30");
    for (const id of oreIds) expect(next.mine.inventory[id].eq(0)).toBe(true);
  });

  it("is pure — same input produces same output", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, firstId, d(1));
    const state = withInventoryOn(withPrice, firstId, d(42));
    const a = sellAll(state, miningContent);
    const b = sellAll(state, miningContent);
    expect(a.mine.credits.toString()).toBe(b.mine.credits.toString());
    expect(a.mine.inventory[firstId].toString()).toBe(b.mine.inventory[firstId].toString());
  });

  it("preserves the RNG counter (no draws in sellAll)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, firstId, d(1));
    const state = withInventoryOn(withPrice, firstId, d(10));
    const next = sellAll(state, miningContent);
    expect(next.rng.seed).toBe(state.rng.seed);
    expect(next.rng.counter).toBe(state.rng.counter);
  });
});
