import { d, type Decimal } from "../lib/decimal";
import { QUESTS, questEvents } from "./quest-book";

export type ResourceId = string;
export type SourceId = string;
export type StationId = string;
export type RecipeId = string;
export type MachineId = string;
export type UtilityId = string;
export type GoalId = string;

export type AmountMap = Readonly<Record<ResourceId, Decimal>>;
export type UtilityRateMap = Readonly<Record<UtilityId, Decimal>>;

export type Requirement =
  | { kind: "fact"; id: GoalId }
  | { kind: "installed"; stationId: StationId }
  | { kind: "legacy-access"; oreId: ResourceId }
  | { kind: "all"; terms: readonly Requirement[] }
  | { kind: "any"; terms: readonly Requirement[] };

export interface SourceDef {
  id: SourceId;
  tab: string;
  gain: AmountMap;
  requirement: Requirement;
}

export interface RecipeDef {
  id: RecipeId;
  stationId: StationId;
  inputs: AmountMap;
  outputs: AmountMap;
  durationTicks: number;
  requirement: Requirement;
  installsStationId?: MachineId;
  emitsFactIds?: readonly GoalId[];
  oneTime?: boolean;
}

export type MachineBehavior = "manual" | "batch" | "supply" | "convert" | "continuous";

export interface FuelAlternative {
  resourceId: ResourceId;
  amount: Decimal;
  paidTicks: number;
}

export interface UtilityConversion {
  from: UtilityId;
  to: UtilityId;
  fromRate: Decimal;
  toRate: Decimal;
}

export interface MachineDef {
  id: MachineId;
  behavior: MachineBehavior;
  allowedRecipeIds: readonly RecipeId[];
  requirement: Requirement;
  maxCount: number;
  utilityDemand?: UtilityRateMap;
  utilityOutput?: UtilityRateMap;
  perTickInputs?: AmountMap;
  fuelAlternatives?: readonly FuelAlternative[];
  conversion?: UtilityConversion;
}

export type GoalEvent =
  | { kind: "gather"; sourceId: SourceId; target: number }
  | { kind: "install"; stationId: StationId; target: number }
  | { kind: "recipe"; recipeId: RecipeId; target: number }
  | { kind: "proof"; recipeId: RecipeId; batches: number; ticks: number; output: AmountMap };

export interface GoalDef {
  id: GoalId;
  prerequisite: Requirement;
  events: readonly GoalEvent[];
}

export interface SteamContent {
  resources: readonly ResourceId[];
  sources: readonly SourceDef[];
  recipes: readonly RecipeDef[];
  machines: readonly MachineDef[];
  utilities: readonly UtilityId[];
  goals: readonly GoalDef[];
}

export const HAND_STATION_ID = "hand";

const LEGACY_ACCESS_ORE_IDS: readonly ResourceId[] = ["coal", "iron", "copper", "gold"];

const EMPTY: Requirement = { kind: "all", terms: [] };

