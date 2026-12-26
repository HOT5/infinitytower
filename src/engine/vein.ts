import { ZERO, d, type Decimal } from "../lib/decimal";
import { VEIN_LAYER_COUNT, VEIN_LAYER_ROLE_KEYS, type VeinContent, type VeinMixDef } from "../content/veins";
import { createRng, nextRng, rollInt, type RollResult } from "./rng";
import { VEIN_SAVE_VERSION } from "./save/schema";
import type { RngState, VeinCell, VeinCommand, VeinState, VeinTransition } from "./model";

export interface WeightedEntry<T> {
  weight: number;
  value: T;
}

function mixOf(content: VeinContent, mixId: string): VeinMixDef {
  const mix = content.mixes.find((entry) => entry.id === mixId);
  if (mix === undefined) throw new Error(`unknown vein mix "${mixId}"`);
  return mix;
}

function levelOf(content: VeinContent, materialId: string): number {
  const material = content.materials.find((entry) => entry.id === materialId);
  if (material === undefined) throw new Error(`unknown vein material "${materialId}"`);
  return material.level;
}

function freshCell(mixId: string, content: VeinContent): VeinCell {
  const mix = mixOf(content, mixId);
  const budget = d(content.tuning.blocksPerLayerBase + mix.density);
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

export function generateVeinField(rng: RngState, content: VeinContent): RollResult<VeinCell[]> {
  const { tuning } = content;
  const entries: string[] = [];
  for (const mix of content.mixes) {
    for (let i = 0; i < tuning.guaranteedPerMix; i += 1) entries.push(mix.id);
  }
  let current = rng;
  const lotteryEntries: WeightedEntry<string>[] = content.mixes.map((mix) => ({ weight: mix.weight, value: mix.id }));
  const lotteryCount = tuning.gridCells - entries.length;
  for (let i = 0; i < lotteryCount; i += 1) {
    const pick = weightedPick(current, lotteryEntries);
    entries.push(pick.value);
    current = pick.rng;
  }
  for (let i = entries.length - 1; i > 0; i -= 1) {
    const swap = rollInt(current, 0, i);
    const held = entries[i];
    entries[i] = entries[swap.value];
    entries[swap.value] = held;
    current = swap.rng;
  }
  return { value: entries.map((mixId) => freshCell(mixId, content)), rng: current };
}

export function createInitialVeinState(nowMs: number, content: VeinContent): VeinState {
  const field = generateVeinField(createRng(`vein-${nowMs}`), content);
  return {
    version: VEIN_SAVE_VERSION,
    rng: field.rng,
    cells: field.value,
    stock: {},
    pickaxesOwned: [],
    characterCell: 0,
  };
}

export function layerDrawEntries(content: VeinContent, mixId: string, layerIndex: number): WeightedEntry<string>[] {
  const mix = mixOf(content, mixId);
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
  content: VeinContent,
  mixId: string,
  layerIndex: number,
  rng: RngState,
): RollResult<string> {
  return weightedPick(rng, layerDrawEntries(content, mixId, layerIndex));
}

export function equippedLevel(state: VeinState): number {
  return state.pickaxesOwned.length === 0 ? 0 : Math.max(...state.pickaxesOwned);
}

export function cellMinable(cell: VeinCell, equipped: number, content: VeinContent): boolean {
  if (equipped <= 0) return false;
  return layerDrawEntries(content, cell.mixId, cell.layerIndex).some(
    (entry) => levelOf(content, entry.value) <= equipped,
  );
}

export function nextUnknownCell(
  cells: readonly VeinCell[],
  characterCell: number,
  equipped: number,
  content: VeinContent,
): number | null {
  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    if (cell.identified) continue;
    if (i === characterCell && !cellMinable(cell, equipped, content)) continue;
    return i;
  }
  return null;
}

export function respawnVein(
  cells: readonly VeinCell[],
  cellIndex: number,
  rng: RngState,
  content: VeinContent,
): RollResult<VeinCell> {
  const depleted = cells[cellIndex];
  let living = 0;
  for (const cell of cells) {
    if (cell.mixId === depleted.mixId) living += 1;
  }
  if (living <= content.tuning.guaranteedPerMix) {
    return { value: freshCell(depleted.mixId, content), rng };
  }
  const lotteryEntries: WeightedEntry<string>[] = content.mixes.map((mix) => ({ weight: mix.weight, value: mix.id }));
  const pick = weightedPick(rng, lotteryEntries);
  return { value: freshCell(pick.value, content), rng: pick.rng };
}

export function stockAdd(stock: Record<string, Decimal>, id: string, qty: Decimal): Record<string, Decimal> {
  return { ...stock, [id]: (stock[id] ?? d(0)).add(qty) };
}

