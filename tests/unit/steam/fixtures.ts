import { d, ZERO, type Decimal } from "../../../src/lib/decimal";
import { steamContent, type SteamContent } from "../../../src/content/steam";
import { QUESTS } from "../../../src/content/quest-book";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";

export type WalkthroughAction =
  | { kind: "gather"; sourceId: string }
  | { kind: "startRecipe"; recipeId: string }
  | { kind: "startSmeltBatch"; ores: Record<string, number> }
  | { kind: "runMachine"; machineId: string; mode: "once" | "repeat" }
  | { kind: "toggleMachine"; machineId: string }
  | { kind: "adjust"; gain: Record<string, Decimal>; spend: Record<string, Decimal> };

export interface WalkthroughStep {
  nowMs: number;
  action: WalkthroughAction;
}

function gathers(sourceId: string, fromMs: number, count: number, spacingMs = 1000): WalkthroughStep[] {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "gather" as const, sourceId },
  }));
}

function recipeBatches(recipeId: string, fromMs: number, count: number, spacingMs: number): WalkthroughStep[] {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startRecipe" as const, recipeId },
  }));
}

function at(nowMs: number, ...actions: WalkthroughAction[]): WalkthroughStep[] {
  return actions.map(action => ({ nowMs, action }));
}

function smeltBatches(ores: readonly Record<string, number>[], fromMs: number, spacingMs: number): WalkthroughStep[] {
  return ores.map((batch, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startSmeltBatch" as const, ores: { ...batch } },
  }));
}

export const steamWalkthrough: readonly WalkthroughStep[] = [
  ...gathers("forest-wood", 0, 74, 0),
  ...gathers("forest-sand", 0, 64, 0),
  ...gathers("forest-clay", 0, 64, 0),
  ...gathers("forest-gravel", 0, 12, 0),
  ...gathers("mine-stone", 0, 128, 0),
  ...gathers("field-scavenge", 0, 3, 0),
  { nowMs: 128000, action: { kind: "startRecipe", recipeId: "build-workbench" } },
  {
    nowMs: 129000,
    action: {
      kind: "adjust",
      gain: {
        wood: d(24),
        ironIngot: d(18),
        paper: d(4),
        clay: d(51),
        sand: d(121),
        flint: d(2),
        "bronze-ingot": d(12),
        "iron-gear": d(1),
        "coke-oven-brick": d(110),
        brick: d(46),
      },
      spend: {},
    },
  },
  ...at(129000,
    { kind: "startRecipe", recipeId: "craft-hammer" },
    { kind: "startRecipe", recipeId: "craft-wrench" },
    { kind: "startRecipe", recipeId: "craft-file" },
    { kind: "startRecipe", recipeId: "craft-knife" },
    { kind: "startRecipe", recipeId: "craft-blank-pattern" },
    { kind: "startRecipe", recipeId: "craft-wooden-brick-form" },
  ),
  ...recipeBatches("craft-unfired-coke-oven-brick", 129000, 37, 0),
  ...recipeBatches("craft-chest", 129000, 2, 0),
  ...recipeBatches("craft-iron-plate", 129000, 5, 0),
  ...recipeBatches("craft-bronze-plate", 129000, 6, 0),
  { nowMs: 129000, action: { kind: "startRecipe", recipeId: "craft-bronze-fluid-pipe" } },
  { nowMs: 129000, action: { kind: "startRecipe", recipeId: "craft-hopper" } },
  ...recipeBatches("craft-coke-oven-casing", 129000, 24, 0),
  { nowMs: 129000, action: { kind: "startRecipe", recipeId: "craft-coke-oven-hatch" } },
  ...recipeBatches("craft-flint", 135000, 3, 1000),
  { nowMs: 138000, action: { kind: "adjust", gain: { stone: d(16) }, spend: {} } },
  ...at(140000,
    { kind: "startRecipe", recipeId: "build-furnace" },
    { kind: "startRecipe", recipeId: "craft-coke-oven-controller" },
    { kind: "startRecipe", recipeId: "build-coke-oven" },
  ),
  ...recipeBatches("make-charcoal", 141000, 36, 3000),
  ...recipeBatches("craft-flint", 251000, 1, 1000),
  { nowMs: 252000, action: { kind: "startRecipe", recipeId: "craft-mortar" } },
  ...gathers("mine-copper", 252000, 31, 0),
  ...gathers("mine-tin", 252000, 8, 0),
  ...gathers("mine-redstone", 252000, 32, 0),
  ...gathers("mine-cinnabar", 252000, 16, 0),
  ...gathers("mine-ruby", 252000, 8, 0),
  { nowMs: 253000, action: { kind: "startRecipe", recipeId: "craft-clay-bucket" } },
  { nowMs: 254000, action: { kind: "startRecipe", recipeId: "fire-clay-bucket" } },
  { nowMs: 258000, action: { kind: "startRecipe", recipeId: "build-lathe" } },
  ...recipeBatches("lathe-pulp", 259000, 16, 2000),
  ...recipeBatches("craft-paper", 292000, 8, 1000),
  { nowMs: 301000, action: { kind: "startRecipe", recipeId: "craft-oven-gloves" } },
  ...smeltBatches([{ copper: 8 }, { copper: 8 }, { copper: 8 }], 303000, 8000),
  ...smeltBatches([{ tin: 8 }], 327000, 8000),
  ...gathers("mine-iron", 328000, 36, 0),
  ...recipeBatches("alloy-bronze", 336000, 4, 5000),
  ...smeltBatches([{ iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 4 }], 357000, 8000),
  { nowMs: 601000, action: { kind: "startRecipe", recipeId: "craft-hammer" } },
  { nowMs: 602000, action: { kind: "startRecipe", recipeId: "craft-wrench" } },
  { nowMs: 603000, action: { kind: "startRecipe", recipeId: "craft-file" } },
  { nowMs: 604000, action: { kind: "startRecipe", recipeId: "craft-screwdriver" } },
  { nowMs: 605000, action: { kind: "startRecipe", recipeId: "craft-saw" } },
  { nowMs: 606000, action: { kind: "startRecipe", recipeId: "craft-crowbar" } },
  { nowMs: 608000, action: { kind: "startRecipe", recipeId: "build-primitive-blast-furnace" } },
  ...recipeBatches("grind-redstone", 608000, 16, 1000),
  { nowMs: 623000, action: { kind: "startRecipe", recipeId: "build-boiler" } },
  { nowMs: 624000, action: { kind: "startRecipe", recipeId: "build-processor" } },
  ...gathers("spring-water", 625000, 35, 100),
  { nowMs: 632000, action: { kind: "toggleMachine", machineId: "steam-boiler" } },
  { nowMs: 632000, action: { kind: "runMachine", machineId: "steam-processor", mode: "once" } },
  { nowMs: 637000, action: { kind: "runMachine", machineId: "steam-processor", mode: "repeat" } },
];

