import { VEIN_LAYER_COUNT, veinContent, type VeinContent } from "../../../content/veins";
import { Decimal, ZERO } from "../decimal";
import { miningContent } from "../../../content/mining";
import type { SteamCatalog } from "../../../content/steam/catalog";
import {
  isRecord,
  parseDecimal,
  parseDecimalMap,
  parseDrillCounts,
  parseResearchIds,
  parseRng,
  requireBoolean,
  requireCount,
  requireFiniteNumber,
} from "../modules/steam/migrate";
import { veinErrors } from "../modules/vein/vein";
import type { VeinSlice } from "../modules/vein/model";
import type { VeinCell } from "../../model";
import { furnaceFuels, furnaceSmeltables, isWholeAmount } from "../modules/steam/furnace";
import type {
  ManualBatchState,
  RngState,
  SteamLegacyState,
  SteamMachineState,
  SteamRunMode,
  SteamState,
} from "../modules/steam/model";
import { createInitialSteamState } from "../modules/steam/state";
import type { StockState } from "../modules/stock/model";
import { validStockState } from "../modules/stock/stock";

export interface SerializedRng {
  seed: string;
  counter: number;
}

export interface SerializedLegacy {
  enabled: boolean;
  generatorCount: number;
  drillCounts: Record<string, number>;
  labCount: number;
  science: string;
  labSharePercent: number;
  tapOreId: string;
  researchedIds: string[];
  rng: SerializedRng;
}

export interface SerializedFurnaceLoad {
  ores: Record<string, string>;
  fuel: string | null;
  fire: { resourceId: string; reserved: string; heat: string; smelted: string } | null;
  exhausted: boolean;
}

export interface SerializedSteamPayload {
  inventory: Record<string, string>;
  machines: Record<string, SteamMachineState>;
  furnaces: (ManualBatchState | null)[];
  furnaceWork: Record<number, SerializedFurnaceLoad>;
  manualBatch: ManualBatchState | null;
  proof: { batches: number; ticks: number; output: Record<string, string> };
  facts: Record<string, boolean>;
  counters: Record<string, number>;
  rng: SerializedRng;
  cursorMs: number;
  remainderMs: number;
  pickaxeTier: number;
  legacy?: SerializedLegacy;
}

export function encodeSteamPayload(state: SteamState): SerializedSteamPayload {
  const machines: Record<string, SteamMachineState> = {};
  for (const [machineId, machine] of Object.entries(state.machines)) machines[machineId] = { ...machine };
  const serialized: SerializedSteamPayload = {
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([id, amount]) => [id, amount.toString()])),
    machines,
    furnaces: state.furnaces.map((batch) => (batch === null ? null : { ...batch })),
    furnaceWork: Object.fromEntries(
      Object.entries(state.furnaceWork).map(([index, load]) => [
        index,
        {
          ...load,
          ores: Object.fromEntries(Object.entries(load.ores).map(([id, amount]) => [id, amount.toString()])),
          fire: load.fire === null
            ? null
            : {
                resourceId: load.fire.resourceId,
                reserved: load.fire.reserved.toString(),
                heat: load.fire.heat.toString(),
                smelted: load.fire.smelted.toString(),
              },
        },
      ]),
    ),
    manualBatch: state.manualBatch === null ? null : { ...state.manualBatch },
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: Object.fromEntries(Object.entries(state.proof.output).map(([id, amount]) => [id, amount.toString()])),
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

function parseLegacyRecord(raw: unknown): SteamLegacyState {
  if (!isRecord(raw)) throw new Error("invalid legacy record");
  const enabled = requireBoolean(raw.enabled, "legacy.enabled");
  const generatorCount = requireCount(raw.generatorCount, "legacy.generatorCount");
  const labCount = requireCount(raw.labCount, "legacy.labCount");
  const share = raw.labSharePercent;
  if (typeof share !== "number" || !Number.isFinite(share) || share < 0 || share > 100) {
    throw new Error("invalid legacy.labSharePercent");
  }
  const science = parseDecimal(raw.science, "legacy.science");
  if (science.lt(ZERO)) throw new Error("negative legacy.science");
  const tapOreId =
    typeof raw.tapOreId === "string" && miningContent.oreTypes.some((ore) => ore.id === raw.tapOreId)
      ? raw.tapOreId
      : miningContent.tuning.tapYield.oreId;
  return {
    enabled,
    generatorCount,
    drillCounts: parseDrillCounts(raw),
    labCount,
    science,
    labSharePercent: share,
    tapOreId,
    researchedIds: parseResearchIds(raw.researchedIds),
    rng: parseRng(raw.rng),
  };
}

