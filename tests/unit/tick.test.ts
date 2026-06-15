import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import { advanceTo, tick } from "../../src/engine/tick";

const NOW = 1_700_000_000_000;

/** A state owning 10 Spark Floors → 10 × 0.1 = 1 Essence/sec. */
function withFloors() {
  return {
    ...createInitialState(content, NOW),
    ownedGenerators: { "spark-floor": d(10) },
  };
}

describe("tick (US2)", () => {
  it("accrues essence deterministically over dt", () => {
    const s = withFloors(); // eps = 1/s
    const after = tick(s, 5, content);
    expect(after.essence.eq(d(5))).toBe(true);
    expect(after.stats.totalEssenceEarned.eq(d(5))).toBe(true);
  });

  it("is deterministic: identical inputs yield identical output", () => {
    const s = withFloors();
    const a = tick(s, 3.5, content);
    const b = tick(s, 3.5, content);
    expect(a.essence.eq(b.essence)).toBe(true);
  });

  it("produces no income for dt <= 0 (clock-skew guard)", () => {
    const s = withFloors();
    expect(tick(s, 0, content)).toBe(s);
    expect(tick(s, -10, content)).toBe(s);
    expect(tick(s, Number.NaN, content)).toBe(s);
  });

  it("does not mutate the input state", () => {
    const s = withFloors();
    tick(s, 10, content);
    expect(s.essence.eq(d(0))).toBe(true);
  });
});

describe("advanceTo (US2)", () => {
  it("computes dt from lastTick and advances the clock", () => {
    const s = { ...withFloors(), lastTick: NOW };
    const after = advanceTo(s, NOW + 2000, content); // +2s → +2 essence
    expect(after.essence.eq(d(2))).toBe(true);
    expect(after.lastTick).toBe(NOW + 2000);
  });

  it("clamps negative elapsed time to zero but still advances lastTick", () => {
    const s = { ...withFloors(), lastTick: NOW };
    const after = advanceTo(s, NOW - 5000, content);
    expect(after.essence.eq(d(0))).toBe(true);
    expect(after.lastTick).toBe(NOW - 5000);
  });
});
