import { d } from "../lib/decimal";
import type { ContentCatalog, CoreStage, GridCell, ItemCount, RecipeDef } from "./contracts";
import { addItem, removeItem } from "./inventory";
import type { ItemStack } from "./state";

export const GRID_WIDTH = 3;
export const GRID_HEIGHT = 3;

export function resolveRecipeConflicts(recipes: readonly RecipeDef[]): readonly RecipeDef[] {
  const gtnhOutputs = new Set<string>();
  for (const recipe of recipes) {
    if (recipe.source === "gtnh") gtnhOutputs.add(recipe.output.itemId);
  }
  return recipes.filter((recipe) => recipe.source !== "vanilla" || !gtnhOutputs.has(recipe.output.itemId));
}

export function activeRecipes(content: ContentCatalog): readonly RecipeDef[] {
  return resolveRecipeConflicts(content.recipes ?? []);
}

function aggregateCounts(entries: readonly ItemCount[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const entry of entries) totals.set(entry.itemId, (totals.get(entry.itemId) ?? 0) + entry.count);
  return totals;
}

export function recipeInputs(recipe: RecipeDef): readonly ItemCount[] {
  const cells: readonly ItemCount[] =
    recipe.kind === "shaped"
      ? (recipe.pattern ?? []).flat().filter((cell): cell is ItemCount => cell !== null)
      : recipe.inputs ?? [];
  return Array.from(aggregateCounts(cells), ([itemId, count]) => ({ itemId, count }));
}

function patternBounds(pattern: readonly (readonly (ItemCount | null)[])[]): { rows: number; cols: number } | undefined {
  let rows = 0;
  let cols = 0;
  pattern.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell === null) return;
      rows = Math.max(rows, r + 1);
      cols = Math.max(cols, c + 1);
    }),
  );
  return rows === 0 || cols === 0 ? undefined : { rows, cols };
}

function matchShaped(pattern: readonly (readonly (ItemCount | null)[])[], grid: readonly (GridCell | null)[]): boolean {
  const bounds = patternBounds(pattern);
  if (bounds === undefined) return false;
  for (let rowOffset = 0; rowOffset + bounds.rows <= GRID_HEIGHT; rowOffset += 1) {
    for (let colOffset = 0; colOffset + bounds.cols <= GRID_WIDTH; colOffset += 1) {
      let cellsValid = true;
      for (let r = 0; r < GRID_HEIGHT && cellsValid; r += 1) {
        for (let c = 0; c < GRID_WIDTH; c += 1) {
          const cell = grid[r * GRID_WIDTH + c];
          if (cell === null || cell === undefined) continue;
          const pr = r - rowOffset;
          const pc = c - colOffset;
          const patternCell =
            pr >= 0 && pc >= 0 && pr < bounds.rows && pc < bounds.cols ? pattern[pr]?.[pc] : undefined;
          if (patternCell === undefined || patternCell === null || patternCell.itemId !== cell.itemId) {
            cellsValid = false;
            break;
          }
        }
      }
      if (!cellsValid) continue;
      let complete = true;
      for (let r = 0; r < bounds.rows && complete; r += 1) {
        for (let c = 0; c < bounds.cols; c += 1) {
          const patternCell = pattern[r]?.[c];
          if (patternCell === undefined || patternCell === null) continue;
          const gridCell = grid[(r + rowOffset) * GRID_WIDTH + (c + colOffset)];
          if (gridCell === null || gridCell === undefined || gridCell.itemId !== patternCell.itemId) {
            complete = false;
            break;
          }
        }
      }
      if (complete) return true;
    }
  }
  return false;
}

function matchShapeless(inputs: readonly ItemCount[], grid: readonly (GridCell | null)[]): boolean {
  const needed = aggregateCounts(inputs);
  const placed = new Map<string, number>();
  for (const cell of grid) {
    if (cell === null || cell === undefined) continue;
    placed.set(cell.itemId, (placed.get(cell.itemId) ?? 0) + cell.count);
  }
  if (placed.size !== needed.size) return false;
  for (const [itemId, count] of placed) {
    if (needed.get(itemId) !== count) return false;
  }
  return true;
}

export function matchGridRecipe(
  recipes: readonly RecipeDef[],
  grid: readonly (GridCell | null)[],
): RecipeDef | undefined {
  return recipes.find((recipe) =>
    recipe.kind === "shaped"
      ? recipe.pattern !== undefined && matchShaped(recipe.pattern, grid)
      : recipe.inputs !== undefined && matchShapeless(recipe.inputs, grid),
  );
}

export function availableOf(inventory: ItemStack[], itemId: string): number {
  return inventory.reduce(
    (total, stack) => (stack.itemId === itemId ? total + d(stack.count).toNumber() : total),
    0,
  );
}

const craftingStage: CoreStage = {
  id: "core.crafting",
  applies: (action) => action.type === "craft:grid",
  apply: (state, action, ctx) => {
    if (action.type !== "craft:grid") return state;
    const grid = action.grid;
    if (!Array.isArray(grid) || grid.length !== GRID_WIDTH * GRID_HEIGHT) return state;
    if (grid.some((cell) => cell !== null && (!Number.isInteger(cell.count) || cell.count < 1))) return state;
    const recipe = matchGridRecipe(activeRecipes(ctx.content), grid);
    if (recipe === undefined) return state;
    const needed = recipeInputs(recipe);
    let inventory = state.inventory;
    for (const entry of needed) {
      if (availableOf(inventory, entry.itemId) < entry.count) return state;
    }
    for (const entry of needed) inventory = removeItem(inventory, entry.itemId, entry.count);
    inventory = addItem(ctx.content, inventory, recipe.output.itemId, recipe.output.count);
    return { ...state, inventory };
  },
};

export const craftingStages: readonly CoreStage[] = [craftingStage];