export function applyWalkthroughStep(state: SteamState, step: WalkthroughStep, content: SteamContent): SteamState {
  const transition = applySteamCommand(state, { ...step.action, nowMs: step.nowMs }, content);
  if (transition.blockReason !== null) {
    throw new Error(`walkthrough step at ${step.nowMs} blocked: ${transition.blockReason}`);
  }
  return transition.state;
}

function withTutorialDone(state: SteamState): SteamState {
  const facts = { ...state.facts };
  for (const quest of QUESTS) {
    if (quest.chapter === "Tutorial") facts[quest.id] = true;
  }
  return { ...state, facts };
}

export function runSteamWalkthrough(content: SteamContent = steamContent, upToMs?: number): SteamState {
  let state = withTutorialDone({ ...createInitialSteamState(0, content), pickaxeTier: 1 });
  for (const step of steamWalkthrough) {
    if (upToMs !== undefined && step.nowMs > upToMs) break;
    state = applyWalkthroughStep(state, step, content);
  }
  if (upToMs !== undefined) state = advanceSteam(state, upToMs, content).state;
  return state;
}

export function snapshotState(state: SteamState): string {
  return JSON.stringify({
    inventory: Object.fromEntries(
      Object.entries(state.inventory).map(([resourceId, qty]) => [resourceId, qty.toString()]),
    ),
    machines: state.machines,
    furnaces: state.furnaces,
    manualBatch: state.manualBatch,
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: Object.fromEntries(
        Object.entries(state.proof.output).map(([resourceId, qty]) => [resourceId, qty.toString()]),
      ),
    },
    facts: state.facts,
    counters: state.counters,
    cursorMs: state.cursorMs,
    remainderMs: state.remainderMs,
  });
}

export function stock(state: SteamState, resourceId: string): string {
  return (state.inventory[resourceId] ?? ZERO).toString();
}

const EMPTY = { kind: "all", terms: [] } as const;

