import { tuning } from "../../../src/content/tuning";
import type { EnemyArchetype, EnemyDef, GameContent, ZoneDef } from "../../../src/engine/model";

export const fixtureGrunt: EnemyArchetype = { id: "grunt", name: "Grunt" };

export function fixtureEnemy(id: string, level = 1, archetype = "grunt"): EnemyDef {
  return { id, name: id, archetype, level };
}

export function fixtureZone(id: string, enemies: EnemyDef[]): ZoneDef {
  return { id, name: id, enemies };
}

export function fixtureContent(zones: ZoneDef[]): GameContent {
  return {
    tuning,
    archetypes: [fixtureGrunt],
    tower: { floors: [{ id: "f0", name: "Fixture Floor", zones }] },
  };
}
