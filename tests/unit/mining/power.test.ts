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
    expect(deserialize(serialize(state))).toEqual(state);
  });
  it("defaults malformed power slice", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = JSON.parse(JSON.stringify(serialize(fresh())));
    raw.mine.power = "bad";
    expect(deserialize(raw).mine.power.generatorCount).toBe(miningContent.tuning.starterGenerators);
  });
});
