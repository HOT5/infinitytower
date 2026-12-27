import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  steamContent,
  validateSteamContent,
  type Requirement,
  type SteamContent,
} from "../../../src/content/steam";
import { QUESTS, validateQuestRegistry } from "../../../src/content/quest-book";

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
      "mine-stone",
      "mine-copper",
      "mine-tin",
      "mine-iron",
      "mine-coal",
      "mine-gold",
      "spring-water",
    ]);
    expect(steamContent.recipes.map((r) => r.id)).toEqual([
      "build-workbench",
      "craft-stone-pick",
      "build-furnace",
      "make-charcoal",
      "smelt-copper",
      "smelt-tin",
      "alloy-bronze",
      "build-boiler",
      "build-processor",
      "steam-smelt-copper",
    ]);
    expect(steamContent.machines.map((m) => m.id)).toEqual([
      "workbench",
      "furnace",
      "steam-boiler",
      "steam-processor",
    ]);
    expect(steamContent.utilities).toEqual(["steam"]);
    expect(steamContent.goals.map((g) => g.id)).toEqual([
      "q-wood",
      "q-stone",
      "q-bench",
      "q-pick",
      "q-ore",
      "q-charcoal",
      "q-ingots",
      "q-bronze",
      "q-boiler",
      "q-processor",
      "q-first-steam",
      "q-steam-proven",
    ]);
  });

  it("ships the authored figures from the catalog document", () => {
    const recipe = (id: string) => steamContent.recipes.find((r) => r.id === id);
    expect(recipe("smelt-copper")?.inputs).toEqual({ copper: d(1), charcoal: d(1) });
    expect(recipe("smelt-copper")?.durationTicks).toBe(4);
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
      expect(proof.output).toEqual({ "copper-ingot": d(12) });
    }
    const water = steamContent.sources.find((s) => s.id === "spring-water");
    expect(water?.gain).toEqual({ water: d(1) });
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
      r.id === "smelt-copper" ? { ...r, inputs: { unobtainium: d(1) } } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "smelt-copper" inputs references unknown resource "unobtainium"');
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
      g.id === "q-pick" ? { ...g, prerequisite: { kind: "fact" as const, id: "q-nope" } } : g,
    );
    const problems = joined({ ...steamContent, goals });
    expect(problems).toContain('goal "q-pick" prerequisite references unknown fact "q-nope"');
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
      r.id === "smelt-copper" ? { ...r, outputs: { "copper-ingot": d(Infinity) } } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "smelt-copper" outputs amount for "copper-ingot" must be finite and > 0');
  });

  it("rejects a zero-duration timed recipe", () => {
    const recipes = steamContent.recipes.map((r) =>
      r.id === "smelt-copper" ? { ...r, durationTicks: 0 } : r,
    );
    const problems = joined({ ...steamContent, recipes });
    expect(problems).toContain('recipe "smelt-copper" durationTicks must be > 0');
  });

  it("rejects a circular gate", () => {
    const goals = steamContent.goals.map((g) =>
      g.id === "q-bench" ? { ...g, prerequisite: { kind: "fact" as const, id: "q-pick" } } : g,
    );
    const problems = joined({ ...steamContent, goals });
    expect(problems).toContain('circular gate: goal "q-bench" -> goal "q-pick" -> goal "q-bench"');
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