export function stockRemove(stock: Record<string, Decimal>, id: string, qty: Decimal): Record<string, Decimal> {
  return { ...stock, [id]: (stock[id] ?? d(0)).sub(qty) };
}

function breakBlock(
  state: VeinState,
  cellIndex: number,
  content: VeinContent,
  withProgress: boolean,
): VeinTransition {
  const cell = state.cells[cellIndex];
  const draw = drawLayerMaterial(content, cell.mixId, cell.layerIndex, state.rng);
  const rng = draw.rng;
  const equipped = equippedLevel(state);
  if (equipped <= 0 || levelOf(content, draw.value) > equipped) {
    return { state: { ...state, rng }, blockReason: "tool-gap" };
  }
  const stock = stockAdd(state.stock, draw.value, d(1));
  const remainders = [...cell.remainders] as [Decimal, Decimal, Decimal, Decimal];
  remainders[cell.layerIndex] = remainders[cell.layerIndex].sub(d(1));
  const discoveredProgress =
    withProgress && !cell.identified
      ? Math.min(cell.discoveredProgress + 1, content.tuning.identificationThreshold)
      : cell.discoveredProgress;
  const cells = [...state.cells];
  if (remainders[cell.layerIndex].gt(ZERO)) {
    cells[cellIndex] = {
      ...cell,
      remainders,
      discoveredProgress,
      identified: discoveredProgress >= content.tuning.identificationThreshold,
    };
    return { state: { ...state, rng, cells, stock }, blockReason: null };
  }
  if (cell.layerIndex < VEIN_LAYER_COUNT - 1) {
    cells[cellIndex] = {
      ...cell,
      remainders,
      layerIndex: cell.layerIndex + 1,
      discoveredProgress,
      identified: discoveredProgress >= content.tuning.identificationThreshold,
    };
    return { state: { ...state, rng, cells, stock }, blockReason: null };
  }
  const respawn = respawnVein(state.cells, cellIndex, rng, content);
  cells[cellIndex] = respawn.value;
  return { state: { ...state, rng: respawn.rng, cells, stock }, blockReason: null };
}

export function applyVeinCommand(
  state: VeinState,
  command: VeinCommand,
  content: VeinContent,
): VeinTransition {
  switch (command.kind) {
    case "gather": {
      const source = content.gatherSources.find((entry) => entry.id === command.sourceId);
      if (source === undefined) return { state, blockReason: "invalid-command" };
      let stock = state.stock;
      for (const [id, qty] of Object.entries(source.gain)) {
        stock = stockAdd(stock, id, qty);
      }
      return { state: { ...state, stock }, blockReason: null };
    }
    case "discover": {
      const target = nextUnknownCell(state.cells, state.characterCell, equippedLevel(state), content);
      if (target === null) return { state, blockReason: "exhausted" };
      if (target === state.characterCell) return { state, blockReason: null };
      return { state: { ...state, characterCell: target }, blockReason: null };
    }
    case "mineBlock":
      return breakBlock(state, state.characterCell, content, true);
    case "mineVein": {
      const index = command.cellIndex;
      if (!Number.isInteger(index) || index < 0 || index >= state.cells.length) {
        return { state, blockReason: "invalid-command" };
      }
      if (!state.cells[index].identified) return { state, blockReason: "invalid-command" };
      return breakBlock(state, index, content, false);
    }
    case "smelt": {
      const recipe = content.smeltRecipes.find((entry) => entry.sources.includes(command.oreId));
      if (recipe === undefined) return { state, blockReason: "invalid-command" };
      const have = state.stock[command.oreId] ?? d(0);
      if (have.lt(d(1))) return { state, blockReason: "missing-input" };
      let stock = stockRemove(state.stock, command.oreId, d(1));
      stock = stockAdd(stock, recipe.ingotId, d(1));
      return { state: { ...state, stock }, blockReason: null };
    }
    case "craftPickaxe": {
      const def = content.pickaxes.find((entry) => entry.tier === command.tier);
      if (def === undefined) return { state, blockReason: "invalid-command" };
      if (state.pickaxesOwned.includes(def.tier)) return { state, blockReason: "already-installed" };
      if (def.prerequisiteTier !== null && !state.pickaxesOwned.includes(def.prerequisiteTier)) {
        return { state, blockReason: "locked" };
      }
      let stock = state.stock;
      for (const [id, qty] of Object.entries(def.inputs)) {
        if ((stock[id] ?? d(0)).lt(qty)) return { state, blockReason: "missing-input" };
      }
      for (const [id, qty] of Object.entries(def.inputs)) {
        stock = stockRemove(stock, id, qty);
      }
      return {
        state: { ...state, stock, pickaxesOwned: [...state.pickaxesOwned, def.tier] },
        blockReason: null,
      };
    }
    default:
      return { state, blockReason: "invalid-command" };
  }
}