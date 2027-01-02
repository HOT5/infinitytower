import { d, Decimal, ZERO } from "../../decimal";
import { miningContent } from "../../../../content/mining";
import type { SteamCatalog } from "../../../../content/steam/catalog";
import { createInitialSteamState } from "./state";
import type { RngState, SteamLegacyState, SteamState } from "./model";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function safeKey(key: string): boolean {
  return key !== "__proto__" && key !== "constructor" && key !== "prototype";
}

export function requireFiniteNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`invalid ${field}`);
  return value;
}

export function requireCount(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`invalid ${field}`);
  }
  return value;
}

export function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`invalid ${field}`);
  return value;
}

export function parseDecimal(value: unknown, field: string): Decimal {
  if (typeof value !== "string") throw new Error(`invalid ${field}`);
  let result: Decimal;
  try {
    result = d(value);
  } catch {
    throw new Error(`invalid ${field}`);
  }
  if (!Number.isFinite(result.mantissa) || !Number.isFinite(result.exponent)) {
    throw new Error(`invalid ${field}`);
  }
  return result;
}

export function parseDecimalMap(raw: unknown, field: string): Record<string, Decimal> {
  if (!isRecord(raw)) throw new Error(`invalid ${field}`);
  const out: Record<string, Decimal> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!safeKey(key)) continue;
    const amount = parseDecimal(value, `${field}.${key}`);
    if (amount.lt(ZERO)) throw new Error(`negative balance for ${key}`);
    out[key] = amount;
  }
  return out;
}

export function parseRng(raw: unknown): RngState {
  if (!isRecord(raw) || typeof raw.seed !== "string") throw new Error("invalid rng");
  return { seed: raw.seed, counter: requireCount(raw.counter, "rng.counter") };
}

export function parseDrillCounts(raw: Record<string, unknown>): Record<string, number> {
  const known = new Set(miningContent.drills.map((fleet) => fleet.digsOreId));
  const coal = miningContent.drills[0]?.digsOreId ?? "coal";
  if (raw.drillCounts !== undefined) {
    if (!isRecord(raw.drillCounts)) throw new Error("invalid drillCounts");
    const out: Record<string, number> = {};
    for (const [fleetId, value] of Object.entries(raw.drillCounts)) {
      const count = requireCount(value, `drillCounts.${fleetId}`);
      if (!known.has(fleetId) && count > 0) throw new Error(`unknown fleet ${fleetId}`);
      out[fleetId] = count;
    }
    return out;
  }
  if (raw.drillCount !== undefined) return { [coal]: requireCount(raw.drillCount, "drillCount") };
  return { [coal]: miningContent.tuning.starterDrills };
}

export function parseResearchIds(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.some((entry) => typeof entry !== "string")) {
    throw new Error("invalid researchedIds");
  }
  return [...raw] as string[];
}

function parseLegacy(raw: Record<string, unknown>, rng: RngState): SteamLegacyState {
  const generatorCount = requireCount(raw.generatorCount, "generatorCount");
  const labCount = requireCount(raw.labCount, "labCount");
  const labSharePercent = requireFiniteNumber(raw.labSharePercent, "labSharePercent");
  if (labSharePercent < 0 || labSharePercent > 100) throw new Error("invalid labSharePercent");
  const science = parseDecimal(raw.science, "science");
  if (science.lt(ZERO)) throw new Error("negative science");
  const tapOreId = typeof raw.tapOreId === "string" && miningContent.oreTypes.some((ore) => ore.id === raw.tapOreId)
    ? raw.tapOreId
    : miningContent.tuning.tapYield.oreId;
  return {
    enabled: false,
    generatorCount,
    drillCounts: parseDrillCounts(raw),
    labCount,
    science,
    labSharePercent,
    tapOreId,
    researchedIds: parseResearchIds(raw.researchedIds),
    rng,
  };
}

export function migrateV21(raw: unknown, nowMs: number, catalog: SteamCatalog): SteamState {
  if (!isRecord(raw) || raw.version !== 21) throw new Error("unsupported save version");
  requireFiniteNumber(raw.savedAt, "savedAt");
  if (!isRecord(raw.state)) throw new Error("invalid state");
  requireFiniteNumber(raw.state.lastTick, "lastTick");
  if (!isRecord(raw.state.mine) || !isRecord(raw.state.mine.power)) throw new Error("invalid mine");
  const rng = parseRng(raw.state.rng);
  const inventory = parseDecimalMap(raw.state.mine.inventory, "mine.inventory");
  for (const resourceId of catalog.resources) {
    if (!(resourceId in inventory)) inventory[resourceId] = ZERO;
  }
  const legacy = parseLegacy(raw.state.mine.power, rng);
  return { ...createInitialSteamState(nowMs, catalog), inventory, legacy };
}

export function migrateSteam(raw: unknown, fromVersion: number, nowMs: number, catalog: SteamCatalog): SteamState {
  if (fromVersion !== 21) throw new Error(`unsupported steam save ${fromVersion}`);
  return migrateV21(raw, nowMs, catalog);
}
