import { describe, expect, it } from "vitest";
import { createKernel } from "../../../src/core/kernel";
import { matchGridRecipe, resolveRecipeConflicts } from "../../../src/core/crafting";
import type { ContentCatalog, GridCell, RecipeDef } from "../../../src/core/contracts";
import { createFreshProfile } from "../../../src/core/state";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

function freshKernel(seed = 7, content: ContentCatalog = vanillaBaseCatalog) {
  return createKernel({ content, state: createFreshProfile(seed) });
}

function logCell(count = 1): GridCell {
  return { itemId: "vanilla:log", count };
}

function planksCell(count = 1): GridCell {
  return { itemId: "vanilla:planks", count };
}

function stickCell(count = 1): GridCell {
  return { itemId: "vanilla:stick", count };
}

function dirtCell(count = 1): GridCell {
  return { itemId: "vanilla:dirt", count };
}

function emptyGrid(): (GridCell | null)[] {
  return Array.from({ length: 9 }, () => null);
}

function gridWith(entries: Array<[number, GridCell]>): (GridCell | null)[] {
  const grid = emptyGrid();
  for (const [index, cell] of entries) grid[index] = cell;
  return grid;
}

function stackOf(kernel: ReturnType<typeof freshKernel>, itemId: string) {
  return kernel.getState().inventory.find((stack) => stack.itemId === itemId);
}

const PLANKS_RECIPE: RecipeDef = {
  id: "vanilla:planks-from-log",
  source: "vanilla",
  kind: "shapeless",
  inputs: [{ itemId: "vanilla:log", count: 1 }],
  output: { itemId: "vanilla:planks", count: 4 },
};

const GTNH_PLANKS_RECIPE: RecipeDef = {
  id: "gtnh:planks-from-logs",
  source: "gtnh",
  kind: "shapeless",
  inputs: [{ itemId: "vanilla:log", count: 2 }],
  output: { itemId: "vanilla:planks", count: 4 },
};

function conflictCatalog(): ContentCatalog {
  return {
    tiers: [],
    items: [
      { id: "vanilla:log", name: "Log", stackSize: 64 },
      { id: "vanilla:planks", name: "Planks", stackSize: 64 },
    ],
    blocks: [],
    mobs: [],
    recipes: [PLANKS_RECIPE, GTNH_PLANKS_RECIPE],
  };
}

describe("core crafting shapeless resolution", () => {
  it("crafts 4 planks from 1 log at the vanilla 1.7.10 count", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 1 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) });
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("4");
    expect(stackOf(kernel, "vanilla:log")).toBeUndefined();
  });

  it("crafts nothing when the shapeless grid holds the wrong items", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 1 });
    const before = kernel.getState();
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, dirtCell()]]) });
    expect(kernel.getState()).toEqual(before);
  });

  it("crafts nothing when the shapeless grid holds the wrong count", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 2 });
    const before = kernel.getState();
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell(2)]]) });
    expect(kernel.getState()).toEqual(before);
  });

  it("consumes no rng while crafting", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 1 });
    const rngState = kernel.getState().rngState;
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) });
    expect(kernel.getState().rngState).toBe(rngState);
  });
});

describe("core crafting shaped resolution", () => {
  it("crafts 4 sticks from 2 planks stacked vertically", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, planksCell()], [3, planksCell()]]) });
    expect(stackOf(kernel, "vanilla:stick")?.count).toBe("4");
    expect(stackOf(kernel, "vanilla:planks")).toBeUndefined();
  });

  it("matches a shaped layout shifted anywhere in the 3x3 grid", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[4, planksCell()], [7, planksCell()]]) });
    expect(stackOf(kernel, "vanilla:stick")?.count).toBe("4");
  });

  it("crafts nothing when the shaped layout is wrong (horizontal instead of vertical)", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 2 });
    const before = kernel.getState();
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, planksCell()], [1, planksCell()]]) });
    expect(kernel.getState()).toEqual(before);
  });

  it("crafts nothing when the grid holds extra items beyond the pattern", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stick", count: 1 });
    const before = kernel.getState();
    kernel.dispatch({
      type: "craft:grid",
      grid: gridWith([[0, planksCell()], [3, planksCell()], [5, stickCell()]]),
    });
    expect(kernel.getState()).toEqual(before);
  });

  it("ignores a malformed grid", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 1 });
    const before = kernel.getState();
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) .slice(0, 4) });
    expect(kernel.getState()).toEqual(before);
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, { itemId: "vanilla:log", count: 0 }]]) });
    expect(kernel.getState()).toEqual(before);
  });
});

