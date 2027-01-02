import { describe, expect, it } from "vitest";
import { equippedPickaxe } from "../../../src/core/mining";
import { createKernel } from "../../../src/core/kernel";
import { loadCoreProfile, saveCoreProfile } from "../../../src/core/save";
import { createFreshProfile } from "../../../src/core/state";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

function freshKernel(seed = 7) {
  return createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(seed) });
}

function mine(kernel: ReturnType<typeof freshKernel>, blockId: string, times: number): void {
  for (let i = 0; i < times; i += 1) {
    kernel.dispatch({ type: "mine:block", blockId });
  }
}

function stackOf(kernel: ReturnType<typeof freshKernel>, itemId: string) {
  return kernel.getState().inventory.find((stack) => stack.itemId === itemId);
}

describe("core mining tier gates", () => {
  it("hand-mining stone drops nothing, consumes no rng, and leaves the node unconsumed", () => {
    const kernel = freshKernel(777);
    mine(kernel, "vanilla:stone", 1);
    const state = kernel.getState();
    expect(state.inventory).toEqual([]);
    expect(state.nodes?.["vanilla:stone"]?.progress ?? 0).toBe(0);
    expect(state.rngState).toBe(777);
  });

  it("hand-mining dirt (required tier 0) drops dirt with no tool", () => {
    const kernel = freshKernel(777);
    mine(kernel, "vanilla:dirt", 1);
    const stack = stackOf(kernel, "vanilla:dirt");
    expect(stack?.count).toBe("1");
    expect(kernel.getState().nodes?.["vanilla:dirt"]?.progress ?? 0).toBe(0);
  });

  it("a wooden pickaxe cannot break coal ore (requires stone tier): nothing drops, no durability loss", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    mine(kernel, "vanilla:coal-ore", 5);
    const state = kernel.getState();
    expect(stackOf(kernel, "vanilla:coal")).toBeUndefined();
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("59");
    expect(state.nodes?.["vanilla:coal-ore"]?.progress ?? 0).toBe(0);
    expect(state.rngState).toBe(777);
  });

  it("mining an unknown block id is a no-op", () => {
    const kernel = freshKernel(777);
    const before = kernel.getState();
    mine(kernel, "vanilla:nonexistent", 1);
    expect(kernel.getState()).toEqual(before);
  });
});

describe("core mining hardness and drops", () => {
  it("stone (hardness 1.5) breaks after two clicks with a wooden pickaxe and drops cobblestone", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    mine(kernel, "vanilla:stone", 1);
    expect(stackOf(kernel, "vanilla:cobblestone")).toBeUndefined();
    expect(kernel.getState().nodes?.["vanilla:stone"]?.progress).toBe(1);
    mine(kernel, "vanilla:stone", 1);
    expect(stackOf(kernel, "vanilla:cobblestone")?.count).toBe("1");
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("58");
    expect(kernel.getState().nodes?.["vanilla:stone"]?.progress).toBe(0);
  });

  it("iron ore (hardness 3) breaks after three clicks with an iron pickaxe and drops the ore item", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-pickaxe", count: 1 });
    mine(kernel, "vanilla:iron-ore", 2);
    expect(stackOf(kernel, "vanilla:iron-ore")).toBeUndefined();
    mine(kernel, "vanilla:iron-ore", 1);
    expect(stackOf(kernel, "vanilla:iron-ore")?.count).toBe("1");
    expect(stackOf(kernel, "vanilla:iron-pickaxe")?.durability).toBe("249");
  });

  it("lapis ore drops within the authored 4-8 bounds and consumes rng", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:stone-pickaxe", count: 1 });
    mine(kernel, "vanilla:lapis-ore", 3);
    const stack = stackOf(kernel, "vanilla:lapis-lazuli");
    const count = Number(stack?.count ?? "0");
    expect(count).toBeGreaterThanOrEqual(4);
    expect(count).toBeLessThanOrEqual(8);
    expect(stackOf(kernel, "vanilla:stone-pickaxe")?.durability).toBe("130");
    expect(kernel.getState().rngState).not.toBe(777);
  });
});

