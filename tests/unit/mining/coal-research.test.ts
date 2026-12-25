import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { buyCoalResearch, coalResearchViews, powerMadePerSec, settleDrills } from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";

const T0 = 1700000000000;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withScience(state: MiningState, amount: string): MiningState {
  return { ...state, mine: { ...state.mine, power: { ...state.mine.power, science: d(amount) } } };
}

describe("coal research", () => {
  it("shows available, locked and researched statuses", () => {
    const views = coalResearchViews(fresh(), miningContent);
    expect(views.find((v) => v.item.id === "better-engine")?.status).toBe("available");
    expect(views.find((v) => v.item.id === "steelworks")?.status).toBe("locked");
  });

  it("buys with science and applies generator rate override", () => {
    const bought = buyCoalResearch(staffAll(withScience(fresh(), "200"), miningContent), miningContent, "better-engine");
    expect(bought.mine.power.researchedIds).toContain("better-engine");
    expect(bought.mine.power.science.toString()).toBe("0");
    expect(powerMadePerSec(bought, miningContent).toString()).toBe("3");
  });

  it("scopes the drill dig override to the starter fleet only", () => {
    const ids = miningContent.drills.map((f) => f.digsOreId);
    const base = fresh();
    const drilled = {
      ...base,
      mine: { ...base.mine, power: { ...base.mine.power, drillCounts: { [ids[0]]: 1, [ids[1]]: 1 } } },
    };
    const researched = buyCoalResearch(staffAll(withScience(drilled, "2000"), miningContent), miningContent, "better-drill-bit");
    const settled = settleDrills(researched, miningContent, 1000);
    expect(settled.mine.inventory[ids[0]].toString()).toBe("25");
    expect(settled.mine.inventory[ids[1]].toString()).toBe("2");
  });

  it("rejects locked, duplicate and unaffordable purchases", () => {
    const state = withScience(fresh(), "40000");
    expect(buyCoalResearch(state, miningContent, "steelworks")).toBe(state);
    const bought = buyCoalResearch(state, miningContent, "better-engine");
    expect(buyCoalResearch(bought, miningContent, "better-engine")).toBe(bought);
    const poor = withScience(fresh(), "1");
    expect(buyCoalResearch(poor, miningContent, "better-engine")).toBe(poor);
  });
});
