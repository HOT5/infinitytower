import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  steamContent,
  type Requirement,
  type SteamContent,
} from "../../../src/content/steam";
import { validateSteamContent } from "../../../src/content/validate";
import { QUESTS, validateQuestRegistry } from "../../../src/content/quest-book";
import { applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";

function joined(content: SteamContent): string {
  return validateSteamContent(content).join(" | ");
}

function reachableFromEmpty(content: SteamContent) {
  const stations = new Set<string>(["hand"]);
  const goals = new Set<string>();
  const runnable = new Set<string>();
  const provable = (req: Requirement): boolean => {
    switch (req.kind) {
      case "fact":
        return goals.has(req.id);
      case "installed":
        return stations.has(req.stationId);
      case "legacy-access":
        return false;
      case "pickaxe-tier":
        return true;
      case "all":
        return req.terms.every(provable);
      case "any":
        return req.terms.some(provable);
    }
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const recipe of content.recipes) {
      if (
        !runnable.has(recipe.id) &&
        provable(recipe.requirement) &&
        (recipe.stationId === "hand" || stations.has(recipe.stationId))
      ) {
        runnable.add(recipe.id);
        changed = true;
      }
    }
    for (const machine of content.machines) {
      if (
        !stations.has(machine.id) &&
        content.recipes.some((r) => r.installsStationId === machine.id && runnable.has(r.id))
      ) {
        stations.add(machine.id);
        changed = true;
      }
    }
    for (const goal of content.goals) {
      if (goals.has(goal.id) || !provable(goal.prerequisite)) continue;
      const achieved = goal.events.every((event) => {
        switch (event.kind) {
          case "gather": {
            const source = content.sources.find((s) => s.id === event.sourceId);
            return source !== undefined && provable(source.requirement);
          }
          case "install":
            return stations.has(event.stationId);
          case "recipe":
          case "proof":
            return runnable.has(event.recipeId);
          case "pickaxe":
            return true;
          case "smelt":
            return stations.has("furnace");
        }
      });
      if (achieved) {
        goals.add(goal.id);
        changed = true;
      }
    }
  }
  return { stations, goals, runnable };
}

function legacyOreIds(content: SteamContent): string[] {
  const out: string[] = [];
  const walk = (req: Requirement): void => {
    switch (req.kind) {
      case "legacy-access":
        out.push(req.oreId);
        break;
      case "all":
      case "any":
        for (const term of req.terms) walk(term);
        break;
      default:
        break;
    }
  };
  for (const source of content.sources) walk(source.requirement);
  for (const recipe of content.recipes) walk(recipe.requirement);
  for (const machine of content.machines) walk(machine.requirement);
  for (const goal of content.goals) walk(goal.prerequisite);
  return out;
}

function stripLegacy(req: Requirement): Requirement {
  switch (req.kind) {
    case "all":
      return { kind: "all", terms: req.terms.map(stripLegacy) };
    case "any": {
      const terms = req.terms.filter((t) => t.kind !== "legacy-access").map(stripLegacy);
      return terms.length === 1 ? terms[0] : { kind: "any", terms };
    }
    default:
      return req;
  }
}

