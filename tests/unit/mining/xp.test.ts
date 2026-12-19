/**
 * Mining XP curve (036, SC-004 / contracts/mining-xp.md §3): pinned RS
 * checkpoints (0 / 83 / 13,034,431), level boundaries (82 → 1, 83 → 2),
 * the level-99 cap (MAX, nextLevelXp null, XP keeps accumulating beyond),
 * monotone thresholds, and purity/determinism.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  LEVEL_XP,
  MAX_LEVEL,
  miningLevelFromXp,
  xpForLevel,
  xpProgress,
} from "../../../src/engine/mining/xp";

describe("LEVEL_XP — pinned RuneScape checkpoints (FR-010/SC-004)", () => {
  it("level 1 = 0, level 2 = 83, level 99 = 13,034,431", () => {
    expect(LEVEL_XP[1]).toBe(0);
    expect(LEVEL_XP[2]).toBe(83);
    expect(LEVEL_XP[99]).toBe(13_034_431);
  });

  it("thresholds are strictly monotone from level 2 up", () => {
    for (let l = 2; l <= MAX_LEVEL; l++) {
      expect(LEVEL_XP[l]).toBeGreaterThan(LEVEL_XP[l - 1]);
    }
  });
});

describe("miningLevelFromXp — boundaries", () => {
  it("82 XP → level 1; 83 XP → level 2", () => {
    expect(miningLevelFromXp(d(82))).toBe(1);
    expect(miningLevelFromXp(d(83))).toBe(2);
  });

  it("0 XP → level 1 (table floor); below-first-threshold XP never drops below 1", () => {
    expect(miningLevelFromXp(d(0))).toBe(1);
  });

  it("just under the level-99 threshold stays 98", () => {
    expect(miningLevelFromXp(d(LEVEL_XP[99] - 1))).toBe(98);
  });

  it("XP above the level-99 threshold keeps level 99 (virtual headroom)", () => {
    expect(miningLevelFromXp(d(LEVEL_XP[99]))).toBe(99);
    expect(miningLevelFromXp(d("1e30"))).toBe(99);
  });
});

describe("xpProgress — display helper", () => {
  it("intoLevel = xp − threshold; nextLevelXp = next threshold mid-level", () => {
    const p = xpProgress(d(100));
    expect(p.level).toBe(2);
    expect(p.intoLevel.eq(d(17))).toBe(true); // 100 − 83
    expect(p.nextLevelXp!.eq(xpForLevel(3))).toBe(true);
  });

  it("at level 99 nextLevelXp is null (UI shows MAX)", () => {
    const p = xpProgress(d(LEVEL_XP[99]));
    expect(p.level).toBe(99);
    expect(p.nextLevelXp).toBeNull();
    expect(p.intoLevel.eq(d(0))).toBe(true);
  });
});

describe("xpForLevel — clamped lookup", () => {
  it("1 and 99 map to their pinned thresholds; out-of-range clamps", () => {
    expect(xpForLevel(1).eq(d(0))).toBe(true);
    expect(xpForLevel(99).eq(d(13_034_431))).toBe(true);
    expect(xpForLevel(0).eq(d(0))).toBe(true);
    expect(xpForLevel(150).eq(d(13_034_431))).toBe(true);
  });
});

describe("purity — deterministic by construction (Constitution IV)", () => {
  it("repeated calls return identical results; the table is frozen", () => {
    const xp = d("12345.6789");
    expect(miningLevelFromXp(xp)).toBe(miningLevelFromXp(d("12345.6789")));
    expect(JSON.stringify(xpProgress(xp))).toBe(JSON.stringify(xpProgress(d("12345.6789"))));
    expect(Object.isFrozen(LEVEL_XP)).toBe(true);
  });
});