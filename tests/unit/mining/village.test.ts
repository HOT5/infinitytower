import { describe, expect, it } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { villageView } from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1700000000000;

function withGenerators(state: MiningState, count: number): MiningState {
  return { ...state, mine: { ...state.mine, power: { ...state.mine.power, generatorCount: count } } };
}

describe("villageView", () => {
  it("lights houses at thresholds inclusive", () => {
    const fresh = createInitialMiningState(miningContent, T0);
    expect(villageView(withGenerators(fresh, 12), miningContent).litHouses).toBe(0);
    expect(villageView(withGenerators(fresh, 13), miningContent).litHouses).toBe(1);
    expect(villageView(withGenerators(fresh, 25), miningContent).litHouses).toBe(2);
    expect(villageView(withGenerators(fresh, 50), miningContent).litHouses).toBe(3);
    expect(villageView(withGenerators(fresh, 50), miningContent).nextThreshold).toBeNull();
  });
});
