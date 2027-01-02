import { ZERO, d, type Decimal } from "../../decimal";
import {
  VEIN_LAYER_COUNT,
  VEIN_LAYER_ROLE_KEYS,
  layerBlockBudget,
  type VeinMixDef,
} from "../../../../content/veins";
import type { RngState } from "../../model";
import { createRng, nextRng, type RollResult } from "../../rng";
import type { VeinCell, VeinCommand } from "../../../model";
import type { VeinCatalog } from "./content";
import type { VeinSlice, VeinSliceTransition } from "./model";

export interface WeightedEntry<T> {
  weight: number;
  value: T;
}

function mixOf(catalog: VeinCatalog, mixId: string): VeinMixDef {
  const mix = catalog.mixById[mixId];
  if (mix === undefined) throw new Error(`unknown vein mix "${mixId}"`);
  return mix;
}

function levelOf(catalog: VeinCatalog, materialId: string): number {
  const level = catalog.materialLevel[materialId];
  if (level === undefined) throw new Error(`unknown vein material "${materialId}"`);
  return level;
}

function freshCell(mixId: string, catalog: VeinCatalog): VeinCell {
  const mix = mixOf(catalog, mixId);
  const budget = d(layerBlockBudget(mix));
  return {
    mixId,
    layerIndex: 0,
    remainders: [budget, budget, budget, budget],
    discoveredProgress: 0,
    identified: false,
  };
}

export function weightedPick<T>(rng: RngState, entries: readonly WeightedEntry<T>[]): RollResult<T> {
  if (entries.length === 0) throw new Error("weightedPick requires at least one entry");
  let total = 0;
  for (const entry of entries) total += entry.weight;
  const roll = nextRng(rng);
  const target = roll.value * total;
  let cumulative = 0;
  for (const entry of entries) {
    cumulative += entry.weight;
    if (cumulative > target) return { value: entry.value, rng: roll.rng };
  }
  const last = entries[entries.length - 1];
  return { value: last.value, rng: roll.rng };
}

export function generateVeinField(catalog: VeinCatalog): VeinCell[] {
  const cells: VeinCell[] = [];
  for (let i = 0; i < catalog.content.tuning.gridCells; i += 1) {
    cells.push(freshCell(catalog.content.mixes[i % catalog.content.mixes.length].id, catalog));
  }
  return cells;
}

export function createInitialVeinSlice(nowMs: number, catalog: VeinCatalog): VeinSlice {
  return {
    rng: createRng(`vein-${nowMs}`),
    cells: generateVeinField(catalog),
    pickaxesOwned: [],
    characterCell: 0,
  };
}

export function layerDrawEntries(catalog: VeinCatalog, mixId: string, layerIndex: number): WeightedEntry<string>[] {
  const mix = mixOf(catalog, mixId);
  const roleKeys = VEIN_LAYER_ROLE_KEYS[layerIndex];
  const weights = new Map<string, number>();
  for (const key of roleKeys) {
    const materialId = mix.roles[key];
    if (key === "sporadic") {
      if (!weights.has(materialId)) weights.set(materialId, 1 / 7);
    } else {
      weights.set(materialId, 1);
    }
  }
  return [...weights.entries()].map(([value, weight]) => ({ weight, value }));
}

export function drawLayerMaterial(
  catalog: VeinCatalog,
  mixId: string,
  layerIndex: number,
  rng: RngState,
): RollResult<string> {
  return weightedPick(rng, layerDrawEntries(catalog, mixId, layerIndex));
}

export function equippedLevel(state: VeinSlice): number {
  return state.pickaxesOwned.length === 0 ? 0 : Math.max(...state.pickaxesOwned);
}

export function veinRequiredLevel(catalog: VeinCatalog, mixId: string): number {
  const mix = mixOf(catalog, mixId);
  return Math.max(...Object.values(mix.roles).map((materialId) => levelOf(catalog, materialId)));
}

export function layerRequiredLevel(catalog: VeinCatalog, mixId: string, layerIndex: number): number {
  const levels = layerDrawEntries(catalog, mixId, layerIndex).map((entry) => levelOf(catalog, entry.value));
  return Math.max(1, Math.min(...levels));
}

export function nextUnknownCell(cells: readonly VeinCell[], skipIndex: number): number | null {
  for (let i = 0; i < cells.length; i += 1) {
    if (i === skipIndex) continue;
    if (!cells[i].identified) return i;
  }
  return null;
}

