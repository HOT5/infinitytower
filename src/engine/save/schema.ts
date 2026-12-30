import { Decimal, d, ZERO } from "../../lib/decimal";
import { miningContent, type MiningTuning } from "../../content/mining";
import { VEIN_LAYER_COUNT, type VeinContent } from "../../content/veins";
import type {
  ManualBatchState,
  MiningState,
  MineState,
  PowerState,
  RngState,
  SteamMachineState,
  SteamState,
  VeinCell,
  VeinState,
} from "../model";

export const SAVE_KEY = "infinity-tower/070-save";
export const CURRENT_SAVE_VERSION = 21;
export const STEAM_SAVE_KEY = "infinity-tower/steam-save";
export const STEAM_BACKUP_KEY = "infinity-tower/steam-save-backup";
export const STEAM_SAVE_VERSION = 30;
export const VEIN_SAVE_KEY = "infinity-tower/vein-save";
export const VEIN_SAVE_VERSION = 4;

export interface SerializedRngState {
  seed: string;
  counter: number;
}

export interface SerializedPowerState {
  generatorCount: number;
  drillCount?: number;
  drillCounts?: Record<string, number>;
  tapOreId?: string;
  labCount: number;
  science: string;
  labSharePercent: number;
  researchedIds: string[];
  houseCount?: number;
  population?: number;
  stokerCount?: number;
  minerCount?: number;
  researcherCount?: number;
  arrivalAccumulatorMs?: number;
}

export interface SerializedMineState {
  inventory: Record<string, string>;
  power: SerializedPowerState;
}

export interface SerializedState {
  rng: SerializedRngState;
  mine: SerializedMineState;
  lastTick: number;
}

export interface SaveEnvelope {
  version: number;
  savedAt: number;
  state: SerializedState;
}

export interface RawEnvelope {
  version: number;
  savedAt: number;
  state: Record<string, unknown>;
}

