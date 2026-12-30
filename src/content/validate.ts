import type { Decimal } from "../lib/decimal";
import { HAND_STATION_ID, type DropEntry, type SteamContent, type UtilityRateMap } from "./steam";
import type { AmountMap, GoalEvent, GoalId, RecipeId, Requirement } from "./types";

const LEGACY_ACCESS_ORE_IDS: readonly string[] = ["coal", "iron", "copper", "gold"];

function isPositiveAmount(qty: Decimal): boolean {
  return Number.isFinite(qty.toNumber()) && qty.gt(0);
}

function checkAmountMap(
  map: AmountMap,
  where: string,
  resourceIds: ReadonlySet<string>,
  problems: string[],
): void {
  for (const [resourceId, qty] of Object.entries(map)) {
    if (!resourceIds.has(resourceId)) {
      problems.push(`${where} references unknown resource "${resourceId}"`);
      continue;
    }
    if (!isPositiveAmount(qty)) {
      problems.push(`${where} amount for "${resourceId}" must be finite and > 0`);
    }
  }
}

function checkDrop(drop: DropEntry, where: string, resourceIds: ReadonlySet<string>, problems: string[]): void {
  const entry = `${where} drop "${drop.resource}"`;
  if (!resourceIds.has(drop.resource)) {
    problems.push(`${entry} references unknown resource`);
  }
  const min = drop.min.toNumber();
  const max = drop.max.toNumber();
  if (!Number.isFinite(min) || min < 0) {
    problems.push(`${entry} min must be finite and >= 0`);
  }
  if (!Number.isFinite(max) || max < 0) {
    problems.push(`${entry} max must be finite and >= 0`);
  }
  if (drop.min.gt(drop.max)) {
    problems.push(`${entry} min must be <= max`);
  }
  if (!Number.isFinite(drop.chance) || drop.chance <= 0 || drop.chance > 1) {
    problems.push(`${entry} chance must be a finite number in (0, 1]`);
  }
}

function checkUtilityRateMap(
  map: UtilityRateMap,
  where: string,
  field: string,
  utilityIds: ReadonlySet<string>,
  problems: string[],
): void {
  for (const [utilityId, rate] of Object.entries(map)) {
    if (!utilityIds.has(utilityId)) {
      problems.push(`${where} ${field} references unknown utility "${utilityId}"`);
      continue;
    }
    if (!isPositiveAmount(rate)) {
      problems.push(`${where} ${field} rate for "${utilityId}" must be finite and > 0`);
    }
  }
}

function checkRequirement(
  req: Requirement,
  where: string,
  goalIds: ReadonlySet<string>,
  machineIds: ReadonlySet<string>,
  problems: string[],
): void {
  switch (req.kind) {
    case "fact":
      if (!goalIds.has(req.id)) problems.push(`${where} references unknown fact "${req.id}"`);
      break;
    case "installed":
      if (req.stationId === HAND_STATION_ID) {
        problems.push(`${where} cannot require the "${HAND_STATION_ID}" station`);
      } else if (!machineIds.has(req.stationId)) {
        problems.push(`${where} references unknown station "${req.stationId}"`);
      }
      break;
    case "legacy-access":
      if (!LEGACY_ACCESS_ORE_IDS.includes(req.oreId)) {
        problems.push(`${where} legacy-access oreId "${req.oreId}" is not a supported legacy alias`);
      }
      break;
    case "pickaxe-tier":
      if (!Number.isInteger(req.minTier) || req.minTier < 1) {
        problems.push(`${where} pickaxe-tier minTier must be an integer >= 1`);
      }
      break;
    case "all":
      for (const term of req.terms) checkRequirement(term, where, goalIds, machineIds, problems);
      break;
    case "any":
      if (req.terms.length === 0) problems.push(`${where} empty "any" requirement is invalid`);
      for (const term of req.terms) checkRequirement(term, where, goalIds, machineIds, problems);
      break;
  }
}

