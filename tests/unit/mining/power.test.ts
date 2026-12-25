import { describe, expect, it, vi, afterEach } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  settleGenerators,
  applyTap,
  isGeneratorStarved,
  generatorBurnPerSec,
  powerMadePerSec,
  generatorPrice,
  buyGenerator,
  fleetViews,
  setTapTarget,
} from "../../../src/engine/power";
import { serialize, deserialize } from "../../../src/engine/save/schema";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";

const T0 = 1700000000000;
const gen = miningContent.generators[0];
const fuelId = gen.fuelOreId;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withFuel(state: MiningState, amount: typeof ZERO): MiningState {
  return { ...state, mine: { ...state.mine, inventory: { ...state.mine.inventory, [fuelId]: amount } } };
}

describe("settleGenerators", () => {
  it("drains stock to exactly zero and starves, never negative", () => {
    const settled = settleGenerators(staffAll(fresh(), miningContent), miningContent, 20_000);
    expect(settled.mine.inventory[fuelId].toString()).toBe("0");
    expect(isGeneratorStarved(settled, miningContent)).toBe(true);
    expect(powerMadePerSec(settled, miningContent).toString()).toBe("0");
  });

  it("burns proportionally for partial elapsed", () => {
    const settled = settleGenerators(staffAll(fresh(), miningContent), miningContent, 5000);
    expect(settled.mine.inventory[fuelId].toString()).toBe("15");
    expect(generatorBurnPerSec(settled, miningContent).toString()).toBe("1");
    expect(powerMadePerSec(settled, miningContent).toString()).toBe("2");
  });

  it("returns same reference for non-positive elapsed", () => {
    const state = fresh();
    expect(settleGenerators(state, miningContent, 0)).toBe(state);
  });
});

describe("applyTap", () => {
  it("adds exactly tapYield with no RNG change", () => {
    const state = fresh();
    const tapped = applyTap(state, miningContent);
    expect(tapped.mine.inventory[miningContent.tuning.tapYield.oreId].toString()).toBe(
      state.mine.inventory[miningContent.tuning.tapYield.oreId].add(miningContent.tuning.tapYield.qty).toString(),
    );
    expect(tapped.rng).toBe(state.rng);
  });

  it("a switched target rises by the flat qty while coal stays unmoved", () => {
    const ironId = miningContent.drills[1].digsOreId;
    const coalId = miningContent.drills[0].digsOreId;
    const switched = setTapTarget(fresh(), miningContent, ironId);
    const tapped = applyTap(switched, miningContent);
    expect(tapped.mine.inventory[ironId].toString()).toBe(
      switched.mine.inventory[ironId].add(miningContent.tuning.tapYield.qty).toString(),
    );
    expect(tapped.mine.inventory[coalId].toString()).toBe(
      switched.mine.inventory[coalId].toString(),
    );
    expect(tapped.rng).toBe(switched.rng);
  });

  it("always succeeds for any target and nothing goes negative", () => {
    const goldId = miningContent.drills[3].digsOreId;
    const switched = setTapTarget(fresh(), miningContent, goldId);
    const tapped = applyTap(switched, miningContent);
    expect(tapped).not.toBe(switched);
    for (const value of Object.values(tapped.mine.inventory)) {
      expect(value.gte(ZERO)).toBe(true);
    }
  });
});

describe("setTapTarget", () => {
  it("sets a valid authored target and persists it on the power slice", () => {
    const copperId = miningContent.drills[2].digsOreId;
    const switched = setTapTarget(fresh(), miningContent, copperId);
    expect(switched.mine.power.tapOreId).toBe(copperId);
  });

  it("rejects an unknown ore with the same reference", () => {
    const state = fresh();
    expect(setTapTarget(state, miningContent, "unobtainium")).toBe(state);
  });

  it("no-ops on the same value with the same reference", () => {
    const state = fresh();
    expect(setTapTarget(state, miningContent, state.mine.power.tapOreId)).toBe(state);
  });
});

describe("fuel-critical invariant", () => {
  it("coal at 0 stops every fleet with a visible reason; restoring coal resumes all", () => {
    const ids = miningContent.drills.map((f) => f.digsOreId);
    let drained = staffAll({
      ...fresh(),
      mine: {
        ...fresh().mine,
        power: { ...fresh().mine.power, drillCounts: Object.fromEntries(ids.map((id) => [id, 1])), generatorCount: 2 },
      },
    }, miningContent);
    for (let i = 0; i < 10; i++) drained = settleGenerators(drained, miningContent, 1000);
    expect(isGeneratorStarved(drained, miningContent)).toBe(true);
    const stoppedViews = fleetViews(drained, miningContent);
    expect(stoppedViews.map((v) => v.running)).toEqual([0, 0, 0, 0]);
    expect(stoppedViews.map((v) => v.stopReason)).toEqual(["starved", "starved", "starved", "starved"]);
    const restored = {
      ...drained,
      mine: { ...drained.mine, inventory: { ...drained.mine.inventory, [ids[0]]: d(4) } },
    };
    expect(fleetViews(restored, miningContent).map((v) => v.running)).toEqual([1, 1, 1, 1]);
  });
});

describe("buyGenerator", () => {
  it("follows price curve and deducts coal exactly", () => {
    expect(generatorPrice(miningContent, 1).toString()).toBe("15");
    expect(generatorPrice(miningContent, 2).toString()).toBe("17.25");
    const bought = buyGenerator(withFuel(fresh(), d(15)), miningContent);
    expect(bought.mine.power.generatorCount).toBe(2);
    expect(bought.mine.inventory[fuelId].toString()).toBe("0");
  });

  it("rejects below price with same reference", () => {
    const state = withFuel(fresh(), d(14));
    expect(buyGenerator(state, miningContent)).toBe(state);
  });
});

describe("save round-trip", () => {
  afterEach(() => vi.restoreAllMocks());
  it("serializes and deserializes power slice", () => {
    const state = fresh();
    const starter = miningContent.drills[0].digsOreId;
    const normalized = Object.fromEntries(
      miningContent.drills.map((f) => [f.digsOreId, f.digsOreId === starter ? miningContent.tuning.starterDrills : 0]),
    );
    expect(deserialize(serialize(state))).toEqual({
      ...state,
      mine: { ...state.mine, power: { ...state.mine.power, drillCounts: normalized } },
    });
  });
  it("defaults malformed power slice", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = JSON.parse(JSON.stringify(serialize(fresh())));
    raw.mine.power = "bad";
    expect(deserialize(raw).mine.power.generatorCount).toBe(miningContent.tuning.starterGenerators);
  });
});
