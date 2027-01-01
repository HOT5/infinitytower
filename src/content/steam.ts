import { d, type Decimal } from "../lib/decimal";
import { QUESTS, questEvents } from "./quest-book";
import type {
  AmountMap,
  GoalEvent,
  GoalId,
  RecipeId,
  Requirement,
  ResourceId,
  SourceId,
  StationId,
} from "./types";

export type MachineId = string;
export type UtilityId = string;

export type UtilityRateMap = Readonly<Record<UtilityId, Decimal>>;

export type {
  AmountMap,
  GoalEvent,
  GoalId,
  RecipeId,
  Requirement,
  ResourceId,
  SourceId,
  StationId,
} from "./types";

export interface DropEntry {
  resource: ResourceId;
  min: Decimal;
  max: Decimal;
  chance: number;
}

export interface SourceDef {
  id: SourceId;
  tab: string;
  gain: AmountMap;
  requirement: Requirement;
  drops?: readonly DropEntry[];
  toughness?: number;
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
  tools?: readonly ResourceId[];
}

export type MachineBehavior = "manual" | "batch" | "supply" | "convert" | "continuous";

export interface FuelAlternative {
  resourceId: ResourceId;
  amount: Decimal;
  paidTicks: number;
  fractional?: boolean;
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
export const SMELT_BATCH_SIZE = 8;
export const ADMIN_GRANT_AMOUNT: Decimal = d(100);

const EMPTY: Requirement = { kind: "all", terms: [] };

function toolRecipe(id: RecipeId, tool: ResourceId): RecipeDef {
  return {
    id,
    stationId: "workbench",
    inputs: { ironIngot: d(2), wood: d(2) },
    outputs: { [tool]: d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  };
}

function buildRecipe(id: RecipeId, station: MachineId, inputs: AmountMap, requirement: Requirement): RecipeDef {
  return {
    id,
    stationId: HAND_STATION_ID,
    inputs,
    outputs: {},
    durationTicks: 0,
    requirement,
    installsStationId: station,
  };
}

const RECIPES: readonly RecipeDef[] = [
  buildRecipe("build-workbench", "workbench", { wood: d(2) }, EMPTY),
  buildRecipe("build-furnace", "furnace", { flint: d(3), cobblestone: d(6) }, EMPTY),
  {
    id: "make-charcoal",
    stationId: "coke-oven",
    inputs: { wood: d(1) },
    outputs: { charcoal: d(1), creosote: d(1) },
    durationTicks: 3,
    requirement: { kind: "installed", stationId: "coke-oven" },
  },
  {
    id: "smelt-batch",
    stationId: "furnace",
    inputs: {},
    outputs: {},
    durationTicks: SMELT_BATCH_SIZE,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  {
    id: "alloy-bronze",
    stationId: "furnace",
    inputs: { copperIngot: d(3), tinIngot: d(1) },
    outputs: { "bronze-ingot": d(4) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  buildRecipe("build-boiler", "steam-boiler", { "bronze-ingot": d(2), stone: d(2) }, { kind: "fact", id: "q-t0-bronze" }),
  buildRecipe("build-processor", "steam-processor", { "bronze-ingot": d(2), stone: d(2) }, { kind: "fact", id: "q-t0-bronze" }),
  {
    id: "steam-smelt-copper",
    stationId: "steam-processor",
    inputs: { copper: d(1) },
    outputs: { copperIngot: d(2) },
    durationTicks: 5,
    requirement: {
      kind: "all",
      terms: [
        { kind: "installed", stationId: "steam-boiler" },
        { kind: "installed", stationId: "steam-processor" },
      ],
    },
  },
  buildRecipe("build-coke-oven", "coke-oven", { "coke-oven-controller": d(1), "coke-oven-casing": d(24), "coke-oven-hatch": d(1) }, EMPTY),
  {
    id: "craft-blank-pattern",
    stationId: "workbench",
    inputs: { paper: d(4) },
    outputs: { "blank-pattern": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "craft-wooden-brick-form",
    stationId: "workbench",
    inputs: { "blank-pattern": d(1) },
    outputs: { "wooden-brick-form": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["knife"],
  },
  {
    id: "craft-unfired-coke-oven-brick",
    stationId: "workbench",
    inputs: { clay: d(3), sand: d(5) },
    outputs: { "unfired-coke-oven-brick": d(3) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["wooden-brick-form"],
  },
  {
    id: "fire-coke-oven-brick",
    stationId: "furnace",
    inputs: { "unfired-coke-oven-brick": d(1) },
    outputs: { "coke-oven-brick": d(1) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  {
    id: "craft-chest",
    stationId: "workbench",
    inputs: { flint: d(1), wood: d(8) },
    outputs: { chest: d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "craft-hopper",
    stationId: "workbench",
    inputs: { chest: d(1), "iron-plate": d(5), "iron-gear": d(1) },
    outputs: { hopper: d(1) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["hammer", "file"],
  },
  {
    id: "craft-iron-plate",
    stationId: "workbench",
    inputs: { ironIngot: d(2) },
    outputs: { "iron-plate": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["hammer"],
  },
  {
    id: "craft-bronze-plate",
    stationId: "workbench",
    inputs: { "bronze-ingot": d(2) },
    outputs: { "bronze-plate": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["hammer"],
  },
  {
    id: "alloy-iron-gear",
    stationId: "furnace",
    inputs: { ironIngot: d(8) },
    outputs: { "iron-gear": d(1) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  {
    id: "craft-bronze-fluid-pipe",
    stationId: "workbench",
    inputs: { "bronze-plate": d(6) },
    outputs: { "bronze-fluid-pipe": d(2) },
    durationTicks: 0,
    requirement: EMPTY,
    tools: ["wrench", "hammer"],
  },
  {
    id: "craft-coke-oven-controller",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(8) },
    outputs: { "coke-oven-controller": d(1) },
    durationTicks: 0,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  {
    id: "craft-coke-oven-casing",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(4) },
    outputs: { "coke-oven-casing": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "craft-coke-oven-hatch",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(6), hopper: d(1), chest: d(1), "bronze-fluid-pipe": d(1) },
    outputs: { "coke-oven-hatch": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "coke-oven-coke",
    stationId: "coke-oven",
    inputs: { coal: d(1) },
    outputs: { coke: d(1), creosote: d(1) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "coke-oven" },
  },
  {
    id: "crush-coal",
    stationId: "workbench",
    inputs: { coal: d(1) },
    outputs: { "coal-dust": d(1) },
    durationTicks: 0,
    requirement: { kind: "installed", stationId: "mortar" },
  },
  {
    id: "craft-flint",
    stationId: "workbench",
    inputs: { gravel: d(3) },
    outputs: { "flint": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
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
    durationTicks: 0,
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
    id: "smelt-cobblestone",
    stationId: "furnace",
    inputs: { cobblestone: d(1) },
    outputs: { stone: d(1) },
    durationTicks: 1,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  buildRecipe("build-lathe", "lathe", { wood: d(4), stone: d(4) }, { kind: "fact", id: "q-t0-barrel" }),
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
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "craft-oven-gloves",
    stationId: "workbench",
    inputs: { leather: d(1), string: d(1) },
    outputs: { "oven-gloves": d(1) },
    durationTicks: 0,
    requirement: EMPTY,
  },
  {
    id: "fire-brick",
    stationId: "furnace",
    inputs: { clay: d(2) },
    outputs: { brick: d(4) },
    durationTicks: 3,
    requirement: { kind: "installed", stationId: "furnace" },
  },
  buildRecipe("build-primitive-blast-furnace", "primitive-blast-furnace", { brick: d(8), ironIngot: d(2) }, EMPTY),
  {
    id: "pbf-smelt-iron",
    stationId: "primitive-blast-furnace",
    inputs: { iron: d(3), coke: d(1) },
    outputs: { ironIngot: d(3) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "primitive-blast-furnace" },
  },
  toolRecipe("craft-hammer", "hammer"),
  toolRecipe("craft-wrench", "wrench"),
  toolRecipe("craft-file", "file"),
  toolRecipe("craft-screwdriver", "screwdriver"),
  toolRecipe("craft-saw", "saw"),
  toolRecipe("craft-crowbar", "crowbar"),
  toolRecipe("craft-knife", "knife"),
  {
    id: "grind-redstone",
    stationId: "workbench",
    inputs: { "redstone-ore": d(1) },
    outputs: { "redstone-dust": d(2) },
    durationTicks: 0,
    requirement: { kind: "all", terms: [{ kind: "fact", id: "q-t0-tools" }, { kind: "installed", stationId: "mortar" }] },
  },
];

function stationRecipeIds(stationId: StationId): readonly RecipeId[] {
  return RECIPES.filter((recipe) => recipe.stationId === stationId).map((recipe) => recipe.id);
}

export const steamContent: SteamContent = {
  resources: [
    "wood",
    "stone",
    "cobblestone",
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
    "copperIngot",
    "tinIngot",
    "bronze-ingot",
    "gold",
    "science",
    "sand",
    "flint",
    "coke",
    "creosote",
    "wood-pulp",
    "paper",
    "clay-bucket-unfired",
    "clay-bucket",
    "oven-gloves",
    "ironIngot",
    "goldIngot",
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
    "cotton",
    "leather",
    "string",
    "wool",
    "rawBeef",
    "rawPorkchop",
    "rawMutton",
    "rawChicken",
    "feathers",
    "egg",
    "slimeball",
    "knife",
    "blank-pattern",
    "wooden-brick-form",
    "unfired-coke-oven-brick",
    "coke-oven-brick",
    "chest",
    "hopper",
    "iron-plate",
    "iron-gear",
    "bronze-plate",
    "bronze-fluid-pipe",
    "coke-oven-controller",
    "coke-oven-casing",
    "coke-oven-hatch",
  ],
  sources: [
    { id: "forest-wood", tab: "Forest", gain: { wood: d(1) }, requirement: EMPTY },
    { id: "forest-clay", tab: "Forest", gain: { clay: d(1) }, requirement: EMPTY },
    { id: "forest-gravel", tab: "Forest", gain: { gravel: d(1) }, requirement: EMPTY },
    { id: "forest-dirt", tab: "Forest", gain: { dirt: d(1) }, requirement: EMPTY },
    { id: "forest-sand", tab: "Forest", gain: { sand: d(1) }, requirement: EMPTY },
    {
      id: "field-scavenge",
      tab: "Forest",
      gain: { cotton: d(1), leather: d(1), string: d(1), wool: d(1) },
      requirement: EMPTY,
    },
    { id: "mine-stone", tab: "Mine", gain: { cobblestone: d(1) }, requirement: { kind: "pickaxe-tier", minTier: 1 } },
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
    {
      id: "hand-cow",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 10,
      drops: [
        { resource: "rawBeef", min: d(0), max: d(2), chance: 0.5 },
        { resource: "leather", min: d(0), max: d(2), chance: 0.5 },
      ],
    },
    {
      id: "hand-pig",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 10,
      drops: [{ resource: "rawPorkchop", min: d(1), max: d(3), chance: 1 }],
    },
    {
      id: "hand-sheep",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 8,
      drops: [
        { resource: "wool", min: d(1), max: d(1), chance: 1 },
        { resource: "rawMutton", min: d(1), max: d(2), chance: 1 },
      ],
    },
    {
      id: "hand-chicken",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 4,
      drops: [
        { resource: "rawChicken", min: d(0), max: d(1), chance: 0.75 },
        { resource: "feathers", min: d(0), max: d(2), chance: 0.75 },
        { resource: "egg", min: d(1), max: d(1), chance: 0.015625 },
      ],
    },
    {
      id: "hand-slime",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 4,
      drops: [{ resource: "slimeball", min: d(0), max: d(2), chance: 0.5 }],
    },
    {
      id: "hand-bat",
      tab: "Hand",
      gain: {},
      requirement: EMPTY,
      toughness: 6,
      drops: [],
    },
  ],
  recipes: RECIPES,
  machines: [
    {
      id: "workbench",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("workbench"),
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "furnace",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("furnace"),
      requirement: EMPTY,
      maxCount: Number.MAX_SAFE_INTEGER,
      fuelAlternatives: [
        { resourceId: "charcoal", amount: d(1), paidTicks: 1 },
        { resourceId: "coal", amount: d(1), paidTicks: 1 },
        { resourceId: "creosote", amount: d(0.25), paidTicks: 1, fractional: true },
        { resourceId: "wood", amount: d(4), paidTicks: 1 },
      ],
    },
    {
      id: "steam-boiler",
      behavior: "supply",
      allowedRecipeIds: stationRecipeIds("steam-boiler"),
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
      allowedRecipeIds: stationRecipeIds("steam-processor"),
      requirement: EMPTY,
      maxCount: 1,
      utilityDemand: { steam: d(4) },
    },
    {
      id: "coke-oven",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("coke-oven"),
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "mortar",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("mortar"),
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "lathe",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("lathe"),
      requirement: EMPTY,
      maxCount: 1,
    },
    {
      id: "primitive-blast-furnace",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("primitive-blast-furnace"),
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
