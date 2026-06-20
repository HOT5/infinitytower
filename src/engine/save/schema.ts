/**
 * Save schema v2 + pure (de)serialization (Constitution V). No I/O here.
 * Decimals are persisted as strings so JSON round-trips losslessly.
 *
 * The load pipeline is version-aware: `validateEnvelope` does only minimal structural
 * checks (so a v1 save survives to `migrate`), `migrate` upgrades the raw state to v2,
 * and `deserialize` strictly parses the v2 shape (throwing on malformed input, which the
 * caller treats as "start fresh" — never a silent wipe of a *valid* save).
 */
import { Decimal, ZERO, d } from "../../lib/decimal";
import type {
  ActiveZoneRun,
  GameState,
  GeneratedEnemy,
  RngState,
  SkillProgress,
} from "../model";

export const SAVE_KEY = "infinity-tower/save";
export const CURRENT_SAVE_VERSION = 4;

export interface SerializedRngState {
  seed: string;
  counter: number;
}

export interface SerializedGeneratedEnemy {
  id: string;
  enemyType: string;
  name: string;
  maxHp: string;
  attack: string;
  defence: string;
  xpReward: string;
  stonesReward: string;
}

export interface SerializedActiveZoneRun {
  runId: string;
  zoneId: string;
  floorIndex: number;
  zoneIndex: number;
  enemyIndex: number;
  roster: SerializedGeneratedEnemy[];
}

/** A skill's persisted progress (Decimals as strings). */
export interface SerializedSkillProgress {
  tokens: number;
  level: string;
  xp: string;
}

/** Decimals serialized as strings; everything JSON-safe (v4). */
export interface SerializedState {
  spiritStones: string;
  player: {
    level: string;
    xp: string;
    attributes: { str: string; agi: string; int: string };
    unspentPoints: string;
    currentHp: string;
    currentMp: string;
  };
  position: { floorIndex: number; zoneIndex: number; enemyIndex: number };
  enemyHp: string;
  skills: Record<string, SerializedSkillProgress>;
  rng: SerializedRngState;
  activeRun: SerializedActiveZoneRun;
  clearedZones: string[];
  stats: { totalSpiritStonesEarned: string; totalEnemiesDefeated: number; totalPunches: number };
  legacy?: { ownedGenerators: Record<string, string>; unlockedSkills: string[] };
  lastTick: number;
}

export interface SaveEnvelope {
  version: number; // schema version that wrote this save
  savedAt: number; // epoch ms (informational)
  state: SerializedState;
}

/** Loosely-typed envelope as read from disk, before version-specific migration. */
export interface RawEnvelope {
  version: number;
  savedAt: number;
  state: Record<string, unknown>;
}

/** Parse a Decimal string, throwing on malformed/non-finite input. */
function parseDecimal(value: unknown, field: string): Decimal {
  if (typeof value !== "string") {
    throw new Error(`Expected string for ${field}, got ${typeof value}`);
  }
  const result = d(value);
  if (!Number.isFinite(result.mantissa) || !Number.isFinite(result.exponent)) {
    throw new Error(`Malformed Decimal for ${field}: "${value}"`);
  }
  return result;
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object for ${field}`);
  }
  return value as Record<string, unknown>;
}

function asInt(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Expected number for ${field}`);
  }
  return value;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`Expected string for ${field}, got ${typeof value}`);
  }
  return value;
}

/**
 * Owned skills as { skillId: SkillProgress }. Tolerant by design: a save without a `skills`
 * field loads as "none allocated"; malformed entries default their fields rather than throwing
 * (dev-only resilience, FR-015). Decimals are parsed from strings; tokens clamp to a non-negative
 * integer.
 */
function deserializeSkills(raw: unknown): Record<string, SkillProgress> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const out: Record<string, SkillProgress> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "object" || value === null) continue;
    const v = value as Record<string, unknown>;
    const tokens =
      typeof v.tokens === "number" && Number.isFinite(v.tokens) ? Math.max(0, Math.floor(v.tokens)) : 0;
    const level = typeof v.level === "string" ? d(v.level) : ZERO;
    const xp = typeof v.xp === "string" ? d(v.xp) : ZERO;
    out[key] = { tokens, level, xp };
  }
  return out;
}

