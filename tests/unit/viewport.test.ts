import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_UI_SIZE,
  fitScale,
  loadUISize,
  resolveUISizePreset,
  saveUISize,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  UI_SIZE_PRESETS,
} from "../../src/lib/viewport";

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

describe("fitScale — UI size factor (feature 017)", () => {
  it("is pixel-exact at each preset's native size", () => {
    // The window is large enough; the factor governs → no distortion.
    expect(fitScale(1280, 720, 1)).toBe(1); // Default
    expect(fitScale(1600, 900, 1.25)).toBe(1.25); // Large at native
    expect(fitScale(960, 540, 0.75)).toBe(0.75); // Small at native
  });

  it("is governed by min() when the window is smaller than the preset (FR-007)", () => {
    // Large factor but a window only 800×450 → scales down to fit.
    expect(fitScale(800, 450, 1.25)).toBeCloseTo(800 / STAGE_WIDTH, 10);
    expect(fitScale(800, 450, 1.25)).toBeCloseTo(0.625, 10);
  });

  it("never exceeds the factor on an oversized window", () => {
    // Abundant space, but Default must not upscale past 1.0.
    expect(fitScale(4000, 3000, 1)).toBe(1);
    // Large caps at 1.25 even on a huge window.
    expect(fitScale(4000, 3000, 1.25)).toBe(1.25);
  });

  it("is governed by the smaller axis on a non-16:9 window at any factor", () => {
    expect(fitScale(4000, 540, 1.25)).toBeCloseTo(540 / STAGE_HEIGHT, 10);
    expect(fitScale(960, 4000, 1.25)).toBeCloseTo(960 / STAGE_WIDTH, 10);
  });
});

describe("UI_SIZE_PRESETS table integrity", () => {
  it("has exactly three entries in order small, default, large", () => {
    expect(UI_SIZE_PRESETS.map((p) => p.id)).toEqual(["small", "default", "large"]);
  });

  it("every entry is 16:9 with factor === width / STAGE_WIDTH", () => {
    for (const p of UI_SIZE_PRESETS) {
      expect(p.width / p.height).toBeCloseTo(16 / 9, 10);
      expect(p.factor).toBeCloseTo(p.width / STAGE_WIDTH, 10);
      expect(p.factor).toBeCloseTo(p.height / STAGE_HEIGHT, 10);
    }
  });

  it("default has factor exactly 1.0", () => {
    const def = UI_SIZE_PRESETS.find((p) => p.id === "default");
    expect(def?.factor).toBe(1);
  });
});

describe("UI size preference persistence", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("resolveUISizePreset: valid id → that preset; unknown/null → default", () => {
    expect(resolveUISizePreset("large").id).toBe("large");
    expect(resolveUISizePreset("small").id).toBe("small");
    expect(resolveUISizePreset("bogus").id).toBe(DEFAULT_UI_SIZE);
    expect(resolveUISizePreset(null).id).toBe(DEFAULT_UI_SIZE);
    expect(resolveUISizePreset(undefined).id).toBe(DEFAULT_UI_SIZE);
  });

  it("loadUISize: absent key → default (FR-009)", () => {
    expect(loadUISize()).toBe(DEFAULT_UI_SIZE);
  });

  it("loadUISize: round-trips a saved valid id", () => {
    saveUISize("large");
    expect(loadUISize()).toBe("large");
    saveUISize("small");
    expect(loadUISize()).toBe("small");
  });

  it("loadUISize: corrupt/legacy value → default (FR-010)", () => {
    localStorage.setItem("infinity-tower/ui-size", "xx-legacy");
    expect(loadUISize()).toBe(DEFAULT_UI_SIZE);
  });

  it("never reads or writes the gameplay save key", () => {
    localStorage.setItem("infinity-tower/save", "PRESERVE_ME");
    saveUISize("large");
    loadUISize();
    expect(localStorage.getItem("infinity-tower/save")).toBe("PRESERVE_ME");
  });
});
