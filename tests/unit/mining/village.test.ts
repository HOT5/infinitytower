import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import type { MiningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { powerMadePerSec, villageView } from "../../../src/engine/power";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;
const starterGenerators = miningContent.tuning.starterGenerators;
const basePowerPerSec = miningContent.generators[0].powerPerSec;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withFuel(state: MiningState, amount: Decimal): MiningState {
  const fuelOreId = miningContent.generators[0].fuelOreId;
  return {
    ...state,
    mine: { ...state.mine, inventory: { ...state.mine.inventory, [fuelOreId]: amount } },
  };
}

function withGenerators(state: MiningState, count: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, generatorCount: count } } };
}

function withResearch(state: MiningState, ids: string[]): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, researchedIds: ids } } };
}

function withLabShare(state: MiningState, percent: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, labSharePercent: percent } } };
}

describe("village — capacity read + villageView derivation (066 US1)", () => {
  it("case 1: base-rate boundaries light each house at 25/50/100, inclusive at equality", () => {
    const below1 = villageView(withGenerators(fresh(), 12), miningContent);
    expect(below1.totalPower.toString()).toBe("24");
    expect(below1.litHouses).toBe(0);
    expect(below1.milestones[0].lit).toBe(false);
    expect(below1.nextThreshold?.toString()).toBe("25");

    const first = villageView(withGenerators(fresh(), 13), miningContent);
    expect(first.totalPower.toString()).toBe("26");
    expect(first.litHouses).toBe(1);
    expect(first.milestones[0].lit).toBe(true);
    expect(first.milestones[1].lit).toBe(false);
    expect(first.nextThreshold?.toString()).toBe("50");

    const short = villageView(withGenerators(fresh(), 24), miningContent);
    expect(short.totalPower.toString()).toBe("48");
    expect(short.litHouses).toBe(1);
    expect(short.nextThreshold?.toString()).toBe("50");

    const equal2 = villageView(withGenerators(fresh(), 25), miningContent);
    expect(equal2.totalPower.toString()).toBe("50");
    expect(equal2.litHouses).toBe(2);
    expect(equal2.milestones[1].lit).toBe(true);
    expect(equal2.nextThreshold?.toString()).toBe("100");

    const short3 = villageView(withGenerators(fresh(), 49), miningContent);
    expect(short3.totalPower.toString()).toBe("98");
    expect(short3.litHouses).toBe(2);
    expect(short3.nextThreshold?.toString()).toBe("100");

    const full = villageView(withGenerators(fresh(), 50), miningContent);
    expect(full.totalPower.toString()).toBe("100");
    expect(full.litHouses).toBe(3);
    expect(full.milestones.every((m) => m.lit)).toBe(true);
    expect(full.nextThreshold).toBeNull();
  });

  it("case 2: the Better engine override re-derives the same counts through the 3/s rate", () => {
    const plain = villageView(withGenerators(fresh(), 9), miningContent);
    expect(plain.totalPower.toString()).toBe("18");
    expect(plain.litHouses).toBe(0);

    const researched = withResearch(withGenerators(fresh(), 9), ["better-engine"]);
    const over = villageView(researched, miningContent);
    expect(over.totalPower.toString()).toBe("27");
    expect(over.litHouses).toBe(1);

    const dark = villageView(withResearch(withGenerators(fresh(), 8), ["better-engine"]), miningContent);
    expect(dark.totalPower.toString()).toBe("24");
    expect(dark.litHouses).toBe(0);

    const shortOfFull = villageView(withResearch(withGenerators(fresh(), 33), ["better-engine"]), miningContent);
    expect(shortOfFull.totalPower.toString()).toBe("99");
    expect(shortOfFull.litHouses).toBe(2);
    expect(shortOfFull.nextThreshold?.toString()).toBe("100");

    const fullyLit = villageView(withResearch(withGenerators(fresh(), 34), ["better-engine"]), miningContent);
    expect(fullyLit.totalPower.toString()).toBe("102");
    expect(fullyLit.litHouses).toBe(3);
    expect(fullyLit.nextThreshold).toBeNull();
  });

  it("case 3: equality lights at a threshold cloned to a reachable capacity (the ≥ is threshold-generic)", () => {
    const cloned: MiningContent = {
      ...miningContent,
      villageMilestones: [
        { totalPowerThreshold: d(24), houses: 1 },
        ...miningContent.villageMilestones.slice(1),
      ],
    };
    const view = villageView(withGenerators(fresh(), 12), cloned);
    expect(view.totalPower.toString()).toBe("24");
    expect(view.milestones[0].lit).toBe(true);
    expect(view.litHouses).toBe(1);
  });

  it("case 4: a rate jump crossing two thresholds lights both groups in one derivation", () => {
    const before = villageView(withGenerators(fresh(), 17), miningContent);
    expect(before.totalPower.toString()).toBe("34");
    expect(before.litHouses).toBe(1);

    const after = villageView(withResearch(withGenerators(fresh(), 17), ["better-engine"]), miningContent);
    expect(after.totalPower.toString()).toBe("51");
    expect(after.milestones[0].lit).toBe(true);
    expect(after.milestones[1].lit).toBe(true);
    expect(after.milestones[2].lit).toBe(false);
    expect(after.litHouses).toBe(2);
    expect(after.nextThreshold?.toString()).toBe("100");
  });

  it("case 5: monotonicity — starvation and the slider never move a lit house; re-derivation is stable", () => {
    const fueled = withFuel(withGenerators(fresh(), 13), d(50));
    const starved = withFuel(withGenerators(fresh(), 13), ZERO);
    expect(powerMadePerSec(starved, miningContent).toString()).toBe("0");

    const fueledView = villageView(fueled, miningContent);
    const starvedView = villageView(starved, miningContent);
    expect(starvedView.litHouses).toBe(fueledView.litHouses);
    expect(starvedView.totalPower.toString()).toBe(fueledView.totalPower.toString());
    expect(starvedView.nextThreshold?.toString()).toBe(fueledView.nextThreshold?.toString());

    const sliderZero = villageView(withLabShare(fueled, 0), miningContent);
    const sliderFull = villageView(withLabShare(fueled, 100), miningContent);
    expect(sliderZero.totalPower.toString()).toBe(sliderFull.totalPower.toString());
    expect(sliderZero.litHouses).toBe(sliderFull.litHouses);
    expect(sliderZero.milestones.map((m) => m.lit)).toEqual(sliderFull.milestones.map((m) => m.lit));
    expect(sliderZero.nextThreshold?.toString()).toBe(sliderFull.nextThreshold?.toString());

    const again = villageView(fueled, miningContent);
    expect(again.litHouses).toBe(fueledView.litHouses);
    expect(again.totalPower.toString()).toBe(fueledView.totalPower.toString());
    expect(again.nextThreshold?.toString()).toBe(fueledView.nextThreshold?.toString());
  });

  it("case 6: villageView consumes no rng and the powerMadePerSec delegation is byte-identical at default flags", () => {
    const state = withFuel(withGenerators(fresh(), 13), d(50));
    const rngBefore = JSON.stringify(state.rng);
    villageView(state, miningContent);
    villageView(state, miningContent);
    expect(JSON.stringify(state.rng)).toBe(rngBefore);

    const gen = miningContent.generators[0];
    for (const count of [1, 5, 12, 13, 25, 50]) {
      const made = powerMadePerSec(withGenerators(fresh(), count), miningContent);
      expect(made.toString()).toBe(d(count).mul(gen.powerPerSec).toString());
    }
    expect(basePowerPerSec.gt(0)).toBe(true);

    const starved = powerMadePerSec(withFuel(withGenerators(fresh(), 13), ZERO), miningContent);
    expect(starved.toString()).toBe("0");
  });
});