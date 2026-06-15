/**
 * Read-only preview selectors (feature 004). Pure & deterministic (Constitution IV): no
 * `Date.now()`/DOM/React/randomness and no mutation. They derive advisory values for the Tower
 * screen by REUSING the existing combat/reward formulas, so a preview always matches a real
 * fight (FR-019). This module adds NO save state — everything is recomputed from
 * `GameState` + `GameContent`. Generic over content cardinality (Constitution II).
 */
import { Decimal, ZERO, d } from "../lib/decimal";
import { enemyEffectiveStats, enemyXp, stonesDrop } from "./combat";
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

  const total = zone.enemies.length;

  if (state.clearedZones.includes(zone.id)) {
    return { total, defeated: total, remaining: 0, cleared: true };
  }

  const { position } = state;
  if (position.floorIndex === floorIndex && position.zoneIndex === zoneIndex) {
    const defeated = Math.min(Math.max(position.enemyIndex, 0), total);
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
}

/** Aggregate preview consumed by the Tower screen's popover. */
export interface ZonePreview {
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

/** Effective stats for every enemy placement in a zone (reuses `enemyEffectiveStats`). */
function effectiveEnemies(
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): EffectiveEnemy[] {
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  if (!zone) return [];
  return zone.enemies.map((enemy) => {
    const archetype = content.archetypes.find((a) => a.id === enemy.archetype);
    const s = enemyEffectiveStats(archetype, floorIndex, zoneIndex, enemy.level, content);
    return { name: enemy.name, maxHp: s.maxHp, attack: s.attack, defence: s.defence };
  });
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
  for (const e of effectiveEnemies(floorIndex, zoneIndex, content)) {
    const existing = byName.get(e.name);
    if (!existing) {
      order.push(e.name);
      byName.set(e.name, {
        name: e.name,
        count: 1,
        minHp: e.maxHp,
        maxHp: e.maxHp,
        minAttack: e.attack,
        maxAttack: e.attack,
        minDefence: e.defence,
        maxDefence: e.defence,
      });
    } else {
      existing.count += 1;
      existing.minHp = existing.minHp.min(e.maxHp);
      existing.maxHp = existing.maxHp.max(e.maxHp);
      existing.minAttack = existing.minAttack.min(e.attack);
      existing.maxAttack = existing.maxAttack.max(e.attack);
      existing.minDefence = existing.minDefence.min(e.defence);
      existing.maxDefence = existing.maxDefence.max(e.defence);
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
  const enemies = content.tower.floors[floorIndex]?.zones[zoneIndex]?.enemies ?? [];
  const n = enemies.length;
  if (n === 0) return { avgXp: ZERO, avgStones: ZERO };

  let xpSum = ZERO;
  let stonesSum = ZERO;
  for (const enemy of enemies) {
    xpSum = xpSum.add(enemyXp(floorIndex, zoneIndex, enemy.level, content));
    stonesSum = stonesSum.add(stonesDrop(floorIndex, zoneIndex, enemy.level, content));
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
  return {
    recommended: zoneRecommendedStats(floorIndex, zoneIndex, content),
    averageDrop: zoneAverageDrop(floorIndex, zoneIndex, content),
    roster: zoneEnemyRoster(floorIndex, zoneIndex, content),
    progress: zoneProgress(state, floorIndex, zoneIndex, content),
    unlocked: zoneUnlocked(state, floorIndex, zoneIndex, content),
  };
}