describe("steamContent", () => {
  it("ships the catalog tables exactly", () => {
    expect(steamContent.sources.map((s) => s.id)).toEqual([
      "forest-wood",
      "forest-clay",
      "forest-gravel",
      "forest-dirt",
      "forest-sand",
      "field-scavenge",
      "mine-stone",
      "mine-copper",
      "mine-tin",
      "mine-iron",
      "mine-coal",
      "mine-gold",
      "mine-redstone",
      "mine-cinnabar",
      "mine-ruby",
      "spring-water",
      "hand-cow",
      "hand-pig",
      "hand-sheep",
      "hand-chicken",
      "hand-slime",
      "hand-bat",
    ]);
    expect(steamContent.recipes.map((r) => r.id)).toEqual([
      "build-workbench",
      "build-furnace",
      "make-charcoal",
      "smelt-batch",
      "alloy-bronze",
      "build-boiler",
      "build-processor",
      "steam-smelt-copper",
      "build-coke-oven",
      "craft-coke-oven-brick",
      "coke-oven-coke",
      "crush-coal",
      "craft-flint",
      "craft-mortar",
      "craft-clay-bucket",
      "fire-clay-bucket",
      "smelt-cobblestone",
      "build-lathe",
      "lathe-pulp",
      "craft-paper",
      "craft-oven-gloves",
      "fire-brick",
      "build-primitive-blast-furnace",
      "pbf-smelt-iron",
      "craft-hammer",
      "craft-wrench",
      "craft-file",
      "craft-screwdriver",
      "craft-saw",
      "craft-crowbar",
      "grind-redstone",
    ]);
    expect(steamContent.machines.map((m) => m.id)).toEqual([
      "workbench",
      "furnace",
      "steam-boiler",
      "steam-processor",
      "coke-oven",
      "mortar",
      "lathe",
      "primitive-blast-furnace",
    ]);
    expect(steamContent.utilities).toEqual(["steam"]);
    expect(steamContent.goals.map((g) => g.id)).toEqual(QUESTS.map((q) => q.id));
    expect(steamContent.goals).toHaveLength(35);
  });

  it("ships the authored figures from the catalog document", () => {
    const recipe = (id: string) => steamContent.recipes.find((r) => r.id === id);
    expect(recipe("smelt-batch")?.inputs).toEqual({});
    expect(recipe("smelt-batch")?.durationTicks).toBe(8);
    expect(recipe("alloy-bronze")?.durationTicks).toBe(5);
    expect(recipe("steam-smelt-copper")?.durationTicks).toBe(5);
    const boiler = steamContent.machines.find((m) => m.id === "steam-boiler");
    expect(boiler?.utilityOutput).toEqual({ steam: d(6) });
    expect(boiler?.fuelAlternatives).toEqual([
      { resourceId: "charcoal", amount: d(1), paidTicks: 10 },
      { resourceId: "coal", amount: d(1), paidTicks: 10 },
    ]);
    const processor = steamContent.machines.find((m) => m.id === "steam-processor");
    expect(processor?.utilityDemand).toEqual({ steam: d(4) });
    const proof = steamContent.goals.find((g) => g.id === "q-steam-proven")?.events[0];
    expect(proof?.kind).toBe("proof");
    if (proof?.kind === "proof") {
      expect(proof.batches).toBe(6);
      expect(proof.ticks).toBe(30);
      expect(proof.output).toEqual({ copperIngot: d(12) });
    }
    const water = steamContent.sources.find((s) => s.id === "spring-water");
    expect(water?.gain).toEqual({ water: d(1) });
    const cobble = recipe("smelt-cobblestone");
    expect(cobble?.stationId).toBe("furnace");
    expect(cobble?.inputs).toEqual({ cobblestone: d(1) });
    expect(cobble?.outputs).toEqual({ stone: d(1) });
    expect(cobble?.durationTicks).toBe(1);
    expect(cobble?.requirement).toEqual({ kind: "installed", stationId: "furnace" });
    const cow = steamContent.sources.find((s) => s.id === "hand-cow");
    expect(cow?.tab).toBe("Hand");
    expect(cow?.gain).toEqual({});
    expect(cow?.toughness).toBe(10);
    expect(cow?.drops).toEqual([
      { resource: "rawBeef", min: d(0), max: d(2), chance: 0.5 },
      { resource: "leather", min: d(0), max: d(2), chance: 0.5 },
    ]);
    const bat = steamContent.sources.find((s) => s.id === "hand-bat");
    expect(bat?.gain).toEqual({});
    expect(bat?.drops).toEqual([]);
  });

  it("validates with zero problems", () => {
    expect(validateSteamContent(steamContent)).toEqual([]);
  });

  it("validates the quest registry with zero problems", () => {
    expect(validateQuestRegistry(QUESTS)).toEqual([]);
  });

  it("reaches every prerequisite and station from empty without legacy access", () => {
    const { stations, goals, runnable } = reachableFromEmpty(steamContent);
    expect([...goals].sort()).toEqual(steamContent.goals.map((g) => g.id).sort());
    expect([...stations].sort()).toEqual([...steamContent.machines.map((m) => m.id), "hand"].sort());
    expect(runnable.size).toBe(steamContent.recipes.length);
  });

  it("accepts legacy access only for the four supported ores", () => {
    expect([...new Set(legacyOreIds(steamContent))].sort()).toEqual(["coal", "copper", "gold", "iron"]);
  });

  it("keeps the catalog valid with the legacy branches removed", () => {
    const fresh: SteamContent = {
      ...steamContent,
      sources: steamContent.sources
        .filter((s) => s.id !== "mine-gold")
        .map((s) => ({ ...s, requirement: stripLegacy(s.requirement) })),
    };
    expect(validateSteamContent(fresh)).toEqual([]);
    expect(reachableFromEmpty(fresh).goals.size).toBe(steamContent.goals.length);
  });
});

