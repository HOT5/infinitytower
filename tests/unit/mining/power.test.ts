/**
 * 062 power engine tests (contracts/generator-engine.md §8 binding; SC-001…
 * SC-006). CI-only per owner policy — the Vitest suite never runs locally.
 *
 * Covers the US1 slice (T007): drain-to-zero + starved + tap-resume (SC-001),
 * watch-the-drain, partial-burn proportionality, never-negative clamp,
 * SC-004 (3 generators starve a 20-coal stock ≤ 7 s), tap flatness (FR-001/
 * FR-012 — no RNG, no clamp, no vein spend), same-reference no-ops,
 * seeded-replay determinism (SC-006), the SC-005 save round-trip +
 * malformed-slice degradation (console.warn spy), the T011 rate
 * helpers (burn/made per second, ZERO made when starved — SC-002/SC-004),
 * and the T014 price/purchase cases (curve exactness 15/17.25/19.8375,
 * exact deduct, same-ref reject below price, affordable AT equality —
 * SC-003).
 *
 * Engine purity gates (Constitution IV): no Math.random()/Date.now() under
 * src/engine/ — elapsed is an INPUT everywhere below.
 */
import { describe, expect, it, vi, afterEach } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { settleGenerators, applyTap, isGeneratorStarved, generatorBurnPerSec, powerMadePerSec, generatorPrice, buyGenerator } from "../../../src/engine/power";
import { serialize, deserialize } from "../../../src/engine/save/schema";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1700000000000;
const gen = miningContent.generators[0];
const fuelId = gen.fuelOreId;
const starterCount = miningContent.tuning.starterGenerators;

/** Fresh seeded game: starterCoalGrant coal + starterGenerators owned. */
function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

/** Set the fuel channel's stock, leaving every other channel untouched. */
function withFuel(state: MiningState, amount: Decimal): MiningState {
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [fuelId]: amount },
    },
  };
}

/** Set the generator count (bounded native counter). */
function withCount(state: MiningState, count: number): MiningState {
  return { ...state, mine: { ...state.mine, power: { generatorCount: count } } };
}

/** Σ remaining over one site — the vein-spend inertness probe. */
function siteRemainingTotal(state: MiningState, siteId: string): string {
  const remaining = state.mine.sites[siteId]?.remaining ?? {};
  return Object.values(remaining).reduce((a, x) => a.add(x), ZERO).toString();
}