function parseMachineState(machineId: string, raw: unknown, catalog: SteamCatalog): SteamMachineState {
  if (!isRecord(raw)) throw new Error(`invalid machine "${machineId}"`);
  const def = catalog.content.machines.find((machine) => machine.id === machineId);
  const installed = requireBoolean(raw.installed, `${machineId}.installed`);
  const enabled = requireBoolean(raw.enabled, `${machineId}.enabled`);
  if (raw.runMode !== "off" && raw.runMode !== "once" && raw.runMode !== "repeat") {
    throw new Error(`invalid runMode for machine "${machineId}"`);
  }
  let batchRecipeId: string | null = null;
  if (raw.batchRecipeId !== undefined && raw.batchRecipeId !== null) {
    if (typeof raw.batchRecipeId !== "string" || !catalog.content.recipes.some((recipe) => recipe.id === raw.batchRecipeId)) {
      throw new Error(`unknown active recipe "${String(raw.batchRecipeId)}"`);
    }
    batchRecipeId = raw.batchRecipeId;
  }
  const batchTicksRemaining = requireCount(raw.batchTicksRemaining, `${machineId}.batchTicksRemaining`);
  const batchCounted = requireBoolean(raw.batchCounted, `${machineId}.batchCounted`);
  const paidBurnTicks = requireCount(raw.paidBurnTicks, `${machineId}.paidBurnTicks`);
  let selectedFuel: string | null = null;
  if (raw.selectedFuel !== undefined && raw.selectedFuel !== null) {
    if (
      typeof raw.selectedFuel !== "string" ||
      !(def?.fuelAlternatives ?? []).some((fuel) => fuel.resourceId === raw.selectedFuel)
    ) {
      throw new Error(`unknown fuel "${String(raw.selectedFuel)}" for machine "${machineId}"`);
    }
    selectedFuel = raw.selectedFuel;
  }
  const reserve = requireCount(raw.reserve, `${machineId}.reserve`);
  const priority = requireCount(raw.priority, `${machineId}.priority`);
  const placement = requireCount(raw.placement, `${machineId}.placement`);
  return {
    installed,
    enabled,
    runMode: raw.runMode as SteamRunMode,
    batchRecipeId,
    batchTicksRemaining,
    batchCounted,
    paidBurnTicks,
    selectedFuel,
    reserve,
    priority,
    placement,
  };
}

