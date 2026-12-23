/**
 * sellAll — multi-channel coverage (contracts/economy.md §4.1–§4.2).
 *
 * Companion to `economy.test.ts`. That file pins the v5→v6 single-channel
 * regression. (028: the buyUpgrade/cost-curve invariants left economy.test.ts
 * with the credit-purchase tier; tool crafting coverage lives in
 * economy.tool-craft.test.ts.) THIS file owns the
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
 *
 * 026 adds scenario V7 (bulk-channel end-to-end on the Coal shaft —
 * mine → inventory → backpack count → sellOre + sellAll → robot fill).
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll, sellOre } from "../../../src/engine/economy";
import { assignMinerShaft, sellMinerOre, tickMiner } from "../../../src/engine/autoMiner";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";
import {
  backpackHeadroom,
  backpackUsed,
  depositUpToCapacity,
} from "../../../src/engine/mining/backpack";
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
  it("sums inventory × per-channel price across SELLABLE channels; the fuel-bound channel is never valued (10×1 + 2×5 = 20)", () => {
    const fuelId = miningContent.oreTypes.find((o) => o.fuelBound)!.id;
    const state = stateWith(
      { [oreIds[0]]: d(10), [fuelId]: d(5), [oreIds[2]]: d(2) },
      { [oreIds[0]]: d(1), [fuelId]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("20");
    expect(next.mine.inventory[fuelId].toString()).toBe("5");
    for (const o of miningContent.oreTypes) {
      if (o.fuelBound) continue;
      expect(next.mine.inventory[o.id].eq(0)).toBe(true);
    }
  });

  it("sparse inventory clears every SELLABLE channel and keeps the fuel-bound balance (post-sell invariant)", () => {
    const fuelId = miningContent.oreTypes.find((o) => o.fuelBound)!.id;
    const state = stateWith(
      { [oreIds[2]]: d(7), [fuelId]: d(3) },
      { [oreIds[0]]: d(1), [fuelId]: d(2), [oreIds[2]]: d(5) },
    );
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("35"); // 7 × 5
    for (const o of miningContent.oreTypes) {
      expect(next.mine.inventory[o.id].eq(o.fuelBound ? d(3) : ZERO)).toBe(true);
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

  for (const ore of miningContent.oreTypes) {
    for (const [label, amount] of magnitudes) {
      it(`channel=${ore.id} amount=${label} at price=1 → ${ore.fuelBound ? "kept exactly, credits stay 0" : `credits=${label}`} (no drift)`, () => {
        const flatPrices: Record<string, Decimal> = {};
        for (const id of oreIds) flatPrices[id] = d(1);
        const state = stateWith({ [ore.id]: amount }, flatPrices);
        const next = sellAll(state, miningContent);
        if (ore.fuelBound) {
          expect(next.mine.credits.toString()).toBe("0");
          expect(next.mine.inventory[ore.id].toString()).toBe(amount.toString());
        } else {
          expect(next.mine.credits.toString()).toBe(amount.toString());
        }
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
    const inventory = { [oreIds[0]]: d(10), [oreIds[2]]: d(10), [oreIds[3]]: d(10) };
    const cheap = stateWith(inventory, {
      [oreIds[0]]: d(1),
      [oreIds[2]]: d(2),
      [oreIds[3]]: d(5),
    });
    const pricey = stateWith(inventory, {
      [oreIds[0]]: d(3),
      [oreIds[2]]: d(7),
      [oreIds[3]]: d(11),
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

/**
 * 026 V7 — bulk-channel end-to-end (SC-008, FR-012), widened by 036: the
 * pooled tier-1 shaft proves the full chain on the 49-channel GTNH universe —
 * swing → inventory → backpack capacity count → sellOre + sellAll → robot
 * fill contribution. Coal is the bulk channel: always-present primary slot
 * (band 108–132), minable with the STARTER wood pickaxe (H2/D2 ≤ 2/2).
 */