export const steamContent: SteamContent = {
  resources: [
    "wood",
    "stone",
    "copper",
    "tin",
    "iron",
    "coal",
    "water",
    "clay",
    "gravel",
    "coal-dust",
    "dirt",
    "charcoal",
    "copper-ingot",
    "tin-ingot",
    "bronze-ingot",
    "gold",
    "science",
    "sand",
    "flint",
    "coke",
    "wood-pulp",
    "paper",
    "clay-bucket-unfired",
    "clay-bucket",
    "oven-gloves",
    "iron-ingot",
    "brick",
    "redstone-ore",
    "redstone-dust",
    "cinnabar",
    "ruby",
    "hammer",
    "wrench",
    "file",
    "screwdriver",
    "saw",
    "crowbar",
    "flint-pickaxe",
    "copper-pickaxe",
    "cotton",
    "leather",
    "string",
    "wool",
    "wooden-pickaxe",
    "wooden-axe",
  ],
  sources: [
    { id: "forest-wood", tab: "Forest", gain: { wood: d(1) }, requirement: EMPTY },
    { id: "forest-clay", tab: "Forest", gain: { clay: d(1) }, requirement: EMPTY },
    { id: "forest-gravel", tab: "Forest", gain: { gravel: d(1) }, requirement: EMPTY },
    { id: "forest-dirt", tab: "Forest", gain: { dirt: d(1) }, requirement: EMPTY },
    { id: "forest-sand", tab: "Forest", gain: { sand: d(1) }, requirement: EMPTY },
    { id: "forest-flint", tab: "Forest", gain: { flint: d(1) }, requirement: EMPTY },
    {
      id: "field-scavenge",
      tab: "Forest",
      gain: { cotton: d(1), leather: d(1), string: d(1), wool: d(1) },
      requirement: EMPTY,
    },
    { id: "mine-stone", tab: "Mine", gain: { stone: d(1) }, requirement: EMPTY },
    {
      id: "mine-copper",
      tab: "Mine",
      gain: { copper: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper-sky" },
          { kind: "legacy-access", oreId: "copper" },
        ],
      },
    },
    { id: "mine-tin", tab: "Mine", gain: { tin: d(1) }, requirement: { kind: "fact", id: "q-t0-copper-sky" } },
    {
      id: "mine-iron",
      tab: "Mine",
      gain: { iron: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper" },
          { kind: "legacy-access", oreId: "iron" },
        ],
      },
    },
    {
      id: "mine-coal",
      tab: "Mine",
      gain: { coal: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper-sky" },
          { kind: "legacy-access", oreId: "coal" },
        ],
      },
    },
    {
      id: "mine-gold",
      tab: "Mine",
      gain: { gold: d(1) },
      requirement: { kind: "legacy-access", oreId: "gold" },
    },
    {
      id: "mine-redstone",
      tab: "Mine",
      gain: { "redstone-ore": d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" },
    },
    {
      id: "mine-cinnabar",
      tab: "Mine",
      gain: { cinnabar: d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" },
    },
    {
      id: "mine-ruby",
      tab: "Mine",
      gain: { ruby: d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" },
    },
    { id: "spring-water", tab: "Power", gain: { water: d(1) }, requirement: { kind: "fact", id: "q-t0-bronze" } },
  ],
  recipes: [
    {
      id: "build-workbench",
      stationId: HAND_STATION_ID,
      inputs: { wood: d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "workbench",
    },
    {
      id: "build-furnace",
      stationId: HAND_STATION_ID,
      inputs: { stone: d(8) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "furnace",
    },
    {
      id: "make-charcoal",
      stationId: "furnace",
      inputs: { wood: d(1) },
      outputs: { charcoal: d(2) },
      durationTicks: 3,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "smelt-copper",
      stationId: "furnace",
      inputs: { copper: d(1), charcoal: d(1) },
      outputs: { "copper-ingot": d(1) },
      durationTicks: 4,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "smelt-tin",
      stationId: "furnace",
      inputs: { tin: d(1), charcoal: d(1) },
      outputs: { "tin-ingot": d(1) },
      durationTicks: 4,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "alloy-bronze",
      stationId: "furnace",
      inputs: { "copper-ingot": d(3), "tin-ingot": d(1) },
      outputs: { "bronze-ingot": d(4) },
      durationTicks: 5,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "build-boiler",
      stationId: HAND_STATION_ID,
      inputs: { "bronze-ingot": d(2), stone: d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: { kind: "fact", id: "q-t0-bronze" },
      installsStationId: "steam-boiler",
    },
    {
      id: "build-processor",
      stationId: HAND_STATION_ID,
      inputs: { "bronze-ingot": d(2), stone: d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: { kind: "fact", id: "q-t0-bronze" },
      installsStationId: "steam-processor",
    },
    {
      id: "steam-smelt-copper",
      stationId: "steam-processor",
      inputs: { copper: d(1) },
      outputs: { "copper-ingot": d(2) },
      durationTicks: 5,
      requirement: {
        kind: "all",
        terms: [
          { kind: "installed", stationId: "steam-boiler" },
          { kind: "installed", stationId: "steam-processor" },
        ],
      },
    },
    {
      id: "build-coke-oven",
      stationId: HAND_STATION_ID,
      inputs: { brick: d(8), stone: d(4) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "coke-oven",
    },
    {
      id: "craft-coke-oven-brick",
      stationId: "workbench",
      inputs: { clay: d(2), sand: d(2) },
      outputs: { brick: d(6) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "coke-oven-coke",
      stationId: "coke-oven",
      inputs: { coal: d(1) },
      outputs: { coke: d(1) },
      durationTicks: 2,
      requirement: { kind: "installed", stationId: "coke-oven" },
    },
    {
      id: "crush-coal",
      stationId: "workbench",
      inputs: { coal: d(1) },
      outputs: { "coal-dust": d(1) },
      durationTicks: 1,
      requirement: { kind: "installed", stationId: "mortar" },
    },
    {
      id: "crush-gravel",
      stationId: "workbench",
      inputs: { gravel: d(1) },
      outputs: { "flint": d(1) },
      durationTicks: 1,
      requirement: { kind: "installed", stationId: "mortar" },
    },
    {
      id: "craft-mortar",
      stationId: "workbench",
      inputs: { stone: d(8), flint: d(1) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "mortar",
    },
    {
      id: "craft-clay-bucket",
      stationId: "workbench",
      inputs: { clay: d(4) },
      outputs: { "clay-bucket-unfired": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "fire-clay-bucket",
      stationId: "furnace",
      inputs: { "clay-bucket-unfired": d(1) },
      outputs: { "clay-bucket": d(1) },
      durationTicks: 2,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "build-lathe",
      stationId: HAND_STATION_ID,
      inputs: { wood: d(4), stone: d(4) },
      outputs: {},
      durationTicks: 0,
      requirement: { kind: "fact", id: "q-t0-barrel" },
      installsStationId: "lathe",
    },
    {
      id: "lathe-pulp",
      stationId: "lathe",
      inputs: { wood: d(1) },
      outputs: { "wood-pulp": d(2) },
      durationTicks: 2,
      requirement: { kind: "installed", stationId: "lathe" },
    },
    {
      id: "craft-paper",
      stationId: "workbench",
      inputs: { "wood-pulp": d(2) },
      outputs: { paper: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-oven-gloves",
      stationId: "workbench",
      inputs: { leather: d(1), string: d(1) },
      outputs: { "oven-gloves": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "smelt-iron",
      stationId: "furnace",
      inputs: { iron: d(1), charcoal: d(1) },
      outputs: { "iron-ingot": d(1) },
      durationTicks: 4,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "fire-brick",
      stationId: "furnace",
      inputs: { clay: d(2) },
      outputs: { brick: d(4) },
      durationTicks: 3,
      requirement: { kind: "installed", stationId: "furnace" },
    },
    {
      id: "build-primitive-blast-furnace",
      stationId: HAND_STATION_ID,
      inputs: { brick: d(8), "iron-ingot": d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "primitive-blast-furnace",
    },
    {
      id: "pbf-smelt-iron",
      stationId: "primitive-blast-furnace",
      inputs: { iron: d(3), coke: d(1) },
      outputs: { "iron-ingot": d(3) },
      durationTicks: 5,
      requirement: { kind: "installed", stationId: "primitive-blast-furnace" },
    },
    {
      id: "craft-hammer",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { hammer: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-wrench",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { wrench: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-file",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { file: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-screwdriver",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { screwdriver: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-saw",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { saw: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-crowbar",
      stationId: "workbench",
      inputs: { "iron-ingot": d(2), wood: d(2) },
      outputs: { crowbar: d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "grind-redstone",
      stationId: "workbench",
      inputs: { "redstone-ore": d(1) },
      outputs: { "redstone-dust": d(2) },
      durationTicks: 1,
      requirement: { kind: "all", terms: [{ kind: "fact", id: "q-t0-tools" }, { kind: "installed", stationId: "mortar" }] },
    },
    {
      id: "craft-flint-pick",
      stationId: "workbench",
      inputs: { flint: d(3), wood: d(2) },
      outputs: { "flint-pickaxe": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-copper-pick",
      stationId: "workbench",
      inputs: { "copper-ingot": d(3), wood: d(2) },
      outputs: { "copper-pickaxe": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-wood-pick",
      stationId: "workbench",
      inputs: { wood: d(3) },
      outputs: { "wooden-pickaxe": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
    {
      id: "craft-wood-axe",
      stationId: "workbench",
      inputs: { wood: d(3) },
      outputs: { "wooden-axe": d(1) },
      durationTicks: 1,
      requirement: EMPTY,
    },
  ],
  machines: [
    {
      id: "workbench",
      behavior: "manual",
      allowedRecipeIds: [
        "craft-coke-oven-brick",
        "craft-mortar",
        "crush-gravel",
        "crush-coal",
        "craft-clay-bucket",
        "craft-paper",
        "craft-oven-gloves",
        "craft-hammer",
        "craft-wrench",
        "craft-file",
        "craft-screwdriver",
        "craft-saw",
        "craft-crowbar",
        "grind-redstone",
        "craft-flint-pick",
        "craft-copper-pick",
        "craft-wood-pick",
        "craft-wood-axe",
      ],
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "furnace",
      behavior: "manual",
      allowedRecipeIds: ["make-charcoal", "smelt-copper", "smelt-tin", "alloy-bronze", "fire-clay-bucket", "smelt-iron", "fire-brick"],
      requirement: EMPTY,
      maxCount: Number.MAX_SAFE_INTEGER,
    },
    {
      id: "steam-boiler",
      behavior: "supply",
      allowedRecipeIds: [],
      requirement: EMPTY,
      maxCount: 1,
      utilityOutput: { steam: d(6) },
      perTickInputs: { water: d(1) },
      fuelAlternatives: [
        { resourceId: "charcoal", amount: d(1), paidTicks: 10 },
        { resourceId: "coal", amount: d(1), paidTicks: 10 },
      ],
    },
    {
      id: "steam-processor",
      behavior: "batch",
      allowedRecipeIds: ["steam-smelt-copper"],
      requirement: EMPTY,
      maxCount: 1,
      utilityDemand: { steam: d(4) },
    },
    {
      id: "coke-oven",
      behavior: "manual",
      allowedRecipeIds: ["coke-oven-coke"],
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "mortar",
      behavior: "manual",
      allowedRecipeIds: [],
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "lathe",
      behavior: "manual",
      allowedRecipeIds: ["lathe-pulp"],
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "primitive-blast-furnace",
      behavior: "manual",
      allowedRecipeIds: ["pbf-smelt-iron"],
      requirement: EMPTY,
      maxCount: 1,
    },
  ],
  utilities: ["steam"],
  goals: QUESTS.map((quest) => ({
    id: quest.id,
    prerequisite: quest.prerequisite,
    events: questEvents(quest),
  })),
};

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
    } else if (recipe.installsStationId === undefined && recipe.emitsFactIds === undefined && recipe.durationTicks < 1) {
      problems.push(`${where} durationTicks must be > 0`);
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
      else addEdge(`goal:${goal.id}`, `recipe:${event.recipeId}`);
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
