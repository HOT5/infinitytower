/**
 * Luck biases the yield roll toward the top of its range without ever exceeding
 * the authored maximum (022 FR-005 / SC-004). Deterministic: fixed seeds, so the
 * averages are reproducible.
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { rollDecimal, createRng } from "../../../src/engine/rng";

const YIELD_MIN = d(1);
const YIELD_MAX = d(80);
const N = 2000;

/** Sum N seeded yield rolls at a fixed luck; returns [sum, maxSeen]. */
function sample(luck: number): { avg: number; max: number } {
  let rng = createRng("luck-bias-seed");
  let sum = 0;
  let max = 0;
  for (let i = 0; i < N; i++) {
    const roll = rollDecimal(rng, YIELD_MIN, YIELD_MAX, d(luck));
    const v = roll.value.toNumber();
    sum += v;
    if (v > max) max = v;
    rng = roll.rng;
  }
  return { avg: sum / N, max };
}

describe("luck yield bias (SC-004)", () => {
  it("no roll ever exceeds the authored maximum, at any luck", () => {
    for (const luck of [0, 0.25, 0.5, 1]) {
      expect(sample(luck).max).toBeLessThanOrEqual(YIELD_MAX.toNumber());
    }
  });

  it("higher luck yields a measurably higher average", () => {
    const low = sample(0).avg;
    const high = sample(1).avg;
    expect(high).toBeGreaterThan(low);
  });

  it("neutral luck (0) is roughly centered in the range", () => {
    const { avg } = sample(0);
    const mid = (YIELD_MIN.toNumber() + YIELD_MAX.toNumber()) / 2;
    // Within 15% of the midpoint over 2000 samples.
    expect(Math.abs(avg - mid)).toBeLessThan(mid * 0.15);
  });
});
