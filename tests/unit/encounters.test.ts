import { describe, expect, it } from "vitest";
import { tuning } from "../../src/content/tuning";
import type { GameContent, ZoneEnemyRule } from "../../src/engine/model";
import { generateZoneRun } from "../../src/engine/encounters";
import { createRng } from "../../src/engine/rng";

const wisp: ZoneEnemyRule = {
  enemyType: "wisp",
  hp: { min: 10, max: 12 },
  attack: { min: 2, max: 4 },
  defence: { min: 1, max: 3 },
  xpReward: { min: 5, max: 8 },
  stonesReward: { min: 1, max: 2 },
};

const brute: ZoneEnemyRule = {
  enemyType: "brute",
  hp: { min: 20, max: 22 },
  attack: { min: 5, max: 7 },
  defence: { min: 4, max: 6 },
  xpReward: { min: 9, max: 12 },
  stonesReward: { min: 3, max: 4 },
};

function content(enemies: ZoneEnemyRule[] = [wisp, brute]): GameContent {
  return {
    tuning,
    archetypes: [{ id: "grunt", name: "Grunt" }],
    enemyTypes: [
      { id: "wisp", name: "Wisp", archetype: "grunt" },
      { id: "brute", name: "Brute", archetype: "grunt" },
    ],
    tower: {
      floors: [
        {
          id: "f0",
          name: "F0",
          zones: [
            {
              id: "z0",
              name: "Z0",
              encounter: { quantity: { min: 2, max: 4 }, enemies },
            },
          ],
        },
      ],
    },
  };
}

describe("generateZoneRun", () => {
  it("generates a roster within quantity bounds from eligible enemy types", () => {
    const generated = generateZoneRun(content(), 0, 0, createRng("roster"));
    expect(generated.run.roster.length).toBeGreaterThanOrEqual(2);
    expect(generated.run.roster.length).toBeLessThanOrEqual(4);
    expect(generated.run.roster.every((enemy) => ["wisp", "brute"].includes(enemy.enemyType))).toBe(
      true,
    );
  });

  it("keeps generated stats and rewards within authored ranges", () => {
    const generated = generateZoneRun(content([wisp]), 0, 0, createRng("bounds"));
    for (const enemy of generated.run.roster) {
      expect(enemy.maxHp.gte(wisp.hp.min)).toBe(true);
      expect(enemy.maxHp.lte(wisp.hp.max)).toBe(true);
      expect(enemy.attack.gte(wisp.attack.min)).toBe(true);
      expect(enemy.attack.lte(wisp.attack.max)).toBe(true);
      expect(enemy.defence.gte(wisp.defence.min)).toBe(true);
      expect(enemy.defence.lte(wisp.defence.max)).toBe(true);
      expect(enemy.xpReward.gte(wisp.xpReward.min)).toBe(true);
      expect(enemy.xpReward.lte(wisp.xpReward.max)).toBe(true);
      expect(enemy.stonesReward.gte(wisp.stonesReward.min)).toBe(true);
      expect(enemy.stonesReward.lte(wisp.stonesReward.max)).toBe(true);
    }
  });

  it("treats exact ranges as fixed values", () => {
    const exact: ZoneEnemyRule = {
      enemyType: "wisp",
      hp: { min: 10, max: 10 },
      attack: { min: 2, max: 2 },
      defence: { min: 1, max: 1 },
      xpReward: { min: 5, max: 5 },
      stonesReward: { min: 1, max: 1 },
    };
    const generated = generateZoneRun(content([exact]), 0, 0, createRng("fixed"));
    for (const enemy of generated.run.roster) {
      expect(enemy.maxHp.toString()).toBe("10");
      expect(enemy.attack.toString()).toBe("2");
      expect(enemy.defence.toString()).toBe("1");
      expect(enemy.xpReward.toString()).toBe("5");
      expect(enemy.stonesReward.toString()).toBe("1");
    }
  });

  it("reuses an enemy type across zones with zone-specific ranges", () => {
    const c = content([wisp]);
    c.tower.floors[0].zones.push({
      id: "z1",
      name: "Z1",
      encounter: {
        quantity: { min: 1, max: 1 },
        enemies: [{ ...wisp, hp: { min: 100, max: 100 }, xpReward: { min: 50, max: 50 } }],
      },
    });

    const early = generateZoneRun(c, 0, 0, createRng("same-type"));
    const later = generateZoneRun(c, 0, 1, createRng("same-type"));

    expect(early.run.roster[0].enemyType).toBe("wisp");
    expect(later.run.roster[0].enemyType).toBe("wisp");
    expect(early.run.roster[0].maxHp.toNumber()).toBeLessThan(100);
    expect(later.run.roster[0].maxHp.toString()).toBe("100");
    expect(later.run.roster[0].xpReward.toString()).toBe("50");
  });
});