describe("core crafting tool ladder", () => {
  const WOODEN_PICKAXE_GRID = gridWith([
    [0, planksCell()],
    [1, planksCell()],
    [2, planksCell()],
    [4, stickCell()],
    [7, stickCell()],
  ]);

  const STONE_PICKAXE_GRID = gridWith([
    [0, { itemId: "vanilla:cobblestone", count: 1 }],
    [1, { itemId: "vanilla:cobblestone", count: 1 }],
    [2, { itemId: "vanilla:cobblestone", count: 1 }],
    [4, stickCell()],
    [7, stickCell()],
  ]);

  it("crafts a wooden pickaxe from the vanilla pattern with tier-1 durability 59", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stick", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: WOODEN_PICKAXE_GRID });
    const pickaxe = stackOf(kernel, "vanilla:wooden-pickaxe");
    expect(pickaxe?.durability).toBe("59");
    expect(stackOf(kernel, "vanilla:planks")).toBeUndefined();
    expect(stackOf(kernel, "vanilla:stick")).toBeUndefined();
  });

  it("crafts a stone pickaxe from cobblestone with tier-2 durability 131", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:cobblestone", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stick", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: STONE_PICKAXE_GRID });
    expect(stackOf(kernel, "vanilla:stone-pickaxe")?.durability).toBe("131");
  });

  it("crafts nothing when the inputs are insufficient", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 2 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stick", count: 2 });
    const before = kernel.getState();
    kernel.dispatch({ type: "craft:grid", grid: WOODEN_PICKAXE_GRID });
    expect(kernel.getState()).toEqual(before);
  });

  it("runs the full ladder: log -> planks -> sticks -> wooden pickaxe", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) });
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("4");
    expect(stackOf(kernel, "vanilla:log")?.count).toBe("1");
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, planksCell()], [3, planksCell()]]) });
    expect(stackOf(kernel, "vanilla:stick")?.count).toBe("4");
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("2");
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) });
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("6");
    kernel.dispatch({ type: "craft:grid", grid: WOODEN_PICKAXE_GRID });
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("59");
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("3");
    expect(stackOf(kernel, "vanilla:stick")?.count).toBe("2");
  });

  it("lets a crafted wooden pickaxe mine stone (integration)", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stick", count: 2 });
    kernel.dispatch({ type: "craft:grid", grid: WOODEN_PICKAXE_GRID });
    kernel.dispatch({ type: "mine:block", blockId: "vanilla:stone" });
    kernel.dispatch({ type: "mine:block", blockId: "vanilla:stone" });
    expect(stackOf(kernel, "vanilla:cobblestone")?.count).toBe("1");
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("58");
  });
});

describe("recipe conflict resolution", () => {
  it("suppresses the vanilla entry when a gtnh recipe produces the same output from conflicting inputs", () => {
    const active = resolveRecipeConflicts(conflictCatalog().recipes ?? []);
    expect(active).toHaveLength(1);
    expect(active[0]?.id).toBe("gtnh:planks-from-logs");
  });

  it("resolves through the kernel: only the gtnh inputs craft", () => {
    const kernel = freshKernel(7, conflictCatalog());
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 1 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()]]) });
    expect(stackOf(kernel, "vanilla:planks")).toBeUndefined();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 1 });
    kernel.dispatch({ type: "craft:grid", grid: gridWith([[0, logCell()], [1, logCell()]]) });
    expect(stackOf(kernel, "vanilla:planks")?.count).toBe("4");
  });

  it("suppresses the vanilla entry even when the gtnh recipe has identical inputs (spec: GTNH wins)", () => {
    const active = resolveRecipeConflicts([PLANKS_RECIPE, { ...GTNH_PLANKS_RECIPE, inputs: [{ itemId: "vanilla:log", count: 1 }] }]);
    expect(active).toHaveLength(1);
    expect(active[0]?.id).toBe("gtnh:planks-from-logs");
  });

  it("keeps recipes with different outputs side by side", () => {
    const sticks: RecipeDef = {
      id: "gtnh:sticks",
      source: "gtnh",
      kind: "shaped",
      pattern: [[planksCell()], [planksCell()]],
      output: { itemId: "vanilla:stick", count: 4 },
    };
    const active = resolveRecipeConflicts([PLANKS_RECIPE, sticks]);
    expect(active).toHaveLength(2);
  });
});

describe("matchGridRecipe seam", () => {
  it("returns the first matching recipe in order", () => {
    const recipes = vanillaBaseCatalog.recipes ?? [];
    const match = matchGridRecipe(recipes, gridWith([[0, logCell()]]));
    expect(match?.id).toBe("vanilla:planks-from-log");
  });

  it("returns undefined for an unmatched grid", () => {
    expect(matchGridRecipe(vanillaBaseCatalog.recipes ?? [], emptyGrid())).toBeUndefined();
  });
});