import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  buyLab,
  labPrice,
  labsRunning,
  labsStopped,
  labStopReason,
  labSciencePerSec,
  setLabSharePercent,
  settleLabs,
} from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";

const T0 = 1700000000000;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withPower(state: MiningState, patch: Partial<MiningState["mine"]["power"]>): MiningState {
  return staffAll({ ...state, mine: { ...state.mine, power: { ...state.mine.power, ...patch } } }, miningContent);
}

describe("labs", () => {
  it("price curve grows from starter count", () => {
    expect(labPrice(miningContent, 0).toString()).toBe("50");
    expect(labPrice(miningContent, 1).toString()).toBe("57.5");
  });

  it("buys with coal and rejects when unaffordable", () => {
    const funded = { ...fresh(), mine: { ...fresh().mine, inventory: { coal: d(50) } } };
    expect(buyLab(funded, miningContent).mine.power.labCount).toBe(1);
    const poor = { ...fresh(), mine: { ...fresh().mine, inventory: { coal: d(49) } } };
    expect(buyLab(poor, miningContent)).toBe(poor);
  });

  it("allocates power by lab share and produces science", () => {
    const state = withPower(fresh(), { labCount: 1, generatorCount: 2, labSharePercent: 100 });
    expect(labsRunning(state, miningContent)).toBe(1);
    expect(labSciencePerSec(state, miningContent).toString()).toBe("1");
    expect(settleLabs(state, miningContent, 1000).mine.power.science.toString()).toBe("1");
  });

  it("clamps lab share and reports no-allocation stop", () => {
    const clamped = setLabSharePercent(fresh(), miningContent, 150);
    expect(clamped.mine.power.labSharePercent).toBe(100);
    const state = withPower(fresh(), { labCount: 1, labSharePercent: 0 });
    expect(labsStopped(state, miningContent)).toBe(1);
    expect(labStopReason(state, miningContent)).toBe("no-allocation");
  });
});
