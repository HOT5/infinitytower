import { describe, expect, it } from "vitest";
import { d, type Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  applyTap,
  buyDrill,
  fleetPrice,
  fleetViews,
  settleDrills,
  settleProducers,
  totalDrillsOwned,
} from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";

const T0 = 1700000000000;
const COAL = miningContent.drills[0].digsOreId;
const IRON = miningContent.drills[1].digsOreId;
const COPPER = miningContent.drills[2].digsOreId;
const GOLD = miningContent.drills[3].digsOreId;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withPower(state: MiningState, patch: Partial<MiningState["mine"]["power"]>): MiningState {
  return staffAll({ ...state, mine: { ...state.mine, power: { ...state.mine.power, ...patch } } }, miningContent);
}

function withMiners(state: MiningState, miners: number): MiningState {
  return { ...state, mine: { ...state.mine, power: { ...state.mine.power, minerCount: miners } } };
}

function withCoal(state: MiningState, amount: Decimal): MiningState {
  return { ...state, mine: { ...state.mine, inventory: { ...state.mine.inventory, [COAL]: amount } } };
}

function view(state: MiningState, oreId: string) {
  const found = fleetViews(state, miningContent).find((v) => v.oreId === oreId);
  expect(found).toBeDefined();
  return found!;
}

describe("fleet prices", () => {
  it("every fleet's first drill costs exactly its authored base in coal", () => {
    expect(fleetPrice(miningContent, COAL, 0).toString()).toBe("10");
    expect(fleetPrice(miningContent, IRON, 0).toString()).toBe("25");
    expect(fleetPrice(miningContent, COPPER, 0).toString()).toBe("40");
    expect(fleetPrice(miningContent, GOLD, 0).toString()).toBe("60");
  });

  it("growth steps are exact per fleet", () => {
    expect(fleetPrice(miningContent, COAL, 1).toString()).toBe("11.5");
    expect(fleetPrice(miningContent, IRON, 1).toString()).toBe("28.75");
    expect(fleetPrice(miningContent, COPPER, 1).toString()).toBe("46");
    expect(fleetPrice(miningContent, GOLD, 1).toString()).toBe("69");
  });

  it("rejects an unknown fleet with zero", () => {
    expect(fleetPrice(miningContent, "unobtainium", 0).toString()).toBe("0");
  });
});

describe("buyDrill", () => {
  it("deducts the price exactly and increments the selected fleet", () => {
    const funded = withCoal(fresh(), d(25));
    const bought = buyDrill(funded, miningContent, IRON);
    expect(bought.mine.power.drillCounts[IRON]).toBe(1);
    expect(bought.mine.inventory[COAL].toString()).toBe("0");
  });

  it("is affordable at exact equality", () => {
    const exact = withCoal(fresh(), d(10));
    expect(buyDrill(exact, miningContent, COAL).mine.power.drillCounts[COAL]).toBe(1);
  });

  it("rejects below price and unknown ore ids with the same reference", () => {
    const poor = withCoal(fresh(), d(9));
    expect(buyDrill(poor, miningContent, COAL)).toBe(poor);
    const funded = withCoal(fresh(), d(25));
    expect(buyDrill(funded, miningContent, "unobtainium")).toBe(funded);
  });
});

