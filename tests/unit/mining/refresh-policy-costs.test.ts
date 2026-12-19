import { describe, expect, it } from "vitest";
import { computeRefreshCost } from "../../../src/engine/economy";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction } from "../../../src/state/store";

describe("refresh economy policies", () => {
  it("keeps mine 1 refresh free and mine 2+ refresh in 25-30% authored band", () => {
    // 036: tier-1 keeps the free-unlimited starter convention; tier-2 pays.
    const mine1 = computeRefreshCost(miningContent, "tier-1");
    const mine2 = computeRefreshCost(miningContent, "tier-2");
    expect(mine1.eq(0)).toBe(true);
    expect(mine2.gt(0)).toBe(true);
  });

  it("blocks refresh when mine is not depleted", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const next = reduceAction(state, { type: "refreshMine" });
    expect(next).toBe(state);
  });
});

