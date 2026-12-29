import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { FurnaceWorkbench } from "../../../src/ui/components/FurnaceWorkbench";
import { applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { steamContent } from "../../../src/content/steam";
import { d, type Decimal } from "../../../src/lib/decimal";
import type { FurnaceLoad, SteamCommand, SteamState } from "../../../src/engine/model";
import type { SteamCommandInput } from "../../../src/state/store";

function loadedLoad(ores: Record<string, string>): FurnaceLoad {
  return {
    ores: Object.fromEntries(Object.entries(ores).map(([id, amount]) => [id, d(amount)])),
    fuel: null,
    fire: null,
    exhausted: false,
  };
}

function workbenchState(overrides: Partial<SteamState> = {}): SteamState {
  const base = createInitialSteamState(0, steamContent);
  return {
    ...base,
    furnaces: [null],
    inventory: { ...base.inventory, copper: d(3), tin: d(12), charcoal: d(2) },
    ...overrides,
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

function firingState(inventory: Record<string, Decimal> = {}): SteamState {
  const base = createInitialSteamState(0, steamContent);
  return {
    ...base,
    furnaces: [null],
    machines: { ...base.machines, furnace: { ...base.machines.furnace, installed: true } },
    inventory: { ...base.inventory, "clay-bucket-unfired": d(1), clay: d(2), charcoal: d(2), ...inventory },
  };
}

function loadStemCount(container: HTMLElement): number {
  return container.textContent?.match(/load/gi)?.length ?? 0;
}

describe("FurnaceWorkbench — one-click smelt + quantity presets (206)", () => {
  it("idle and empty: rows read Smelt, Start is hidden, and one click loads and lights the furnace", () => {
    const { dispatched, container } = renderWorkbench(workbenchState());
    expect(screen.getByRole("button", { name: "Smelt Copper ore" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smelt Tin ore" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Start smelting/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Smelt Copper ore" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre", "startFurnace"]);
    expect(screen.getByText("1 ore")).toBeInTheDocument();
    expect(screen.getByText("Smelting one item per second")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smelt Copper ore" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Start smelting/ })).toBeNull();
    expect(loadStemCount(container)).toBeLessThanOrEqual(2);
  });

  it("ore already loaded: rows still read Smelt and one click only queues more ore into the batch", () => {
    const { dispatched, getState, container } = renderWorkbench(workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "2" }) } }));
    expect(screen.getByRole("button", { name: "Smelt Copper ore" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Load/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeEnabled();
    expect(screen.getByText("Fuel needed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Smelt Tin ore" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre"]);
    expect(getState().furnaceWork[0].ores.copper.toString()).toBe("2");
    expect(getState().furnaceWork[0].ores.tin.toString()).toBe("1");
    expect(getState().furnaceWork[0].fire).toBeNull();
    expect(screen.getByText("3 ores")).toBeInTheDocument();
    expect(loadStemCount(container)).toBeLessThanOrEqual(2);
  });

  it("preset chips set every row quantity, clamped per row to what is held", () => {
    renderWorkbench(workbenchState());
    const copperInput = () => screen.getByLabelText("Quantity of Copper ore to load");
    const tinInput = () => screen.getByLabelText("Quantity of Tin ore to load");
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to 10" }));
    expect(copperInput()).toHaveValue("3");
    expect(tinInput()).toHaveValue("10");
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to the max held" }));
    expect(copperInput()).toHaveValue("3");
    expect(tinInput()).toHaveValue("12");
    fireEvent.click(screen.getByRole("button", { name: "Set all quantities to 1" }));
    expect(copperInput()).toHaveValue("1");
    expect(tinInput()).toHaveValue("1");
  });

  it("start button is hidden while the furnace is idle and empty", () => {
    renderWorkbench(workbenchState());
    expect(screen.queryByRole("button", { name: /Start smelting/ })).toBeNull();
  });

  it("start button shows and enables once a loadable pile sits in the furnace with fuel held", () => {
    renderWorkbench(workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "3" }) } }));
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeEnabled();
  });

  it("start button shows disabled when the fuel is short", () => {
    const state = workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "3" }) } });
    renderWorkbench({ ...state, inventory: { ...state.inventory, charcoal: d(0) } });
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeDisabled();
  });

  it("copy keeps the load stem to the two allowed headings and drops the empty-state line", () => {
    const { container } = renderWorkbench(workbenchState());
    const text = container.textContent ?? "";
    expect(loadStemCount(container)).toBe(2);
    expect(text).toContain("Loaded ore");
    expect(text).toContain("Load from inventory");
    expect(text).toContain("Smelt ore to see the result.");
    expect(text).not.toContain("No ore loaded.");
  });
});

describe("FurnaceWorkbench — firing items share the unified smelt row", () => {
  it("firing rows render the same row shape as ore rows", () => {
    renderWorkbench(firingState());
    expect(screen.getByText("Unfired clay bucket")).toBeInTheDocument();
    expect(screen.getByText("1 in inventory · makes clay bucket")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity of Unfired clay bucket to load")).toHaveValue("1");
    expect(screen.getByRole("button", { name: "Smelt Unfired clay bucket" })).toBeEnabled();
    expect(screen.getByText("Clay")).toBeInTheDocument();
    expect(screen.getByText("2 in inventory · makes brick")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity of Clay to load")).toHaveValue("1");
    expect(screen.getByRole("button", { name: "Smelt Clay" })).toBeEnabled();
  });

  it("firing rows are absent when neither input is held", () => {
    const { container } = renderWorkbench(workbenchState());
    expect(screen.queryByText("Unfired clay bucket")).toBeNull();
    expect(screen.queryByText("Clay")).toBeNull();
    expect(loadStemCount(container)).toBeLessThanOrEqual(2);
  });

  it("never offers an alloy row while bronze ingots are held", () => {
    renderWorkbench(firingState({ "clay-bucket-unfired": d(0), clay: d(0), copperIngot: d(3), tinIngot: d(1) }));
    expect(screen.queryByText("Alloy bronze")).toBeNull();
  });

  it("one click loads a firing item into the furnace and lights it", () => {
    const { dispatched, getState } = renderWorkbench(firingState());
    fireEvent.click(screen.getByRole("button", { name: "Smelt Unfired clay bucket" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre", "startFurnace"]);
    expect(getState().furnaceWork[0].ores["clay-bucket-unfired"].toString()).toBe("1");
    expect(getState().inventory["clay-bucket-unfired"].toString()).toBe("0");
    expect(getState().inventory.charcoal.toString()).toBe("1");
  });

  it("a legacy firing batch still shows as Working while rows stay loadable", () => {
    const state = firingState();
    state.furnaces[0] = { recipeId: "fire-brick", ticksRemaining: 3 };
    renderWorkbench(state);
    expect(screen.getByText("Working · Fire bricks · 3 s")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smelt Clay" })).toBeEnabled();
  });

  it("holding less than the old recipe amount still offers the full-quantity row", () => {
    renderWorkbench(firingState({ clay: d(1) }));
    expect(screen.getByText("1 in inventory · makes brick")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smelt Clay" })).toBeEnabled();
  });

  it("fuel gates the start, not the load", () => {
    const { dispatched, getState } = renderWorkbench(firingState({ charcoal: d(0) }));
    expect(screen.getByRole("button", { name: "Smelt Unfired clay bucket" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Smelt Unfired clay bucket" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre", "startFurnace"]);
    expect(getState().furnaceWork[0].ores["clay-bucket-unfired"].toString()).toBe("1");
    expect(getState().furnaceWork[0].fire).toBeNull();
  });
});
