import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { ADMIN_GRANT_AMOUNT, steamContent } from "../../../src/content/steam";
import { veinContent } from "../../../src/content/veins";
import { QUESTS } from "../../../src/content/quest-book";
import { createInitialSteamState, applySteamCommand } from "../../../src/engine/steam";
import type { AdminGrantScope, SteamState } from "../../../src/engine/model";
import { selectQuestBook } from "../../../src/state/steam-selectors";

const S = steamContent;

function fresh(): SteamState {
  return createInitialSteamState(0, S);
}

function grant(state: SteamState, scope: AdminGrantScope): SteamState {
  const transition = applySteamCommand(state, { kind: "adminGrant", scope, nowMs: 0 }, S);
  if (transition.blockReason !== null) throw new Error(`adminGrant blocked: ${transition.blockReason}`);
  return transition.state;
}

function stableSnapshot(state: SteamState): string {
  return JSON.stringify({
    machines: state.machines,
    furnaces: state.furnaces,
    facts: state.facts,
    counters: state.counters,
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: Object.fromEntries(
        Object.entries(state.proof.output).map(([resourceId, qty]) => [resourceId, qty.toString()]),
      ),
    },
  });
}

describe("adminGrant", () => {
  it("grant-all from fresh state fills inventory, installs stations, completes quests", () => {
    const state = grant(fresh(), "all");
    for (const resourceId of S.resources) {
      expect((state.inventory[resourceId] ?? ZERO).toString()).toBe(ADMIN_GRANT_AMOUNT.toString());
    }
    for (const material of veinContent.materials) {
      expect((state.inventory[material.id] ?? ZERO).toString()).toBe(ADMIN_GRANT_AMOUNT.toString());
    }
    for (const def of S.machines) {
      expect(state.machines[def.id]?.installed).toBe(true);
    }
    expect(state.furnaces.length).toBe(1);
    expect(state.furnaces[0]).toBeNull();
    for (const quest of QUESTS) {
      expect(state.facts[quest.id]).toBe(true);
    }
    for (const goal of S.goals) {
      goal.events.forEach((event, index) => {
        if (event.kind === "proof") return;
        expect(state.counters[`${goal.id}#${index}`] ?? 0).toBeGreaterThanOrEqual(event.target);
      });
    }
    expect(state.proof.batches).toBe(6);
    expect(state.proof.ticks).toBe(30);
    expect((state.proof.output["copperIngot"] ?? ZERO).toString()).toBe("12");
  });

  it("scoped grants touch only their scope", () => {
    const resources = grant(fresh(), "resources");
    expect((resources.inventory["wood"] ?? ZERO).toString()).toBe("100");
    expect((resources.inventory["lignite"] ?? ZERO).toString()).toBe("0");
    expect(resources.machines["workbench"]?.installed).toBe(false);
    const materials = grant(fresh(), "materials");
    const firstMaterial = veinContent.materials[0].id;
    expect((materials.inventory[firstMaterial] ?? ZERO).toString()).toBe("100");
    expect((materials.inventory["wood"] ?? ZERO).toString()).toBe("0");
    const stations = grant(fresh(), "stations");
    expect(stations.machines["workbench"]?.installed).toBe(true);
    expect((stations.inventory["wood"] ?? ZERO).toString()).toBe("0");
    expect(stations.facts["q-tut-table"]).toBe(false);
    const quests = grant(fresh(), "quests");
    expect(quests.facts["q-tut-table"]).toBe(true);
    expect(quests.machines["workbench"]?.installed).toBe(false);
    expect((quests.inventory["wood"] ?? ZERO).toString()).toBe("0");
  });

  it("is idempotent on stations and quests when run twice", () => {
    const once = grant(fresh(), "all");
    const twice = grant(once, "all");
    expect(stableSnapshot(twice)).toBe(stableSnapshot(once));
    expect((twice.inventory["wood"] ?? ZERO).toString()).toBe("200");
  });

  it("keeps quest objective state and proof counters consistent for the proof quest", () => {
    const state = grant(fresh(), "all");
    const entries = selectQuestBook(state);
    expect(entries.find((entry) => entry.id === "q-first-steam")?.status).toBe("completed");
    const proven = entries.find((entry) => entry.id === "q-steam-proven");
    expect(proven?.status).toBe("completed");
    for (const objective of proven?.objectives ?? []) {
      expect(objective.met).toBe(true);
    }
    expect(state.proof.batches).toBeGreaterThanOrEqual(6);
    expect(state.proof.ticks).toBeGreaterThanOrEqual(30);
    expect((state.proof.output["copperIngot"] ?? ZERO).gte(d(12))).toBe(true);
  });

  it("never writes legacy state, manual batches or furnace work", () => {
    const legacy = {
      enabled: true,
      generatorCount: 2,
      drillCounts: { coal: 1 },
      labCount: 1,
      science: d(5),
      labSharePercent: 50,
      tapOreId: "coal",
      researchedIds: ["better-engine"],
      rng: { seed: "legacy-test", counter: 3 },
    };
    const state: SteamState = {
      ...fresh(),
      legacy,
      manualBatch: { recipeId: "craft-flint", ticksRemaining: 2 },
      furnaceWork: {},
    };
    const next = grant(state, "all");
    expect(next.legacy).toEqual(legacy);
    expect(next.manualBatch).toEqual(state.manualBatch);
    expect(next.furnaceWork).toEqual({});
  });
});