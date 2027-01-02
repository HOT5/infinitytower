import { describe, expect, it } from "vitest";
import { createKernel } from "../../../src/core/kernel";
import { fuelDefFor, SMELT_TICKS_PER_ITEM, smeltRecipeFor } from "../../../src/core/furnace";
import { loadCoreProfile, saveCoreProfile } from "../../../src/core/save";
import { createFreshProfile } from "../../../src/core/state";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

function freshKernel(seed = 7) {
  return createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(seed) });
}

function stackOf(kernel: ReturnType<typeof freshKernel>, itemId: string) {
  return kernel.getState().inventory.find((stack) => stack.itemId === itemId);
}

function furnaceOf(kernel: ReturnType<typeof freshKernel>) {
  return kernel.getState().furnace;
}

function tick(kernel: ReturnType<typeof freshKernel>, times = 1): void {
  for (let i = 0; i < times; i += 1) {
    kernel.dispatch({ type: "time:advance", dtMs: 50 });
  }
}

function load(kernel: ReturnType<typeof freshKernel>, itemId: string): void {
  kernel.dispatch({ type: "furnace:load-input", itemId });
}

function loadFuel(kernel: ReturnType<typeof freshKernel>, itemId: string): void {
  kernel.dispatch({ type: "furnace:load-fuel", itemId });
}

describe("core furnace smelting slice", () => {
  it("smelts one iron-ore into one iron-ingot over 200 ticks, consuming one eighth of a coal's burn time", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, SMELT_TICKS_PER_ITEM);

    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("1");
    expect(stackOf(kernel, "vanilla:iron-ore")).toBeUndefined();
    expect(stackOf(kernel, "vanilla:coal")).toBeUndefined();
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1600 - SMELT_TICKS_PER_ITEM);
    expect(furnaceOf(kernel)?.progress).toBe(0);
    expect(furnaceOf(kernel)?.input).toBeNull();
  });

  it("smelts a whole coal's worth: 8 iron-ores per coal at 200 ticks each", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 8 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 8 * SMELT_TICKS_PER_ITEM);

    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("8");
    expect(furnaceOf(kernel)?.fuelTicks).toBe(0);
    expect(furnaceOf(kernel)?.input).toBeNull();
  });

  it("burns no fuel and loads no input while the furnace sits empty", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 100);
    expect(furnaceOf(kernel)?.input).toBeNull();
    expect(furnaceOf(kernel)?.progress).toBe(0);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1600);
    expect(stackOf(kernel, "vanilla:coal")).toBeUndefined();
  });

  it("idles on an item with no smelting recipe without burning fuel", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:dirt");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 100);

    expect(furnaceOf(kernel)?.input).toEqual({ itemId: "vanilla:dirt", count: 1 });
    expect(furnaceOf(kernel)?.progress).toBe(0);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1600);
  });

  it("consumes no rng while smelting", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    const rngState = kernel.getState().rngState;
    tick(kernel, SMELT_TICKS_PER_ITEM);
    expect(kernel.getState().rngState).toBe(rngState);
  });

  it("replays the same seeded smelting sequence to identical state", () => {
    const sequence = [
      { type: "inventory:add" as const, itemId: "vanilla:iron-ore", count: 3 },
      { type: "inventory:add" as const, itemId: "vanilla:coal", count: 2 },
      { type: "furnace:load-input" as const, itemId: "vanilla:iron-ore" },
      { type: "furnace:load-fuel" as const, itemId: "vanilla:coal" },
      { type: "furnace:load-fuel" as const, itemId: "vanilla:coal" },
      { type: "time:advance" as const, dtMs: 50 },
    ];
    const a = freshKernel(777);
    const b = freshKernel(777);
    for (let round = 0; round < 3; round += 1) {
      for (const action of sequence) {
        a.dispatch(action);
        b.dispatch(action);
      }
      tick(a, 250);
      tick(b, 250);
    }
    expect(a.getState()).toEqual(b.getState());
    expect(stackOf(a, "vanilla:iron-ingot")?.count).toBe("3");
  });
});

