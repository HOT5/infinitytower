import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  buyDrill,
  drillPrice,
  drillDigPerSec,
  drillsRunning,
  drillsStopped,
  drillStopReason,
  settleDrills,
  settleProducers,
} from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";

const T0 = 1700000000000;
const drill = miningContent.drills[0];

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withPower(state: MiningState, patch: Partial<MiningState["mine"]["power"]>): MiningState {
  return staffAll({ ...state, mine: { ...state.mine, power: { ...state.mine.power, ...patch } } }, miningContent);
}

describe("drills", () => {
  it("price curve grows from starter count", () => {
    expect(drillPrice(miningContent, 0).toString()).toBe("10");
    expect(drillPrice(miningContent, 1).toString()).toBe("11.5");
  });

  it("buys with coal and rejects when unaffordable", () => {
    const funded = { ...fresh(), mine: { ...fresh().mine, inventory: { coal: d(10) } } };
    expect(buyDrill(funded, miningContent).mine.power.drillCount).toBe(1);
    const poor = { ...fresh(), mine: { ...fresh().mine, inventory: { coal: d(9) } } };
    expect(buyDrill(poor, miningContent)).toBe(poor);
  });

  it("runs drills only within power allocation and digs coal", () => {
    const state = withPower(fresh(), { drillCount: 2, generatorCount: 1 });
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillDigPerSec(state, miningContent).toString()).toBe("6");
    const settled = settleDrills(state, miningContent, 1000);
    expect(settled.mine.inventory[drill.digsOreId].toString()).toBe("26");
  });

  it("reports supply stop when power is insufficient", () => {
    const state = withPower(fresh(), { drillCount: 3, generatorCount: 1 });
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("supply");
  });

  it("settleProducers caps offline window at 8 hours", () => {
    const state = withPower(fresh(), { drillCount: 1 });
    const settled = settleProducers(state, miningContent, 9 * 3600 * 1000);
    const expected = d(20).sub(d(1).mul(d(8 * 3600))).add(d(3).mul(d(8 * 3600)));
    expect(settled.mine.inventory.coal.toString()).toBe(expected.toString());
  });
});
