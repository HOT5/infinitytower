import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { createInitialState } from "../../src/engine/state";
import {
  zoneAverageDrop,
  zoneEnemyRoster,
  zonePreview,
  zoneProgress,
  zoneRecommendedStats,
} from "../../src/engine/preview";
import { d } from "../../src/lib/decimal";
import type { GameState } from "../../src/engine/model";

/** A fresh dao on Floor 0 / Zone 1 (position 0/0/0, no cleared zones). */
function freshState(): GameState {
  return createInitialState(content, 0);
}

describe("zoneProgress (US3)", () => {
  it("reports the current zone's partial progress from the player position", () => {
    const base = freshState();
    const state: GameState = {
      ...base,
      position: { floorIndex: 0, zoneIndex: 0, enemyIndex: 1 },
    };
    // f0-z1 has 3 enemies; enemyIndex 1 ⇒ 1 defeated, 2 left.
    expect(zoneProgress(state, 0, 0, content)).toEqual({
      total: 3,
      defeated: 1,
      remaining: 2,
      cleared: false,
    });
  });

  it("reports a cleared zone as fully defeated", () => {
    const base = freshState();
    const state: GameState = { ...base, clearedZones: [...base.clearedZones, "f0-z1"] };
    expect(zoneProgress(state, 0, 0, content)).toEqual({
      total: 3,
      defeated: 3,
      remaining: 0,
      cleared: true,
    });
  });

  it("reports zero progress for a non-current, uncleared zone", () => {
    const state = freshState(); // position is f0 / z0
    const p = zoneProgress(state, 0, 1, content); // f0-z2 (not current, not cleared)
    expect(p.defeated).toBe(0);
    expect(p.remaining).toBe(p.total);
    expect(p.cleared).toBe(false);
  });

  it("keeps defeated + remaining === total for every case", () => {
    const base = freshState();
    const state: GameState = {
      ...base,
      position: { floorIndex: 0, zoneIndex: 0, enemyIndex: 2 },
    };
    const p = zoneProgress(state, 0, 0, content);
    expect(p.defeated + p.remaining).toBe(p.total);
  });

  it("returns zeros for out-of-range indices (no throw)", () => {
    const state = freshState();
    expect(zoneProgress(state, 99, 99, content)).toEqual({
      total: 0,
      defeated: 0,
      remaining: 0,
      cleared: false,
    });
  });
});

describe("zoneEnemyRoster (US4)", () => {
  it("groups enemies by type with min–max effective stats and counts", () => {
    // f0-z1: Dust Wisp (grunt L1, L2) + Pebble Imp (grunt L3); grunt mults are 1/1/1.
    const roster = zoneEnemyRoster(0, 0, content);
    expect(roster.map((r) => r.name)).toEqual(["Dust Wisp", "Pebble Imp"]);
    const [dust, pebble] = roster;
    expect(dust.count).toBe(2);
    expect(dust.minHp.toString()).toBe("20");
    expect(dust.maxHp.toString()).toBe("40");
    expect(dust.minAttack.toString()).toBe("4");
    expect(dust.maxAttack.toString()).toBe("8");
    expect(dust.minDefence.toString()).toBe("2");
    expect(dust.maxDefence.toString()).toBe("4");
    expect(pebble.count).toBe(1);
    expect(pebble.maxHp.toString()).toBe("60");
  });

  it("keeps min ≤ max and Σcount === enemy count for every zone", () => {
    for (let fi = 0; fi < content.tower.floors.length; fi++) {
      const floor = content.tower.floors[fi];
      for (let zi = 0; zi < floor.zones.length; zi++) {
        const roster = zoneEnemyRoster(fi, zi, content);
        const total = roster.reduce((n, r) => n + r.count, 0);
        expect(total).toBe(floor.zones[zi].encounter?.enemies.length);
        for (const r of roster) {
          expect(r.minHp.lte(r.maxHp)).toBe(true);
          expect(r.minAttack.lte(r.maxAttack)).toBe(true);
          expect(r.minDefence.lte(r.maxDefence)).toBe(true);
        }
      }
    }
  });
});

describe("zoneAverageDrop (US4)", () => {
  it("equals the mean of the existing reward formulas (FR-019)", () => {
    const enemies = content.tower.floors[0].zones[0].encounter?.enemies ?? [];
    const n = enemies.length;
    let xp = d(0);
    let st = d(0);
    for (const e of enemies) {
      xp = xp.add(e.xpReward.min);
      st = st.add(e.stonesReward.min);
    }
    const drop = zoneAverageDrop(0, 0, content);
    expect(drop.avgXp.toString()).toBe(xp.div(n).round().toString());
    expect(drop.avgStones.toString()).toBe(st.div(n).round().toString());
    // Concrete: (5+10+15)/3 = 10 XP; (2+4+6)/3 = 4 stones.
    expect(drop.avgXp.toString()).toBe("10");
    expect(drop.avgStones.toString()).toBe("4");
  });

  it("returns zero for an out-of-range zone", () => {
    const drop = zoneAverageDrop(99, 99, content);
    expect(drop.avgXp.toString()).toBe("0");
    expect(drop.avgStones.toString()).toBe("0");
  });
});

describe("zoneRecommendedStats (US4)", () => {
  it("derives target stats from the toughest enemy (closed forms)", () => {
    // f0-z1 toughest = Pebble Imp L3 (HP 60, ATK 12, DEF 6), k = 100.
    // defence = 6; attack = ceil((60/5)·106/100) = ceil(12.72) = 13;
    // hp = ceil(damage(12,6)·5) = ceil(11·5) = 55.
    const rec = zoneRecommendedStats(0, 0, content);
    expect(rec.defence.toString()).toBe("6");
    expect(rec.attack.toString()).toBe("13");
    expect(rec.hp.toString()).toBe("55");
  });

  it("returns zero stats for an out-of-range zone", () => {
    expect(zoneRecommendedStats(99, 99, content).attack.toString()).toBe("0");
  });
});

describe("zonePreview (US4)", () => {
  it("includes quantity and reward ranges for dynamic zones", () => {
    const preview = zonePreview(freshState(), 0, 0, content);
    expect(preview.quantity).toEqual({ min: 3, max: 3 });
    const dust = preview.roster.find((entry) => entry.name === "Dust Wisp");
    expect(dust?.minXpReward.toString()).toBe("5");
    expect(dust?.maxXpReward.toString()).toBe("10");
    expect(dust?.minStonesReward.toString()).toBe("2");
    expect(dust?.maxStonesReward.toString()).toBe("4");
  });

  it("shows reused enemy names with zone-specific ranges", () => {
    const first = zonePreview(freshState(), 0, 0, content).roster.find(
      (entry) => entry.name === "Pebble Imp",
    );
    const second = zonePreview(freshState(), 0, 1, content).roster.find(
      (entry) => entry.name === "Pebble Imp",
    );

    expect(first?.maxHp.toString()).toBe("60");
    expect(second?.maxHp.toString()).toBe("112");
  });

  it("is deterministic and still informs for a locked zone", () => {
    const state = freshState();
    const a = zonePreview(state, 2, 0, content); // Echo Gallery is locked from a fresh save
    const b = zonePreview(state, 2, 0, content);
    expect(a.unlocked).toBe(false);
    expect(a).toEqual(b); // deterministic — no randomness
    expect(a.roster.length).toBeGreaterThan(0); // preview still shown for locked zones
  });
});
