import { ZERO, d } from "../lib/decimal";
import type {
  ActiveZoneRun,
  EnemyDef,
  GameContent,
  GameState,
  GeneratedEnemy,
  NumberRange,
  RngState,
  ZoneEnemyRule,
} from "./model";
import { rollDecimal, rollInt } from "./rng";

interface GenerateZoneRunResult {
  run: ActiveZoneRun;
  rng: RngState;
}

function enemyTypeName(content: GameContent, enemyTypeId: string): string {
  return content.enemyTypes?.find((enemyType) => enemyType.id === enemyTypeId)?.name ?? enemyTypeId;
}

function rollRange(rng: RngState, range: NumberRange, luck = ZERO) {
  return rollDecimal(rng, d(range.min), d(range.max), luck);
}

function chooseRule(rng: RngState, rules: ZoneEnemyRule[]): { rule: ZoneEnemyRule; rng: RngState } {
  const totalWeight = rules.reduce((sum, rule) => sum + (rule.weight ?? 1), 0);
  const roll = rollDecimal(rng, d(0), d(totalWeight), ZERO);
  let cursor = 0;
  for (const rule of rules) {
    cursor += rule.weight ?? 1;
    if (roll.value.lte(cursor)) return { rule, rng: roll.rng };
  }
  return { rule: rules[rules.length - 1], rng: roll.rng };
}

function generatedEnemyId(runId: string, index: number): string {
  return `${runId}-e${index + 1}`;
}

function growth(base: number, factor: number, step: number) {
  return d(base).mul(d(1).add(d(factor).mul(step)));
}

function legacyEnemy(
  enemy: EnemyDef,
  content: GameContent,
  floorIndex: number,
  zoneIndex: number,
  runId: string,
  index: number,
): GeneratedEnemy {
  const archetype = content.archetypes.find((a) => a.id === enemy.archetype);
  const hpMul = archetype?.hpMul ?? 1;
  const attackMul = archetype?.attackMul ?? 1;
  const defenceMul = archetype?.defenceMul ?? 1;
  const t = content.tuning;
  const level = d(enemy.level);

  return {
    id: generatedEnemyId(runId, index),
    enemyType: enemy.id,
    name: enemy.name,
    maxHp: d(t.enemyBaseHp)
      .mul(hpMul)
      .mul(d(1).add(d(t.enemyHpFloorFactor).mul(floorIndex)))
      .mul(d(1).add(d(t.enemyHpZoneFactor).mul(zoneIndex)))
      .mul(level)
      .round(),
    attack: d(t.enemyBaseAtk)
      .mul(attackMul)
      .mul(d(1).add(d(t.enemyAtkFloorFactor).mul(floorIndex)))
      .mul(d(1).add(d(t.enemyAtkZoneFactor).mul(zoneIndex)))
      .mul(level)
      .round(),
    defence: d(t.enemyBaseDef)
      .mul(defenceMul)
      .mul(d(1).add(d(t.enemyDefFloorFactor).mul(floorIndex)))
      .mul(d(1).add(d(t.enemyDefZoneFactor).mul(zoneIndex)))
      .mul(level)
      .round(),
    xpReward: growth(t.xpRewardBase, t.xpRewardFloorFactor, floorIndex)
      .mul(d(1).add(d(t.xpRewardZoneFactor).mul(zoneIndex)))
      .mul(enemy.level)
      .round(),
    stonesReward: growth(t.stonesRewardBase, t.stonesFloorFactor, floorIndex)
      .mul(d(1).add(d(t.stonesZoneFactor).mul(zoneIndex)))
      .mul(enemy.level)
      .round(),
  };
}

function generateEnemy(
  content: GameContent,
  rule: ZoneEnemyRule,
  runId: string,
  index: number,
  rng: RngState,
  luck = ZERO,
): { enemy: GeneratedEnemy; rng: RngState } {
  const hp = rollRange(rng, rule.hp);
  const attack = rollRange(hp.rng, rule.attack);
  const defence = rollRange(attack.rng, rule.defence);
  const xpReward = rollRange(defence.rng, rule.xpReward, luck);
  const stonesReward = rollRange(xpReward.rng, rule.stonesReward, luck);
  return {
    enemy: {
      id: generatedEnemyId(runId, index),
      enemyType: rule.enemyType,
      name: enemyTypeName(content, rule.enemyType),
      maxHp: hp.value,
      attack: attack.value,
      defence: defence.value,
      xpReward: xpReward.value,
      stonesReward: stonesReward.value,
    },
    rng: stonesReward.rng,
  };
}

export function generateZoneRun(
  content: GameContent,
  floorIndex: number,
  zoneIndex: number,
  rng: RngState,
  luck = ZERO,
): GenerateZoneRunResult {
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  if (zone?.enemies && !zone.encounter) {
    const runId = `${zone.id}-legacy-run-${rng.counter}`;
    return {
      run: {
        runId,
        zoneId: zone.id,
        floorIndex,
        zoneIndex,
        enemyIndex: 0,
        roster: zone.enemies.map((enemy, index) =>
          legacyEnemy(enemy, content, floorIndex, zoneIndex, runId, index),
        ),
      },
      rng,
    };
  }
  if (!zone?.encounter || zone.encounter.enemies.length === 0) {
    return {
      run: {
        runId: `invalid-${floorIndex}-${zoneIndex}-${rng.counter}`,
        zoneId: zone?.id ?? "invalid-zone",
        floorIndex,
        zoneIndex,
        enemyIndex: 0,
        roster: [],
      },
      rng,
    };
  }

  const count = rollInt(rng, zone.encounter.quantity.min, zone.encounter.quantity.max);
  const runId = `${zone.id}-run-${rng.counter}`;
  let nextRng = count.rng;
  const roster: GeneratedEnemy[] = [];

  for (let index = 0; index < count.value; index++) {
    const selected = chooseRule(nextRng, zone.encounter.enemies);
    const generated = generateEnemy(content, selected.rule, runId, index, selected.rng, luck);
    roster.push(generated.enemy);
    nextRng = generated.rng;
  }

  return {
    run: { runId, zoneId: zone.id, floorIndex, zoneIndex, enemyIndex: 0, roster },
    rng: nextRng,
  };
}

export function currentGeneratedEnemy(state: GameState): GeneratedEnemy | undefined {
  return state.activeRun.roster[state.position.enemyIndex];
}

export function withGeneratedRun(
  state: GameState,
  content: GameContent,
  floorIndex: number,
  zoneIndex: number,
): GameState {
  const generated = generateZoneRun(content, floorIndex, zoneIndex, state.rng);
  const firstEnemy = generated.run.roster[0];
  return {
    ...state,
    rng: generated.rng,
    activeRun: generated.run,
    position: { floorIndex, zoneIndex, enemyIndex: 0 },
    enemyHp: firstEnemy ? firstEnemy.maxHp : ZERO,
  };
}
