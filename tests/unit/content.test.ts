import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { tuning } from "../../src/content/tuning";
import type { EnemyArchetype, EnemyDef, GameContent, ZoneDef } from "../../src/engine/model";
import { validateTower } from "../../src/engine/validate";

const grunt: EnemyArchetype = { id: "grunt", name: "Grunt" };

function makeContent(zones: ZoneDef[]): GameContent {
  return {
    tuning,
    archetypes: [grunt],
    tower: { floors: [{ id: "f0", name: "Floor", zones }] },
  };
}

const enemy = (id: string, level = 1, archetype = "grunt"): EnemyDef => ({
  id,
  name: id,
  archetype,
  level,
});

const zone = (id: string, enemies: EnemyDef[]): ZoneDef => ({ id, name: id, enemies });

describe("validateTower (FR-021)", () => {
  it("accepts the real seed content", () => {
    expect(validateTower(content)).toEqual([]);
  });

  it("flags an empty tower", () => {
    const problems = validateTower({ tuning, archetypes: [grunt], tower: { floors: [] } });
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
    const problems = validateTower(makeContent([zone("z1", [enemy("dup"), enemy("dup")])]));
    expect(problems.join(" ")).toMatch(/duplicate id "dup"/i);
  });

  it("flags an unknown archetype reference", () => {
    const problems = validateTower(makeContent([zone("z1", [enemy("e1", 1, "ghost")])]));
    expect(problems.join(" ")).toMatch(/unknown archetype "ghost"/i);
  });

  it("flags an invalid level (< 1 or non-integer)", () => {
    const zero = validateTower(makeContent([zone("z1", [enemy("e1", 0)])]));
    expect(zero.join(" ")).toMatch(/invalid level/i);
    const frac = validateTower(makeContent([zone("z2", [enemy("e2", 1.5)])]));
    expect(frac.join(" ")).toMatch(/invalid level/i);
  });
});

describe("content cardinality (US4, SC-004 — no fixed counts)", () => {
  it("accepts a floor with 1 zone and a floor with 7 zones", () => {
    const sevenZones = Array.from({ length: 7 }, (_, i) =>
      zone(`z${i}`, [enemy(`z${i}-e0`, i + 1)]),
    );
    const cnt: GameContent = {
      tuning,
      archetypes: [grunt],
      tower: {
        floors: [
          { id: "fa", name: "One Zone", zones: [zone("fa-z0", [enemy("fa-e0")])] },
          { id: "fb", name: "Seven Zones", zones: sevenZones },
        ],
      },
    };
    expect(validateTower(cnt)).toEqual([]);
    expect(cnt.tower.floors[0].zones).toHaveLength(1);
    expect(cnt.tower.floors[1].zones).toHaveLength(7);
  });

  it("accepts a zone with 2 enemies and a zone with 30 enemies", () => {
    const thirty = Array.from({ length: 30 }, (_, i) => enemy(`big-e${i}`, i + 1));
    const cnt = makeContent([zone("small", [enemy("s-e0"), enemy("s-e1")]), zone("big", thirty)]);
    expect(validateTower(cnt)).toEqual([]);
    expect(cnt.tower.floors[0].zones[1].enemies).toHaveLength(30);
  });
});
