import { describe, expect, it } from "vitest";
import { d } from "../../../src/engine/next/decimal";
import { createRng, nextRng, rollDecimal, rollInt } from "../../../src/engine/next/rng";

describe("next rng port", () => {
  it("preserves nextRng test vectors", () => {
    let rng = createRng("steam-0");
    const values: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      const roll = nextRng(rng);
      values.push(roll.value);
      rng = roll.rng;
    }
    expect(values).toEqual([0.607038103044033, 0.7793960783164948, 0.49876887118443847]);
    expect(rng).toEqual({ seed: "steam-0", counter: 3 });
  });

  it("preserves rollInt test vectors", () => {
    let rng = createRng("bounds");
    const values: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      const roll = rollInt(rng, 2, 5);
      values.push(roll.value);
      rng = roll.rng;
    }
    expect(values).toEqual([2, 2, 5]);
    expect(rollInt(createRng("fixed"), 3, 3).value).toBe(3);
    expect(() => rollInt(createRng("bad"), 5, 2)).toThrow();
  });

  it("preserves rollDecimal test vectors and luck clamp", () => {
    let rng = createRng("decimal");
    const values: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const roll = rollDecimal(rng, d(10), d(18), d(0));
      values.push(roll.value.toString());
      rng = roll.rng;
    }
    expect(values).toEqual(["14", "12", "13"]);
    expect(rollDecimal(createRng("luck"), d(10), d(18), d(999)).value.toString()).toBe("18");
    expect(() => rollDecimal(createRng("bad"), d(18), d(10))).toThrow();
  });
});
