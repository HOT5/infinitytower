import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { tuning } from "../../src/content/tuning";
import type { EnemyArchetype, GameContent, ZoneDef, ZoneEnemyRule } from "../../src/engine/model";
import { validateTower } from "../../src/engine/validate";

const grunt: EnemyArchetype = { id: "grunt", name: "Grunt" };

const baseRule = (enemyType = "fixture-enemy"): ZoneEnemyRule => ({
  enemyType,
  hp: { min: 10, max: 10 },
  attack: { min: 2, max: 2 },
  defence: { min: 1, max: 1 },
  xpReward: { min: 1, max: 1 },
  stonesReward: { min: 0, max: 0 },
});

function makeContent(zones: ZoneDef[]): GameContent {
  return {
    tuning,
    archetypes: [grunt],
    enemyTypes: [{ id: "fixture-enemy", name: "Fixture Enemy", archetype: "grunt" }],
    tower: { floors: [{ id: "f0", name: "Floor", zones }] },
  };
}

const zone = (id: string, enemies: ZoneEnemyRule[]): ZoneDef => ({
  id,
  name: id,
  encounter: { quantity: { min: enemies.length || 1, max: enemies.length || 1 }, enemies },
});

describe("validateTower (FR-021)", () => {
  it("accepts the real seed content", () => {
    expect(validateTower(content)).toEqual([]);
  });

  it("flags an empty tower", () => {
    const problems = validateTower({
      tuning,
      archetypes: [grunt],
      enemyTypes: [{ id: "fixture-enemy", name: "Fixture Enemy", archetype: "grunt" }],
      tower: { floors: [] },
    });
    expect(problems.join(" ")).toMatch(/no floors/i);
  });

  it("flags an empty floor (no zones)", () => {
    const problems = validateTower(makeContent([]));
    expect(problems.join(" ")).toMatch(/no zones/i);
  });

  it("flags an empty zone (no enemies)", () => {
    const problems = validateTower(makeContent([zone("z1", [])]));
    expect(problems.join(" ")).toMatch(/no enemies/i);
  });

  it("flags a duplicate id", () => {
    const problems = validateTower({
      tuning,
      archetypes: [grunt],
      enemyTypes: [
        { id: "dup", name: "Duplicate A", archetype: "grunt" },
        { id: "dup", name: "Duplicate B", archetype: "grunt" },
      ],
      tower: { floors: [{ id: "f0", name: "Floor", zones: [zone("z1", [baseRule("dup")])] }] },
    });
    expect(problems.join(" ")).toMatch(/duplicate id "dup"/i);
  });

  it("flags an unknown archetype reference", () => {
    const problems = validateTower({
      tuning,
      archetypes: [grunt],
      enemyTypes: [{ id: "fixture-enemy", name: "Fixture Enemy", archetype: "ghost" }],
      tower: { floors: [{ id: "f0", name: "Floor", zones: [zone("z1", [baseRule()])] }] },
    });
    expect(problems.join(" ")).toMatch(/unknown archetype "ghost"/i);
  });

  it("flags invalid dynamic ranges", () => {
    const problems = validateTower(makeContent([zone("z1", [{ ...baseRule(), hp: { min: 5, max: 1 } }])]))
      .join(" ");
    expect(problems).toMatch(/invalid range/i);
  });
});

describe("content cardinality (US4, SC-004 — no fixed counts)", () => {
  it("accepts a floor with 1 zone and a floor with 7 zones", () => {
    const sevenZones = Array.from({ length: 7 }, (_, i) =>
      zone(`z${i}`, [baseRule()]),
    );
    const cnt: GameContent = {
      tuning,
      archetypes: [grunt],
      enemyTypes: [{ id: "fixture-enemy", name: "Fixture Enemy", archetype: "grunt" }],
      tower: {
        floors: [
          { id: "fa", name: "One Zone", zones: [zone("fa-z0", [baseRule()])] },
          { id: "fb", name: "Seven Zones", zones: sevenZones },
        ],
      },
    };
    expect(validateTower(cnt)).toEqual([]);
    expect(cnt.tower.floors[0].zones).toHaveLength(1);
    expect(cnt.tower.floors[1].zones).toHaveLength(7);
  });

  it("accepts a zone with 2 enemies and a zone with 30 enemies", () => {
    const thirty = Array.from({ length: 30 }, () => baseRule());
    const cnt = makeContent([zone("small", [baseRule(), baseRule()]), zone("big", thirty)]);
    expect(validateTower(cnt)).toEqual([]);
    expect(cnt.tower.floors[0].zones[1].encounter?.enemies).toHaveLength(30);
  });
});
