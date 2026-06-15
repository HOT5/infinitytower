import { describe, expect, it } from "vitest";
import { tuning } from "../../src/content/tuning";
import type { GameContent, ZoneEnemyRule } from "../../src/engine/model";
import { validateTower } from "../../src/engine/validate";

const baseRule: ZoneEnemyRule = {
  enemyType: "wisp",
  hp: { min: 10, max: 10 },
  attack: { min: 2, max: 2 },
  defence: { min: 1, max: 1 },
  xpReward: { min: 1, max: 1 },
  stonesReward: { min: 0, max: 0 },
};

function content(rule: ZoneEnemyRule = baseRule): GameContent {
  return {
    tuning,
    archetypes: [{ id: "grunt", name: "Grunt" }],
    enemyTypes: [{ id: "wisp", name: "Wisp", archetype: "grunt" }],
    tower: {
      floors: [
        {
          id: "f0",
          name: "F0",
          zones: [
            {
              id: "z0",
              name: "Z0",
              encounter: { quantity: { min: 1, max: 1 }, enemies: [rule] },
            },
          ],
        },
      ],
    },
  };
}

describe("dynamic content validation", () => {
  it("accepts a valid dynamic encounter", () => {
    expect(validateTower(content())).toEqual([]);
  });

  it("rejects empty enemy pools", () => {
    const c = content();
    c.tower.floors[0].zones[0].encounter!.enemies = [];
    expect(validateTower(c).join(" ")).toMatch(/enemy pool/i);
  });

  it("rejects unknown enemy types", () => {
    expect(validateTower(content({ ...baseRule, enemyType: "ghost" })).join(" ")).toMatch(
      /unknown enemy type/i,
    );
  });

  it("rejects inverted quantity and stat ranges", () => {
    const c = content({ ...baseRule, hp: { min: 10, max: 5 } });
    c.tower.floors[0].zones[0].encounter!.quantity = { min: 3, max: 1 };
    const problems = validateTower(c).join(" ");
    expect(problems).toMatch(/quantity/i);
    expect(problems).toMatch(/HP/i);
  });

  it("rejects invalid weights and non-positive combat values", () => {
    const problems = validateTower({
      ...content({ ...baseRule, weight: 0, attack: { min: 0, max: 1 } }),
    }).join(" ");
    expect(problems).toMatch(/weight/i);
    expect(problems).toMatch(/attack/i);
  });

  it("accepts both exact fixed-style and variable dynamic ranges", () => {
    expect(validateTower(content())).toEqual([]);
    expect(
      validateTower(
        content({
          ...baseRule,
          hp: { min: 10, max: 20 },
          xpReward: { min: 1, max: 5 },
        }),
      ),
    ).toEqual([]);
  });
});