describe("validateSteamContent fixtures", () => {
  it("rejects a duplicated source id", () => {
    const sources = [...steamContent.sources];
    sources[1] = { ...sources[1], id: sources[0].id };
    const problems = joined({ ...steamContent, sources });
    expect(problems).toContain('duplicate source id "forest-wood"');
  });

  it("rejects an unknown recipe ingredient", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "make-charcoal" ? { ...r, inputs: { unobtainium: d(1) } } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "make-charcoal" inputs references unknown resource "unobtainium"');
  });

  it("rejects an unknown station", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "build-workbench" ? { ...r, stationId: "rocket-shop" } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "build-workbench" stationId "rocket-shop" is not a known station');
  });

  it("rejects an unknown fact prerequisite", () => {
    const goals = steamContent.goals.map((g) =>
      g.id === "q-t0-coke-oven" ? { ...g, prerequisite: { kind: "fact" as const, id: "q-nope" } } : g,
    );
    const problems = joined({ ...steamContent, goals });
    expect(problems).toContain('goal "q-t0-coke-oven" prerequisite references unknown fact "q-nope"');
  });

  it("rejects a negative source amount", () => {
    const sources = steamContent.sources.map((s) =>
      s.id === "forest-wood" ? { ...s, gain: { wood: d(-1) } } : s,
    );
    const problems = joined({ ...steamContent, sources });
    expect(problems).toContain('source "forest-wood" gain amount for "wood" must be finite and > 0');
  });

  it("rejects a nonfinite recipe output amount", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "steam-smelt-copper" ? { ...r, outputs: { copperIngot: d(Infinity) } } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "steam-smelt-copper" outputs amount for "copperIngot" must be finite and > 0');
  });

  it("rejects a zero-duration timed recipe", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "alloy-bronze" ? { ...r, durationTicks: 0 } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "alloy-bronze" durationTicks must be > 0');
  });

  it("rejects a timed workbench recipe", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "craft-flint" ? { ...r, durationTicks: 1 } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "craft-flint" workbench recipes must have durationTicks 0');
  });

  it("rejects a circular gate", () => {
    const goals = steamContent.goals.map((g) =>
      g.id === "q-t0-coke-oven" ? { ...g, prerequisite: { kind: "fact" as const, id: "q-t0-coke-fuel" } } : g,
    );
    const problems = joined({ ...steamContent, goals });
    expect(problems).toContain(
      'circular gate: goal "q-t0-coke-oven" -> goal "q-t0-coke-fuel" -> goal "q-t0-coke-oven"',
    );
  });

  it("rejects a circular utility conversion", () => {
    const bad: SteamContent = {
      ...steamContent,
      utilities: [...steamContent.utilities, "lv"],
      machines: [
        ...steamContent.machines,
        {
          id: "lv-converter",
          behavior: "convert",
          allowedRecipeIds: [],
          requirement: { kind: "all", terms: [] },
          maxCount: 1,
          conversion: { from: "steam", to: "lv", fromRate: d(4), toRate: d(2) },
        },
        {
          id: "steam-back-converter",
          behavior: "convert",
          allowedRecipeIds: [],
          requirement: { kind: "all", terms: [] },
          maxCount: 1,
          conversion: { from: "lv", to: "steam", fromRate: d(2), toRate: d(1) },
        },
      ],
    };
    const problems = joined(bad);
    expect(problems).toContain('circular utility conversion: "steam" -> "lv" -> "steam"');
  });
});

