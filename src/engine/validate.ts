/**
 * Content validation (pure, FR-021). Surfaces authoring mistakes as a list of problems so
 * a broken climb never ships silently. Called at startup; an empty array means valid.
 */
import type { GameContent } from "./model";

/**
 * Validate the tower content. Returns a list of human-readable problems (empty = valid).
 */
export function validateTower(content: GameContent): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const archetypeIds = new Set(content.archetypes.map((a) => a.id));
  const enemyTypeIds = new Set((content.enemyTypes ?? []).map((e) => e.id));

  const requireUnique = (id: string, label: string): void => {
    if (seen.has(id)) {
      problems.push(`Duplicate id "${id}" (${label})`);
    } else {
      seen.add(id);
    }
  };

  const floors = content.tower.floors;
  if (floors.length === 0) {
    problems.push("Tower has no floors");
  }

  for (const enemyType of content.enemyTypes ?? []) {
    requireUnique(enemyType.id, "enemy type");
    if (!enemyType.name.trim()) {
      problems.push(`Enemy type "${enemyType.id}" has no name`);
    }
    if (!archetypeIds.has(enemyType.archetype)) {
      problems.push(`Enemy type "${enemyType.id}" references unknown archetype "${enemyType.archetype}"`);
    }
  }

  const validateNumberRange = (
    label: string,
    range: { min: number; max: number },
    allowZero: boolean,
  ): void => {
    if (!Number.isFinite(range.min) || !Number.isFinite(range.max)) {
      problems.push(`${label} has non-finite range ${range.min}..${range.max}`);
      return;
    }
    if (range.min > range.max) {
      problems.push(`${label} has invalid range ${range.min}..${range.max} (min > max)`);
    }
    if (allowZero ? range.min < 0 : range.min <= 0) {
      problems.push(`${label} has invalid minimum ${range.min}`);
    }
  };

  const validateIntRange = (label: string, range: { min: number; max: number }): void => {
    validateNumberRange(label, range, false);
    if (!Number.isInteger(range.min) || !Number.isInteger(range.max)) {
      problems.push(`${label} must use integer bounds`);
    }
  };

  floors.forEach((floor, fi) => {
    requireUnique(floor.id, `floor ${fi}`);
    if (floor.zones.length === 0) {
      problems.push(`Floor "${floor.id}" (index ${fi}) has no zones`);
    }
    floor.zones.forEach((zone, zi) => {
      requireUnique(zone.id, `zone ${fi}.${zi}`);
      if (!zone.encounter) {
        if (!zone.enemies || zone.enemies.length === 0) {
          problems.push(`Zone "${zone.id}" (${fi}.${zi}) has no enemies in its enemy pool`);
        }
        zone.enemies?.forEach((enemy, ei) => {
          requireUnique(enemy.id, `enemy ${fi}.${zi}.${ei}`);
          if (!archetypeIds.has(enemy.archetype)) {
            problems.push(`Enemy "${enemy.id}" references unknown archetype "${enemy.archetype}"`);
          }
          if (!Number.isInteger(enemy.level) || enemy.level < 1) {
            problems.push(`Enemy "${enemy.id}" has invalid level ${enemy.level} (must be integer >= 1)`);
          }
        });
        return;
      }
      validateIntRange(`Zone "${zone.id}" quantity`, zone.encounter.quantity);
      if (zone.encounter.enemies.length === 0) {
        problems.push(`Zone "${zone.id}" (${fi}.${zi}) has no enemies in its enemy pool`);
      }
      zone.encounter.enemies.forEach((rule, ei) => {
        if (content.enemyTypes && !enemyTypeIds.has(rule.enemyType)) {
          problems.push(`Zone "${zone.id}" enemy rule ${ei} references unknown enemy type "${rule.enemyType}"`);
        }
        if (rule.weight !== undefined && (!Number.isFinite(rule.weight) || rule.weight <= 0)) {
          problems.push(`Zone "${zone.id}" enemy rule ${ei} has invalid weight ${rule.weight}`);
        }
        validateNumberRange(`Zone "${zone.id}" enemy rule ${ei} HP`, rule.hp, false);
        validateNumberRange(`Zone "${zone.id}" enemy rule ${ei} attack`, rule.attack, false);
        validateNumberRange(`Zone "${zone.id}" enemy rule ${ei} defence`, rule.defence, false);
        validateNumberRange(`Zone "${zone.id}" enemy rule ${ei} XP reward`, rule.xpReward, true);
        validateNumberRange(`Zone "${zone.id}" enemy rule ${ei} Spirit Stone reward`, rule.stonesReward, true);
      });
    });
  });

  return problems;
}