describe("fleet rationing", () => {
  it("runs drills within power allocation and digs coal at the authored rate", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 2 } });
    expect(view(state, COAL).running).toBe(2);
    expect(view(state, COAL).digPerSec.toString()).toBe("6");
    const settled = settleDrills(state, miningContent, 1000);
    expect(settled.mine.inventory[COAL].toString()).toBe("26");
  });

  it("rationing is coal-first under short power", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 2, [IRON]: 1 } });
    expect(view(state, COAL).running).toBe(2);
    expect(view(state, IRON).running).toBe(0);
    expect(view(state, IRON).stopReason).toBe("power-short");
  });

  it("three fleets with power and miners grow all stocks simultaneously", () => {
    const state = withPower(withCoal(fresh(), d(10_000)), {
      drillCounts: { [COAL]: 1, [IRON]: 1, [COPPER]: 1, [GOLD]: 1 },
      generatorCount: 2,
    });
    const settled = settleDrills(state, miningContent, 1000);
    expect(settled.mine.inventory[COAL].toString()).toBe("10003");
    expect(settled.mine.inventory[IRON].toString()).toBe("2");
    expect(settled.mine.inventory[COPPER].toString()).toBe("2");
    expect(settled.mine.inventory[GOLD].toString()).toBe("2");
  });

  it("the global miner pool caps the total running drills", () => {
    const state = withMiners(withPower(fresh(), { drillCounts: { [COAL]: 5 }, generatorCount: 3 }), 2);
    expect(totalDrillsOwned(state, miningContent)).toBe(5);
    expect(view(state, COAL).running).toBe(2);
    expect(view(state, COAL).stopped).toBe(3);
  });
});

describe("fleet stop reasons", () => {
  it("reports power-short when the fleet loses the allocation race", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 3 } });
    expect(view(state, COAL).stopped).toBe(1);
    expect(view(state, COAL).stopReason).toBe("power-short");
  });

  it("reports starved when the fuel line is dead", () => {
    const state = withPower(withCoal(fresh(), d(0)), { drillCounts: { [COAL]: 1, [IRON]: 1 } });
    expect(view(state, COAL).stopReason).toBe("starved");
    expect(view(state, IRON).stopReason).toBe("starved");
  });

  it("reports unstaffed when no miner is assigned", () => {
    const state = withMiners(withPower(fresh(), { drillCounts: { [COAL]: 1 } }), 0);
    expect(view(state, COAL).running).toBe(0);
    expect(view(state, COAL).stopReason).toBe("unstaffed");
  });

  it("reports diverted when labs take the share", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 2 }, labSharePercent: 50 });
    expect(view(state, COAL).running).toBe(1);
    expect(view(state, COAL).stopReason).toBe("diverted");
  });

  it("carries no reason for unowned or fully running fleets", () => {
    const freshState = fresh();
    expect(view(freshState, COAL).stopReason).toBeNull();
    expect(view(freshState, IRON).stopReason).toBeNull();
    const running = withPower(fresh(), { drillCounts: { [COAL]: 1 } });
    expect(view(running, COAL).stopReason).toBeNull();
  });
});

describe("auto-restart recovery", () => {
  it("starved fleets resume after coal is tapped, with no per-fleet action", () => {
    const starved = withPower(withCoal(fresh(), d(0)), { drillCounts: { [COAL]: 1 } });
    expect(view(starved, COAL).running).toBe(0);
    const tapped = applyTap(applyTap(starved, miningContent), miningContent);
    const settled = settleProducers(tapped, miningContent, 1000);
    expect(view(settled, COAL).running).toBe(1);
    expect(settled.mine.inventory[COAL].toString()).toBe("4");
  });
});

describe("determinism and isolation", () => {
  it("settleProducers caps the offline window at 8 hours", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 1 } });
    const settled = settleProducers(state, miningContent, 9 * 3600 * 1000);
    const expected = d(20).sub(d(1).mul(d(8 * 3600))).add(d(3).mul(d(8 * 3600)));
    expect(settled.mine.inventory[COAL].toString()).toBe(expected.toString());
  });

  it("leaves rng untouched across settle, views, and purchases", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 1 } });
    const before = state.rng.counter;
    settleDrills(state, miningContent, 1000);
    fleetViews(state, miningContent);
    buyDrill(withCoal(state, d(10)), miningContent, COAL);
    expect(state.rng.counter).toBe(before);
  });

  it("no-ops with the same reference: non-positive elapsed, no fleets owned, nothing running", () => {
    const state = fresh();
    expect(settleDrills(state, miningContent, 0)).toBe(state);
    expect(settleDrills(state, miningContent, 1000)).toBe(state);
    const dark = withPower(fresh(), { drillCounts: { [COAL]: 1 }, generatorCount: 0 });
    expect(settleDrills(dark, miningContent, 1000)).toBe(dark);
  });
});