function serializeSkills(
  skills: Record<string, SkillProgress>,
): Record<string, SerializedSkillProgress> {
  const out: Record<string, SerializedSkillProgress> = {};
  for (const [id, p] of Object.entries(skills)) {
    out[id] = { tokens: p.tokens, level: p.level.toString(), xp: p.xp.toString() };
  }
  return out;
}

function serializeGeneratedEnemy(enemy: GeneratedEnemy): SerializedGeneratedEnemy {
  return {
    id: enemy.id,
    enemyType: enemy.enemyType,
    name: enemy.name,
    maxHp: enemy.maxHp.toString(),
    attack: enemy.attack.toString(),
    defence: enemy.defence.toString(),
    xpReward: enemy.xpReward.toString(),
    stonesReward: enemy.stonesReward.toString(),
  };
}

function serializeActiveRun(run: ActiveZoneRun): SerializedActiveZoneRun {
  return {
    runId: run.runId,
    zoneId: run.zoneId,
    floorIndex: run.floorIndex,
    zoneIndex: run.zoneIndex,
    enemyIndex: run.enemyIndex,
    roster: run.roster.map(serializeGeneratedEnemy),
  };
}

function deserializeRng(raw: unknown): RngState {
  const rng = asObject(raw, "rng");
  const counter = asInt(rng.counter, "rng.counter");
  if (counter < 0) throw new Error("rng.counter must be non-negative");
  return { seed: asString(rng.seed, "rng.seed"), counter };
}

function deserializeGeneratedEnemy(raw: unknown, index: number): GeneratedEnemy {
  const enemy = asObject(raw, `activeRun.roster[${index}]`);
  return {
    id: asString(enemy.id, `activeRun.roster[${index}].id`),
    enemyType: asString(enemy.enemyType, `activeRun.roster[${index}].enemyType`),
    name: asString(enemy.name, `activeRun.roster[${index}].name`),
    maxHp: parseDecimal(enemy.maxHp, `activeRun.roster[${index}].maxHp`),
    attack: parseDecimal(enemy.attack, `activeRun.roster[${index}].attack`),
    defence: parseDecimal(enemy.defence, `activeRun.roster[${index}].defence`),
    xpReward: parseDecimal(enemy.xpReward, `activeRun.roster[${index}].xpReward`),
    stonesReward: parseDecimal(enemy.stonesReward, `activeRun.roster[${index}].stonesReward`),
  };
}

function deserializeActiveRun(raw: unknown): ActiveZoneRun {
  const run = asObject(raw, "activeRun");
  const rosterRaw = Array.isArray(run.roster) ? run.roster : [];
  return {
    runId: asString(run.runId, "activeRun.runId"),
    zoneId: asString(run.zoneId, "activeRun.zoneId"),
    floorIndex: asInt(run.floorIndex, "activeRun.floorIndex"),
    zoneIndex: asInt(run.zoneIndex, "activeRun.zoneIndex"),
    enemyIndex: asInt(run.enemyIndex, "activeRun.enemyIndex"),
    roster: rosterRaw.map(deserializeGeneratedEnemy),
  };
}

/** GameState -> SerializedState (Decimal.toString()). */
export function serialize(state: GameState): SerializedState {
  const s: SerializedState = {
    spiritStones: state.spiritStones.toString(),
    player: {
      level: state.player.level.toString(),
      xp: state.player.xp.toString(),
      attributes: {
        str: state.player.attributes.str.toString(),
        agi: state.player.attributes.agi.toString(),
        int: state.player.attributes.int.toString(),
      },
      unspentPoints: state.player.unspentPoints.toString(),
      currentHp: state.player.currentHp.toString(),
      currentMp: state.player.currentMp.toString(),
    },
    position: { ...state.position },
    enemyHp: state.enemyHp.toString(),
    skills: serializeSkills(state.skills),
    rng: { ...state.rng },
    activeRun: serializeActiveRun(state.activeRun),
    clearedZones: [...state.clearedZones],
    stats: {
      totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned.toString(),
      totalEnemiesDefeated: state.stats.totalEnemiesDefeated,
      totalPunches: state.stats.totalPunches,
    },
    lastTick: state.lastTick,
  };
  if (state.legacy) {
    s.legacy = {
      ownedGenerators: { ...state.legacy.ownedGenerators },
      unlockedSkills: [...state.legacy.unlockedSkills],
    };
  }
  return s;
}

