/**
 * Save schema v5 + pure (de)serialization (Constitution V). No I/O here.
 * Decimals are persisted as strings so JSON round-trips losslessly.
 *
 * The load pipeline is version-aware: `validateEnvelope` does only minimal
 * structural checks (so a v1–v4 save survives to `migrate`), `migrate`
 * upgrades the raw state to v5 (chain-collapse: any pre-v5 save discards
 * legacy combat fields and re-seeds a fresh mine), and `deserialize`
 * strictly parses the v5 shape — throwing on malformed input, which the
 * caller treats as "start fresh" (never a silent wipe of a *valid* save).
 *
 * v5 shape: `{ rng, mine: { activeMineId, sites, equippedPickaxeId,
 * inventory: { ore }, credits }, lastTick }`. Adding a yield channel in
 * Tier 1 is an additive optional key on `KeyedYield` (Principle XI).
 */
import { Decimal, d } from "../../lib/decimal";
import type { KeyedYield, MineState, MiningState, RngState, SiteState } from "../model";

export const SAVE_KEY = "infinity-tower/save";
export const CURRENT_SAVE_VERSION = 5;

export interface SerializedRngState {
  seed: string;
  counter: number;
}

export interface SerializedSiteState {
  remaining: string;
}

export interface SerializedKeyedYield {
  ore: string;
}

export interface SerializedMineState {
  activeMineId: string;
  sites: Record<string, SerializedSiteState>;
  equippedPickaxeId: string;
  inventory: SerializedKeyedYield;
  credits: string;
}

/** Decimals serialized as strings; everything JSON-safe (v5). */
export interface SerializedState {
  rng: SerializedRngState;
  mine: SerializedMineState;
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

function deserializeRng(raw: unknown): RngState {
  const rng = asObject(raw, "rng");
  const counter = asInt(rng.counter, "rng.counter");
  if (counter < 0) throw new Error("rng.counter must be non-negative");
  return { seed: asString(rng.seed, "rng.seed"), counter };
}

function deserializeSites(raw: unknown): Record<string, SiteState> {
  const sites = asObject(raw, "mine.sites");
  const out: Record<string, SiteState> = {};
  for (const [id, value] of Object.entries(sites)) {
    const site = asObject(value, `mine.sites.${id}`);
    out[id] = { remaining: parseDecimal(site.remaining, `mine.sites.${id}.remaining`) };
  }
  return out;
}

function deserializeInventory(raw: unknown): KeyedYield {
  const inv = asObject(raw, "mine.inventory");
  return { ore: parseDecimal(inv.ore, "mine.inventory.ore") };
}

function deserializeMine(raw: unknown): MineState {
  const mine = asObject(raw, "mine");
  return {
    activeMineId: asString(mine.activeMineId, "mine.activeMineId"),
    sites: deserializeSites(mine.sites),
    equippedPickaxeId: asString(mine.equippedPickaxeId, "mine.equippedPickaxeId"),
    inventory: deserializeInventory(mine.inventory),
    credits: parseDecimal(mine.credits, "mine.credits"),
  };
}

/** MiningState -> SerializedState (Decimal.toString()). */
export function serialize(state: MiningState): SerializedState {
  const sites: Record<string, SerializedSiteState> = {};
  for (const [id, site] of Object.entries(state.mine.sites)) {
    sites[id] = { remaining: site.remaining.toString() };
  }
  return {
    rng: { ...state.rng },
    mine: {
      activeMineId: state.mine.activeMineId,
      sites,
      equippedPickaxeId: state.mine.equippedPickaxeId,
      inventory: { ore: state.mine.inventory.ore.toString() },
      credits: state.mine.credits.toString(),
    },
    lastTick: state.lastTick,
  };
}

/** SerializedState -> MiningState (new Decimal(...)). Throws on malformed input. */
export function deserialize(s: SerializedState): MiningState {
  return {
    version: CURRENT_SAVE_VERSION,
    rng: deserializeRng(s.rng),
    mine: deserializeMine(s.mine),
    lastTick: asInt(s.lastTick, "lastTick"),
  };
}

/** Wrap current state into an envelope ready to persist. */
export function toEnvelope(state: MiningState, nowMs: number): SaveEnvelope {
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
 * Minimal structural validation (version-agnostic): an object with a numeric
 * `version`, numeric `savedAt`, and an object `state`. Version-specific shape
 * is enforced later by `migrate` + `deserialize`, so older saves are not
 * rejected here. Never throws.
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
