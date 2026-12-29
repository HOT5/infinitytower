import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { FurnaceWorkbench } from "../../../src/ui/components/FurnaceWorkbench";
import { applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { steamContent } from "../../../src/content/steam";
import { d, ONE } from "../../../src/lib/decimal";
import type { FurnaceCommand, FurnaceLoad, SteamState } from "../../../src/engine/model";

function loadedLoad(ores: Record<string, string>): FurnaceLoad {
  return {
    ores: Object.fromEntries(Object.entries(ores).map(([id, amount]) => [id, d(amount)])),
    fuel: null,
    limit: ONE,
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
  const dispatched: FurnaceCommand[] = [];
  let state = initial;
  function Harness() {
    const [, bump] = useReducer((count: number) => count + 1, 0);
    return <FurnaceWorkbench state={state} dispatch={(command: FurnaceCommand) => {
      dispatched.push(command);
      state = applySteamCommand(state, command, steamContent).state;
      bump();
    }} build={() => {}} />;
  }
  render(<Harness />);
  return { dispatched, getState: () => state };
}

describe("FurnaceWorkbench — one-click smelt + quantity presets (206)", () => {
  it("idle and empty: every ore row reads Smelt and one click loads the ore and lights the furnace", () => {
    const { dispatched } = renderWorkbench(workbenchState());
    expect(screen.getByRole("button", { name: "Smelt Copper ore" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smelt Tin ore" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Smelt Copper ore" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre", "startFurnace"]);
    expect(screen.getByText("1 loaded")).toBeInTheDocument();
    expect(screen.getByText("Smelting one item per second")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load Copper ore" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeDisabled();
  });

  it("ore already loaded: rows read Load and one click only batches more ore in", () => {
    const { dispatched, getState } = renderWorkbench(workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "2" }) } }));
    expect(screen.getByRole("button", { name: "Load Copper ore" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Smelt/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Load Tin ore" }));
    expect(dispatched.map((command) => command.kind)).toEqual(["loadFurnaceOre"]);
    expect(getState().furnaceWork[0].ores.copper.toString()).toBe("2");
    expect(getState().furnaceWork[0].ores.tin.toString()).toBe("1");
    expect(getState().furnaceWork[0].fire).toBeNull();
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

  it("start button stays disabled while nothing is loaded", () => {
    renderWorkbench(workbenchState());
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeDisabled();
  });

  it("start button enables once a loadable pile sits in the furnace with fuel held", () => {
    renderWorkbench(workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "3" }) } }));
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeEnabled();
  });

  it("start button stays disabled when the fuel is short", () => {
    const state = workbenchState({ furnaceWork: { 0: loadedLoad({ copper: "3" }) } });
    renderWorkbench({ ...state, inventory: { ...state.inventory, charcoal: d(0) } });
    expect(screen.getByRole("button", { name: /Start smelting in #1/ })).toBeDisabled();
  });
});