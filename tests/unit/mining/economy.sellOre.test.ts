/**
 * sellOre — per-ore sell reducer (contracts/sell-ore.md).
 *
 * Pins the single-channel sell behaviour for spec 018:
 *  - Sells exactly the target channel at the current per-channel price.
 *  - Leaves all OTHER channels untouched (key contract vs. sellAll).
 *  - No-op (same reference) on zero balance, unknown oreId, zero price.
 *  - Per-ore sequence ≡ sellAll when prices are held constant (SC-004).
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll, sellOre } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";
import type { Decimal } from "../../../src/lib/decimal";

const NOW = 1_700_000_000_000;
const oreIds = miningContent.oreTypes.map((o) => o.id);

function stateWith(
  inventoryByChannel: Record<string, Decimal>,
  pricesByChannel: Record<string, Decimal>,
): MiningState {
  const base = createInitialMiningState(miningContent, NOW);
  const inventory: Record<string, Decimal> = {};
  const prices: Record<string, Decimal> = {};
  for (const id of oreIds) {
    inventory[id] = inventoryByChannel[id] ?? ZERO;
    prices[id] = pricesByChannel[id] ?? base.market.prices[id];
  }
  return {
    ...base,
    mine: { ...base.mine, inventory, credits: ZERO },
    market: { ...base.market, prices },
  };
}

describe("sellOre — single-channel sell", () => {
  it("sells the target ore at current price; other channels untouched", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10), [oreIds[1]]: d(5), [oreIds[2]]: d(2) },
      { [oreIds[0]]: d(3), [oreIds[1]]: d(7), [oreIds[2]]: d(11) },
    );
    const next = sellOre(state, miningContent, oreIds[1]);
    expect(next.mine.credits.toString()).toBe("35"); // 5 × 7
    expect(next.mine.inventory[oreIds[1]].eq(0)).toBe(true);
    expect(next.mine.inventory[oreIds[0]].eq(10)).toBe(true);
    expect(next.mine.inventory[oreIds[2]].eq(2)).toBe(true);
  });

  it("returns same reference when balance is zero (no-op)", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellOre(state, miningContent, oreIds[1]);
    expect(next).toBe(state);
  });

  it("returns same reference for unknown oreId", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellOre(state, miningContent, "nonexistent-ore");
    expect(next).toBe(state);
  });

  it("market slice is preserved (settlement is the store's job)", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellOre(state, miningContent, oreIds[0]);
    expect(next.market).toBe(state.market);
  });

  it("per-ore sequence ≡ sellAll at constant prices (SC-004)", () => {
    const inv = { [oreIds[0]]: d(10), [oreIds[1]]: d(5), [oreIds[2]]: d(2) };
    const prices = { [oreIds[0]]: d(3), [oreIds[1]]: d(7), [oreIds[2]]: d(11) };
    const state = stateWith(inv, prices);
    const viaSellAll = sellAll(state, miningContent).mine.credits;
    let viaSequence = state;
    for (const id of oreIds) viaSequence = sellOre(viaSequence, miningContent, id);
    expect(viaSequence.mine.credits.toString()).toBe(viaSellAll.toString());
  });
});