describe("026 V7 — bulk channel end-to-end: Coal (036 pooled tier-1 shaft)", () => {
  const coalMine = miningContent.mines.find((m) => m.id === "tier-1")!;

  /** N swings on the tier-1 shaft, mirroring the store's reduceSwing
   *  (headroom guard → resolve → clamped deposit). Engine-level, no store. */
  function mineCoalSwings(start: MiningState, n: number): MiningState {
    const siteId = coalMine.sites[0].id;
    const swing: MiningAction = {
      kind: "swing",
      equippedPickaxeId: "wood",
      siteNodeTypeId: coalMine.sites[0].nodeTypeId,
      mineId: "tier-1",
    };
    // 036: the pooled site draws a random body per seed — pin it to a
    // coal-only composition so the bulk-channel assertions are exact.
    const remaining: Record<string, Decimal> = {};
    for (const ore of miningContent.oreTypes) remaining[ore.id] = ZERO;
    remaining.coal = d(10_000);
    let state: MiningState = {
      ...start,
      mine: {
        ...start.mine,
        sites: {
          ...start.mine.sites,
          [siteId]: { remaining, regenCount: 0, blockProgress: null },
        },
      },
    };
    for (let i = 0; i < n; i++) {
      expect(
        backpackHeadroom(state.mine.backpackCapacity, state.mine.inventory).gt(ZERO),
      ).toBe(true);
      const result = resolve(swing, state.mine.sites[siteId], miningContent, state.rng);
      state = {
        ...state,
        rng: result.rng,
        mine: {
          ...state.mine,
          sites: { ...state.mine.sites, [siteId]: result.nextSite },
          inventory: depositUpToCapacity(
            state.mine.inventory,
            result.yields,
            state.mine.backpackCapacity,
          ),
        },
      };
    }
    return state;
  }

  it("mining Coal fills the backpack within capacity", () => {
    const state = mineCoalSwings(createInitialMiningState(miningContent, NOW), 60);
    const used = backpackUsed(state.mine.inventory);
    expect(used.gt(ZERO)).toBe(true);
    expect(used.lte(state.mine.backpackCapacity)).toBe(true);
    // Coal is the shaft's primary — it MUST be the carried bulk channel.
    expect(state.mine.inventory["coal"].gt(ZERO)).toBe(true);
    expect(state.mine.inventory["coal"].lte(used)).toBe(true);
  });

  it("sellOre on the fuel-bound haul is a same-reference no-op; sellAll keeps the coal and clears the sellable channels", () => {
    const mined = mineCoalSwings(createInitialMiningState(miningContent, NOW), 60);
    const coalAmount = mined.mine.inventory["coal"];
    const price = mined.market.prices["coal"];
    expect(price.gt(ZERO)).toBe(true);
    expect(coalAmount.gt(ZERO)).toBe(true);

    const sold = sellOre(mined, miningContent, "coal");
    expect(sold).toBe(mined);
    expect(sold.mine.inventory["coal"].eq(coalAmount)).toBe(true);

    const all = sellAll(sold, miningContent);
    expect(all).toBe(sold);
    expect(all.mine.inventory["coal"].eq(coalAmount)).toBe(true);
    for (const ore of miningContent.oreTypes) {
      if (ore.fuelBound) continue;
      expect(all.mine.inventory[ore.id].eq(ZERO)).toBe(true);
    }
    expect(all.mine.credits.eq(sold.mine.credits)).toBe(true);
  });

  it("robot fill contributes to the Coal shaft and sells independently of the player backpack", () => {
    let state = createInitialMiningState(miningContent, NOW);
    // Own a Crawler Drone (wood pickaxe → can break Coal H2/D2) and assign
    // it to the Coal shaft through the real unlock gate.
    state = {
      ...state,
      mine: {
        ...state.mine,
        unlockedShaftIds: [...state.mine.unlockedShaftIds, "tier-1"],
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: null,
            upgradeLevels: {},
            lastSwingMs: NOW,
            inventory: {},
          },
        ],
      },
    };
    state = assignMinerShaft(state, miningContent, "crawler", "tier-1");
    expect(state.mine.ownedMiners[0].assignedShaftId).toBe("tier-1");

    // One 60 s tick: continuous fill at rate × elapsed (no RNG — robots
    // never draw vein RNG, 024 semantics).
    const { miner } = tickMiner(state, state.mine.ownedMiners[0], NOW + 60_000, miningContent);
    expect(miner.inventory["coal"]).toBeDefined();
    expect(miner.inventory["coal"].gt(ZERO)).toBe(true);
    expect(backpackUsed(miner.inventory).lte(d(50))).toBe(true); // crawler base capacity

    const withRobot: MiningState = {
      ...state,
      mine: { ...state.mine, ownedMiners: [miner] },
    };
    // Independent expected-gain recomputation (not via minerBackpackValue).
    let expectedGain = ZERO;
    for (const ore of miningContent.oreTypes) {
      if (ore.fuelBound) continue;
      const bal = miner.inventory[ore.id];
      if (bal) {
        expectedGain = expectedGain.add(
          bal.mul(withRobot.market.prices[ore.id] ?? ZERO),
        );
      }
    }
    expect(expectedGain.gt(ZERO)).toBe(true);

    const sold = sellMinerOre(withRobot, miningContent, "crawler");
    expect(sold.mine.credits.eq(withRobot.mine.credits.add(expectedGain))).toBe(true);
    expect(Object.keys(sold.mine.ownedMiners[0].inventory)).toEqual(["coal"]);
    expect(sold.mine.ownedMiners[0].inventory["coal"].gt(ZERO)).toBe(true);
    // FR-006: the robot sale never touches the player backpack (same reference).
    expect(sold.mine.inventory).toBe(withRobot.mine.inventory);
  });
});