describe("core mining durability", () => {
  it("the highest-tier pickaxe in the inventory is the equipped tool", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-pickaxe", count: 1 });
    mine(kernel, "vanilla:stone", 2);
    expect(stackOf(kernel, "vanilla:iron-pickaxe")?.durability).toBe("249");
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("59");
  });

  it("equal-tier pickaxes equip the lowest slot first", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-pickaxe", count: 2 });
    mine(kernel, "vanilla:stone", 2);
    expect(kernel.getState().inventory[0]?.durability).toBe("249");
    expect(kernel.getState().inventory[1]?.durability).toBe("250");
  });

  it("a pickaxe at 1 durability breaks on the next block: drop granted first, then tool removed", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    for (let i = 0; i < 58; i += 1) {
      mine(kernel, "vanilla:stone", 2);
    }
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("1");
    expect(stackOf(kernel, "vanilla:cobblestone")?.count).toBe("58");
    mine(kernel, "vanilla:stone", 2);
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")).toBeUndefined();
    expect(stackOf(kernel, "vanilla:cobblestone")?.count).toBe("59");
  });

  it("drops that overflow a full 36-stack inventory are dropped by the authored rule while the break still completes", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 35 * 64 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    expect(kernel.getState().inventory).toHaveLength(36);
    mine(kernel, "vanilla:stone", 2);
    const state = kernel.getState();
    expect(state.inventory).toHaveLength(36);
    expect(stackOf(kernel, "vanilla:cobblestone")).toBeUndefined();
    expect(stackOf(kernel, "vanilla:wooden-pickaxe")?.durability).toBe("58");
    expect(state.nodes?.["vanilla:stone"]?.progress).toBe(0);
  });
});

describe("core mining determinism", () => {
  it("same seed + same action sequence replayed from a fresh profile yields identical drops and durability", () => {
    const sequence = [
      { type: "inventory:add" as const, itemId: "vanilla:iron-pickaxe", count: 1 },
      { type: "mine:block" as const, blockId: "vanilla:lapis-ore" },
      { type: "mine:block" as const, blockId: "vanilla:lapis-ore" },
      { type: "mine:block" as const, blockId: "vanilla:lapis-ore" },
      { type: "mine:block" as const, blockId: "vanilla:stone" },
      { type: "mine:block" as const, blockId: "vanilla:stone" },
      { type: "mine:block" as const, blockId: "vanilla:coal-ore" },
      { type: "mine:block" as const, blockId: "vanilla:coal-ore" },
      { type: "mine:block" as const, blockId: "vanilla:coal-ore" },
    ];
    const a = freshKernel(777);
    const b = freshKernel(777);
    for (const action of sequence) {
      a.dispatch(action);
      b.dispatch(action);
    }
    expect(a.getState()).toEqual(b.getState());
  });

  it("node progress round-trips through the core-profile save", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    mine(kernel, "vanilla:stone", 1);
    const state = kernel.getState();
    expect(saveCoreProfile(state)).toBe(true);
    expect(loadCoreProfile(777)).toEqual(state);
  });
});

describe("equipped pickaxe selection", () => {
  it("returns undefined with no pickaxe in the inventory", () => {
    expect(equippedPickaxe(vanillaBaseCatalog, [])).toBeUndefined();
  });

  it("selects the highest tier and the lowest slot on ties", () => {
    const inventory = [
      { itemId: "vanilla:wooden-pickaxe", count: "1", durability: "59" },
      { itemId: "vanilla:iron-pickaxe", count: "1", durability: "250" },
      { itemId: "vanilla:iron-pickaxe", count: "1", durability: "250" },
    ];
    const tool = equippedPickaxe(vanillaBaseCatalog, inventory);
    expect(tool?.tier).toBe(3);
    expect(tool?.slot).toBe(1);
    expect(tool?.def.id).toBe("vanilla:iron-pickaxe");
  });

  it("ignores non-tool items", () => {
    const inventory = [{ itemId: "vanilla:dirt", count: "64" }];
    expect(equippedPickaxe(vanillaBaseCatalog, inventory)).toBeUndefined();
  });
});