import { ZERO, d, type Decimal } from "../../lib/decimal";
import { miningContent } from "../../content/mining";
import { REMOVED_GOAL_IDS } from "../../content/quest-book";
import { layerBlockBudget, type VeinContent } from "../../content/veins";
import { furnaceFuels, furnaceSmeltables, isWholeAmount } from "../furnace";
import { advanceSteam, createInitialSteamState, zeroSummary } from "../steam";
import { generateVeinField } from "../vein";
import type {
  ManualBatchState,
  ResumeResult,
  RngState,
  SteamLegacyState,
  SteamMachineState,
  SteamRunMode,
  SteamState,
  VeinState,
} from "../model";
import type { SteamContent } from "../../content/steam";
import { CURRENT_SAVE_VERSION, STEAM_SAVE_VERSION, VEIN_SAVE_VERSION, deserializeVeinCell, parseDecimal } from "./schema";
import type { RawEnvelope } from "./schema";

export function migrate(envelope: RawEnvelope): RawEnvelope {
  if (envelope.version === CURRENT_SAVE_VERSION) return envelope;
  throw new Error(`Unsupported save version ${envelope.version}; expected ${CURRENT_SAVE_VERSION}`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireFiniteNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`invalid ${field}`);
  return value;
}

function requireCount(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`invalid ${field}`);
  }
  return value;
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`invalid ${field}`);
  return value;
}

function parseDecimalMap(raw: unknown, field: string): Record<string, Decimal> {
  if (!isPlainObject(raw)) throw new Error(`invalid ${field}`);
  const out: Record<string, Decimal> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const qty = parseDecimal(value, `${field}.${key}`);
    if (qty.lt(ZERO)) throw new Error(`negative balance for "${key}"`);
    out[key] = qty;
  }
  return out;
}

function parseRng(raw: unknown, where: string): RngState {
  if (!isPlainObject(raw)) throw new Error(`invalid ${where}.rng`);
  if (typeof raw.seed !== "string") throw new Error(`invalid ${where}.rng.seed`);
  return { seed: raw.seed, counter: requireCount(raw.counter, `${where}.rng.counter`) };
}

function parseDrillCounts(raw: Record<string, unknown>, where: string): Record<string, number> {
  const knownFleets = new Set(miningContent.drills.map((f) => f.digsOreId));
  const coalFleet = miningContent.drills[0].digsOreId;
  const rawCounts = raw.drillCounts;
  if (rawCounts !== undefined) {
    if (!isPlainObject(rawCounts)) throw new Error(`invalid ${where}.drillCounts`);
    const out: Record<string, number> = {};
    for (const [fleetId, value] of Object.entries(rawCounts)) {
      const count = requireCount(value, `${where}.drillCounts.${fleetId}`);
      if (!knownFleets.has(fleetId) && count > 0) {
        throw new Error(`unsupported equipment mapping: unknown fleet "${fleetId}"`);
      }
      out[fleetId] = count;
    }
    return out;
  }
  if (raw.drillCount !== undefined) {
    return { [coalFleet]: requireCount(raw.drillCount, `${where}.drillCount`) };
  }
  return { [coalFleet]: miningContent.tuning.starterDrills };
}

function parseResearchIds(raw: unknown, where: string): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error(`invalid ${where}.researchedIds`);
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") throw new Error(`invalid ${where}.researchedIds entry`);
    out.push(entry);
  }
  return out;
}

interface LegacyFields {
  generatorCount: number;
  drillCounts: Record<string, number>;
  labCount: number;
  science: Decimal;
  labSharePercent: number;
  tapOreId: string;
  researchedIds: string[];
}

function parseLegacyFields(raw: Record<string, unknown>, where: string): LegacyFields {
  const generatorCount = requireCount(raw.generatorCount, `${where}.generatorCount`);
  const labCount = requireCount(raw.labCount, `${where}.labCount`);
  const drillCounts = parseDrillCounts(raw, where);
  const tapOreId =
    typeof raw.tapOreId === "string" && miningContent.oreTypes.some((o) => o.id === raw.tapOreId)
      ? raw.tapOreId
      : miningContent.tuning.tapYield.oreId;
  const share = raw.labSharePercent;
  if (typeof share !== "number" || !Number.isFinite(share) || share < 0 || share > 100) {
    throw new Error(`invalid ${where}.labSharePercent`);
  }
  const science = parseDecimal(raw.science, `${where}.science`);
  if (science.lt(ZERO)) throw new Error(`negative ${where}.science`);
  const researchedIds = parseResearchIds(raw.researchedIds, where);
  return { generatorCount, drillCounts, labCount, science, labSharePercent: share, tapOreId, researchedIds };
}