function checkDuplicates(ids: readonly string[], kind: string, problems: string[]): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) problems.push(`duplicate ${kind} id "${id}"`);
    seen.add(id);
  }
}

function requirementFactIds(req: Requirement, out: GoalId[]): void {
  switch (req.kind) {
    case "fact":
      out.push(req.id);
      break;
    case "all":
    case "any":
      for (const term of req.terms) requirementFactIds(term, out);
      break;
    default:
      break;
  }
}

function displayNode(key: string): string {
  const sep = key.indexOf(":");
  const kind = key.slice(0, sep);
  const id = key.slice(sep + 1);
  return `${kind} "${id}"`;
}

function findCycle(graph: ReadonlyMap<string, readonly string[]>, startKeys: readonly string[]): readonly string[] | null {
  const state = new Map<string, number>();
  const stack: string[] = [];
  const visit = (key: string): readonly string[] | null => {
    const mark = state.get(key) ?? 0;
    if (mark === 1) {
      const from = stack.indexOf(key);
      return [...stack.slice(from), key];
    }
    if (mark === 2) return null;
    state.set(key, 1);
    stack.push(key);
    for (const next of graph.get(key) ?? []) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(key, 2);
    return null;
  };
  for (const key of startKeys) {
    const cycle = visit(key);
    if (cycle) return cycle;
  }
  return null;
}

