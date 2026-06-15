/**
 * Content validation (pure, FR-021). Surfaces authoring mistakes as a list of problems so
 * a broken climb never ships silently. Called at startup; an empty array means valid.
 */
import type { GameContent } from "./model";

/**
 * Validate the tower content. Returns a list of human-readable problems (empty = valid):
 * - duplicate floor / zone / enemy ids (ids are globally unique),
 * - empty `floors`, an empty floor, or an empty zone,
 * - an enemy referencing an unknown archetype,
 * - an enemy with a non-integer or < 1 level.
 */
export function validateTower(content: GameContent): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const archetypeIds = new Set(content.archetypes.map((a) => a.id));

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

  floors.forEach((floor, fi) => {
    requireUnique(floor.id, `floor ${fi}`);
    if (floor.zones.length === 0) {
      problems.push(`Floor "${floor.id}" (index ${fi}) has no zones`);
    }
    floor.zones.forEach((zone, zi) => {
      requireUnique(zone.id, `zone ${fi}.${zi}`);
      if (zone.enemies.length === 0) {
        problems.push(`Zone "${zone.id}" (${fi}.${zi}) has no enemies`);
      }
      zone.enemies.forEach((enemy, ei) => {
        requireUnique(enemy.id, `enemy ${fi}.${zi}.${ei}`);
        if (!archetypeIds.has(enemy.archetype)) {
          problems.push(`Enemy "${enemy.id}" references unknown archetype "${enemy.archetype}"`);
        }
        if (!Number.isInteger(enemy.level) || enemy.level < 1) {
          problems.push(`Enemy "${enemy.id}" has invalid level ${enemy.level} (must be integer ≥ 1)`);
        }
      });
    });
  });

  return problems;
}