export function decodeSteamPayload(raw: unknown, catalog: SteamCatalog): SteamState {
  if (!isRecord(raw)) throw new Error("invalid steam state");
  const base = createInitialSteamState(0, catalog);
  const inventory = parseDecimalMap(raw.inventory, "inventory");
  for (const resourceId of catalog.resources) {
    if (!(resourceId in inventory)) inventory[resourceId] = ZERO;
  }

  const machines: Record<string, SteamMachineState> = { ...base.machines };
  if (!isRecord(raw.machines)) throw new Error("invalid machines");
  for (const [machineId, value] of Object.entries(raw.machines)) {
    if (!catalog.content.machines.some((machine) => machine.id === machineId)) {
      throw new Error(`unknown active machine "${machineId}"`);
    }
    machines[machineId] = parseMachineState(machineId, value, catalog);
  }

  function parseBatch(value: unknown, furnace: boolean): ManualBatchState | null {
    if (value === null) return null;
    if (!isRecord(value)) throw new Error("invalid batch");
    const recipe = catalog.content.recipes.find((entry) => entry.id === value.recipeId);
    const ticksRemaining = requireCount(value.ticksRemaining, "batch.ticksRemaining");
    if (
      !recipe ||
      (recipe.stationId === "furnace") !== furnace ||
      ticksRemaining < 1 ||
      ticksRemaining > recipe.durationTicks ||
      !machines[recipe.stationId]?.installed ||
      catalog.content.machines.find((machine) => machine.id === recipe.stationId)?.behavior !== "manual"
    ) {
      throw new Error(`invalid active recipe "${String(value.recipeId)}"`);
    }
    let gain: Record<string, number> | undefined;
    if (value.gain !== undefined) {
      if (!isRecord(value.gain)) throw new Error("invalid batch gain");
      gain = {};
      for (const [resourceId, qty] of Object.entries(value.gain)) {
        gain[resourceId] = requireCount(qty, `batch.gain.${resourceId}`);
      }
    }
    return { recipeId: recipe.id, ticksRemaining, gain };
  }

  const manualBatch = parseBatch(raw.manualBatch ?? null, false);
  if (!Array.isArray(raw.furnaces) || Boolean(machines.furnace?.installed) !== (raw.furnaces.length > 0)) {
    throw new Error("invalid furnace count");
  }
  const furnaces = raw.furnaces.map((value) => parseBatch(value, true));
  const furnaceWork: SteamState["furnaceWork"] = {};
  if (raw.furnaceWork !== undefined) {
    if (!isRecord(raw.furnaceWork)) throw new Error("invalid furnace work");
    const fuelIds = new Set(furnaceFuels(catalog).map((fuel) => fuel.resourceId));
    const smeltables = furnaceSmeltables(catalog);
    for (const [key, value] of Object.entries(raw.furnaceWork)) {
      const index = Number(key);
      if (!Number.isInteger(index) || String(index) !== key || index < 0 || index >= furnaces.length || !isRecord(value)) {
        throw new Error("invalid furnace slot");
      }
      const ores = parseDecimalMap(value.ores, "furnace ores");
      for (const [oreId, qty] of Object.entries(ores)) {
        if (!Object.prototype.hasOwnProperty.call(smeltables, oreId) || !isWholeAmount(qty) || !qty.gt(ZERO)) {
          throw new Error("invalid loaded ore");
        }
      }
      const fuel = value.fuel;
      if (fuel !== null && (typeof fuel !== "string" || !fuelIds.has(fuel))) throw new Error("invalid furnace fuel");
      let fire: SteamState["furnaceWork"][number]["fire"] = null;
      if (value.fire !== null) {
        const source = value.fire;
        if (
          !isRecord(source) ||
          typeof source.resourceId !== "string" ||
          !fuelIds.has(source.resourceId) ||
          !Object.keys(ores).length ||
          furnaces[index] !== null
        ) {
          throw new Error("invalid furnace fire");
        }
        const reserved = parseDecimal(source.reserved, "reserved furnace fuel");
        const heat = parseDecimal(source.heat, "furnace heat");
        const smelted = parseDecimal(source.smelted, "smelted ore");
        if (reserved.lt(ZERO) || !isWholeAmount(heat) || !isWholeAmount(smelted) || !reserved.add(heat).gt(ZERO)) {
          throw new Error("invalid furnace fuel reserve");
        }
        fire = { resourceId: source.resourceId, reserved, heat, smelted };
      }
      furnaceWork[index] = { ores, fuel, fire, exhausted: requireBoolean(value.exhausted, "furnace.exhausted") };
    }
  }

  if (!isRecord(raw.proof)) throw new Error("invalid proof");
  const batches = requireCount(raw.proof.batches, "proof.batches");
  const proofTicks = requireCount(raw.proof.ticks, "proof.ticks");
  const proofOutput = parseDecimalMap(raw.proof.output, "proof.output");

  const facts: Record<string, boolean> = {};
  if (!isRecord(raw.facts)) throw new Error("invalid facts");
  for (const [goalId, value] of Object.entries(raw.facts)) {
    if (!catalog.content.goals.some((goal) => goal.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
    facts[goalId] = requireBoolean(value, `facts.${goalId}`);
  }

  const counters: Record<string, number> = {};
  if (!isRecord(raw.counters)) throw new Error("invalid counters");
  for (const [key, value] of Object.entries(raw.counters)) {
    const sep = key.lastIndexOf("#");
    const goalId = sep === -1 ? key : key.slice(0, sep);
    if (!catalog.content.goals.some((goal) => goal.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
      throw new Error(`invalid counter "${key}"`);
    }
    counters[key] = value;
  }

  const cursorMs = requireFiniteNumber(raw.cursorMs, "cursorMs");
  const remainderMs = requireCount(raw.remainderMs, "remainderMs");
  if (remainderMs >= 1000) throw new Error("remainderMs must be < 1000");

  let legacy: SteamLegacyState | undefined;
  if (raw.legacy !== undefined && raw.legacy !== null) {
    legacy = parseLegacyRecord(raw.legacy);
  }

  const pickaxeTier =
    typeof raw.pickaxeTier === "number" && Number.isSafeInteger(raw.pickaxeTier) && raw.pickaxeTier >= 0
      ? raw.pickaxeTier
      : 0;

  const rng: RngState = raw.rng !== undefined ? parseRng(raw.rng) : base.rng;

  return {
    ...base,
    inventory,
    machines,
    furnaces,
    furnaceWork,
    manualBatch,
    proof: { batches, ticks: proofTicks, output: proofOutput },
    facts: { ...base.facts, ...facts },
    counters,
    rng,
    cursorMs,
    remainderMs,
    pickaxeTier,
    legacy,
  };
}

export interface SerializedStockPayload {
  inventory: Record<string, string>;
  reserved: Record<string, string>;
}

export function encodeStockPayload(state: StockState): SerializedStockPayload {
  return {
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([id, amount]) => [id, amount.toString()])),
    reserved: Object.fromEntries(Object.entries(state.reserved).map(([id, amount]) => [id, amount.toString()])),
  };
}

export function decodeStockPayload(raw: unknown): StockState {
  if (!isRecord(raw)) throw new Error("invalid stock state");
  const state: StockState = {
    inventory: parseDecimalMap(raw.inventory, "stock.inventory"),
    reserved: parseDecimalMap(raw.reserved, "stock.reserved"),
  };
  if (!validStockState(state)) throw new Error("invalid stock balances");
  return state;
}

export interface SerializedVeinPayload {
  rng: SerializedRng;
  cells: {
    mixId: string;
    layerIndex: number;
    remainders: [string, string, string, string];
    discoveredProgress: number;
    identified: boolean;
  }[];
  pickaxesOwned: number[];
  characterCell: number;
}

export function encodeVeinPayload(state: VeinSlice): SerializedVeinPayload {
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

export function decodeVeinPayload(raw: unknown, content: VeinContent): VeinSlice {
  if (!isRecord(raw)) throw new Error("invalid vein state");
  const rng = parseRng(raw.rng);
  if (!Array.isArray(raw.cells)) throw new Error("invalid cells");
  if (raw.cells.length !== content.tuning.gridCells) {
    throw new Error(`invalid cells length ${raw.cells.length}`);
  }
  const mixIds = new Set(content.mixes.map((mix) => mix.id));
  const cells = raw.cells.map((rawCell, index) => {
    const where = `cells[${index}]`;
    if (!isRecord(rawCell)) throw new Error(`invalid ${where}`);
    const mixId = rawCell.mixId;
    if (typeof mixId !== "string" || !mixIds.has(mixId)) throw new Error(`unknown mix "${String(mixId)}"`);
    const layerIndex = rawCell.layerIndex;
    if (
      typeof layerIndex !== "number" ||
      !Number.isInteger(layerIndex) ||
      layerIndex < 0 ||
      layerIndex >= VEIN_LAYER_COUNT
    ) {
      throw new Error(`invalid ${where}.layerIndex`);
    }
    if (!Array.isArray(rawCell.remainders) || rawCell.remainders.length !== VEIN_LAYER_COUNT) {
      throw new Error(`invalid ${where}.remainders`);
    }
    const remainders = rawCell.remainders.map((value, layer) => {
      const qty = parseDecimal(value, `${where}.remainders[${layer}]`);
      if (qty.lt(ZERO)) throw new Error(`negative remainder for ${where}.remainders[${layer}]`);
      return qty;
    }) as [Decimal, Decimal, Decimal, Decimal];
    const discoveredProgress = rawCell.discoveredProgress;
    if (
      typeof discoveredProgress !== "number" ||
      !Number.isInteger(discoveredProgress) ||
      discoveredProgress < 0 ||
      discoveredProgress > content.tuning.identificationThreshold
    ) {
      throw new Error(`invalid ${where}.discoveredProgress`);
    }
    if (typeof rawCell.identified !== "boolean") throw new Error(`invalid ${where}.identified`);
    return { mixId, layerIndex, remainders, discoveredProgress, identified: rawCell.identified } satisfies VeinCell;
  });
  if (!Array.isArray(raw.pickaxesOwned)) throw new Error("invalid pickaxesOwned");
  const pickaxesOwned = raw.pickaxesOwned.map((value, index) => {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > content.pickaxes.length
    ) {
      throw new Error(`invalid pickaxesOwned[${index}]`);
    }
    return value;
  });
  const characterCell = raw.characterCell;
  if (
    typeof characterCell !== "number" ||
    !Number.isInteger(characterCell) ||
    characterCell < 0 ||
    characterCell >= content.tuning.gridCells
  ) {
    throw new Error("invalid characterCell");
  }
  const state: VeinSlice = { rng, cells, pickaxesOwned, characterCell };
  const errors = veinErrors(state);
  if (errors.length > 0) throw new Error(`invalid vein slice: ${errors.join(", ")}`);
  return state;
}

export interface ModuleCodec {
  encode(state: unknown): unknown;
  decode(raw: unknown, catalog: SteamCatalog): unknown;
}

export function decodeVeinModulePayload(raw: unknown): VeinSlice {
  return decodeVeinPayload(raw, veinContent);
}

export const moduleCodecs: Readonly<Record<string, ModuleCodec>> = {
  steam: {
    encode: (state) => encodeSteamPayload(state as SteamState),
    decode: (raw, catalog) => decodeSteamPayload(raw, catalog),
  },
  stock: {
    encode: (state) => encodeStockPayload(state as StockState),
    decode: (raw) => decodeStockPayload(raw),
  },
  legacy: {
    encode: (state) => state,
    decode: () => null,
  },
};