export function respawnVein(
  cells: readonly VeinCell[],
  cellIndex: number,
  rng: RngState,
  catalog: VeinCatalog,
): RollResult<VeinCell> {
  const depleted = cells[cellIndex];
  let living = 0;
  for (const cell of cells) {
    if (cell.mixId === depleted.mixId) living += 1;
  }
  if (living <= catalog.content.tuning.guaranteedPerMix) {
    return { value: freshCell(depleted.mixId, catalog), rng };
  }
  const lotteryEntries: WeightedEntry<string>[] = catalog.content.mixes.map((mix) => ({
    weight: mix.weight,
    value: mix.id,
  }));
  const pick = weightedPick(rng, lotteryEntries);
  return { value: freshCell(pick.value, catalog), rng: pick.rng };
}

function breakBlock(
  state: VeinSlice,
  cellIndex: number,
  catalog: VeinCatalog,
  withProgress: boolean,
): VeinSliceTransition {
  const cell = state.cells[cellIndex];
  const draw = drawLayerMaterial(catalog, cell.mixId, cell.layerIndex, state.rng);
  const rng = draw.rng;
  const equipped = equippedLevel(state);
  const identifying = withProgress && !cell.identified;
  if (equipped <= 0 || (!identifying && levelOf(catalog, draw.value) > equipped)) {
    return { state: { ...state, rng }, blockReason: "tool-gap" };
  }
  const gain = { [draw.value]: d(1) };
  const remainders = [...cell.remainders] as [Decimal, Decimal, Decimal, Decimal];
  remainders[cell.layerIndex] = remainders[cell.layerIndex].sub(d(1));
  const discoveredProgress =
    withProgress && !cell.identified
      ? Math.min(cell.discoveredProgress + 1, catalog.content.tuning.identificationThreshold)
      : cell.discoveredProgress;
  const cells = [...state.cells];
  if (remainders[cell.layerIndex].gt(ZERO)) {
    cells[cellIndex] = {
      ...cell,
      remainders,
      discoveredProgress,
      identified: discoveredProgress >= catalog.content.tuning.identificationThreshold,
    };
    return { state: { ...state, rng, cells }, blockReason: null, gain };
  }
  if (cell.layerIndex < VEIN_LAYER_COUNT - 1) {
    cells[cellIndex] = {
      ...cell,
      remainders,
      layerIndex: cell.layerIndex + 1,
      discoveredProgress,
      identified: discoveredProgress >= catalog.content.tuning.identificationThreshold,
    };
    return { state: { ...state, rng, cells }, blockReason: null, gain };
  }
  const respawn = respawnVein(state.cells, cellIndex, rng, catalog);
  cells[cellIndex] = respawn.value;
  return { state: { ...state, rng: respawn.rng, cells }, blockReason: null, gain };
}

export function applyVeinCommand(
  state: VeinSlice,
  command: VeinCommand,
  catalog: VeinCatalog,
): VeinSliceTransition {
  switch (command.kind) {
    case "discover": {
      if (equippedLevel(state) <= 0) return { state, blockReason: "tool-gap" };
      const target = nextUnknownCell(state.cells, state.characterCell);
      if (target === null) return { state, blockReason: "exhausted" };
      return { state: { ...state, characterCell: target }, blockReason: null };
    }
    case "mineBlock":
      return breakBlock(state, state.characterCell, catalog, true);
    case "mineVein": {
      const index = command.cellIndex;
      if (!Number.isInteger(index) || index < 0 || index >= state.cells.length) {
        return { state, blockReason: "invalid-command" };
      }
      if (!state.cells[index].identified) return { state, blockReason: "invalid-command" };
      return breakBlock(state, index, catalog, false);
    }
    case "craftPickaxe": {
      const def = catalog.content.pickaxes.find((entry) => entry.tier === command.tier);
      if (def === undefined) return { state, blockReason: "invalid-command" };
      if (state.pickaxesOwned.includes(def.tier)) return { state, blockReason: "already-installed" };
      if (def.prerequisiteTier !== null && !state.pickaxesOwned.includes(def.prerequisiteTier)) {
        return { state, blockReason: "locked" };
      }
      const spend: Record<string, Decimal> = {};
      for (const [id, qty] of Object.entries(def.inputs)) {
        spend[id] = qty;
      }
      return {
        state: { ...state, pickaxesOwned: [...state.pickaxesOwned, def.tier] },
        blockReason: null,
        spend,
      };
    }
    default:
      return { state, blockReason: "invalid-command" };
  }
}