describe("core furnace fuel burn", () => {
  it("pauses when coal fuel expires with items left in the input stack, and resumes when fuel is added", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 9 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 2 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 8 * SMELT_TICKS_PER_ITEM);

    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("8");
    expect(furnaceOf(kernel)?.fuelTicks).toBe(0);
    expect(furnaceOf(kernel)?.input).toEqual({ itemId: "vanilla:iron-ore", count: 1 });

    tick(kernel, 100);
    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("8");
    expect(furnaceOf(kernel)?.input).toEqual({ itemId: "vanilla:iron-ore", count: 1 });

    loadFuel(kernel, "vanilla:coal");
    tick(kernel, SMELT_TICKS_PER_ITEM);
    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("9");
    expect(furnaceOf(kernel)?.input).toBeNull();
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1400);
  });

  it("retains partial item progress when burn time expires mid-item, and resumes when fuel is added", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:planks", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:planks");
    tick(kernel, SMELT_TICKS_PER_ITEM);
    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("1");
    expect(furnaceOf(kernel)?.fuelTicks).toBe(100);

    tick(kernel, 100);
    expect(furnaceOf(kernel)?.progress).toBe(100);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(0);

    tick(kernel, 50);
    expect(furnaceOf(kernel)?.progress).toBe(100);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(0);

    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 100);
    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("2");
    expect(furnaceOf(kernel)?.input).toEqual({ itemId: "vanilla:iron-ore", count: 1 });
    expect(furnaceOf(kernel)?.progress).toBe(0);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1500);
  });

  it("retains remaining burn when the input stack empties and burns nothing while idle", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 2 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 750);

    expect(stackOf(kernel, "vanilla:iron-ingot")?.count).toBe("2");
    expect(stackOf(kernel, "vanilla:iron-ore")).toBeUndefined();
    expect(furnaceOf(kernel)?.input).toBeNull();
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1600 - 400);
  });

  it("stacks burn time when fuel is added mid-smelt without losing progress", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 3 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 2 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 100);
    expect(furnaceOf(kernel)?.progress).toBe(100);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(1500);

    loadFuel(kernel, "vanilla:coal");
    expect(furnaceOf(kernel)?.fuelTicks).toBe(3100);
    tick(kernel, 50);

    expect(furnaceOf(kernel)?.progress).toBe(150);
    expect(furnaceOf(kernel)?.fuelTicks).toBe(3050);
    expect(stackOf(kernel, "vanilla:iron-ingot")).toBeUndefined();
  });

  it("refuses to load a different input while the slot is occupied", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 1 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 1 });
    load(kernel, "vanilla:iron-ore");
    const before = kernel.getState();
    load(kernel, "vanilla:dirt");
    expect(kernel.getState()).toEqual(before);
  });

  it("refuses to load an item with no fuel entry", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:dirt", count: 1 });
    const before = kernel.getState();
    loadFuel(kernel, "vanilla:dirt");
    expect(kernel.getState()).toEqual(before);
  });

  it("caps a loaded input stack at the item stack size", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 100 });
    load(kernel, "vanilla:iron-ore");

    expect(furnaceOf(kernel)?.input).toEqual({ itemId: "vanilla:iron-ore", count: 64 });
    expect(stackOf(kernel, "vanilla:iron-ore")?.count).toBe("36");
  });

  it("refuses to load an input the inventory does not hold", () => {
    const kernel = freshKernel(777);
    const before = kernel.getState();
    load(kernel, "vanilla:iron-ore");
    expect(kernel.getState()).toEqual(before);
  });
});

describe("furnace content seams", () => {
  it("exposes the authored iron-ore smelting recipe", () => {
    const recipe = smeltRecipeFor(vanillaBaseCatalog, "vanilla:iron-ore");
    expect(recipe?.output).toBe("vanilla:iron-ingot");
    expect(smeltRecipeFor(vanillaBaseCatalog, "vanilla:dirt")).toBeUndefined();
  });

  it("exposes the authored coal burn time at the vanilla 1.7.10 value", () => {
    expect(fuelDefFor(vanillaBaseCatalog, "vanilla:coal")?.burnTicks).toBe(1600);
    expect(fuelDefFor(vanillaBaseCatalog, "vanilla:planks")?.burnTicks).toBe(300);
    expect(fuelDefFor(vanillaBaseCatalog, "vanilla:dirt")).toBeUndefined();
  });
});

describe("core furnace save round-trip", () => {
  it("round-trips loaded input, burn time, and smelt progress through the core-profile save", () => {
    const kernel = freshKernel(777);
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:iron-ore", count: 2 });
    kernel.dispatch({ type: "inventory:add", itemId: "vanilla:coal", count: 1 });
    load(kernel, "vanilla:iron-ore");
    loadFuel(kernel, "vanilla:coal");
    tick(kernel, 250);
    const state = kernel.getState();
    expect(saveCoreProfile(state)).toBe(true);
    expect(loadCoreProfile(777)).toEqual(state);
  });
});