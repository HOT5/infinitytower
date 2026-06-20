import { describe, expect, it } from "vitest";
import { fitScale, STAGE_HEIGHT, STAGE_WIDTH } from "../../src/lib/viewport";

describe("fitScale (feature 008 — fixed 1280×720 stage)", () => {
  it("is exactly 1 at the design size", () => {
    expect(fitScale(STAGE_WIDTH, STAGE_HEIGHT)).toBe(1);
  });

  it("never upscales on larger windows (pixel-exact 1:1)", () => {
    expect(fitScale(1920, 1080)).toBe(1);
    expect(fitScale(2560, 1440)).toBe(1);
    expect(fitScale(1281, 721)).toBe(1);
  });

  it("scales down uniformly on a proportionally smaller window", () => {
    // 640×360 is exactly half the design size → factor 0.5 on both axes.
    expect(fitScale(640, 360)).toBeCloseTo(0.5, 10);
  });

  it("is limited by height on a very wide (non-16:9) window", () => {
    // Abundant width, half the height → height governs the fit.
    expect(fitScale(4000, 360)).toBeCloseTo(360 / STAGE_HEIGHT, 10);
  });

  it("is limited by width on a very tall (non-16:9) window", () => {
    // Abundant height, half the width → width governs the fit.
    expect(fitScale(640, 4000)).toBeCloseTo(640 / STAGE_WIDTH, 10);
  });

  it("returns a small positive scale for tiny windows", () => {
    const s = fitScale(320, 180);
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(1);
    expect(s).toBeCloseTo(0.25, 10);
  });
});