export const steamLvMvContent: SteamContent = {
  ...steamContent,
  resources: [...steamContent.resources, "steel", "steel-plate", "precision-plate", "lv-circuit"],
  recipes: [
    ...steamContent.recipes,
    {
      id: "build-lv-turbine",
      stationId: "hand",
      inputs: { steel: d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "lv-turbine",
    },
    {
      id: "build-lv-furnace",
      stationId: "hand",
      inputs: { steel: d(2), "lv-circuit": d(1) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "lv-furnace",
    },
    {
      id: "build-mv-stepup",
      stationId: "hand",
      inputs: { "steel-plate": d(2), "lv-circuit": d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "mv-stepup",
    },
    {
      id: "build-mv-press",
      stationId: "hand",
      inputs: { "steel-plate": d(4), "lv-circuit": d(2) },
      outputs: {},
      durationTicks: 0,
      requirement: EMPTY,
      installsStationId: "mv-press",
    },
    {
      id: "make-steel-plate",
      stationId: "lv-furnace",
      inputs: { steel: d(1) },
      outputs: { "steel-plate": d(1) },
      durationTicks: 5,
      requirement: { kind: "installed", stationId: "lv-furnace" },
    },
    {
      id: "make-precision-plate",
      stationId: "mv-press",
      inputs: { steel: d(2) },
      outputs: { "precision-plate": d(1) },
      durationTicks: 5,
      requirement: { kind: "installed", stationId: "mv-press" },
    },
  ],
  machines: [
    ...steamContent.machines,
    {
      id: "lv-turbine",
      behavior: "convert",
      allowedRecipeIds: [],
      requirement: EMPTY,
      maxCount: 1,
      conversion: { from: "steam", to: "lv", fromRate: d(3), toRate: d(3) },
    },
    {
      id: "lv-furnace",
      behavior: "batch",
      allowedRecipeIds: ["make-steel-plate"],
      requirement: EMPTY,
      maxCount: 1,
      utilityDemand: { lv: d(2) },
    },
    {
      id: "mv-stepup",
      behavior: "convert",
      allowedRecipeIds: [],
      requirement: EMPTY,
      maxCount: 1,
      conversion: { from: "lv", to: "mv", fromRate: d(3), toRate: d(2) },
    },
    {
      id: "mv-press",
      behavior: "batch",
      allowedRecipeIds: ["make-precision-plate"],
      requirement: EMPTY,
      maxCount: 1,
      utilityDemand: { mv: d(2) },
    },
  ],
  utilities: [...steamContent.utilities, "lv", "mv"],
};

export function steamCycleContent(): SteamContent {
  return {
    ...steamLvMvContent,
    machines: [
      ...steamLvMvContent.machines,
      {
        id: "mv-backflow",
        behavior: "convert",
        allowedRecipeIds: [],
        requirement: EMPTY,
        maxCount: 1,
        conversion: { from: "mv", to: "lv", fromRate: d(2), toRate: d(2) },
      },
    ],
  };
}

export function lvMvSetup(
  content: SteamContent,
  installedIds: readonly string[],
  stockAmounts: Readonly<Record<string, number>>,
): SteamState {
  const state = createInitialSteamState(0, content);
  let placement = 0;
  for (const machineId of installedIds) {
    const current = state.machines[machineId];
    if (current === undefined) throw new Error(`unknown machine "${machineId}"`);
    placement += 1;
    state.machines[machineId] = { ...current, installed: true, enabled: true, placement };
  }
  for (const [resourceId, amount] of Object.entries(stockAmounts)) {
    state.inventory[resourceId] = d(amount);
  }
  return state;
}

export function dryRestartSetup(content: SteamContent = steamContent): SteamState {
  const state = runSteamWalkthrough(content, 638000);
  return { ...state, inventory: { ...state.inventory, water: ZERO } };
}

export function missingInputSetup(content: SteamContent = steamContent): SteamState {
  const state = runSteamWalkthrough(content, 652000);
  return { ...state, inventory: { ...state.inventory, copper: ZERO } };
}

export function disabledBoilerSetup(content: SteamContent = steamContent): SteamState {
  return runSteamWalkthrough(content, 666000);
}

export function reserveSetup(content: SteamContent = steamContent): SteamState {
  const state = runSteamWalkthrough(content, 632000);
  let next: SteamState = { ...state, inventory: { ...state.inventory, charcoal: d(1) } };
  const reserve = applySteamCommand(next, { kind: "setReserve", machineId: "steam-boiler", amount: 1, nowMs: 632000 }, content);
  if (reserve.blockReason !== null) throw new Error(`setReserve blocked: ${reserve.blockReason}`);
  next = reserve.state;
  return next;
}

export interface LooseV21State {
  version: number;
  savedAt: number;
  state: {
    rng: { seed: unknown; counter: number };
    mine: { inventory: Record<string, string>; power: Record<string, unknown> };
    lastTick: number;
  };
}

export function v21SteamFixture(): LooseV21State {
  return {
    version: 21,
    savedAt: 1000,
    state: {
      rng: { seed: "v21-fixture", counter: 7 },
      mine: {
        inventory: { coal: "9", copper: "7", archiveOre: "2" },
        power: {
          generatorCount: 1,
          drillCounts: { coal: 1, copper: 1 },
          labCount: 1,
          science: "5",
          labSharePercent: 50,
          tapOreId: "copper",
          researchedIds: ["better-engine", "steelworks", "archiveResearch"],
          houseCount: 2,
          population: 4,
          stokerCount: 1,
          minerCount: 2,
          researcherCount: 1,
          arrivalAccumulatorMs: 500,
        },
      },
      lastTick: 1000,
    },
  };
}