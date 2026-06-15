/**
 * Save migration pipeline + content reconciliation (pure, Constitution V).
 *
 * `migrate` applies ordered steps v(n) -> v(n+1) until version === CURRENT, producing a
 * v2 `SaveEnvelope`. The v1 -> v2 step renames Essence -> Spirit Stones, seeds a fresh
 * level-1 dao (v1 had no character), and parks the legacy economy data (FR-026/028).
 * `reconcileWithContent` then makes any loaded state safe against content changes: it
 * clamps the position, drops unknown cleared-zone ids, restores the current enemy's HP,
 * and clamps the player's HP/MP pools.
 */
import { d } from "../../lib/decimal";
import { activeEnemy } from "../combat";
import { deriveStats } from "../stats";
import type { GameContent, GameState, Position } from "../model";
import {
  CURRENT_SAVE_VERSION,
  type RawEnvelope,
  type SaveEnvelope,
  type SerializedState,
} from "./schema";

/** Ordered migration steps keyed by the version they upgrade FROM. */
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  1: migrateV1toV2,
};

/** The v1 serialized state shape (pre-rework). */
interface SerializedStateV1 {
  essence?: unknown;
  ownedGenerators?: unknown;
  unlockedSkills?: unknown;
  lastTick?: unknown;
  stats?: { totalEssenceEarned?: unknown; totalClicks?: unknown };
}

function asStringRecord(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asDecimalString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * v1 -> v2: rename `essence` -> `spiritStones` (value preserved), seed a fresh level-1
 * dao (attributes 10/10/10, full baseline HP/MP), reset position/clearedZones, and park
 * the legacy generator/skill data. `enemyHp` is left as "0" — `reconcileWithContent`
 * finalizes it from current content.
 */
function migrateV1toV2(env: RawEnvelope): RawEnvelope {
  const v1 = env.state as SerializedStateV1;
  const essence = asDecimalString(v1.essence, "0");
  const totalEarned = asDecimalString(v1.stats?.totalEssenceEarned, essence);

  const v2: SerializedState = {
    spiritStones: essence,
    player: {
      level: "1",
      xp: "0",
      attributes: { str: "10", agi: "10", int: "10" },
      unspentPoints: "0",
      currentHp: "100", // baseline Max HP (10 STR × 10); reconcile clamps to current max
      currentMp: "10", // baseline Max MP (10 INT × 1)
    },
    position: { floorIndex: 0, zoneIndex: 0, enemyIndex: 0 },
    enemyHp: "0", // sentinel -> reconcileWithContent sets to the current enemy's max
    clearedZones: [],
    stats: {
      totalSpiritStonesEarned: totalEarned,
      totalEnemiesDefeated: 0,
      totalPunches: 0,
    },
    legacy: {
      ownedGenerators: asStringRecord(v1.ownedGenerators),
      unlockedSkills: asStringArray(v1.unlockedSkills),
    },
    lastTick: asNumber(v1.lastTick, 0),
  };

  return { version: 2, savedAt: env.savedAt, state: v2 as unknown as Record<string, unknown> };
}

/**
 * Apply ordered migration steps until version === CURRENT_SAVE_VERSION. Idempotent at the
 * current version. Throws if no step exists for an older version (caller treats a throw
 * as "start fresh").
 */
export function migrate(env: RawEnvelope): SaveEnvelope {
  let current = env;
  let guard = 0;
  while (current.version < CURRENT_SAVE_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) throw new Error(`No migration step from version ${current.version}`);
    current = step(current);
    if (++guard > 100) throw new Error("Migration exceeded step limit");
  }
  if (current.version !== CURRENT_SAVE_VERSION) {
    throw new Error(`Unknown save version ${current.version}`);
  }
  return {
    version: current.version,
    savedAt: current.savedAt,
    state: current.state as unknown as SerializedState,
  };
}

function clampIndex(value: number, max: number): number {
  if (!Number.isInteger(value) || value < 0) return 0;
  return value > max ? max : value;
}

/** Clamp a position to addressable bounds for the current content. */
function clampPosition(position: Position, content: GameContent): Position {
  const floors = content.tower.floors;
  if (floors.length === 0) return { floorIndex: 0, zoneIndex: 0, enemyIndex: 0 };
  const floorIndex = clampIndex(position.floorIndex, floors.length - 1);
  const zones = floors[floorIndex].zones;
  const zoneIndex = clampIndex(position.zoneIndex, Math.max(0, zones.length - 1));
  const enemies = zones[zoneIndex]?.enemies ?? [];
  const enemyIndex = clampIndex(position.enemyIndex, Math.max(0, enemies.length - 1));
  return { floorIndex, zoneIndex, enemyIndex };
}

/**
 * Make a loaded state safe against content changes (pure): clamp position, drop unknown
 * cleared-zone ids, clamp HP/MP pools to the attribute-derived maxima, and restore the
 * current enemy's remaining HP when missing/out of range. `legacy` is left untouched.
 */
export function reconcileWithContent(state: GameState, content: GameContent): GameState {
  const position = clampPosition(state.position, content);

  const knownZoneIds = new Set<string>();
  for (const floor of content.tower.floors) {
    for (const zone of floor.zones) knownZoneIds.add(zone.id);
  }
  const seen = new Set<string>();
  const clearedZones: string[] = [];
  for (const id of state.clearedZones) {
    if (knownZoneIds.has(id) && !seen.has(id)) {
      seen.add(id);
      clearedZones.push(id);
    }
  }

  const derived = deriveStats(state.player.attributes, content);
  const currentHp = state.player.currentHp.lte(0)
    ? derived.maxHp
    : state.player.currentHp.gt(derived.maxHp)
      ? derived.maxHp
      : state.player.currentHp;
  const currentMp = state.player.currentMp.lt(0)
    ? d(0)
    : state.player.currentMp.gt(derived.maxMp)
      ? derived.maxMp
      : state.player.currentMp;

  const reconciled: GameState = {
    ...state,
    position,
    clearedZones,
    player: { ...state.player, currentHp, currentMp },
  };

  const enemy = activeEnemy(reconciled, content);
  const maxEnemyHp = enemy ? enemy.maxHp : d(0);
  const enemyHp =
    reconciled.enemyHp.lte(0) || reconciled.enemyHp.gt(maxEnemyHp)
      ? maxEnemyHp
      : reconciled.enemyHp;

  return { ...reconciled, enemyHp };
}