function withFact(state: SteamState, factId: string): SteamState {
  return { ...state, facts: { ...state.facts, [factId]: true } };
}

describe("milestone and derivation rules", () => {
  it("auto-completes the zero-objective milestones when their prerequisite settles", () => {
    let state = createInitialSteamState(0, steamContent);
    state = withFact(state, "q-t0-upgrade");
    state = withFact(state, "q-t0-tools");
    const gathered = applySteamCommand(state, { kind: "gather", sourceId: "forest-wood", nowMs: 0 }, steamContent);
    expect(gathered.blockReason).toBeNull();
    expect(gathered.state.facts["q-t0-zinc"]).toBe(true);
    expect(gathered.state.facts["q-t0-hammer"]).toBe(true);
    expect(gathered.state.facts["q-t0-coins"]).toBe(true);
  });

  it("derives every batch target from the half-scale unit counts", () => {
    const derivations: readonly (readonly [string, string, number, number, number])[] = [
      ["q-t0-coke-oven", "craft-coke-oven-brick", 9, 6, 54],
      ["q-t0-coke-fuel", "make-charcoal", 1, 3, 3],
      ["q-t0-paper", "lathe-pulp", 16, 2, 32],
      ["q-t0-bronze", "alloy-bronze", 4, 4, 16],
      ["q-t0-redstone-grind", "grind-redstone", 16, 2, 32],
    ];
    for (const [goalId, recipeId, batchTarget, unitPerBatch, specUnits] of derivations) {
      const goal = steamContent.goals.find((g) => g.id === goalId);
      const event = goal?.events.find((e) => e.kind === "recipe" && e.recipeId === recipeId);
      expect(event, `no recipe event for ${goalId}/${recipeId}`).toBeDefined();
      if (event?.kind !== "recipe") continue;
      expect(event.target).toBe(batchTarget);
      const recipe = steamContent.recipes.find((r) => r.id === recipeId);
      const unitTotal = Object.values(recipe?.outputs ?? {}).reduce((sum, qty) => sum + qty.toNumber(), 0);
      expect(unitTotal).toBe(unitPerBatch);
      expect(batchTarget * unitPerBatch).toBe(specUnits);
    }
    const smeltTargets: readonly (readonly [string, string, number])[] = [
      ["q-t0-iron", "ironIngot", 36],
      ["q-t0-copper", "copperIngot", 24],
      ["q-t0-tin", "tinIngot", 8],
    ];
    for (const [goalId, ingotId, target] of smeltTargets) {
      const goal = steamContent.goals.find((g) => g.id === goalId);
      const event = goal?.events.find((e) => e.kind === "smelt");
      expect(event, `no smelt event for ${goalId}`).toBeDefined();
      if (event?.kind !== "smelt") continue;
      expect(event.ingotId).toBe(ingotId);
      expect(event.target).toBe(target);
    }
  });
});

