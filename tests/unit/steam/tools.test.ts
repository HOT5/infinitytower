import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import type { RecipeDef, Requirement, SteamContent } from "../../../src/content/steam";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";

const EMPTY: Requirement = { kind: "all", terms: [] };

function toolContent(recipe: RecipeDef, stationId: string): SteamContent {
  return {
    resources: ["wood", "hammer", "test-item"],
    sources: [],
    recipes: [recipe],
    machines: [
      { id: stationId, behavior: "manual", allowedRecipeIds: [recipe.id], requirement: EMPTY, maxCount: 1 },
    ],
    utilities: [],
    goals: [],
  };
}

function setup(content: SteamContent, stationId: string, inventory: Record<string, number>): SteamState {
  const state = createInitialSteamState(0, content);
  state.machines[stationId] = { ...state.machines[stationId], installed: true };
  for (const [resourceId, amount] of Object.entries(inventory)) {
    state.inventory[resourceId] = d(amount);
  }
  return state;
}

const instantRecipe: RecipeDef = {
  id: "craft-test",
  stationId: "workbench",
  inputs: { wood: d(2) },
  outputs: { "test-item": d(1) },
  durationTicks: 0,
  requirement: EMPTY,
  tools: ["hammer"],
};

const batchRecipe: RecipeDef = {
  id: "craft-press-test",
  stationId: "press",
  inputs: { wood: d(2) },
  outputs: { "test-item": d(1) },
  durationTicks: 2,
  requirement: EMPTY,
  tools: ["hammer"],
};

describe("RecipeDef.tools seam", () => {
  it("succeeds with the tool held and consumes nothing but the inputs on the instant path", () => {
    const content = toolContent(instantRecipe, "workbench");
    const state = setup(content, "workbench", { wood: 2, hammer: 1 });
    const crafted = applySteamCommand(state, { kind: "startRecipe", recipeId: "craft-test", nowMs: 0 }, content);
    expect(crafted.blockReason).toBeNull();
    expect(crafted.state.inventory["hammer"]?.toString()).toBe("1");
    expect(crafted.state.inventory["wood"]?.toString()).toBe("0");
    expect(crafted.state.inventory["test-item"]?.toString()).toBe("1");
  });

  it("keeps the tool through a batched recipe and still delivers the output", () => {
    const content = toolContent(batchRecipe, "press");
    const state = setup(content, "press", { wood: 2, hammer: 1 });
    const started = applySteamCommand(state, { kind: "startRecipe", recipeId: "craft-press-test", nowMs: 0 }, content);
    expect(started.blockReason).toBeNull();
    expect(started.state.manualBatch).toEqual({ recipeId: "craft-press-test", ticksRemaining: 2 });
    const done = advanceSteam(started.state, 2000, content);
    expect(done.state.manualBatch).toBeNull();
    expect(done.summary.completedRecipeCounts["craft-press-test"]).toBe(1);
    expect(done.state.inventory["hammer"]?.toString()).toBe("1");
    expect(done.state.inventory["test-item"]?.toString()).toBe("1");
  });

  it("refuses with missing-input and consumes nothing when the tool is not held", () => {
    const content = toolContent(instantRecipe, "workbench");
    const state = setup(content, "workbench", { wood: 2, hammer: 0 });
    const refused = applySteamCommand(state, { kind: "startRecipe", recipeId: "craft-test", nowMs: 0 }, content);
    expect(refused.blockReason).toBe("missing-input");
    expect(refused.state.inventory["wood"]?.toString()).toBe("2");
    expect(refused.state.inventory["test-item"]?.toString()).toBe("0");
  });

  it("refuses the batched path too, leaving the manual slot free", () => {
    const content = toolContent(batchRecipe, "press");
    const state = setup(content, "press", { wood: 2, hammer: 0 });
    const refused = applySteamCommand(state, { kind: "startRecipe", recipeId: "craft-press-test", nowMs: 0 }, content);
    expect(refused.blockReason).toBe("missing-input");
    expect(refused.state.manualBatch).toBeNull();
    expect(refused.state.inventory["wood"]?.toString()).toBe("2");
  });
});