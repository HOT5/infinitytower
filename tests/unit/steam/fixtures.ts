import { d, ZERO } from "../../../src/lib/decimal";
import { steamContent, type SteamContent } from "../../../src/content/steam";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";

export type WalkthroughAction =
  | { kind: "gather"; sourceId: string }
  | { kind: "startRecipe"; recipeId: string }
  | { kind: "runMachine"; machineId: string; mode: "once" | "repeat" }
  | { kind: "toggleMachine"; machineId: string };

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

export const steamWalkthrough: readonly WalkthroughStep[] = [
  ...gathers("forest-wood", 0, 8),
  ...gathers("mine-stone", 8000, 14),
  { nowMs: 22000, action: { kind: "startRecipe", recipeId: "build-workbench" } },
  { nowMs: 23000, action: { kind: "startRecipe", recipeId: "craft-stone-pick" } },
  { nowMs: 24000, action: { kind: "startRecipe", recipeId: "build-furnace" } },
  { nowMs: 25000, action: { kind: "startRecipe", recipeId: "make-charcoal" } },
  { nowMs: 28000, action: { kind: "startRecipe", recipeId: "make-charcoal" } },
  { nowMs: 31000, action: { kind: "startRecipe", recipeId: "make-charcoal" } },
  { nowMs: 34000, action: { kind: "startRecipe", recipeId: "make-charcoal" } },
  ...gathers("mine-copper", 41000, 10),
  { nowMs: 51000, action: { kind: "gather", sourceId: "mine-tin" } },
  { nowMs: 52000, action: { kind: "startRecipe", recipeId: "smelt-copper" } },
  { nowMs: 56000, action: { kind: "startRecipe", recipeId: "smelt-copper" } },
  { nowMs: 60000, action: { kind: "startRecipe", recipeId: "smelt-copper" } },
  { nowMs: 64000, action: { kind: "startRecipe", recipeId: "smelt-tin" } },
  { nowMs: 68000, action: { kind: "startRecipe", recipeId: "alloy-bronze" } },
  { nowMs: 73000, action: { kind: "startRecipe", recipeId: "build-boiler" } },
  { nowMs: 74000, action: { kind: "startRecipe", recipeId: "build-processor" } },
  ...gathers("spring-water", 75000, 35, 100),
  { nowMs: 82000, action: { kind: "toggleMachine", machineId: "steam-boiler" } },
  { nowMs: 82000, action: { kind: "runMachine", machineId: "steam-processor", mode: "once" } },
  { nowMs: 87000, action: { kind: "runMachine", machineId: "steam-processor", mode: "repeat" } },
];

export function applyWalkthroughStep(state: SteamState, step: WalkthroughStep, content: SteamContent): SteamState {
  const transition = applySteamCommand(state, { ...step.action, nowMs: step.nowMs }, content);
  if (transition.blockReason !== null) {
    throw new Error(`walkthrough step at ${step.nowMs} blocked: ${transition.blockReason}`);
  }
  return transition.state;
}

export function runSteamWalkthrough(content: SteamContent = steamContent, upToMs?: number): SteamState {
  let state = createInitialSteamState(0, content);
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
  const state = runSteamWalkthrough(content, 88000);
  return { ...state, inventory: { ...state.inventory, water: ZERO } };
}

export function missingInputSetup(content: SteamContent = steamContent): SteamState {
  const state = runSteamWalkthrough(content, 102000);
  return { ...state, inventory: { ...state.inventory, copper: ZERO } };
}

export function disabledBoilerSetup(content: SteamContent = steamContent): SteamState {
  return runSteamWalkthrough(content, 116000);
}

export function reserveSetup(content: SteamContent = steamContent): SteamState {
  const state = runSteamWalkthrough(content, 82000);
  let next: SteamState = { ...state, inventory: { ...state.inventory, charcoal: d(1) } };
  const reserve = applySteamCommand(next, { kind: "setReserve", machineId: "steam-boiler", amount: 1, nowMs: 82000 }, content);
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