describe("gate map", () => {
  function blockedOnFresh(command: Parameters<typeof applySteamCommand>[1]): string | null {
    const fresh = createInitialSteamState(0, steamContent);
    return applySteamCommand(fresh, command, steamContent).blockReason;
  }

  it("locks the gated gather sources until their quest facts settle", () => {
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-copper", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-tin", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-coal", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-iron", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-redstone", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-cinnabar", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "mine-ruby", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "gather", sourceId: "spring-water", nowMs: 0 })).toBe("locked");
  });

  it("opens each gated source once its fact settles", () => {
    const cases: readonly (readonly [string, string])[] = [
      ["q-t0-copper-sky", "mine-copper"],
      ["q-t0-copper-sky", "mine-tin"],
      ["q-t0-copper-sky", "mine-coal"],
      ["q-t0-copper", "mine-iron"],
      ["q-t0-upgrade", "mine-redstone"],
      ["q-t0-upgrade", "mine-cinnabar"],
      ["q-t0-upgrade", "mine-ruby"],
      ["q-t0-bronze", "spring-water"],
    ];
    for (const [factId, sourceId] of cases) {
      const state = withFact(createInitialSteamState(0, steamContent), factId);
      const gathered = applySteamCommand(state, { kind: "gather", sourceId, nowMs: 0 }, steamContent);
      expect(gathered.blockReason, `${sourceId} behind ${factId}`).toBeNull();
    }
  });

  it("locks the gated recipes until their quest facts settle", () => {
    expect(blockedOnFresh({ kind: "startRecipe", recipeId: "build-furnace", nowMs: 0 })).not.toBe("locked");
    expect(blockedOnFresh({ kind: "startRecipe", recipeId: "build-lathe", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "startRecipe", recipeId: "build-boiler", nowMs: 0 })).toBe("locked");
    expect(blockedOnFresh({ kind: "startRecipe", recipeId: "build-processor", nowMs: 0 })).toBe("locked");

    let benchState = createInitialSteamState(0, steamContent);
    for (let i = 0; i < 2; i++) {
      benchState = applySteamCommand(benchState, { kind: "gather", sourceId: "forest-wood", nowMs: 0 }, steamContent).state;
    }
    benchState = applySteamCommand(benchState, { kind: "startRecipe", recipeId: "build-workbench", nowMs: 0 }, steamContent).state;
    const grindLocked = applySteamCommand(benchState, { kind: "startRecipe", recipeId: "grind-redstone", nowMs: 0 }, steamContent);
    expect(grindLocked.blockReason).toBe("locked");

    for (const [factId, recipeId] of [
      ["q-t0-barrel", "build-lathe"],
      ["q-t0-bronze", "build-boiler"],
      ["q-t0-bronze", "build-processor"],
      ["q-t0-tools", "grind-redstone"],
    ] as const) {
      const opened = withFact(benchState, factId);
      if (recipeId === "grind-redstone") opened.machines.mortar = { ...opened.machines.mortar, installed: true };
      const attempt = applySteamCommand(opened, { kind: "startRecipe", recipeId, nowMs: 0 }, steamContent);
      expect(attempt.blockReason, `${recipeId} behind ${factId}`).not.toBe("locked");
    }
  });

  it("keeps legacy ore terms as provable any-siblings on the gated mines", () => {
    const copper = steamContent.sources.find((s) => s.id === "mine-copper");
    expect(copper?.requirement).toEqual({
      kind: "any",
      terms: [{ kind: "fact", id: "q-t0-copper-sky" }, { kind: "legacy-access", oreId: "copper" }],
    });
    const iron = steamContent.sources.find((s) => s.id === "mine-iron");
    expect(iron?.requirement).toEqual({
      kind: "any",
      terms: [{ kind: "fact", id: "q-t0-copper" }, { kind: "legacy-access", oreId: "iron" }],
    });
  });

  it("settles the copper-sky gate once the fuel prerequisite holds and three gravel are gathered", () => {
    let gravelState = createInitialSteamState(0, steamContent);
    gravelState = withFact(gravelState, "q-t0-coke-fuel");
    for (let i = 0; i < 3; i++) {
      gravelState = applySteamCommand(gravelState, { kind: "gather", sourceId: "forest-gravel", nowMs: 0 }, steamContent).state;
    }
    expect(gravelState.facts["q-t0-copper-sky"]).toBe(true);

    let pendingState = createInitialSteamState(0, steamContent);
    for (let i = 0; i < 2; i++) {
      pendingState = applySteamCommand(pendingState, { kind: "gather", sourceId: "forest-gravel", nowMs: 0 }, steamContent).state;
    }
    expect(pendingState.facts["q-t0-copper-sky"]).toBe(false);
  });
});
