import { describe, expect, it } from "vitest";
import { createKernel } from "../../../src/core/kernel";
import { loadCoreProfile, saveCoreProfile } from "../../../src/core/save";
import { createFreshProfile } from "../../../src/core/state";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

function freshKernel(seed = 7) {
  return createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(seed) });
}

describe("core inventory stacks", () => {
  it("70 identical items added to a 36-slot inventory occupy two stacks (64 + 6)", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 70 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory[0]?.count).toBe("64");
    expect(inventory[1]?.count).toBe("6");
  });

  it("stack size 16 items respect the authored stack size", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:ender-pearl", count: 20 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory[0]?.count).toBe("16");
    expect(inventory[1]?.count).toBe("4");
  });

  it("two identical tools never merge and remain separate entries", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 2 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory.every((stack) => stack.count === "1")).toBe(true);
  });

  it("items from different grant sources merge into one stack when identity matches", () => {
    const kernel = freshKernel();
    const mineDrop = (): void => {
      kernel.dispatch({ type: "inventory:add", itemId: "vanilla:cobblestone", count: 30 });
    };
    const lootDrop = (): void => {
      kernel.dispatch({ type: "inventory:add", itemId: "vanilla:cobblestone", count: 20 });
    };
    const craftResult = (): void => {
      kernel.dispatch({ type: "inventory:add", itemId: "vanilla:cobblestone", count: 14 });
    };
    mineDrop();
    lootDrop();
    craftResult();
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(1);
    expect(inventory[0]?.count).toBe("64");
  });

  it("durability-bearing items never merge", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 3 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(3);
    expect(inventory.every((stack) => stack.durability === "59")).toBe(true);
  });

  it("removal drains matching stacks and drops emptied slots", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 70 });
    kernel.dispatch({ type: "inventory:remove", itemId: "vanilla:dirt", count: 65 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(1);
    expect(inventory[0]?.count).toBe("5");
  });

  it("split moves part of a stack into a new slot", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 10 });
    kernel.dispatch({ type: "inventory:split", slot: 0, count: 4 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory[0]?.count).toBe("6");
    expect(inventory[1]?.count).toBe("4");
  });

  it("splitting a stack of one does nothing", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    kernel.dispatch({ type: "inventory:split", slot: 0, count: 1 });
    expect(kernel.getState().inventory).toHaveLength(1);
  });

  it("move merges identical stacks up to the authored stack size", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 10 });
    kernel.dispatch({ type: "inventory:split", slot: 0, count: 4 });
    kernel.dispatch({ type: "inventory:move", from: 1, to: 0 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(1);
    expect(inventory[0]?.count).toBe("10");
  });

  it("move caps a merge at the stack size and keeps the remainder in place", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:ender-pearl", count: 16 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:ender-pearl", count: 2 });
    kernel.dispatch({ type: "inventory:move", from: 0, to: 1 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory[0]?.count).toBe("2");
    expect(inventory[1]?.count).toBe("16");
  });

  it("move swaps distinct items between slots", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:ender-pearl", count: 2 });
    kernel.dispatch({ type: "inventory:move", from: 0, to: 1 });
    const inventory = kernel.getState().inventory;
    expect(inventory[0]?.itemId).toBe("vanilla:ender-pearl");
    expect(inventory[1]?.itemId).toBe("vanilla:dirt");
  });

  it("move to an empty trailing slot appends the stack", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:ender-pearl", count: 2 });
    kernel.dispatch({ type: "inventory:move", from: 0, to: 2 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(2);
    expect(inventory[0]?.itemId).toBe("vanilla:ender-pearl");
    expect(inventory[1]?.itemId).toBe("vanilla:dirt");
  });

  it("inventory never exceeds 36 stacks; overflow beyond the cap is dropped by the authored rule", () => {
    const kernel = freshKernel();
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 36 * 64 + 10 });
    const inventory = kernel.getState().inventory;
    expect(inventory).toHaveLength(36);
    const total = inventory.reduce((sum, stack) => sum + Number(stack.count), 0);
    expect(total).toBe(36 * 64);
  });

  it("inventory operations do not consume rng state", () => {
    const kernel = freshKernel(99);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 5 });
    expect(kernel.getState().rngState).toBe(99);
  });

  it("inventory round-trips through the core-profile v1 save", () => {
    const kernel = freshKernel(11);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 70 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:wooden-pickaxe", count: 1 });
    kernel.dispatch({ type: "inventory:split", slot: 0, count: 6 });
    const state = kernel.getState();
    expect(saveCoreProfile(state)).toBe(true);
    expect(loadCoreProfile(11)).toEqual(state);
  });
});