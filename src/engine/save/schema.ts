/**
 * Save schema + pure (de)serialization (Constitution V). No I/O here.
 * Decimals are persisted as strings so JSON round-trips losslessly.
 */
import { Decimal, d } from "../../lib/decimal";
import type { GameState } from "../economy";

export const SAVE_KEY = "infinity-tower/save";
export const CURRENT_SAVE_VERSION = 1;

export interface SaveEnvelope {
  version: number; // schema version that wrote this save
  savedAt: number; // epoch ms (informational)
  state: SerializedState;
}

/** Decimals serialized as strings; everything JSON-safe. */
export interface SerializedState {
  essence: string;
  ownedGenerators: Record<string, string>;
  unlockedSkills: string[];
  lastTick: number;
  stats: { totalEssenceEarned: string; totalClicks: number };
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

/** GameState -> SerializedState (Decimal.toString()). */
export function serialize(state: GameState): SerializedState {
  const ownedGenerators: Record<string, string> = {};
  for (const [id, count] of Object.entries(state.ownedGenerators)) {
    ownedGenerators[id] = count.toString();
  }
  return {
    essence: state.essence.toString(),
    ownedGenerators,
    unlockedSkills: [...state.unlockedSkills],
    lastTick: state.lastTick,
    stats: {
      totalEssenceEarned: state.stats.totalEssenceEarned.toString(),
      totalClicks: state.stats.totalClicks,
    },
  };
}

/** SerializedState -> GameState (new Decimal(...)). Throws on malformed input. */
export function deserialize(s: SerializedState): GameState {
  const ownedGenerators: Record<string, Decimal> = {};
  for (const [id, count] of Object.entries(s.ownedGenerators)) {
    ownedGenerators[id] = parseDecimal(count, `ownedGenerators.${id}`);
  }
  return {
    version: CURRENT_SAVE_VERSION,
    essence: parseDecimal(s.essence, "essence"),
    ownedGenerators,
    unlockedSkills: [...s.unlockedSkills],
    lastTick: s.lastTick,
    stats: {
      totalEssenceEarned: parseDecimal(s.stats.totalEssenceEarned, "stats.totalEssenceEarned"),
      totalClicks: s.stats.totalClicks,
    },
  };
}

/** Wrap current state into an envelope ready to persist. */
export function toEnvelope(state: GameState, nowMs: number): SaveEnvelope {
  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: nowMs,
    state: serialize(state),
  };
}

type ValidationResult =
  | { ok: true; value: SaveEnvelope }
  | { ok: false; error: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isObject(value) && Object.values(value).every((v) => typeof v === "string");
}

/** Structural validation; returns a typed result, never throws. */
export function validateEnvelope(raw: unknown): ValidationResult {
  if (!isObject(raw)) return { ok: false, error: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, error: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number") return { ok: false, error: "Missing/invalid savedAt" };

  const state = raw.state;
  if (!isObject(state)) return { ok: false, error: "Missing/invalid state" };
  if (typeof state.essence !== "string") return { ok: false, error: "Invalid state.essence" };
  if (!isStringRecord(state.ownedGenerators)) {
    return { ok: false, error: "Invalid state.ownedGenerators" };
  }
  if (
    !Array.isArray(state.unlockedSkills) ||
    !state.unlockedSkills.every((s) => typeof s === "string")
  ) {
    return { ok: false, error: "Invalid state.unlockedSkills" };
  }
  if (typeof state.lastTick !== "number") return { ok: false, error: "Invalid state.lastTick" };

  const stats = state.stats;
  if (!isObject(stats)) return { ok: false, error: "Invalid state.stats" };
  if (typeof stats.totalEssenceEarned !== "string") {
    return { ok: false, error: "Invalid state.stats.totalEssenceEarned" };
  }
  if (typeof stats.totalClicks !== "number") {
    return { ok: false, error: "Invalid state.stats.totalClicks" };
  }

  return { ok: true, value: raw as unknown as SaveEnvelope };
}
