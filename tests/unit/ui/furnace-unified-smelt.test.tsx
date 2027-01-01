import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { FurnaceWorkbench } from "../../../src/ui/components/FurnaceWorkbench";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { steamContent } from "../../../src/content/steam";
import { veinContent } from "../../../src/content/veins";
import { selectFurnaceView, steamResourceName } from "../../../src/state/steam-selectors";
import { d, type Decimal } from "../../../src/lib/decimal";
import type { SteamCommand, SteamState } from "../../../src/engine/model";
import type { SteamCommandInput } from "../../../src/state/store";

const isFiringExcluded = (recipeId: string) => recipeId === "smelt-batch" || recipeId.startsWith("alloy-");

function oreSources(): string[] {
  return veinContent.smeltRecipes.flatMap(recipe => recipe.sources);
}

function firingInputs(): string[] {
  return steamContent.recipes
    .filter(recipe => recipe.stationId === "furnace" && !isFiringExcluded(recipe.id))
    .map(recipe => Object.keys(recipe.inputs)[0]);
}

function smeltableIds(): string[] {
  return [...oreSources(), ...firingInputs()];
}

function expectedSmelt(): Map<string, { outputId: string; perUnit: string }> {
  const expected = new Map<string, { outputId: string; perUnit: string }>();
  for (const recipe of veinContent.smeltRecipes) {
    for (const source of recipe.sources) expected.set(source, { outputId: recipe.ingotId, perUnit: "1" });
  }
  for (const recipe of steamContent.recipes) {
    if (recipe.stationId !== "furnace" || isFiringExcluded(recipe.id)) continue;
    const input = Object.entries(recipe.inputs)[0];
    const output = Object.entries(recipe.outputs)[0];
    if (input === undefined || output === undefined) continue;
    const perUnit = output[1].div(input[1]).toString();
    expected.set(input[0], { outputId: output[0], perUnit });
  }
  return expected;
}

function unifiedState(overrides: Record<string, Decimal> = {}): SteamState {
  const base = createInitialSteamState(0, steamContent);
  const grants: Record<string, Decimal> = {};
  for (const itemId of smeltableIds()) grants[itemId] = d(12);
  return {
    ...base,
    furnaces: [null],
    machines: { ...base.machines, furnace: { ...base.machines.furnace, installed: true } },
    inventory: { ...base.inventory, ...grants, charcoal: d(4), ...overrides },
  };
}

function renderWorkbench(initial: SteamState) {
  const dispatched: SteamCommand[] = [];
  let state = initial;
  function Harness() {
    const [, bump] = useReducer((count: number) => count + 1, 0);
    return <FurnaceWorkbench state={state} dispatch={(command: SteamCommandInput) => {
      const full = { ...command, nowMs: 0 } as SteamCommand;
      dispatched.push(full);
      state = applySteamCommand(state, full, steamContent).state;
      bump();
    }} build={() => {}} />;
  }
  const view = render(<Harness />);
  return { dispatched, getState: () => state, container: view.container };
}

function stock(state: SteamState, resourceId: string): string {
  return state.inventory[resourceId]?.toString() ?? "0";
}

