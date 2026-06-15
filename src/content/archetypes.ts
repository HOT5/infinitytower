import type { EnemyArchetype } from "../engine/model";

/**
 * Enemy archetypes (declarative data, Constitution II / FR-020): named base-stat
 * templates an enemy references. Multipliers default to 1, so `grunt` reproduces the
 * spec's worked example tables exactly. Ids are stable references — never rename/reuse.
 *
 * Effective enemy stats derive from (archetype × floor × zone × level) in engine/combat.
 */
export const archetypes: EnemyArchetype[] = [
  {
    id: "grunt",
    name: "Tower Grunt",
    // 1/1/1 baseline (matches contracts/formulas.md Table E).
  },
  {
    id: "brute",
    name: "Stone Brute",
    hpMul: 1.6,
    attackMul: 1.2,
    defenceMul: 1.3,
  },
  {
    id: "skirmisher",
    name: "Swift Skirmisher",
    hpMul: 0.8,
    attackMul: 1.4,
    defenceMul: 0.7,
  },
];