function seedCatalogResources(inventory: Record<string, Decimal>, content: SteamContent): void {
  for (const resourceId of content.resources) {
    if (!(resourceId in inventory)) inventory[resourceId] = ZERO;
  }
}

export function migrateV21ToSteam(raw: RawEnvelope, nowMs: number, content: SteamContent): SteamState {
  if (!isPlainObject(raw)) throw new Error("Envelope is not an object");
  if (raw.version !== CURRENT_SAVE_VERSION) {
    throw new Error(`unsupported save version ${String(raw.version)}; expected ${CURRENT_SAVE_VERSION}`);
  }
  requireFiniteNumber(raw.savedAt, "savedAt");
  if (!isPlainObject(raw.state)) throw new Error("invalid state");
  requireFiniteNumber(raw.state.lastTick, "lastTick");
  const rng = parseRng(raw.state.rng, "state");
  if (!isPlainObject(raw.state.mine)) throw new Error("invalid mine");
  const mine = raw.state.mine;
  if (!isPlainObject(mine.power)) throw new Error("invalid mine.power");
  const inventory = parseDecimalMap(mine.inventory, "mine.inventory");
  seedCatalogResources(inventory, content);
  const legacy: SteamLegacyState = {
    enabled: false,
    ...parseLegacyFields(mine.power, "mine.power"),
    rng,
  };
  const base = createInitialSteamState(nowMs, content);
  return { ...base, inventory, legacy };
}