/** SerializedState -> GameState (new Decimal(...)). Throws on malformed input. */
export function deserialize(s: SerializedState): GameState {
  const player = asObject(s.player, "player");
  const attrs = asObject(player.attributes, "player.attributes");
  const position = asObject(s.position, "position");
  const stats = asObject(s.stats, "stats");

  const clearedZones = Array.isArray(s.clearedZones)
    ? s.clearedZones.filter((z): z is string => typeof z === "string")
    : [];

  const state: GameState = {
    version: CURRENT_SAVE_VERSION,
    spiritStones: parseDecimal(s.spiritStones, "spiritStones"),
    player: {
      level: parseDecimal(player.level, "player.level"),
      xp: parseDecimal(player.xp, "player.xp"),
      attributes: {
        str: parseDecimal(attrs.str, "player.attributes.str"),
        agi: parseDecimal(attrs.agi, "player.attributes.agi"),
        int: parseDecimal(attrs.int, "player.attributes.int"),
      },
      unspentPoints: parseDecimal(player.unspentPoints, "player.unspentPoints"),
      currentHp: parseDecimal(player.currentHp, "player.currentHp"),
      currentMp: parseDecimal(player.currentMp, "player.currentMp"),
    },
    position: {
      floorIndex: asInt(position.floorIndex, "position.floorIndex"),
      zoneIndex: asInt(position.zoneIndex, "position.zoneIndex"),
      enemyIndex: asInt(position.enemyIndex, "position.enemyIndex"),
    },
    enemyHp: parseDecimal(s.enemyHp, "enemyHp"),
    skills: deserializeSkills(s.skills),
    rng: deserializeRng(s.rng),
    activeRun: deserializeActiveRun(s.activeRun),
    clearedZones,
    stats: {
      totalSpiritStonesEarned: parseDecimal(
        stats.totalSpiritStonesEarned,
        "stats.totalSpiritStonesEarned",
      ),
      totalEnemiesDefeated: asInt(stats.totalEnemiesDefeated, "stats.totalEnemiesDefeated"),
      totalPunches: asInt(stats.totalPunches, "stats.totalPunches"),
    },
    lastTick: asInt(s.lastTick, "lastTick"),
  };

  if (s.legacy && typeof s.legacy === "object") {
    state.legacy = {
      ownedGenerators: { ...s.legacy.ownedGenerators },
      unlockedSkills: Array.isArray(s.legacy.unlockedSkills) ? [...s.legacy.unlockedSkills] : [],
    };
  }

  return state;
}

/** Wrap current state into an envelope ready to persist. */
export function toEnvelope(state: GameState, nowMs: number): SaveEnvelope {
  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: nowMs,
    state: serialize(state),
  };
}

type ValidationResult = { ok: true; value: RawEnvelope } | { ok: false; error: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Minimal structural validation (version-agnostic): an object with a numeric `version`,
 * numeric `savedAt`, and an object `state`. Version-specific shape is enforced later by
 * `migrate` + `deserialize`, so older saves are not rejected here. Never throws.
 */
export function validateEnvelope(raw: unknown): ValidationResult {
  if (!isObject(raw)) return { ok: false, error: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, error: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number") return { ok: false, error: "Missing/invalid savedAt" };
  if (!isObject(raw.state)) return { ok: false, error: "Missing/invalid state" };
  return {
    ok: true,
    value: { version: raw.version, savedAt: raw.savedAt, state: raw.state },
  };
}
