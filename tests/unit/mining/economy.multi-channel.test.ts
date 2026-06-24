/**
 * sellAll — multi-channel coverage (contracts/economy.md §4.1–§4.2).
 *
 * Companion to `economy.test.ts`. That file pins the v5→v6 single-channel
 * regression + the buyUpgrade/cost-curve invariants. THIS file owns the
 * multi-channel binding promises T021 calls out and that economy.test.ts
 * does NOT exhaustively cover:
 *  - per-channel magnitude no-drift at `N ∈ {d(0), d(1), d(10), d(1e9),
 *    d("1e30")}` on EVERY authored channel (not just copper)
 *  - sparse-inventory sell: positive on some channels, zero on others →
 *    every channel cleared post-sell (the post-sell invariant binds the
 *    full set of authored channels, not just the ones that contributed)
 *  - dynamic-price honor (FR-011 / R4): same inventory + different
 *    `state.market.prices` → different `credits` total. Demonstrates the
 *    sellAll data path already honors dynamic prices under P1 (which
 *    ships collapsed-range prices) so flipping to P3 (T036) needs zero
 *    engine edit.
 *  - `state.market` reference-preserved by sellAll (settlement is the
 *    store's job — the economy reducer must not touch the market slice).
 *
 * The fixed-price helper deliberately overrides whatever
 * createInitialMiningState's synthetic-tick seed produced so the
 * test arithmetic is hand-checkable.
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;
const oreIds = miningContent.oreTypes.map((o) => o.id);

/** Build a state with a known inventory across every channel + known prices. */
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

describe("sellAll — multi-channel sum across every authored channel", () => {
  it("sums inventory × per-channel price (10×1 + 5×2 + 2×5 = 30)", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10), [oreIds[1]]: d(5), [oreIds[2]]: d(2) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("30");
    for (const id of oreIds) expect(next.mine.inventory[id].eq(0)).toBe(true);
  });

  it("sparse inventory still clears EVERY authored channel (post-sell invariant)", () => {
    // Only iron-ore has positive balance; copper + tin start at zero. After
    // sellAll EVERY channel (including the already-zero ones) MUST be d(0).
    const state = stateWith(
      { [oreIds[2]]: d(7) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("35"); // 7 × 5
    for (const id of oreIds) {
      expect(next.mine.inventory[id].eq(0)).toBe(true);
    }
  });
});

describe("sellAll — per-channel magnitude no-drift (Principle III)", () => {
  // For each authored channel, sweep N ∈ {0, 1, 10, 1e9, 1e30} at price=1 and
  // assert credits === N exactly. Tests that the multi-channel sum does not
  // drift any single channel through the Decimal arithmetic.
  const magnitudes: Array<[string, Decimal]> = [
    ["1", d(1)],
    ["10", d(10)],
    ["1000000000", d("1e9")],
    ["1e30", d("1e30")],
  ];

  for (const channelId of oreIds) {
    for (const [label, amount] of magnitudes) {
      it(`channel=${channelId} amount=${label} at price=1 → credits=${label} (no drift)`, () => {
        const flatPrices: Record<string, Decimal> = {};
        for (const id of oreIds) flatPrices[id] = d(1);
        const state = stateWith({ [channelId]: amount }, flatPrices);
        const next = sellAll(state, miningContent);
        expect(next.mine.credits.toString()).toBe(amount.toString());
      });
    }
  }

  it("zero across every channel returns the same reference (no-op reject)", () => {
    const state = stateWith({}, {}); // all inventory 0
    const next = sellAll(state, miningContent);
    expect(next).toBe(state);
  });
});

describe("sellAll — dynamic-price honor (FR-011 / R4)", () => {
  it("same inventory + different prices → different totalGain", () => {
    // Hold inventory constant; vary prices. Same data path P1 uses today,
    // P3 will use after T036 widens the ranges. NO engine edit required to
    // flip — this test pins the contract.
    const inventory = { [oreIds[0]]: d(10), [oreIds[1]]: d(10), [oreIds[2]]: d(10) };
    const cheap = stateWith(inventory, {
      [oreIds[0]]: d(1),
      [oreIds[1]]: d(2),
      [oreIds[2]]: d(5),
    });
    const pricey = stateWith(inventory, {
      [oreIds[0]]: d(3),
      [oreIds[1]]: d(7),
      [oreIds[2]]: d(11),
    });
    const cheapGain = sellAll(cheap, miningContent).mine.credits;
    const priceyGain = sellAll(pricey, miningContent).mine.credits;
    expect(cheapGain.toString()).toBe("80"); // 10*(1+2+5)
    expect(priceyGain.toString()).toBe("210"); // 10*(3+7+11)
    expect(priceyGain.gt(cheapGain)).toBe(true);
  });
});

describe("sellAll — market slice is untouched (settlement is the store's job)", () => {
  it("next.market === state.market (reference equality, structural sharing)", () => {
    const state = stateWith(
      { [oreIds[0]]: d(10), [oreIds[1]]: d(5), [oreIds[2]]: d(2) },
      { [oreIds[0]]: d(1), [oreIds[1]]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellAll(state, miningContent);
    expect(next.market).toBe(state.market);
  });
});
