/**
 * Read-only preview selectors (feature 004). Pure & deterministic (Constitution IV): no
 * `Date.now()`/DOM/React/randomness and no mutation. They derive advisory values for the Tower
 * screen by REUSING the existing combat/reward formulas, so a preview always matches a real
 * fight (FR-019). This module adds NO save state — everything is recomputed from
 * `GameState` + `GameContent`. Generic over content cardinality (Constitution II).
 */
import { Decimal, ZERO, d } from "../lib/decimal";
import type { GameContent, GameState } from "./model";
import { zoneUnlocked } from "./progression";
import { damage } from "./stats";

/** Per-zone defeated/remaining counts (FR-014). */
export interface ZoneProgress {
  total: number;
  defeated: number;
  remaining: number;
  cleared: boolean;
}

/**
 * Per-zone defeated/remaining counts (FR-014). Faithful to the engine, which persists only a
 * single `position` plus the `clearedZones` set (no per-zone partial progress for other zones):
 * - a **cleared** zone reads as fully defeated;
 * - the **current** zone reads `position.enemyIndex` defeated;
 * - any **other** (or out-of-range) zone reads none defeated.
 */
export function zoneProgress(
  state: GameState,
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZoneProgress {
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  if (!zone) return { total: 0, defeated: 0, remaining: 0, cleared: false };

  const currentZone = state.position.floorIndex === floorIndex && state.position.zoneIndex === zoneIndex;
  const total = currentZone
    ? state.activeRun.roster.length
    : (zone.encounter?.quantity.max ?? zone.enemies?.length ?? 0);

  if (state.clearedZones.includes(zone.id)) {
    return { total, defeated: total, remaining: 0, cleared: true };
  }

  if (currentZone) {
    const defeated = Math.min(Math.max(state.position.enemyIndex, 0), total);
    return { total, defeated, remaining: total - defeated, cleared: false };
  }

  return { total, defeated: 0, remaining: total, cleared: false };
}

// ============================================================================
// Zone preview (US4): recommended stats · average drop · enemy roster.
// All values reuse the existing combat/reward formulas (FR-019).
// ============================================================================

/**
 * Advisory tuning for the recommended-stat derivation — presentation only. These shape the
 * *advice*, never gameplay state or rewards, so they may be tuned without touching any combat
 * formula. `TARGET_HITS` = punches to defeat the toughest enemy; `SURVIVE_HITS` = exchanges the
 * player should be able to survive.
 */
export const TARGET_HITS = 5;
export const SURVIVE_HITS = 5;

/** Derived target *player* stats to comfortably clear a zone (FR-018). */
export interface ZoneRecommendedStats {
  attack: Decimal;
  defence: Decimal;
  hp: Decimal;
}

/** Average rewards across a zone's enemies (FR-017b). */
export interface ZoneAverageDrop {
  avgXp: Decimal;
  avgStones: Decimal;
}

/** Per enemy *type* in a zone: appearances + min–max effective stats (FR-017c). */
export interface ZoneEnemyRosterEntry {
  name: string;
  count: number;
  minHp: Decimal;
  maxHp: Decimal;
  minAttack: Decimal;
  maxAttack: Decimal;
  minDefence: Decimal;
  maxDefence: Decimal;
  minXpReward: Decimal;
  maxXpReward: Decimal;
  minStonesReward: Decimal;
  maxStonesReward: Decimal;
}

/** Aggregate preview consumed by the Tower screen's popover. */
export interface ZonePreview {
  quantity: { min: number; max: number };
  recommended: ZoneRecommendedStats;
  averageDrop: ZoneAverageDrop;
  roster: ZoneEnemyRosterEntry[];
  progress: ZoneProgress;
  unlocked: boolean;
}

interface EffectiveEnemy {
  name: string;
  maxHp: Decimal;
  attack: Decimal;
  defence: Decimal;
}

function enemyName(content: GameContent, enemyTypeId: string): string {
  return content.enemyTypes?.find((enemyType) => enemyType.id === enemyTypeId)?.name ?? enemyTypeId;
}

/** Max-end effective stats for every eligible enemy rule in a zone. */
function effectiveEnemies(
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): EffectiveEnemy[] {
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  if (!zone) return [];
  const rules = zone.encounter?.enemies ?? [];
  return rules.map((rule) => ({
    name: enemyName(content, rule.enemyType),
    maxHp: d(rule.hp.max),
    attack: d(rule.attack.max),
    defence: d(rule.defence.max),
  }));
}

/**
 * The zone's enemy roster grouped by type (display name), each with min–max effective
 * HP/Attack/Defence and an appearance count, in first-appearance order (FR-017c).
 */
export function zoneEnemyRoster(
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZoneEnemyRosterEntry[] {
  const order: string[] = [];
  const byName = new Map<string, ZoneEnemyRosterEntry>();
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  const rules = zone?.encounter?.enemies ?? [];
  for (const rule of rules) {
    const e = {
      name: enemyName(content, rule.enemyType),
      minHp: d(rule.hp.min),
      maxHp: d(rule.hp.max),
      minAttack: d(rule.attack.min),
      maxAttack: d(rule.attack.max),
      minDefence: d(rule.defence.min),
      maxDefence: d(rule.defence.max),
      minXpReward: d(rule.xpReward.min),
      maxXpReward: d(rule.xpReward.max),
      minStonesReward: d(rule.stonesReward.min),
      maxStonesReward: d(rule.stonesReward.max),
    };
    const existing = byName.get(e.name);
    if (!existing) {
      order.push(e.name);
      byName.set(e.name, {
        name: e.name,
        count: 1,
        minHp: e.minHp,
        maxHp: e.maxHp,
        minAttack: e.minAttack,
        maxAttack: e.maxAttack,
        minDefence: e.minDefence,
        maxDefence: e.maxDefence,
        minXpReward: e.minXpReward,
        maxXpReward: e.maxXpReward,
        minStonesReward: e.minStonesReward,
        maxStonesReward: e.maxStonesReward,
      });
    } else {
      existing.count += 1;
      existing.minHp = existing.minHp.min(e.minHp);
      existing.maxHp = existing.maxHp.max(e.maxHp);
      existing.minAttack = existing.minAttack.min(e.minAttack);
      existing.maxAttack = existing.maxAttack.max(e.maxAttack);
      existing.minDefence = existing.minDefence.min(e.minDefence);
      existing.maxDefence = existing.maxDefence.max(e.maxDefence);
      existing.minXpReward = existing.minXpReward.min(e.minXpReward);
      existing.maxXpReward = existing.maxXpReward.max(e.maxXpReward);
      existing.minStonesReward = existing.minStonesReward.min(e.minStonesReward);
      existing.maxStonesReward = existing.maxStonesReward.max(e.maxStonesReward);
    }
  }
  return order.map((name) => byName.get(name)!);
}

/** Average XP and Spirit Stones dropped across the zone's enemies (FR-017b, FR-019). */
export function zoneAverageDrop(
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZoneAverageDrop {
  const enemies = content.tower.floors[floorIndex]?.zones[zoneIndex]?.encounter?.enemies ?? [];
  const n = enemies.length;
  if (n === 0) return { avgXp: ZERO, avgStones: ZERO };

  let xpSum = ZERO;
  let stonesSum = ZERO;
  for (const enemy of enemies) {
    xpSum = xpSum.add(d(enemy.xpReward.min).add(enemy.xpReward.max).div(2));
    stonesSum = stonesSum.add(d(enemy.stonesReward.min).add(enemy.stonesReward.max).div(2));
  }
  return { avgXp: xpSum.div(n).round(), avgStones: stonesSum.div(n).round() };
}

/**
 * Recommended target player stats to clear a zone (FR-018), derived from the zone's **toughest**
 * enemy (greatest effective HP; ties broken by greatest effective Attack, then highest index).
 * Closed forms (k = `tuning.mitigationConstant`):
 *   defence = DEFₜ
 *   attack  = ceil((HPₜ / TARGET_HITS) · (k + DEFₜ) / k)
 *   hp      = ceil(damage(ATKₜ, defence) · SURVIVE_HITS)
 */
export function zoneRecommendedStats(
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZoneRecommendedStats {
  const enemies = effectiveEnemies(floorIndex, zoneIndex, content);
  if (enemies.length === 0) return { attack: ZERO, defence: ZERO, hp: ZERO };

  let toughest = enemies[0];
  for (let i = 1; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.maxHp.gt(toughest.maxHp) || (e.maxHp.eq(toughest.maxHp) && e.attack.gte(toughest.attack))) {
      toughest = e;
    }
  }

  const k = content.tuning.mitigationConstant;
  const defence = toughest.defence;
  const attack = toughest.maxHp.div(TARGET_HITS).mul(d(k).add(defence)).div(k).ceil();
  const hp = damage(toughest.attack, defence, content).mul(SURVIVE_HITS).ceil();
  return { attack, defence, hp };
}

/**
 * Aggregate zone preview (FR-017): recommended stats + average drop + enemy roster + progress +
 * unlock state. Pure; safe to call for **locked** zones (the preview informs while selection
 * stays disabled — US3/US4).
 */
export function zonePreview(
  state: GameState,
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZonePreview {
  const encounter = content.tower.floors[floorIndex]?.zones[zoneIndex]?.encounter;
  return {
    quantity: encounter?.quantity ?? { min: 0, max: 0 },
    recommended: zoneRecommendedStats(floorIndex, zoneIndex, content),
    averageDrop: zoneAverageDrop(floorIndex, zoneIndex, content),
    roster: zoneEnemyRoster(floorIndex, zoneIndex, content),
    progress: zoneProgress(state, floorIndex, zoneIndex, content),
    unlocked: zoneUnlocked(state, floorIndex, zoneIndex, content),
  };
}
