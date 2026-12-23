/**
 * 062 FR-015 / SC-008 — fuel-bound coal sell safety (contracts/
 * fuel-bound-sell.md §7 binding). Coal is generator fuel: `sellAll` KEEPS
 * it (the narrowed invariant: every sellable channel d(0), every
 * fuel-bound channel keeps its exact pre-sell balance), `sellOre` rejects
 * it same-reference, and the robot paths RETAIN carried coal instead of
 * emptying it (research R7 — the retention subtlety). Channels are picked
 * by the authored `fuelBound` flag — never by an ore-id literal. Fixture
 * conventions follow tests/unit/autoMiner.test.ts. CI-only per owner
 * policy — the Vitest suite never runs locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { sellAll, sellOre } from "../../../src/engine/economy";
import { minerBackpackValue, sellMinerOre, tickMiner } from "../../../src/engine/autoMiner";
import type { MiningState, OwnedMinerState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;
const fuelOre = miningContent.oreTypes.find((o) => o.fuelBound)!;
const sellableOre = miningContent.oreTypes.find((o) => !o.fuelBound)!;
const fuelId = fuelOre.id;
const sellableId = sellableOre.id;
const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

function baseState(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

/** Channel-complete inventory from the given qty map (every other channel d(0)). */
function withChannels(state: MiningState, qtys: Record<string, Decimal>): MiningState {
  const inventory: Record<string, Decimal> = {};
  for (const o of miningContent.oreTypes) inventory[o.id] = qtys[o.id] ?? ZERO;
  return { ...state, mine: { ...state.mine, inventory } };
}

/** Force a deterministic price for one channel (economy.test.ts idiom). */
function withPrice(state: MiningState, oreId: string, price: Decimal): MiningState {
  return {
    ...state,
    market: { ...state.market, prices: { ...state.market.prices, [oreId]: price } },
  };
}

function crawlerMiner(inventory: Record<string, Decimal>): OwnedMinerState {
  return {
    tierId: "crawler",
    assignedShaftId: miningContent.tuning.starterMineId,
    upgradeLevels: {},
    lastSwingMs: T0,
    inventory,
  };
}

/** Auto-Sell-owning state with one crawler carrying `robotInv` (061 fixture idiom). */
function autoSellState(robotInv: Record<string, Decimal>): MiningState {
  const base = baseState();
  return {
    ...base,
    mine: {
      ...base.mine,
      ownedMiners: [crawlerMiner(robotInv)],
      prestige: { points: 0, ownedUpgradeIds: ["auto-sell"], hasPrestiged: true },
    },
  };
}

describe("sellAll — fuel-bound coal is KEPT (SC-008a, narrowed invariant)", () => {
  it("mixed inventory: non-fuel channels convert, the coal balance is UNCHANGED", () => {
    let state = withPrice(baseState(), sellableId, d(2));
    state = withChannels(state, { [fuelId]: d(20), [sellableId]: d(10) });
    const creditsBefore = state.mine.credits;
    const next = sellAll(state, miningContent);
    // The coal portion contributes NOTHING to the gain: 10 × 2 only.
    expect(next.mine.credits.toString()).toBe(creditsBefore.add(d(10).mul(d(2))).toString());
    // Coal kept exactly — not zeroed, not sold.
    expect(next.mine.inventory[fuelId].toString()).toBe("20");
    // Narrowed invariant: every SELLABLE channel lands at d(0)…
    for (const o of miningContent.oreTypes) {
      if (o.fuelBound) continue;
      expect(next.mine.inventory[o.id].eq(0)).toBe(true);
    }
    // …and the channel-key completeness invariant survives (coal's key present).
    for (const o of miningContent.oreTypes) {
      expect(Object.prototype.hasOwnProperty.call(next.mine.inventory, o.id)).toBe(true);
    }
  });

  it("coal-only inventory → totalGain 0 → same-reference no-op, coal untouched (edge)", () => {
    let state = withPrice(baseState(), fuelId, d(3)); // even a fat price must not matter
    state = withChannels(state, { [fuelId]: d(20) });
    expect(sellAll(state, miningContent)).toBe(state);
  });
});

describe("sellOre — fuel-bound reject (SC-008b)", () => {
  it("coal is a same-reference no-op at any balance", () => {
    const state = withChannels(baseState(), { [fuelId]: d(20) });
    expect(sellOre(state, miningContent, fuelId)).toBe(state);
    const empty = withChannels(baseState(), {});
    expect(sellOre(empty, miningContent, fuelId)).toBe(empty);
  });

  it("a sellable channel keeps today's exact semantics", () => {
    let state = withPrice(baseState(), sellableId, d(2));
    state = withChannels(state, { [sellableId]: d(5) });
    const next = sellOre(state, miningContent, sellableId);
    expect(next.mine.inventory[sellableId].eq(0)).toBe(true);
    expect(next.mine.credits.toString()).toBe(state.mine.credits.add(d(5).mul(d(2))).toString());
  });
});

describe("robot paths — retention, not emptying (SC-008c)", () => {
  it("minerBackpackValue skips the fuel-bound channel (one pricing path)", () => {
    const state = withPrice(autoSellState({ [fuelId]: d(9), [sellableId]: d(4) }), sellableId, d(2));
    expect(minerBackpackValue(state, miningContent, "crawler").toString()).toBe("8"); // 4 × 2
  });

  it("mixed backpack: auto-sell converts the non-fuel entries only and KEEPS the coal", () => {
    const state = withPrice(
      autoSellState({ [fuelId]: d(2), [sellableId]: crawlerTier.baseBackpackCapacity }),
      sellableId,
      d(2),
    );
    const miner = state.mine.ownedMiners[0];
    const result = tickMiner(state, miner, T0 + 60_000, miningContent);
    // Coal stays carried, exactly.
    expect(result.miner.inventory[fuelId].toString()).toBe("2");
    // The non-fuel entries are dropped (sold).
    expect(result.miner.inventory[sellableId]).toBeUndefined();
    // Credits gain = the non-fuel value only — the coal portion adds nothing.
    const gain = result.state.mine.credits.sub(state.mine.credits);
    expect(gain.toString()).toBe(crawlerTier.baseBackpackCapacity.mul(d(2)).toString());
    // The post-sell valuation preview reads zero (coal is excluded).
    expect(minerBackpackValue(result.state, miningContent, "crawler").toString()).toBe("0");
  });

  it("coal-only backpack: same-reference no-op — the robot stays full (inert pause)", () => {
    const state = autoSellState({ [fuelId]: crawlerTier.baseBackpackCapacity });
    const miner = state.mine.ownedMiners[0];
    const result = tickMiner(state, miner, T0 + 60_000, miningContent);
    expect(result.state).toBe(state); // no state change at all
    expect(result.miner.inventory[fuelId].toString()).toBe(
      crawlerTier.baseBackpackCapacity.toString(),
    ); // still carried
    expect(result.state.mine.credits.toString()).toBe(state.mine.credits.toString());
  });

  it("sellMinerOre on a coal-only backpack is a same-reference no-op (§4.2)", () => {
    const state = autoSellState({ [fuelId]: d(9) });
    expect(sellMinerOre(state, miningContent, "crawler")).toBe(state);
  });
});