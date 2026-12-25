import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  assignVillager,
  buyHouse,
  fleetViews,
  housePrice,
  labStopReason,
  labsRunning,
  litHouses,
  powerMadePerSec,
  settleGenerators,
  settleProducers,
  villageBeds,
  villageView,
} from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1700000000000;
const fresh = () => createInitialMiningState(miningContent, T0);
const COAL = miningContent.drills[0].digsOreId;
const coalRunning = (state: MiningState) => fleetViews(state, miningContent)[0].running;

function withPower(state: MiningState, patch: Partial<MiningState["mine"]["power"]>): MiningState {
  return { ...state, mine: { ...state.mine, power: { ...state.mine.power, ...patch } } };
}

function withCoal(state: MiningState, amount: string): MiningState {
  return { ...state, mine: { ...state.mine, inventory: { ...state.mine.inventory, coal: d(amount) } } };
}

describe("staffing gate", () => {
  it("unstaffed generator burns nothing and makes nothing", () => {
    const state = fresh();
    expect(powerMadePerSec(state, miningContent).toString()).toBe("0");
    expect(settleGenerators(state, miningContent, 5000)).toBe(state);
  });

  it("one stoker makes 2 power/s and burns coal", () => {
    const state = assignVillager(fresh(), miningContent, "stoker", 1);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("2");
    expect(settleGenerators(state, miningContent, 5000).mine.inventory.coal.toString()).toBe("15");
  });

  it("unstaffed drill digs nothing, staffed drill digs", () => {
    const state = withPower(fresh(), { drillCounts: { [COAL]: 1 }, generatorCount: 1 });
    expect(coalRunning(state)).toBe(0);
    const staffed = assignVillager(assignVillager(state, miningContent, "stoker", 1), miningContent, "miner", 1);
    expect(coalRunning(staffed)).toBe(1);
  });

  it("unstaffed lab makes no science", () => {
    const state = withPower(fresh(), { labCount: 1, generatorCount: 1, labSharePercent: 100 });
    expect(labsRunning(state, miningContent)).toBe(0);
    const staffed = assignVillager(assignVillager(state, miningContent, "stoker", 1), miningContent, "researcher", 1);
    expect(labsRunning(staffed, miningContent)).toBe(1);
  });

  it("reports unstaffed stop reasons", () => {
    expect(fleetViews(withPower(fresh(), { drillCounts: { [COAL]: 1 }, generatorCount: 1 }), miningContent)[0].stopReason).toBe("unstaffed");
    expect(labStopReason(withPower(fresh(), { labCount: 1, generatorCount: 1, labSharePercent: 100 }), miningContent)).toBe("unstaffed");
  });
});

describe("assignment clamps", () => {
  it("assigning beyond population or machines is a same-reference no-op", () => {
    const state = assignVillager(fresh(), miningContent, "stoker", 1);
    expect(assignVillager(state, miningContent, "stoker", 1)).toBe(state);
    const unstaffed = fresh();
    expect(assignVillager(unstaffed, miningContent, "miner", 1)).toBe(unstaffed);
  });

  it("unassigning below zero is a no-op and moves are free", () => {
    const state = fresh();
    expect(assignVillager(state, miningContent, "stoker", -1)).toBe(state);
    const moved = assignVillager(assignVillager(state, miningContent, "stoker", 1), miningContent, "stoker", -1);
    expect(moved.mine.power.stokerCount).toBe(0);
  });
});

describe("houses and population", () => {
  it("first house costs exactly 30 and adds 2 beds", () => {
    expect(housePrice(miningContent, 0).toString()).toBe("30");
    expect(villageBeds(miningContent, 1)).toBe(4);
    const bought = buyHouse(withCoal(fresh(), "30"), miningContent);
    expect(bought.mine.power.houseCount).toBe(1);
    expect(bought.mine.inventory.coal.toString()).toBe("0");
  });

  it("buyHouse is a no-op at cap or when unaffordable", () => {
    const poor = withCoal(fresh(), "29");
    expect(buyHouse(poor, miningContent)).toBe(poor);
    const maxed = withPower(fresh(), { houseCount: 12 });
    expect(buyHouse(maxed, miningContent)).toBe(maxed);
  });

  it("newcomers arrive every 30 seconds until beds are full", () => {
    const state = withPower(fresh(), { houseCount: 1 });
    expect(settleProducers(state, miningContent, 30_000).mine.power.population).toBe(3);
    expect(settleProducers(state, miningContent, 60_000).mine.power.population).toBe(4);
    expect(settleProducers(state, miningContent, 120_000).mine.power.population).toBe(4);
  });

  it("lit houses follow spare power", () => {
    const state = withPower(fresh(), { houseCount: 1, generatorCount: 1 });
    expect(litHouses(state, miningContent)).toBe(0);
    const staffed = assignVillager(state, miningContent, "stoker", 1);
    expect(litHouses(staffed, miningContent)).toBe(1);
    expect(villageView(staffed, miningContent).nextHousePrice?.toString()).toBe("39");
  });

  it("full-village split shifts production in opposite directions", () => {
    const base = withPower(fresh(), {
      generatorCount: 12, drillCounts: { [COAL]: 4 }, labCount: 10,
      population: 26, stokerCount: 12, minerCount: 4, researcherCount: 10, labSharePercent: 50,
    });
    expect(coalRunning(base)).toBe(4);
    expect(labsRunning(base, miningContent)).toBe(6);
    const shifted = withPower(base, { minerCount: 5, researcherCount: 9 });
    expect(coalRunning(shifted)).toBe(4);
    expect(labsRunning(shifted, miningContent)).toBe(6);
    const small = withPower(fresh(), {
      generatorCount: 2, drillCounts: { [COAL]: 1 }, labCount: 1,
      population: 3, stokerCount: 2, minerCount: 1, researcherCount: 1, labSharePercent: 50,
    });
    expect(labsRunning(small, miningContent)).toBe(1);
    expect(coalRunning(small)).toBe(1);
    const moved = withPower(small, { minerCount: 1, researcherCount: 0 });
    expect(labsRunning(moved, miningContent)).toBe(0);
    expect(coalRunning(moved)).toBe(1);
  });
});