describe("furnace smelt unification gate — every smeltable item, one contract", () => {
  it("ore sources and firing inputs never collide in the smeltable map", () => {
    expect(oreSources().filter(id => firingInputs().includes(id))).toEqual([]);
    expect(smeltableIds().length).toBe(new Set(smeltableIds()).size);
  });

  it("the selector exposes exactly one row per smeltable item with the right output", () => {
    const view = selectFurnaceView(unifiedState(), steamContent);
    expect(view.rows.map(row => row.itemId).sort()).toEqual(smeltableIds().sort());
    const expected = expectedSmelt();
    for (const row of view.rows) {
      expect(row.outputId).toBe(expected.get(row.itemId)?.outputId);
    }
  });

  it("every row renders the identical unified structure: icon, name, held line, quantity input, Smelt", () => {
    const { container } = renderWorkbench(unifiedState());
    const rows = Array.from(container.querySelectorAll(".fw-ore-list .fw-ore-row"));
    expect(rows.length).toBe(smeltableIds().length);
    expect(container.querySelector(".fw-fire-row")).toBeNull();
    for (const row of rows) {
      expect(row.className).toBe("fw-ore-row");
      expect(row.children).toHaveLength(3);
      const [icon, input, button] = [...row.children] as [HTMLElement, HTMLInputElement, HTMLButtonElement];
      expect(icon.querySelector("canvas")).not.toBeNull();
      expect(icon.querySelector("b")?.textContent).toBeTruthy();
      expect(icon.querySelector("small")?.textContent).toMatch(/ in inventory · makes /);
      expect(input.type).toBe("text");
      expect(input.getAttribute("inputmode")).toBe("numeric");
      expect(button.textContent).toBe("Smelt");
      expect(button.id).toMatch(/^smelt-/);
    }
  });

  it("quantity presets set every row at once, ore and firing alike, clamped to held", () => {
    const { container } = renderWorkbench(unifiedState());
    const inputs = () => Array.from(container.querySelectorAll<HTMLInputElement>(".fw-ore-list input"));
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to 10" }));
    expect(inputs().length).toBe(smeltableIds().length);
    expect(inputs().every(input => input.value === "10")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to the max held" }));
    expect(inputs().every(input => input.value === "12")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to 1" }));
    expect(inputs().every(input => input.value === "1")).toBe(true);
  });

  it("smelt disables when the typed quantity exceeds what is held, for any item", () => {
    renderWorkbench(unifiedState({ clay: d(3) }));
    const input = screen.getByLabelText("Quantity of Clay to load");
    fireEvent.change(input, { target: { value: "4" } });
    expect(screen.getByRole("button", { name: "Smelt Clay" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "3" } });
    expect(screen.getByRole("button", { name: "Smelt Clay" })).toBeEnabled();
  });

  it("every smelt button routes through the single loadFurnaceOre handler, never startRecipe", () => {
    const { dispatched } = renderWorkbench(unifiedState());
    for (const itemId of smeltableIds()) {
      const before = dispatched.length;
      fireEvent.click(screen.getByRole("button", { name: `Smelt ${steamResourceName(itemId)}` }));
      const commands = dispatched.slice(before);
      expect(commands[0]).toMatchObject({ kind: "loadFurnaceOre", oreId: itemId, amount: d(1) });
      expect(commands.map(command => command.kind)).toEqual(["loadFurnaceOre", "startFurnace"].slice(0, commands.length));
    }
    expect(dispatched.filter(command => command.kind === "startRecipe")).toHaveLength(0);
  });

  it("every smeltable id loads, ignites and outputs through the one furnace path", () => {
    const expected = expectedSmelt();
    for (const itemId of smeltableIds()) {
      const state = unifiedState({ [itemId]: d(1), charcoal: d(1) });
      const loaded = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: itemId, amount: d(1), nowMs: 0 }, steamContent);
      expect(loaded.blockReason).toBeNull();
      const start = applySteamCommand(loaded.state, { kind: "startFurnace", index: 0, nowMs: 0 }, steamContent);
      expect(start.blockReason).toBeNull();
      expect(stock(start.state, itemId)).toBe("0");
      const done = advanceSteam(start.state, 1000, steamContent).state;
      expect(stock(done, expected.get(itemId)?.outputId ?? "")).toBe(expected.get(itemId)?.perUnit);
    }
  });

  it("firing a clay bucket through the unified path still counts the barrel quest objective", () => {
    let state = unifiedState({ "clay-bucket-unfired": d(1), charcoal: d(1) });
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "clay-bucket-unfired", amount: d(1), nowMs: 0 }, steamContent).state;
    state = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs: 0 }, steamContent).state;
    const done = advanceSteam(state, 1000, steamContent).state;
    expect(done.counters["q-t0-barrel#1"]).toBe(1);
    expect(stock(done, "clay-bucket")).toBe("1");
  });
});