describe("settleGenerators — drain, clamp, starvation (SC-001/SC-004)", () => {
  it("(a) drains a fresh 20-coal stock to EXACTLY zero in 20 s, starved, never negative", () => {
    const state = fresh();
    expect(state.mine.inventory[fuelId].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.toString(),
    );
    const next = settleGenerators(state, miningContent, 20_000);
    expect(next.mine.inventory[fuelId].eq(0)).toBe(true);
    expect(isGeneratorStarved(next, miningContent)).toBe(true);
  });

  it("(b) tap-resume: 5 taps from starved restore coal and the burn resumes at 1/s", () => {
    let state = settleGenerators(fresh(), miningContent, 20_000); // starved, coal 0
    expect(isGeneratorStarved(state, miningContent)).toBe(true);
    for (let i = 0; i < 5; i++) state = applyTap(state, miningContent);
    expect(state.mine.inventory[fuelId].toString()).toBe("5");
    expect(isGeneratorStarved(state, miningContent)).toBe(false);
    const burned = settleGenerators(state, miningContent, 1_000);
    expect(burned.mine.inventory[fuelId].toString()).toBe("4");
    expect(isGeneratorStarved(burned, miningContent)).toBe(false);
  });

  it("(c) watch-the-drain: coal > 0 + a running generator falls 1/s per generator", () => {
    const state = withFuel(fresh(), d(20));
    const next = settleGenerators(state, miningContent, 5_000);
    expect(next.mine.inventory[fuelId].toString()).toBe("15");
  });

  it("(d) partial-burn proportionality: demand over stock burns the whole stock, reports starved", () => {
    const state = withFuel(fresh(), d(3));
    const next = settleGenerators(state, miningContent, 10_000); // demand 10 > stock 3
    expect(next.mine.inventory[fuelId].eq(0)).toBe(true);
    expect(isGeneratorStarved(next, miningContent)).toBe(true);
    // Continuous, no cliff between "full" and "zero": a settle just under
    // the stock leaves the exact Decimal remainder.
    const tight = settleGenerators(withFuel(fresh(), d(5)), miningContent, 4_999);
    expect(tight.mine.inventory[fuelId].toString()).toBe("0.001");
    expect(isGeneratorStarved(tight, miningContent)).toBe(false);
  });

  it("(e) never-negative clamp: a settle far larger than the stock leaves EXACTLY d(0)", () => {
    const state = withFuel(fresh(), d(1));
    const next = settleGenerators(state, miningContent, 3_600_000); // 1 h, demand 3600
    expect(next.mine.inventory[fuelId].toString()).toBe("0");
    expect(isGeneratorStarved(next, miningContent)).toBe(true);
  });

  it("(f) SC-004: 3 generators, no income — a 20-coal stock starves in ≤ 7 s", () => {
    const state = withCount(fresh(), 3);
    expect(settleGenerators(state, miningContent, 6_000).mine.inventory[fuelId].toString()).toBe("2");
    const next = settleGenerators(state, miningContent, 7_000); // demand 21 > 20
    expect(next.mine.inventory[fuelId].eq(0)).toBe(true);
    expect(isGeneratorStarved(next, miningContent)).toBe(true);
  });

  it("(h) same-reference no-ops: elapsedMs ≤ 0 and generatorCount ≤ 0 return the SAME state", () => {
    const state = fresh();
    expect(settleGenerators(state, miningContent, 0)).toBe(state);
    expect(settleGenerators(state, miningContent, -100)).toBe(state);
    const empty = withCount(state, 0);
    expect(settleGenerators(empty, miningContent, 1_000)).toBe(empty);
  });

  it("(i) determinism (SC-006): a seeded replay reproduces exact burn outcomes", () => {
    const replay = (): string[] => {
      let state = fresh();
      const out: string[] = [];
      state = settleGenerators(state, miningContent, 5_000);
      state = applyTap(state, miningContent);
      state = settleGenerators(withCount(state, 2), miningContent, 3_000);
      out.push(state.mine.inventory[fuelId].toString());
      out.push(isGeneratorStarved(state, miningContent) ? "starved" : "fuelled");
      return out;
    };
    expect(replay()).toEqual(replay());
  });
});

describe("applyTap — flat income inertness (FR-001/FR-012)", () => {
  it("(g) adds exactly tapYield.qty with no RNG, clamp, vein spend or clock touch", () => {
    const state = fresh();
    const next = applyTap(state, miningContent);
    expect(next.mine.inventory[fuelId].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.add(miningContent.tuning.tapYield.qty).toString(),
    );
    // RNG byte-identical (no draws on the tap path).
    expect(next.rng.seed).toBe(state.rng.seed);
    expect(next.rng.counter).toBe(state.rng.counter);
    // No vein spend: every site's remaining total is untouched.
    for (const siteId of Object.keys(state.mine.sites)) {
      expect(siteRemainingTotal(next, siteId)).toBe(siteRemainingTotal(state, siteId));
    }
    // Settlement anchor untouched.
    expect(next.lastTick).toBe(state.lastTick);
  });

  it("(g) never clamps at a full backpack (FR-012 — coal has no storage limit this row)", () => {
    const base = fresh();
    const state = { ...base, mine: { ...base.mine, backpackCapacity: ZERO } };
    const next = applyTap(state, miningContent);
    expect(next.mine.inventory[fuelId].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.add(miningContent.tuning.tapYield.qty).toString(),
    );
  });
});