export function parseDecimal(value: unknown, field: string): Decimal {
  if (typeof value !== "string") throw new Error(`Expected string for ${field}, got ${typeof value}`);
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
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Expected number for ${field}`);
  return value;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string") throw new Error(`Expected string for ${field}, got ${typeof value}`);
  return value;
}

function deserializeRng(raw: unknown): RngState {
  const rng = asObject(raw, "rng");
  const counter = asInt(rng.counter, "rng.counter");
  if (counter < 0) throw new Error("rng.counter must be non-negative");
  return { seed: asString(rng.seed, "rng.seed"), counter };
}

function deserializeDecimalMap(raw: unknown, field: string): Record<string, Decimal> {
  const obj = asObject(raw, field);
  const out: Record<string, Decimal> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    out[key] = parseDecimal(value, `${field}.${key}`);
  }
  return out;
}

function parsePower(raw: unknown, tuning: MiningTuning): PowerState {
  const seeded = (): PowerState => {
    console.warn("save: mine.power missing/malformed; seeding starter power");
    return {
      generatorCount: tuning.starterGenerators,
      drillCounts: { [miningContent.drills[0].digsOreId]: tuning.starterDrills },
      tapOreId: tuning.tapYield.oreId,
      labCount: tuning.starterLabs,
      science: ZERO,
      labSharePercent: tuning.defaultLabSharePercent,
      researchedIds: [],
      houseCount: 0,
      population: miningContent.village.starterPopulation,
      stokerCount: 0,
      minerCount: 0,
      researcherCount: 0,
      arrivalAccumulatorMs: 0,
    };
  };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return seeded();
  const obj = raw as Record<string, unknown>;
  if (typeof obj.generatorCount !== "number" || !Number.isFinite(obj.generatorCount) || obj.generatorCount < 0) {
    return seeded();
  }
  const count = (v: unknown, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : fallback;
  let science = ZERO;
  if (obj.science !== undefined) {
    try {
      science = parseDecimal(obj.science, "mine.power.science");
    } catch {
      console.warn("save: mine.power.science malformed; defaulting to 0");
    }
  }
  const researchedIds: string[] = [];
  if (Array.isArray(obj.researchedIds)) {
    for (const entry of obj.researchedIds) {
      if (typeof entry !== "string") continue;
      if (!miningContent.coalResearch.some((r) => r.id === entry)) continue;
      if (!researchedIds.includes(entry)) researchedIds.push(entry);
    }
  }
  const population = count(obj.population, miningContent.village.starterPopulation);
  const stokers = Math.min(count(obj.stokerCount, 0), population);
  const miners = Math.min(count(obj.minerCount, 0), population - stokers);
  const researchers = Math.min(count(obj.researcherCount, 0), population - stokers - miners);
  const starterOreId = miningContent.drills[0].digsOreId;
  let drillCounts: Record<string, number>;
  const rawCounts = obj.drillCounts;
  if (typeof rawCounts === "object" && rawCounts !== null && !Array.isArray(rawCounts)) {
    drillCounts = {};
    const entries = rawCounts as Record<string, unknown>;
    for (const fleet of miningContent.drills) {
      drillCounts[fleet.digsOreId] = count(entries[fleet.digsOreId], 0);
    }
  } else if (obj.drillCount !== undefined) {
    drillCounts = { [starterOreId]: count(obj.drillCount, tuning.starterDrills) };
  } else {
    console.warn("save: mine.power drill counts absent; seeding starter drills");
    drillCounts = { [starterOreId]: tuning.starterDrills };
  }
  const tapOreId =
    typeof obj.tapOreId === "string" && miningContent.oreTypes.some((o) => o.id === obj.tapOreId)
      ? obj.tapOreId
      : tuning.tapYield.oreId;
  return {
    generatorCount: Math.trunc(obj.generatorCount),
    drillCounts,
    tapOreId,
    labCount: count(obj.labCount, tuning.starterLabs),
    science,
    labSharePercent: Math.min(100, count(obj.labSharePercent, tuning.defaultLabSharePercent)),
    researchedIds,
    houseCount: count(obj.houseCount, 0),
    population,
    stokerCount: stokers,
    minerCount: miners,
    researcherCount: researchers,
    arrivalAccumulatorMs: count(obj.arrivalAccumulatorMs, 0),
  };
}

function deserializeMine(raw: unknown): MineState {
  const mine = asObject(raw, "mine");
  const inventory = deserializeDecimalMap(mine.inventory, "mine.inventory");
  for (const ore of miningContent.oreTypes) {
    if (!(ore.id in inventory)) {
      console.warn(`save: mine.inventory missing oreType "${ore.id}"; seeding 0`);
      inventory[ore.id] = ZERO;
    }
  }
  return { inventory, power: parsePower(mine.power, miningContent.tuning) };
}

function serializeDecimalMap(map: Record<string, Decimal>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(map)) out[key] = value.toString();
  return out;
}

export function serialize(state: MiningState): SerializedState {
  return {
    rng: { ...state.rng },
    mine: {
      inventory: serializeDecimalMap(state.mine.inventory),
      power: {
        generatorCount: state.mine.power.generatorCount,
        drillCounts: { ...state.mine.power.drillCounts },
        tapOreId: state.mine.power.tapOreId,
        labCount: state.mine.power.labCount,
        science: state.mine.power.science.toString(),
        labSharePercent: state.mine.power.labSharePercent,
        researchedIds: [...state.mine.power.researchedIds],
        houseCount: state.mine.power.houseCount,
        population: state.mine.power.population,
        stokerCount: state.mine.power.stokerCount,
        minerCount: state.mine.power.minerCount,
        researcherCount: state.mine.power.researcherCount,
        arrivalAccumulatorMs: state.mine.power.arrivalAccumulatorMs,
      },
    },
    lastTick: state.lastTick,
  };
}

export function deserialize(s: unknown): MiningState {
  const state = asObject(s, "state");
  return {
    version: CURRENT_SAVE_VERSION,
    rng: deserializeRng(state.rng),
    mine: deserializeMine(state.mine),
    lastTick: asInt(state.lastTick, "lastTick"),
  };
}

export function toEnvelope(state: MiningState, nowMs: number): SaveEnvelope {
  return { version: CURRENT_SAVE_VERSION, savedAt: nowMs, state: serialize(state) };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateEnvelope(raw: unknown): { ok: true; value: RawEnvelope } | { ok: false; error: string } {
  if (!isObject(raw)) return { ok: false, error: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, error: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number") return { ok: false, error: "Missing/invalid savedAt" };
  if (!isObject(raw.state)) return { ok: false, error: "Missing/invalid state" };
  return { ok: true, value: { version: raw.version, savedAt: raw.savedAt, state: raw.state } };
}

export interface SerializedSteamLegacyState {
  enabled: boolean;
  generatorCount: number;
  drillCounts: Record<string, number>;
  labCount: number;
  science: string;
  labSharePercent: number;
  tapOreId: string;
  researchedIds: string[];
  rng: SerializedRngState;
}

export interface SerializedSteamState {
  inventory: Record<string, string>;
  machines: Record<string, SteamMachineState>;
  furnaces: (ManualBatchState | null)[];
  furnaceWork: Record<number, {
    ores: Record<string, string>;
    fuel: string | null;
    fire: { resourceId: string; reserved: string; heat: string; smelted: string } | null;
    exhausted: boolean;
  }>;
  manualBatch: ManualBatchState | null;
  proof: { batches: number; ticks: number; output: Record<string, string> };
  facts: Record<string, boolean>;
  counters: Record<string, number>;
  rng: SerializedRngState;
  cursorMs: number;
  remainderMs: number;
  pickaxeTier: number;
  legacy?: SerializedSteamLegacyState;
}

export interface SteamSaveEnvelope {
  version: number;
  savedAt: number;
  state: SerializedSteamState;
}

export function serializeSteam(state: SteamState): SerializedSteamState {
  const machines: Record<string, SteamMachineState> = {};
  for (const [machineId, ms] of Object.entries(state.machines)) machines[machineId] = { ...ms };
  const serialized: SerializedSteamState = {
    inventory: serializeDecimalMap(state.inventory),
    machines,
    furnaces: state.furnaces.map(batch => batch && { ...batch }),
    furnaceWork: Object.fromEntries(Object.entries(state.furnaceWork).map(([index, load]) => [index, {
      ...load,
      ores: serializeDecimalMap(load.ores),
      fire: load.fire && {
        resourceId: load.fire.resourceId,
        reserved: load.fire.reserved.toString(),
        heat: load.fire.heat.toString(),
        smelted: load.fire.smelted.toString(),
      },
    }])),
    manualBatch: state.manualBatch === null ? null : { ...state.manualBatch },
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: serializeDecimalMap(state.proof.output),
    },
    facts: { ...state.facts },
    counters: { ...state.counters },
    rng: { ...state.rng },
    cursorMs: state.cursorMs,
    remainderMs: state.remainderMs,
    pickaxeTier: state.pickaxeTier,
  };
  const legacy = state.legacy;
  if (legacy !== undefined) {
    serialized.legacy = {
      enabled: legacy.enabled,
      generatorCount: legacy.generatorCount,
      drillCounts: { ...legacy.drillCounts },
      labCount: legacy.labCount,
      science: legacy.science.toString(),
      labSharePercent: legacy.labSharePercent,
      tapOreId: legacy.tapOreId,
      researchedIds: [...legacy.researchedIds],
      rng: { ...legacy.rng },
    };
  }
  return serialized;
}

export function toSteamEnvelope(state: SteamState, nowMs: number): SteamSaveEnvelope {
  return { version: STEAM_SAVE_VERSION, savedAt: nowMs, state: serializeSteam(state) };
}

export interface SerializedVeinCell {
  mixId: string;
  layerIndex: number;
  remainders: [string, string, string, string];
  discoveredProgress: number;
  identified: boolean;
}

export interface SerializedVeinState {
  rng: SerializedRngState;
  cells: SerializedVeinCell[];
  pickaxesOwned: number[];
  characterCell: number;
}

export interface VeinSaveEnvelope {
  version: number;
  savedAt: number;
  state: SerializedVeinState;
}

export function serializeVein(state: VeinState): SerializedVeinState {
  return {
    rng: { ...state.rng },
    cells: state.cells.map((cell) => ({
      mixId: cell.mixId,
      layerIndex: cell.layerIndex,
      remainders: [
        cell.remainders[0].toString(),
        cell.remainders[1].toString(),
        cell.remainders[2].toString(),
        cell.remainders[3].toString(),
      ],
      discoveredProgress: cell.discoveredProgress,
      identified: cell.identified,
    })),
    pickaxesOwned: [...state.pickaxesOwned],
    characterCell: state.characterCell,
  };
}

export function toVeinEnvelope(state: VeinState, nowMs: number): VeinSaveEnvelope {
  return { version: VEIN_SAVE_VERSION, savedAt: nowMs, state: serializeVein(state) };
}

function requireInteger(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`invalid ${field}`);
  }
  return value;
}

export function deserializeVeinCell(raw: unknown, index: number, content: VeinContent, mixIds: Set<string>): VeinCell {
  const where = `cells[${index}]`;
  const cell = asObject(raw, where);
  const mixId = asString(cell.mixId, `${where}.mixId`);
  if (!mixIds.has(mixId)) throw new Error(`unknown mix "${mixId}"`);
  const layerIndex = requireInteger(cell.layerIndex, `${where}.layerIndex`, 0, VEIN_LAYER_COUNT - 1);
  if (!Array.isArray(cell.remainders) || cell.remainders.length !== VEIN_LAYER_COUNT) {
    throw new Error(`invalid ${where}.remainders`);
  }
  const remainders = cell.remainders.map((value, layer) => {
    const qty = parseDecimal(value, `${where}.remainders[${layer}]`);
    if (qty.lt(ZERO)) throw new Error(`negative remainder for ${where}.remainders[${layer}]`);
    return qty;
  }) as [Decimal, Decimal, Decimal, Decimal];
  const discoveredProgress = requireInteger(
    cell.discoveredProgress,
    `${where}.discoveredProgress`,
    0,
    content.tuning.identificationThreshold,
  );
  if (typeof cell.identified !== "boolean") throw new Error(`invalid ${where}.identified`);
  return { mixId, layerIndex, remainders, discoveredProgress, identified: cell.identified };
}

export function deserializeVein(raw: unknown, content: VeinContent): VeinState {
  const envelope = asObject(raw, "vein envelope");
  if (asInt(envelope.version, "version") !== VEIN_SAVE_VERSION) {
    throw new Error(`unsupported vein save version ${String(envelope.version)}`);
  }
  const state = asObject(envelope.state, "state");
  const rng = deserializeRng(state.rng);
  if (!Array.isArray(state.cells)) throw new Error("invalid cells");
  if (state.cells.length !== content.tuning.gridCells) {
    throw new Error(`invalid cells length ${state.cells.length}`);
  }
  const mixIds = new Set(content.mixes.map((mix) => mix.id));
  const cells = state.cells.map((rawCell, index) => deserializeVeinCell(rawCell, index, content, mixIds));
  if (!Array.isArray(state.pickaxesOwned)) throw new Error("invalid pickaxesOwned");
  const pickaxesOwned = state.pickaxesOwned.map((value, index) =>
    requireInteger(value, `pickaxesOwned[${index}]`, 1, content.pickaxes.length),
  );
  const characterCell = requireInteger(state.characterCell, "characterCell", 0, content.tuning.gridCells - 1);
  return { version: VEIN_SAVE_VERSION, rng, cells, pickaxesOwned, characterCell };
}
