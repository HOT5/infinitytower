import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { formatDecimal, xpFillPercent } from "../../src/lib/format";

describe("formatDecimal (SC-002 notation)", () => {
  it("renders small integers exactly", () => {
    expect(formatDecimal(d(0))).toBe("0");
    expect(formatDecimal(d(1))).toBe("1");
    expect(formatDecimal(d(999))).toBe("999");
  });

  it("trims trailing zeros on fractional values", () => {
    expect(formatDecimal(d("1.5"))).toBe("1.5");
    expect(formatDecimal(d("2.00"))).toBe("2");
  });

  it("uses short suffixes in the standard range", () => {
    expect(formatDecimal(d(1000))).toBe("1K");
    expect(formatDecimal(d(1500))).toBe("1.5K");
    expect(formatDecimal(d(2_000_000))).toBe("2M");
    expect(formatDecimal(d(1e12))).toBe("1T");
  });

  it("switches to scientific notation for very large magnitudes", () => {
    expect(formatDecimal(d("1e33"))).toMatch(/^1e33$/);
    expect(formatDecimal(d("1.23e45"))).toMatch(/^1\.23e45$/);
  });

  it("renders values ≥ 1e1000 compactly without NaN/Infinity", () => {
    const huge = d("1e1000");
    const out = formatDecimal(huge);
    expect(out).toBe("1e1000");
    expect(out).not.toMatch(/NaN|Infinity/);

    const beyondNative = d("1e308").mul(d("1e308")); // ~1e616
    const out2 = formatDecimal(beyondNative);
    expect(out2).not.toMatch(/NaN|Infinity/);
    expect(out2).toMatch(/e6\d\d$/);
  });

  it("handles negative values", () => {
    expect(formatDecimal(d(-5))).toBe("-5");
    expect(formatDecimal(d(-1500))).toBe("-1.5K");
  });
});

describe("xpFillPercent (feature 007 XP bar)", () => {
  it("is 0 at no progress and ~50 at half", () => {
    expect(xpFillPercent(d(0), d(100))).toBe(0);
    expect(xpFillPercent(d(50), d(100))).toBeCloseTo(50);
  });

  it("is exactly 100 when full and clamps past full", () => {
    expect(xpFillPercent(d(100), d(100))).toBe(100);
    expect(xpFillPercent(d(150), d(100))).toBe(100);
  });

  it("guards a non-positive max (returns 0, never NaN/Infinity)", () => {
    expect(xpFillPercent(d(50), d(0))).toBe(0);
    expect(xpFillPercent(d(50), d(-10))).toBe(0);
  });
});
