import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { selectSteamView } from "../../../src/state/steam-selectors";
import { d, ZERO } from "../../../src/lib/decimal";
import type { SteamState } from "../../../src/engine/model";

const S = steamContent;

function stock(state: SteamState, resourceId: string): string {
  return (state.inventory[resourceId] ?? ZERO).toString();
}

function withParts(parts: Readonly<Record<string, number>>): SteamState {
  const state = createInitialSteamState(0, S);
  const transition = applySteamCommand(state, {
    kind: "adjust",
    gain: Object.fromEntries(Object.entries(parts).map(([id, amount]) => [id, d(amount)])),
    spend: {},
    nowMs: 0,
  }, S);
  if (transition.blockReason !== null) throw new Error(transition.blockReason);
  return transition.state;
}

describe("coke oven assembly", () => {
  it("consumes exactly the controller, 24 casings and hatch and installs the station", () => {
    const state = withParts({
      "coke-oven-controller": 1,
      "coke-oven-casing": 24,
      "coke-oven-hatch": 1,
      brick: 8,
      stone: 4,
    });
    const assembled = applySteamCommand(state, { kind: "startRecipe", recipeId: "build-coke-oven", nowMs: 0 }, S);
    expect(assembled.blockReason).toBeNull();
    expect(stock(assembled.state, "coke-oven-controller")).toBe("0");
    expect(stock(assembled.state, "coke-oven-casing")).toBe("0");
    expect(stock(assembled.state, "coke-oven-hatch")).toBe("0");
    expect(stock(assembled.state, "brick")).toBe("8");
    expect(stock(assembled.state, "stone")).toBe("4");
    expect(assembled.state.machines["coke-oven"]?.installed).toBe(true);

    const again = applySteamCommand(assembled.state, { kind: "startRecipe", recipeId: "build-coke-oven", nowMs: 0 }, S);
    expect(again.blockReason).toBe("already-installed");
    expect(stock(again.state, "brick")).toBe("8");
    expect(stock(again.state, "stone")).toBe("4");
  });

  it("refuses a missing hatch without consuming the other parts and names it in the row", () => {
    const state = withParts({ "coke-oven-controller": 1, "coke-oven-casing": 24 });
    const attempted = applySteamCommand(state, { kind: "startRecipe", recipeId: "build-coke-oven", nowMs: 0 }, S);
    expect(attempted.blockReason).toBe("missing-input");
    expect(stock(attempted.state, "coke-oven-controller")).toBe("1");
    expect(stock(attempted.state, "coke-oven-casing")).toBe("24");
    expect(stock(attempted.state, "coke-oven-hatch")).toBe("0");
    const row = selectSteamView(attempted.state, S, "workshop").actions.find(action => action.id === "recipe-build-coke-oven");
    expect(row?.blocker).toMatchObject({
      reason: "missing-input",
      args: { resourceId: "coke-oven-hatch", count: 1 },
    });
  });
});