export function validateSteamContent(content: SteamContent): readonly string[] {
  const problems: string[] = [];
  const resourceIds = new Set(content.resources);
  const sourceIds = new Set(content.sources.map((s) => s.id));
  const recipeIds = new Set(content.recipes.map((r) => r.id));
  const machineIds = new Set(content.machines.map((m) => m.id));
  const utilityIds = new Set(content.utilities);
  const goalIds = new Set(content.goals.map((g) => g.id));

  checkDuplicates(content.resources, "resource", problems);
  checkDuplicates(content.sources.map((s) => s.id), "source", problems);
  checkDuplicates(content.recipes.map((r) => r.id), "recipe", problems);
  checkDuplicates(content.machines.map((m) => m.id), "machine", problems);
  checkDuplicates(content.utilities, "utility", problems);
  checkDuplicates(content.goals.map((g) => g.id), "goal", problems);
  for (const oreId of LEGACY_ACCESS_ORE_IDS) {
    if (!resourceIds.has(oreId)) {
      problems.push(`legacy-access ore "${oreId}" is not in resources`);
    }
  }

  for (const source of content.sources) {
    checkAmountMap(source.gain, `source "${source.id}" gain`, resourceIds, problems);
    checkRequirement(source.requirement, `source "${source.id}"`, goalIds, machineIds, problems);
    if (source.drops !== undefined) {
      if (Object.keys(source.gain).length > 0) {
        problems.push(`source "${source.id}" cannot have both gain and drops`);
      }
      for (const drop of source.drops) checkDrop(drop, `source "${source.id}"`, resourceIds, problems);
    }
    if (source.toughness !== undefined && (!Number.isInteger(source.toughness) || source.toughness < 1)) {
      problems.push(`source "${source.id}" toughness must be an integer >= 1`);
    }
  }

  for (const recipe of content.recipes) {
    const where = `recipe "${recipe.id}"`;
    if (recipe.stationId !== HAND_STATION_ID && !machineIds.has(recipe.stationId)) {
      problems.push(`${where} stationId "${recipe.stationId}" is not a known station`);
    }
    checkAmountMap(recipe.inputs, `${where} inputs`, resourceIds, problems);
    checkAmountMap(recipe.outputs, `${where} outputs`, resourceIds, problems);
    if (!Number.isInteger(recipe.durationTicks) || recipe.durationTicks < 0) {
      problems.push(`${where} durationTicks must be an integer >= 0`);
    } else if (recipe.stationId === HAND_STATION_ID && recipe.durationTicks !== 0) {
      problems.push(`${where} ${HAND_STATION_ID} recipes must have durationTicks 0`);
    } else if (recipe.stationId === "workbench") {
      if (recipe.durationTicks !== 0) {
        problems.push(`${where} workbench recipes must have durationTicks 0`);
      }
    } else if (recipe.installsStationId === undefined && recipe.emitsFactIds === undefined && recipe.durationTicks < 1) {
      problems.push(`${where} durationTicks must be > 0`);
    }
    for (const toolId of recipe.tools ?? []) {
      if (!resourceIds.has(toolId)) problems.push(`${where} tools references unknown resource "${toolId}"`);
      else if (Object.prototype.hasOwnProperty.call(recipe.inputs, toolId)) {
        problems.push(`${where} tool "${toolId}" cannot also be an input`);
      }
    }
    checkRequirement(recipe.requirement, where, goalIds, machineIds, problems);
    if (recipe.installsStationId !== undefined) {
      if (recipe.installsStationId === HAND_STATION_ID) {
        problems.push(`${where} cannot install the "${HAND_STATION_ID}" station`);
      } else if (!machineIds.has(recipe.installsStationId)) {
        problems.push(`${where} installsStationId "${recipe.installsStationId}" is not a known machine`);
      }
    }
    for (const factId of recipe.emitsFactIds ?? []) {
      if (!goalIds.has(factId)) problems.push(`${where} emitsFactIds references unknown fact "${factId}"`);
    }
  }

  for (const machine of content.machines) {
    const where = `machine "${machine.id}"`;
    if (!Number.isInteger(machine.maxCount) || machine.maxCount < 1) {
      problems.push(`${where} maxCount must be an integer >= 1`);
    }
    checkRequirement(machine.requirement, where, goalIds, machineIds, problems);
    for (const recipeId of machine.allowedRecipeIds) {
      const recipe = content.recipes.find((r) => r.id === recipeId);
      if (!recipe) {
        problems.push(`${where} allowedRecipeIds references unknown recipe "${recipeId}"`);
      } else if (recipe.stationId !== machine.id) {
        problems.push(`${where} allowedRecipeIds "${recipeId}" does not run on this station`);
      }
    }
    for (const recipe of content.recipes) {
      if (recipe.stationId === machine.id && !machine.allowedRecipeIds.includes(recipe.id)) {
        problems.push(`${where} is missing allowed recipe "${recipe.id}"`);
      }
    }
    if (machine.utilityOutput) checkUtilityRateMap(machine.utilityOutput, where, "utilityOutput", utilityIds, problems);
    if (machine.utilityDemand) checkUtilityRateMap(machine.utilityDemand, where, "utilityDemand", utilityIds, problems);
    if (machine.perTickInputs) checkAmountMap(machine.perTickInputs, `${where} perTickInputs`, resourceIds, problems);
    for (const fuel of machine.fuelAlternatives ?? []) {
      if (!resourceIds.has(fuel.resourceId)) {
        problems.push(`${where} fuel alternative references unknown resource "${fuel.resourceId}"`);
      }
      if (!isPositiveAmount(fuel.amount)) {
        problems.push(`${where} fuel amount for "${fuel.resourceId}" must be finite and > 0`);
      }
      if (!Number.isInteger(fuel.paidTicks) || fuel.paidTicks < 1) {
        problems.push(`${where} fuel paidTicks for "${fuel.resourceId}" must be an integer >= 1`);
      }
    }
    if (machine.behavior === "convert" && machine.conversion === undefined) {
      problems.push(`${where} behavior "convert" requires a conversion`);
    }
    if (machine.conversion) {
      const { from, to, fromRate, toRate } = machine.conversion;
      if (!utilityIds.has(from)) problems.push(`${where} conversion references unknown utility "${from}"`);
      if (!utilityIds.has(to)) problems.push(`${where} conversion references unknown utility "${to}"`);
      if (from === to) problems.push(`${where} conversion from and to must differ`);
      if (!isPositiveAmount(fromRate)) problems.push(`${where} conversion fromRate must be finite and > 0`);
      if (!isPositiveAmount(toRate)) problems.push(`${where} conversion toRate must be finite and > 0`);
    }
  }

  for (const goal of content.goals) {
    const where = `goal "${goal.id}"`;
    checkRequirement(goal.prerequisite, `${where} prerequisite`, goalIds, machineIds, problems);
    for (const event of goal.events) {
      switch (event.kind) {
        case "gather":
          if (!sourceIds.has(event.sourceId)) {
            problems.push(`${where} gather event references unknown source "${event.sourceId}"`);
          }
          if (!Number.isInteger(event.target) || event.target < 1) {
            problems.push(`${where} gather event target must be an integer >= 1`);
          }
          break;
        case "install":
          if (event.stationId === HAND_STATION_ID) {
            problems.push(`${where} install event cannot target the "${HAND_STATION_ID}" station`);
          } else if (!machineIds.has(event.stationId)) {
            problems.push(`${where} install event references unknown station "${event.stationId}"`);
          }
          if (!Number.isInteger(event.target) || event.target < 1) {
            problems.push(`${where} install event target must be an integer >= 1`);
          }
          break;
        case "recipe":
          if (!recipeIds.has(event.recipeId)) {
            problems.push(`${where} recipe event references unknown recipe "${event.recipeId}"`);
          }
          if (!Number.isInteger(event.target) || event.target < 1) {
            problems.push(`${where} recipe event target must be an integer >= 1`);
          }
          break;
        case "smelt":
          if (!resourceIds.has(event.ingotId)) {
            problems.push(`${where} smelt event references unknown ingot "${event.ingotId}"`);
          }
          if (!Number.isInteger(event.target) || event.target < 1) {
            problems.push(`${where} smelt event target must be an integer >= 1`);
          }
          break;
        case "proof":
          if (!recipeIds.has(event.recipeId)) {
            problems.push(`${where} proof event references unknown recipe "${event.recipeId}"`);
          }
          if (!Number.isInteger(event.batches) || event.batches < 1) {
            problems.push(`${where} proof batches must be an integer >= 1`);
          }
          if (!Number.isInteger(event.ticks) || event.ticks < 1) {
            problems.push(`${where} proof ticks must be an integer >= 1`);
          }
          checkAmountMap(event.output, `${where} proof output`, resourceIds, problems);
          break;
        case "pickaxe":
          if (!Number.isInteger(event.tier) || event.tier < 1) {
            problems.push(`${where} pickaxe tier must be an integer >= 1`);
          }
          if (!Number.isInteger(event.target) || event.target < 1) {
            problems.push(`${where} pickaxe target must be an integer >= 1`);
          }
          break;
      }
    }
  }

  const graph = new Map<string, string[]>();
  const addEdge = (from: string, to: string): void => {
    const edges = graph.get(from);
    if (edges) edges.push(to);
    else graph.set(from, [to]);
  };
  const requirementEdges = (owner: string, req: Requirement): void => {
    const factIds: GoalId[] = [];
    requirementFactIds(req, factIds);
    for (const factId of factIds) addEdge(owner, `goal:${factId}`);
  };
  for (const goal of content.goals) {
    requirementEdges(`goal:${goal.id}`, goal.prerequisite);
    for (const event of goal.events) {
      if (event.kind === "gather") addEdge(`goal:${goal.id}`, `source:${event.sourceId}`);
      else if (event.kind === "install") addEdge(`goal:${goal.id}`, `station:${event.stationId}`);
      else if (event.kind !== "pickaxe" && event.kind !== "smelt") addEdge(`goal:${goal.id}`, `recipe:${event.recipeId}`);
    }
  }
  for (const source of content.sources) {
    requirementEdges(`source:${source.id}`, source.requirement);
  }
  for (const recipe of content.recipes) {
    requirementEdges(`recipe:${recipe.id}`, recipe.requirement);
    if (recipe.stationId !== HAND_STATION_ID) addEdge(`recipe:${recipe.id}`, `station:${recipe.stationId}`);
  }
  for (const machine of content.machines) {
    requirementEdges(`machine:${machine.id}`, machine.requirement);
  }
  for (const recipe of content.recipes) {
    if (recipe.installsStationId !== undefined) {
      addEdge(`station:${recipe.installsStationId}`, `recipe:${recipe.id}`);
    }
  }
  const startKeys = [
    ...content.goals.map((g) => `goal:${g.id}`),
    ...content.sources.map((s) => `source:${s.id}`),
    ...content.recipes.map((r) => `recipe:${r.id}`),
    ...content.machines.map((m) => `machine:${m.id}`),
  ];
  const gateCycle = findCycle(graph, startKeys);
  if (gateCycle) {
    problems.push(`circular gate: ${gateCycle.map(displayNode).join(" -> ")}`);
  }

  const utilityGraph = new Map<string, string[]>();
  for (const machine of content.machines) {
    if (machine.conversion) {
      const edges = utilityGraph.get(machine.conversion.from);
      if (edges) edges.push(machine.conversion.to);
      else utilityGraph.set(machine.conversion.from, [machine.conversion.to]);
    }
  }
  const utilityCycle = findCycle(utilityGraph, content.utilities);
  if (utilityCycle) {
    problems.push(`circular utility conversion: ${utilityCycle.map((id) => `"${id}"`).join(" -> ")}`);
  }

  const reachableStations = new Set<string>([HAND_STATION_ID]);
  const reachableGoals = new Set<GoalId>();
  const runnableRecipes = new Set<RecipeId>();
  const requirementProvable = (req: Requirement): boolean => {
    switch (req.kind) {
      case "fact":
        return reachableGoals.has(req.id);
      case "installed":
        return reachableStations.has(req.stationId);
      case "legacy-access":
        return false;
      case "pickaxe-tier":
        return true;
      case "all":
        return req.terms.every(requirementProvable);
      case "any":
        return req.terms.some(requirementProvable);
    }
  };
  const eventAchievable = (event: GoalEvent): boolean => {
    switch (event.kind) {
      case "gather": {
        const source = content.sources.find((s) => s.id === event.sourceId);
        return source !== undefined && requirementProvable(source.requirement);
      }
      case "install":
        return reachableStations.has(event.stationId);
      case "recipe":
      case "proof":
        return runnableRecipes.has(event.recipeId);
      case "smelt":
        return reachableStations.has("furnace");
      case "pickaxe":
        return true;
    }
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const recipe of content.recipes) {
      if (
        !runnableRecipes.has(recipe.id) &&
        requirementProvable(recipe.requirement) &&
        (recipe.stationId === HAND_STATION_ID || reachableStations.has(recipe.stationId))
      ) {
        runnableRecipes.add(recipe.id);
        changed = true;
      }
    }
    for (const machine of content.machines) {
      if (
        !reachableStations.has(machine.id) &&
        content.recipes.some((r) => r.installsStationId === machine.id && runnableRecipes.has(r.id))
      ) {
        reachableStations.add(machine.id);
        changed = true;
      }
    }
    for (const goal of content.goals) {
      if (
        !reachableGoals.has(goal.id) &&
        requirementProvable(goal.prerequisite) &&
        goal.events.every((event) => eventAchievable(event))
      ) {
        reachableGoals.add(goal.id);
        changed = true;
      }
    }
  }
  for (const goal of content.goals) {
    if (!reachableGoals.has(goal.id)) problems.push(`goal "${goal.id}" is unreachable from an empty profile`);
  }
  for (const machine of content.machines) {
    if (!reachableStations.has(machine.id)) problems.push(`machine "${machine.id}" is not installable from an empty profile`);
  }
  for (const recipe of content.recipes) {
    if (!runnableRecipes.has(recipe.id)) problems.push(`recipe "${recipe.id}" is unreachable from an empty profile`);
  }

  return problems;
}