describe("rate helpers — display layer (T011; SC-002/SC-004)", () => {
  it("generatorBurnPerSec = count × burnPerSec — 1 with one generator, 3 with three (SC-004)", () => {
    expect(generatorBurnPerSec(fresh(), miningContent).toString()).toBe(
      d(starterCount).mul(gen.burnPerSec).toString(),
    );
    expect(generatorBurnPerSec(withCount(fresh(), 3), miningContent).toString()).toBe(
      d(3).mul(gen.burnPerSec).toString(),
    );
  });

  it("powerMadePerSec = count × powerPerSec when fuelled — 2 with one generator", () => {
    expect(powerMadePerSec(fresh(), miningContent).toString()).toBe(
      d(starterCount).mul(gen.powerPerSec).toString(),
    );
  });

  it("powerMadePerSec reads ZERO when starved (US2 scenario 2 — made 0 + visible starvation)", () => {
    const starved = withFuel(fresh(), ZERO);
    expect(isGeneratorStarved(starved, miningContent)).toBe(true);
    expect(powerMadePerSec(starved, miningContent).toString()).toBe("0");
  });

  it("pure + same-input stable: repeated calls never mutate state or drift", () => {
    const state = withFuel(withCount(fresh(), 3), d(7));
    const before = state.mine.inventory[fuelId].toString();
    const burnExpected = d(3).mul(gen.burnPerSec).toString();
    const madeExpected = d(3).mul(gen.powerPerSec).toString();
    for (let i = 0; i < 3; i++) {
      expect(generatorBurnPerSec(state, miningContent).toString()).toBe(burnExpected);
      expect(powerMadePerSec(state, miningContent).toString()).toBe(madeExpected);
    }
    expect(state.mine.inventory[fuelId].toString()).toBe(before);
  });
});

describe("generator price + purchase (T014; SC-003/SC-004)", () => {
  /** The §4 curve through the SAME wrapper ops — never a float literal. */
  const priceAt = (k: number) => gen.basePrice.mul(d(gen.priceGrowth).pow(k));

  it("(a) price exactness at seed, after one purchase, after two", () => {
    expect(priceAt(0).toString()).toBe("15");
    expect(generatorPrice(miningContent, starterCount).toString()).toBe(priceAt(0).toString());
    expect(generatorPrice(miningContent, starterCount + 1).toString()).toBe(priceAt(1).toString());
    expect(generatorPrice(miningContent, starterCount + 2).toString()).toBe(priceAt(2).toString());
    // The k-clamp: a count at or below the starter count never discounts.
    expect(generatorPrice(miningContent, 0).toString()).toBe(priceAt(0).toString());
  });

  it("(b) purchase success: coal deducts the price EXACTLY, count rises, next price rises", () => {
    const state = withFuel(fresh(), d(40));
    const price = generatorPrice(miningContent, starterCount);
    const next = buyGenerator(state, miningContent);
    expect(next.mine.inventory[fuelId].toString()).toBe(d(40).sub(price).toString());
    expect(next.mine.power?.generatorCount).toBe(starterCount + 1);
    expect(generatorPrice(miningContent, starterCount + 1).gt(price)).toBe(true);
  });

  it("(c) reject below price: SAME state reference, nothing spent", () => {
    const state = withFuel(fresh(), priceAt(0).sub(d(1))); // one coal short
    expect(buyGenerator(state, miningContent)).toBe(state);
  });

  it("(d) affordable AT equality: a stock of exactly the price succeeds (no float drift)", () => {
    const state = withFuel(fresh(), priceAt(0)); // 15 exactly — the first purchase price
    const next = buyGenerator(state, miningContent);
    expect(next.mine.inventory[fuelId].toString()).toBe("0");
    expect(next.mine.power?.generatorCount).toBe(starterCount + 1);
  });
});

describe("SC-005 — save round-trip + malformed-slice degradation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("coal stock and generator count survive serialize → deserialize", () => {
    let state = withCount(fresh(), 2);
    state = withFuel(state, d(7));
    const back = deserialize(serialize(state));
    expect(back.mine.inventory[fuelId].toString()).toBe("7");
    expect(back.mine.power?.generatorCount).toBe(2);
  });

  it("well-formed fractional count truncates (prestige-points precedent)", () => {
    const raw = serialize(fresh());
    raw.mine.power = { generatorCount: 2.9 };
    const back = deserialize(raw);
    expect(back.mine.power?.generatorCount).toBe(2);
  });

  it.each([
    ["negative", { generatorCount: -1 }],
    ["non-finite", { generatorCount: "abc" }],
    ["non-object", 42],
  ])("malformed power slice (%s) degrades to the starter count + console.warn, never throws", (_label, bad) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = serialize(fresh());
    (raw.mine as { power?: unknown }).power = bad;
    const back = deserialize(raw);
    expect(back.mine.power?.generatorCount).toBe(starterCount);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });

  it("absent power slice degrades to the starter count + console.warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = serialize(fresh());
    delete (raw.mine as { power?: unknown }).power;
    const back = deserialize(raw);
    expect(back.mine.power?.generatorCount).toBe(starterCount);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });
});