function parseMachineState(machineId: string, raw: unknown, content: SteamContent): SteamMachineState {
  if (!isPlainObject(raw)) throw new Error(`invalid machine "${machineId}"`);
  const def = content.machines.find((m) => m.id === machineId);
  const installed = requireBoolean(raw.installed, `${machineId}.installed`);
  const enabled = requireBoolean(raw.enabled, `${machineId}.enabled`);
  if (raw.runMode !== "off" && raw.runMode !== "once" && raw.runMode !== "repeat") {
    throw new Error(`invalid runMode for machine "${machineId}"`);
  }
  let batchRecipeId: string | null = null;
  if (raw.batchRecipeId !== undefined && raw.batchRecipeId !== null) {
    if (typeof raw.batchRecipeId !== "string" || !content.recipes.some((r) => r.id === raw.batchRecipeId)) {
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
      !(def?.fuelAlternatives ?? []).some((f) => f.resourceId === raw.selectedFuel)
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

function deserializeSteamState(raw: unknown, content: SteamContent): SteamState {
  if (!isPlainObject(raw)) throw new Error("invalid steam state");
  const base = createInitialSteamState(0, content);
  const inventory = parseDecimalMap(raw.inventory, "inventory");
  seedCatalogResources(inventory, content);

  const machines: Record<string, SteamMachineState> = { ...base.machines };
  if (!isPlainObject(raw.machines)) throw new Error("invalid machines");
  for (const [machineId, value] of Object.entries(raw.machines)) {
    if (!content.machines.some((m) => m.id === machineId)) {
      throw new Error(`unknown active machine "${machineId}"`);
    }
    machines[machineId] = parseMachineState(machineId, value, content);
  }

  function parseBatch(value: unknown, furnace: boolean): ManualBatchState | null {
    if (value === null) return null;
    if (!isPlainObject(value)) throw new Error("invalid batch");
    const recipe = content.recipes.find(r => r.id === value.recipeId);
    const ticksRemaining = requireCount(value.ticksRemaining, "batch.ticksRemaining");
    if (!recipe || (recipe.stationId === "furnace") !== furnace || ticksRemaining < 1 ||
        ticksRemaining > recipe.durationTicks || !machines[recipe.stationId]?.installed || content.machines.find(m => m.id === recipe.stationId)?.behavior !== "manual") {
      throw new Error(`invalid active recipe "${String(value.recipeId)}"`);
    }
    let gain: Record<string, number> | undefined;
    if (value.gain !== undefined) {
      if (!isPlainObject(value.gain)) throw new Error("invalid batch gain");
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
  const furnaces = raw.furnaces.map(value => parseBatch(value, true));
  const furnaceWork: SteamState["furnaceWork"] = {};
  if (raw.furnaceWork !== undefined) {
    if (!isPlainObject(raw.furnaceWork)) throw new Error("invalid furnace work");
    const fuelIds = new Set(furnaceFuels(content).map(fuel => fuel.resourceId));
    const smeltables = furnaceSmeltables(content);
    for (const [key, value] of Object.entries(raw.furnaceWork)) {
      const index = Number(key);
      if (!Number.isInteger(index) || String(index) !== key || index < 0 || index >= furnaces.length || !isPlainObject(value)) {
        throw new Error("invalid furnace slot");
      }
      const ores = parseDecimalMap(value.ores, "furnace ores");
      for (const [oreId, qty] of Object.entries(ores)) {
        if (!Object.prototype.hasOwnProperty.call(smeltables, oreId) || !isWholeAmount(qty) || !qty.gt(ZERO)) throw new Error("invalid loaded ore");
      }
      const fuel = value.fuel;
      if (fuel !== null && (typeof fuel !== "string" || !fuelIds.has(fuel))) throw new Error("invalid furnace fuel");
      let fire: SteamState["furnaceWork"][number]["fire"] = null;
      if (value.fire !== null) {
        const source = value.fire;
        if (!isPlainObject(source) || typeof source.resourceId !== "string" || !fuelIds.has(source.resourceId) ||
            !Object.keys(ores).length || furnaces[index] !== null) throw new Error("invalid furnace fire");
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

  if (!isPlainObject(raw.proof)) throw new Error("invalid proof");
  const batches = requireCount(raw.proof.batches, "proof.batches");
  const proofTicks = requireCount(raw.proof.ticks, "proof.ticks");
  const proofOutput = parseDecimalMap(raw.proof.output, "proof.output");

  const facts: Record<string, boolean> = {};
  if (!isPlainObject(raw.facts)) throw new Error("invalid facts");
  for (const [goalId, value] of Object.entries(raw.facts)) {
    if (!content.goals.some((g) => g.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
    facts[goalId] = requireBoolean(value, `facts.${goalId}`);
  }

  const counters: Record<string, number> = {};
  if (!isPlainObject(raw.counters)) throw new Error("invalid counters");
  for (const [key, value] of Object.entries(raw.counters)) {
    const sep = key.lastIndexOf("#");
    const goalId = sep === -1 ? key : key.slice(0, sep);
    if (!content.goals.some((g) => g.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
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
    if (!isPlainObject(raw.legacy)) throw new Error("invalid legacy record");
    legacy = {
      enabled: requireBoolean(raw.legacy.enabled, "legacy.enabled"),
      ...parseLegacyFields(raw.legacy, "legacy"),
      rng: parseRng(raw.legacy.rng, "legacy"),
    };
  }

  const pickaxeTier =
    typeof raw.pickaxeTier === "number" && Number.isSafeInteger(raw.pickaxeTier) && raw.pickaxeTier >= 0
      ? raw.pickaxeTier
      : 0;

  const rng = raw.rng !== undefined ? parseRng(raw.rng, "state") : base.rng;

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

const STEAM_PREVIOUS_SAVE_VERSION = 22;

const REMOVED_SMELT_RECIPES: Readonly<Record<string, string>> = {
  "smelt-copper": "copperIngot",
  "smelt-tin": "tinIngot",
  "smelt-iron": "ironIngot",
};

const RENAMED_INGOT_RESOURCES: Readonly<Record<string, string>> = {
  "copper-ingot": "copperIngot",
  "tin-ingot": "tinIngot",
  "iron-ingot": "ironIngot",
};

function rewriteSmeltBatch(value: unknown): unknown {
  if (!isPlainObject(value) || typeof value.recipeId !== "string") return value;
  const ingotId = REMOVED_SMELT_RECIPES[value.recipeId];
  if (ingotId === undefined) return value;
  return { ...value, recipeId: "smelt-batch", gain: { [ingotId]: 1 } };
}

function grantCharcoal(inventory: Record<string, unknown>, batches: number): Record<string, unknown> {
  const current = inventory["charcoal"] === undefined ? "0" : inventory["charcoal"];
  return { ...inventory, charcoal: parseDecimal(String(current), "inventory.charcoal").add(d(batches * 2)).toString() };
}

function resolveCharcoalFurnaceSlots(raw: Record<string, unknown>): Record<string, unknown> {
  if (!Array.isArray(raw.furnaces)) return raw;
  let batches = 0;
  const furnaces = raw.furnaces.map(value => {
    if (isPlainObject(value) && value.recipeId === "make-charcoal") {
      batches += 1;
      return null;
    }
    return value;
  });
  if (batches === 0) return raw;
  return { ...raw, furnaces, inventory: grantCharcoal(isPlainObject(raw.inventory) ? raw.inventory : {}, batches) };
}

function resolveCharcoalManualBatch(raw: Record<string, unknown>): Record<string, unknown> {
  const batch = raw.manualBatch;
  if (!isPlainObject(batch) || batch.recipeId !== "make-charcoal") return raw;
  return { ...raw, manualBatch: null, inventory: grantCharcoal(isPlainObject(raw.inventory) ? raw.inventory : {}, 1) };
}

function defaultFurnaceFuel(state: unknown, content: SteamContent): unknown {
  if (!isPlainObject(state)) return state;
  const alternatives = content.machines.find((m) => m.id === "furnace")?.fuelAlternatives ?? [];
  if (alternatives.length === 0 || !isPlainObject(state.machines) || !isPlainObject(state.machines.furnace)) {
    return state;
  }
  const furnace = state.machines.furnace;
  const selected = furnace.selectedFuel;
  if (typeof selected === "string" && alternatives.some((f) => f.resourceId === selected)) return state;
  const inventory = isPlainObject(state.inventory) ? state.inventory : {};
  const owned = alternatives.find((f) => {
    const value = inventory[f.resourceId];
    return value !== undefined && parseDecimal(String(value), `inventory.${f.resourceId}`).gt(ZERO);
  });
  return {
    ...state,
    machines: {
      ...state.machines,
      furnace: { ...furnace, selectedFuel: owned?.resourceId ?? alternatives[0].resourceId },
    },
  };
}

function mergeRenamedIngotKeys(source: Record<string, unknown>): Record<string, unknown> {
  const merged = { ...source };
  for (const [oldKey, newKey] of Object.entries(RENAMED_INGOT_RESOURCES)) {
    const oldQty = merged[oldKey];
    if (oldQty === undefined) continue;
    delete merged[oldKey];
    merged[newKey] = parseDecimal(merged[newKey] ?? "0", newKey).add(parseDecimal(oldQty, oldKey)).toString();
  }
  return merged;
}

function renameIngotResources(state: Record<string, unknown>): Record<string, unknown> {
  if (!isPlainObject(state.inventory)) return state;
  const next: Record<string, unknown> = { ...state, inventory: mergeRenamedIngotKeys(state.inventory) };
  if (isPlainObject(state.proof) && isPlainObject(state.proof.output)) {
    next.proof = { ...state.proof, output: mergeRenamedIngotKeys(state.proof.output) };
  }
  return next;
}

function stripRemovedGoalTracking(state: Record<string, unknown>): Record<string, unknown> {
  const result = { ...state };
  if (isPlainObject(state.facts)) {
    const facts: Record<string, unknown> = {};
    for (const [goalId, value] of Object.entries(state.facts)) {
      if (!REMOVED_GOAL_IDS.includes(goalId)) facts[goalId] = value;
    }
    result.facts = facts;
  }
  if (isPlainObject(state.counters)) {
    const counters: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(state.counters)) {
      const sep = key.lastIndexOf("#");
      const goalId = sep === -1 ? key : key.slice(0, sep);
      if (!REMOVED_GOAL_IDS.includes(goalId)) counters[key] = value;
    }
    result.counters = counters;
  }
  return result;
}

export function resumeSteamSave(raw: unknown, nowMs: number, content: SteamContent): ResumeResult {
  if (!isPlainObject(raw)) return { ok: false, raw, reason: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, raw, reason: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number" || !Number.isFinite(raw.savedAt)) {
    return { ok: false, raw, reason: "Missing/invalid savedAt" };
  }
  if (!isPlainObject(raw.state)) return { ok: false, raw, reason: "Missing/invalid state" };
  if (raw.version === STEAM_SAVE_VERSION || raw.version === 29 || raw.version === 28 || raw.version === 27) {
    try {
      const state = deserializeSteamState(raw.state, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === STEAM_PREVIOUS_SAVE_VERSION || raw.version === 23) {
    try {
      const base = raw.version === 23 ? raw.state : stripRemovedGoalTracking(raw.state);
      const old = resolveCharcoalManualBatch({ ...renameIngotResources(base), manualBatch: rewriteSmeltBatch(base.manualBatch) });
      const batch = old.manualBatch;
      const smelting = isPlainObject(batch) && content.recipes.some(r => r.id === batch.recipeId && r.stationId === "furnace");
      const installed = isPlainObject(old.machines) && isPlainObject(old.machines.furnace) && old.machines.furnace.installed === true;
      const state = deserializeSteamState({
        ...old,
        manualBatch: smelting ? null : batch,
        furnaces: installed || smelting ? [smelting ? batch : null] : [],
      }, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 24) {
    try {
      const renamed = resolveCharcoalFurnaceSlots(renameIngotResources(raw.state));
      const furnaces = Array.isArray(renamed.furnaces) ? renamed.furnaces.map(rewriteSmeltBatch) : renamed.furnaces;
      const state = deserializeSteamState({ ...renamed, furnaces }, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 25) {
    try {
      const state = deserializeSteamState(resolveCharcoalFurnaceSlots(raw.state), content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 26) {
    try {
      const state = deserializeSteamState(defaultFurnaceFuel(raw.state, content), content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === CURRENT_SAVE_VERSION) {
    try {
      const state = migrateV21ToSteam(
        { version: raw.version, savedAt: raw.savedAt, state: raw.state },
        nowMs,
        content,
      );
      return { ok: true, state, summary: zeroSummary(state, content, 0) };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  return { ok: false, raw, reason: `unsupported save version ${raw.version}` };
}

export function migrateVeinV1ToV3(raw: unknown, content: VeinContent): VeinState {
  if (!isPlainObject(raw)) throw new Error("vein envelope is not an object");
  if (!isPlainObject(raw.state)) throw new Error("invalid vein state");
  const state = raw.state;
  const rng = parseRng(state.rng, "vein");
  if (!Array.isArray(state.cells) || state.cells.length !== content.tuning.gridCells) {
    throw new Error("invalid vein cells");
  }
  const mixIds = new Set(content.mixes.map((mix) => mix.id));
  state.cells.forEach((cell, index) => deserializeVeinCell(cell, index, content, mixIds));
  if (!Array.isArray(state.pickaxesOwned)) throw new Error("invalid pickaxesOwned");
  const pickaxesOwned = state.pickaxesOwned.map((value, index) => requireCount(value, `pickaxesOwned[${index}]`));
  return { version: VEIN_SAVE_VERSION, rng, cells: generateVeinField(content), pickaxesOwned, characterCell: 0 };
}

export function migrateVeinV2ToV3(raw: unknown, content: VeinContent): VeinState {
  if (!isPlainObject(raw)) throw new Error("vein envelope is not an object");
  if (!isPlainObject(raw.state)) throw new Error("invalid vein state");
  const state = raw.state;
  const rng = parseRng(state.rng, "vein");
  if (!Array.isArray(state.cells) || state.cells.length !== content.tuning.gridCells) {
    throw new Error("invalid vein cells");
  }
  const mixIds = new Set(content.mixes.map((mix) => mix.id));
  const mixesById = new Map(content.mixes.map((mix) => [mix.id, mix]));
  const cells = state.cells.map((cell, index) => {
    const validated = deserializeVeinCell(cell, index, content, mixIds);
    const budget = d(layerBlockBudget(mixesById.get(validated.mixId)!));
    const remainders = validated.remainders.map((qty, layer) =>
      layer >= validated.layerIndex ? budget : qty,
    ) as [Decimal, Decimal, Decimal, Decimal];
    return { ...validated, remainders };
  });
  if (!Array.isArray(state.pickaxesOwned)) throw new Error("invalid pickaxesOwned");
  const pickaxesOwned = state.pickaxesOwned.map((value, index) => requireCount(value, `pickaxesOwned[${index}]`));
  const characterCell = requireCount(state.characterCell, "characterCell");
  if (characterCell >= content.tuning.gridCells) throw new Error("invalid characterCell");
  return { version: VEIN_SAVE_VERSION, rng, cells, pickaxesOwned, characterCell };
}

export function migrateVeinV3ToV4(raw: unknown, content: VeinContent): VeinState {
  if (!isPlainObject(raw)) throw new Error("vein envelope is not an object");
  if (!isPlainObject(raw.state)) throw new Error("invalid vein state");
  const state = raw.state;
  const rng = parseRng(state.rng, "vein");
  if (!Array.isArray(state.cells) || state.cells.length !== content.tuning.gridCells) {
    throw new Error("invalid vein cells");
  }
  const mixIds = new Set(content.mixes.map((mix) => mix.id));
  const cells = state.cells.map((cell, index) => deserializeVeinCell(cell, index, content, mixIds));
  if (!Array.isArray(state.pickaxesOwned)) throw new Error("invalid pickaxesOwned");
  const pickaxesOwned = state.pickaxesOwned.map((value, index) => {
    const tier = requireCount(value, `pickaxesOwned[${index}]`);
    if (tier < 1 || tier > content.pickaxes.length) throw new Error(`invalid pickaxesOwned[${index}]`);
    return tier;
  });
  const characterCell = requireCount(state.characterCell, "characterCell");
  if (characterCell >= content.tuning.gridCells) throw new Error("invalid characterCell");
  return { version: VEIN_SAVE_VERSION, rng, cells, pickaxesOwned, characterCell };
}