import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { createRng, nextRng, rollDecimal, rollInt } from "../../src/engine/rng";

describe("seeded RNG", () => {
  it("replays the same sequence for the same seed", () => {
    let a = createRng("same");
    let b = createRng("same");
    const valuesA: number[] = [];
    const valuesB: number[] = [];

    for (let i = 0; i < 5; i++) {
      const nextA = nextRng(a);
      const nextB = nextRng(b);
      valuesA.push(nextA.value);
      valuesB.push(nextB.value);
      a = nextA.rng;
      b = nextB.rng;
    }

    expect(valuesA).toEqual(valuesB);
    expect(a.counter).toBe(5);
  });

  it("rolls inclusive integers within bounds", () => {
    let rng = createRng("bounds");
    for (let i = 0; i < 100; i++) {
      const roll = rollInt(rng, 2, 5);
      expect(roll.value).toBeGreaterThanOrEqual(2);
      expect(roll.value).toBeLessThanOrEqual(5);
      rng = roll.rng;
    }
    expect(rollInt(createRng("fixed"), 3, 3).value).toBe(3);
  });

  it("rolls Decimal values within bounds", () => {
    let rng = createRng("decimal");
    for (let i = 0; i < 100; i++) {
      const roll = rollDecimal(rng, d(10), d(18), d(0));
      expect(roll.value.gte(10)).toBe(true);
      expect(roll.value.lte(18)).toBe(true);
      rng = roll.rng;
    }
  });

  it("clamps luck to the authored maximum", () => {
    const lucky = rollDecimal(createRng("luck"), d(10), d(18), d(999));
    expect(lucky.value.toString()).toBe("18");
  });
});
