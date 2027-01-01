import {
  furnaceFireHeatOre,
  furnaceFuelPlan,
  furnaceFuels,
  furnaceLoad,
  furnaceOreCount,
  furnaceSmeltables,
} from "../engine/furnace";
import { furnaceFuelSpend, installationFull } from "../engine/steam";
import { ONE, ZERO, d, type Decimal } from "../lib/decimal";
import { miningContent } from "../content/mining";
import { veinContent } from "../content/veins";
import type {
  GoalDef,
  GoalEvent,
  MachineDef,
  RecipeDef,
  Requirement,
  SourceDef,
  SteamContent,
} from "../content/steam";
import { QUESTS, QUEST_CHAPTERS, questEvents, questTitle, type QuestDef } from "../content/quest-book";
import { steamContent } from "../content/steam";
import { formatInt } from "../lib/format";
import { allocateUtilities, batchRecipeOf, requirementMet } from "../engine/utility";
import { legacyTickRates } from "../engine/legacy";
import type {
  BlockReason,
  SteamMachineState,
  SteamRunMode,
  SteamState,
  UtilityAllocation,
  VeinState,
} from "../engine/model";

export type SteamTabId = "forest" | "mine" | "hand" | "workshop" | "power" | "tower";

export const STEAM_TAB_LABELS: Readonly<Record<SteamTabId, string>> = {
  forest: "Forest",
  mine: "Mine",
  hand: "Hand",
  workshop: "Production",
  power: "Power",
  tower: "Tower",
};

export type SteamActionState = "ready" | "locked" | "busy" | "complete" | "paused";

export type SteamActionCommand =
  | { kind: "gather"; sourceId: string }
  | { kind: "startRecipe"; recipeId: string }
  | { kind: "runMachine"; machineId: string; mode: "once" | "repeat" }
  | { kind: "stopRepeat"; machineId: string }
  | { kind: "toggleMachine"; machineId: string };

export interface SteamJumpTarget {
  tab: SteamTabId;
  controlId: string;
}

export interface SteamBlockerView {
  reason: BlockReason;
  args: Readonly<Record<string, string | number>>;
  jump: SteamJumpTarget | null;
}

export interface SteamActionView {
  id: string;
  kind: "row" | "control";
  label: string;
  verb: string;
  completeLabel: string | null;
  command: SteamActionCommand | null;
  state: SteamActionState;
  blocker: SteamBlockerView | null;
  visible: boolean;
  inputsText: string;
  outputsText: string;
}

export interface SteamStockRow {
  resourceId: string;
  name: string;
  available: string;
  reserved: string;
  net: string;
}

export interface SteamUtilityRow {
  utilityId: string;
  supply: Decimal;
  request: Decimal;
  allocated: Decimal;
  unused: Decimal;
}

export interface SteamGoalView {
  id: string;
  title: string;
  complete: boolean;
  current: number;
  target: number;
  isProof: boolean;
  jump: SteamJumpTarget | null;
}

export interface SteamBatchView {
  machineId: string;
  recipeId: string;
  ticksRemaining: number;
  durationTicks: number;
  paused: boolean;
}

export interface SteamProofView {
  ticks: number;
  ticksTarget: number;
  batches: number;
  batchesTarget: number;
  won: boolean;
}

export interface SteamMachineView {
  installed: boolean;
  enabled: boolean;
  runMode: SteamRunMode;
  selectedFuel: string | null;
  reserve: number;
  paidBurnTicks: number;
  displayBlocker: SteamBlockerView | null;
}

export interface SteamLegacyRatesView {
  fuelOreId: string;
  fuelBurned: Decimal;
  power: Decimal;
  science: Decimal;
  fleets: { oreId: string; owned: number; rate: Decimal }[];
}

export interface SteamRecoveryView {
  reason: string;
}

export interface SteamViewModel {
  tab: SteamTabId;
  actions: SteamActionView[];
  stockRows: SteamStockRow[];
  utilityRows: SteamUtilityRow[];
  goals: SteamGoalView[];
  goalCount: number;
  activeBatches: SteamBatchView[];
  proof: SteamProofView;
  machineViews: Record<string, SteamMachineView>;
  legacyRates: SteamLegacyRatesView | null;
  recovery: SteamRecoveryView | null;
}

interface SelectorContext {
  state: SteamState;
  content: SteamContent;
  plan: UtilityAllocation;
  machineViews: Record<string, SteamMachineView>;
}

const RESOURCE_NAMES: Readonly<Record<string, string>> = {
  wood: "Wood",
  stone: "Stone",
  cobblestone: "Cobblestone",
  copper: "Copper ore",
  tin: "Tin ore",
  iron: "Iron ore",
  coal: "Coal",
  water: "Water",
  clay: "Clay",
  gravel: "Gravel",
  dirt: "Dirt",
  charcoal: "Charcoal",
  copperIngot: "Copper ingot",
  tinIngot: "Tin ingot",
  "bronze-ingot": "Bronze ingot",
  gold: "Gold ore",
  science: "Science",
  sand: "Sand",
  flint: "Flint",
  coke: "Coal Coke",
  creosote: "Creosote oil",
  "coal-dust": "Coal Dust",
  "wood-pulp": "Wood pulp",
  paper: "Paper",
  "clay-bucket-unfired": "Unfired clay bucket",
  "clay-bucket": "Clay bucket",
  "oven-gloves": "Oven gloves",
  ironIngot: "Iron ingot",
  goldIngot: "Gold ingot",
  brick: "Brick",
  "redstone-ore": "Redstone ore",
  "redstone-dust": "Redstone dust",
  cinnabar: "Cinnabar",
  ruby: "Ruby",
  hammer: "Hammer",
  wrench: "Wrench",
  file: "File",
  screwdriver: "Screwdriver",
  saw: "Saw",
  crowbar: "Crowbar",
  cotton: "Cotton",
  leather: "Leather",
  string: "String",
  wool: "Wool",
  rawBeef: "Raw beef",
  rawPorkchop: "Raw porkchop",
  rawMutton: "Raw mutton",
  rawChicken: "Raw chicken",
  feathers: "Feathers",
  egg: "Egg",
  slimeball: "Slimeball",
  knife: "Knife",
  "blank-pattern": "Blank pattern",
  "wooden-brick-form": "Wooden brick form",
  "unfired-coke-oven-brick": "Unfired coke oven brick",
  "coke-oven-brick": "Coke oven brick",
  chest: "Chest",
  hopper: "Hopper",
  "iron-plate": "Iron plate",
  "iron-gear": "Iron gear",
  "bronze-plate": "Bronze plate",
  "bronze-fluid-pipe": "Bronze fluid pipe",
  "coke-oven-controller": "Coke Oven controller",
  "coke-oven-casing": "Coke Oven casing",
  "coke-oven-hatch": "Coke Oven hatch",
};

const SOURCE_LABELS: Readonly<Record<string, string>> = {
  "forest-wood": "Cut wood",
  "forest-clay": "Dig clay",
  "forest-gravel": "Collect gravel",
  "forest-dirt": "Dig dirt",
  "forest-sand": "Collect sand",
  "field-scavenge": "Scavenge the field",
  "mine-stone": "Dig cobblestone",
  "mine-copper": "Mine copper",
  "mine-tin": "Mine tin",
  "mine-iron": "Mine iron",
  "mine-coal": "Mine coal",
  "mine-gold": "Mine gold",
  "mine-redstone": "Mine redstone",
  "mine-cinnabar": "Mine cinnabar",
  "mine-ruby": "Mine ruby",
  "spring-water": "Draw water",
  "hand-cow": "Hit the cow",
  "hand-pig": "Hit the pig",
  "hand-sheep": "Hit the sheep",
  "hand-chicken": "Hit the chicken",
  "hand-slime": "Hit the slime",
  "hand-bat": "Hit the bat",
};

const RECIPE_LABELS: Readonly<Record<string, string>> = {
  "crush-coal": "Crush Coal",
  "craft-flint": "Craft flint",
  "build-workbench": "Build Crafting Table",
  "build-furnace": "Build furnace",
  "make-charcoal": "Make charcoal",
  "smelt-batch": "Smelting",
  "alloy-bronze": "Alloy bronze",
  "build-boiler": "Build boiler",
  "build-processor": "Build steam processor",
  "steam-smelt-copper": "Steam-smelt copper",
  "build-coke-oven": "Assemble coke oven",
  "coke-oven-coke": "Bake coke",
  "craft-mortar": "Craft mortar",
  "craft-clay-bucket": "Craft clay bucket",
  "fire-clay-bucket": "Fire clay bucket",
  "smelt-cobblestone": "Smelt cobblestone",
  "build-lathe": "Build Basic Lathe",
  "lathe-pulp": "Turn wood pulp",
  "craft-paper": "Craft paper",
  "craft-oven-gloves": "Craft oven gloves",
  "fire-brick": "Fire bricks",
  "build-primitive-blast-furnace": "Build primitive blast furnace",
  "pbf-smelt-iron": "Smelt iron with coke",
  "craft-hammer": "Craft hammer",
  "craft-wrench": "Craft wrench",
  "craft-file": "Craft file",
  "craft-screwdriver": "Craft screwdriver",
  "craft-saw": "Craft saw",
  "craft-crowbar": "Craft crowbar",
  "craft-knife": "Craft knife",
  "craft-blank-pattern": "Craft blank pattern",
  "craft-wooden-brick-form": "Craft wooden brick form",
  "craft-unfired-coke-oven-brick": "Shape unfired coke oven bricks",
  "fire-coke-oven-brick": "Fire coke oven bricks",
  "craft-chest": "Craft chest",
  "craft-hopper": "Craft hopper",
  "craft-iron-plate": "Craft iron plate",
  "craft-bronze-plate": "Craft bronze plate",
  "alloy-iron-gear": "Alloy iron gear",
  "craft-bronze-fluid-pipe": "Craft bronze fluid pipe",
  "craft-coke-oven-controller": "Craft coke oven controller",
  "craft-coke-oven-casing": "Craft coke oven casing",
  "craft-coke-oven-hatch": "Craft coke oven hatch",
  "grind-redstone": "Grind redstone",
};

export const STATION_ROW_NAMES: Readonly<Record<string, string>> = {
  build: "Build Stations",
  workbench: "Crafting Table",
  furnace: "Furnace",
  "coke-oven": "Coke Oven",
  lathe: "Basic Lathe",
  "primitive-blast-furnace": "Primitive Blast Furnace",
};

const VEIN_MATERIAL_NAMES: ReadonlyMap<string, string> = new Map(
  veinContent.materials.map((material) => [material.id, material.displayName]),
);

export function steamResourceName(resourceId: string): string {
  return RESOURCE_NAMES[resourceId] ?? VEIN_MATERIAL_NAMES.get(resourceId) ?? resourceId;
}

export function steamSourceLabel(sourceId: string): string {
  return SOURCE_LABELS[sourceId] ?? sourceId;
}

export function steamRecipeLabel(recipeId: string): string {
  return RECIPE_LABELS[recipeId] ?? recipeId;
}

export function steamUnit(amount: number, resourceId: string): string {
  const name = steamResourceName(resourceId).toLowerCase();
  const plural = /ingot$/i.test(resourceId) && String(amount) !== "1" ? "s" : "";
  return `${amount} ${name}${plural}`;
}

export function steamRecipeNoun(recipeId: string): string {
  const recipe = steamContent.recipes.find((entry) => entry.id === recipeId);
  if (recipe === undefined) return recipeId;
  const output = Object.keys(recipe.outputs)[0];
  if (output !== undefined) return steamResourceName(output);
  const station = recipe.installsStationId;
  if (station !== undefined) return STATION_ROW_NAMES[station] ?? stationLabel(station);
  return steamRecipeLabel(recipeId);
}

const STEAM_PROCESSOR_ID = "steam-processor";

const NUMBER_WORDS: Readonly<Record<number, string>> = {
  1: "One",
  2: "Two",
  3: "Three",
  4: "Four",
  5: "Five",
  6: "Six",
  7: "Seven",
  8: "Eight",
  9: "Nine",
  10: "Ten",
};

function processorMachineDef(): MachineDef | null {
  return steamContent.machines.find((machine) => machine.id === STEAM_PROCESSOR_ID) ?? null;
}

function processorBatchRecipe(): RecipeDef | null {
  const machine = processorMachineDef();
  return machine === null ? null : batchRecipeOf(steamContent, machine);
}

function numberWord(value: number): string {
  return NUMBER_WORDS[value] ?? String(value);
}

function utilityDisplayName(utilityId: string): string {
  return utilityId.charAt(0).toUpperCase() + utilityId.slice(1);
}

export function steamProcessorExplainer(): string {
  const recipe = processorBatchRecipe();
  const machine = processorMachineDef();
  const input = recipe !== null ? firstEntry(recipe.inputs) : null;
  const output = recipe !== null ? firstEntry(recipe.outputs) : null;
  const demand = machine !== null && machine.utilityDemand !== undefined ? firstEntry(machine.utilityDemand) : null;
  if (recipe === null || input === null || output === null || demand === null) return "";
  return `${steamRecipeLabel(recipe.id)} uses ${steamUnit(input[1].toNumber(), input[0])} and ${demand[1].toString()} ${utilityDisplayName(demand[0])} per second for ${recipe.durationTicks} productive seconds. Output is ${steamUnit(output[1].toNumber(), output[0])}.`;
}

export function steamProofSummary(): string {
  for (const goal of steamContent.goals) {
    const event = goal.events.find(
      (candidate): candidate is Extract<GoalEvent, { kind: "proof" }> => candidate.kind === "proof",
    );
    if (event === undefined) continue;
    const ingot = firstEntry(event.output);
    if (ingot === null) return "";
    return `${numberWord(event.batches)} consecutive repeat batches deposited ${steamUnit(ingot[1].toNumber(), ingot[0])} in ${event.ticks} productive seconds.`;
  }
  return "";
}

export function steamProcessorInputDisplayName(): string {
  const recipe = processorBatchRecipe();
  const input = recipe !== null ? firstEntry(recipe.inputs) : null;
  if (input === null) return "";
  return VEIN_MATERIAL_NAMES.get(input[0]) ?? steamResourceName(input[0]);
}

export function steamProcessorItemName(): string {
  return steamProcessorInputDisplayName().toLowerCase();
}

export function steamProcessorDurationTicks(): number {
  return processorBatchRecipe()?.durationTicks ?? 0;
}

export function steamJumpLabel(target: SteamJumpTarget): string {
  const id = target.controlId;
  if (id === "manual-current") return "View active batch";
  if (id.startsWith("reserve-")) return "Adjust fuel reserve";
  if (id === "toggle-steam-boiler") return "Go to boiler control";
  if (id === "toggle-steam-processor") return "Go to processor control";
  if (id === "run-steam-processor") return "Go to Steam processor";
  if (id === "repeat-steam-processor") return "Go to Repeat";
  if (id.startsWith("gather-")) return steamSourceLabel(id.slice(7));
  if (id.startsWith("recipe-")) return steamRecipeLabel(id.slice(7));
  return "Go to control";
}

export function controlTab(content: SteamContent, controlId: string): SteamTabId {
  if (controlId.startsWith("gather-")) {
    const source = content.sources.find((s) => `gather-${s.id}` === controlId);
    if (source !== undefined) return source.tab.toLowerCase() as SteamTabId;
  }
  if (controlId === "recipe-build-boiler") return "power";
  if (controlId === "recipe-build-processor") return "tower";
  if (controlId.startsWith("recipe-")) return "workshop";
  if (controlId.includes("steam-boiler")) return "power";
  if (controlId.includes("steam-processor")) return "tower";
  return "workshop";
}

function sourceTab(source: SourceDef): SteamTabId {
  return source.tab.toLowerCase() as SteamTabId;
}

function sourceVerb(sourceId: string): string {
  if (sourceId === "forest-wood") return "Cut";
  if (sourceId === "mine-stone") return "Collect";
  if (sourceId === "spring-water") return "Draw";
  if (sourceId === "forest-sand") return "Collect";
  if (sourceId === "field-scavenge") return "Scavenge";
  return "Mine";
}

export function steamRecipeVerb(recipeId: string): string {
  if (recipeId.startsWith("build-")) return "Build";
  if (recipeId.startsWith("smelt-")) return "Smelt";
  if (recipeId.startsWith("alloy-")) return "Alloy";
  if (recipeId === "make-charcoal") return "Make";
  if (recipeId.startsWith("fire-")) return "Fire";
  if (recipeId.startsWith("grind-")) return "Grind";
  if (recipeId === "lathe-pulp") return "Turn";
  if (recipeId === "coke-oven-coke") return "Bake";
  if (recipeId === "pbf-smelt-iron") return "Smelt";
  return "Craft";
}

function recipeCompleteLabel(recipe: RecipeDef): string | null {
  if (recipe.installsStationId !== undefined) return "Built";
  if (recipe.oneTime === true) return "Crafted";
  return null;
}

function firstEntry(map: Readonly<Record<string, Decimal>>): [string, Decimal] | null {
  const entries = Object.entries(map);
  return entries.length > 0 ? [entries[0][0], entries[0][1]] : null;
}

export function held(
  state: { inventory: Readonly<Record<string, Decimal>> } | null | undefined,
  resourceId: string,
): Decimal {
  return state?.inventory[resourceId] ?? ZERO;
}

function fuelAlt(def: MachineDef, ms: SteamMachineState | undefined) {
  const alts = def.fuelAlternatives ?? [];
  return alts.find((f) => f.resourceId === ms?.selectedFuel) ?? alts[0];
}

export function steamInputJumpTarget(content: SteamContent, resourceId: string): SteamJumpTarget | null {
  const source = content.sources.find((s) => s.gain[resourceId] !== undefined);
  if (source !== undefined) {
    return { tab: sourceTab(source), controlId: `gather-${source.id}` };
  }
  const recipe = content.recipes.find((r) => r.outputs[resourceId] !== undefined);
  if (recipe !== undefined) {
    const controlId = `recipe-${recipe.id}`;
    return { tab: controlTab(content, controlId), controlId };
  }
  return null;
}

function inputJump(ctx: SelectorContext, resourceId: string): SteamJumpTarget | null {
  return steamInputJumpTarget(ctx.content, resourceId);
}

function eventTarget(event: GoalEvent): number {
  return event.kind === "proof" ? event.batches : event.target;
}

function eventProgress(state: SteamState, goal: GoalDef, index: number): number {
  const event = goal.events[index];
  if (event.kind === "proof") return state.proof.batches;
  return state.counters[`${goal.id}#${index}`] ?? 0;
}

function goalProgress(state: SteamState, goal: GoalDef): { current: number; target: number } {
  let current = 0;
  let target = 0;
  goal.events.forEach((event, index) => {
    target += eventTarget(event);
    current += Math.min(eventProgress(state, goal, index), eventTarget(event));
  });
  return { current, target };
}

function installRecipeId(content: SteamContent, stationId: string): string | null {
  return content.recipes.find((recipe) => recipe.installsStationId === stationId)?.id ?? null;
}

function installRecipeJump(ctx: SelectorContext, stationId: string): SteamJumpTarget | null {
  const recipeId = installRecipeId(ctx.content, stationId);
  if (recipeId === null) return null;
  const controlId = `recipe-${recipeId}`;
  return { tab: controlTab(ctx.content, controlId), controlId };
}

export function eventControlId(content: SteamContent, event: GoalEvent): string | null {
  if (event.kind === "gather") return `gather-${event.sourceId}`;
  if (event.kind === "install") {
    const recipeId = installRecipeId(content, event.stationId);
    return recipeId === null ? null : `recipe-${recipeId}`;
  }
  if (event.kind === "smelt") return "furnace-start";
  if (event.kind === "pickaxe") return `craft-pickaxe-${event.tier}`;
  if (event.kind === "recipe") {
    const machine = content.machines.find(
      (entry) => entry.behavior === "batch" && entry.allowedRecipeIds.includes(event.recipeId),
    );
    return machine !== undefined ? `run-${machine.id}` : `recipe-${event.recipeId}`;
  }
  return null;
}

function eventJump(ctx: SelectorContext, goal: GoalDef, event: GoalEvent): SteamJumpTarget | null {
  if (event.kind === "proof") {
    return ctx.state.facts[goal.id] === true
      ? { tab: "tower", controlId: "run-steam-processor" }
      : { tab: "tower", controlId: "repeat-steam-processor" };
  }
  const controlId = eventControlId(ctx.content, event);
  return controlId === null ? null : { tab: controlTab(ctx.content, controlId), controlId };
}

function goalJump(ctx: SelectorContext, goalId: string): SteamJumpTarget | null {
  const goal = ctx.content.goals.find((g) => g.id === goalId);
  if (goal === undefined) return null;
  for (let index = 0; index < goal.events.length; index += 1) {
    const event = goal.events[index];
    if (eventProgress(ctx.state, goal, index) >= eventTarget(event)) continue;
    return eventJump(ctx, goal, event);
  }
  return null;
}

function describeGate(ctx: SelectorContext, req: Requirement): { gateLabel: string; gateJump: SteamJumpTarget | null } {
  if (req.kind === "fact") {
    return { gateLabel: questTitle(req.id), gateJump: goalJump(ctx, req.id) };
  }
  if (req.kind === "installed") {
    const jump = installRecipeJump(ctx, req.stationId);
    const recipeId = installRecipeId(ctx.content, req.stationId);
    return {
      gateLabel: recipeId !== null ? steamRecipeLabel(recipeId) : req.stationId,
      gateJump: jump,
    };
  }
  if (req.kind === "legacy-access") return { gateLabel: "compatible v21 ore access", gateJump: null };
  if (req.kind === "pickaxe-tier") {
    const pick = veinContent.pickaxes.find((entry) => entry.tier === req.minTier);
    return { gateLabel: pick?.name ?? "pickaxe", gateJump: null };
  }
  const terms = req.kind === "all" || req.kind === "any" ? req.terms : [];
  for (const term of terms) {
    if (!requirementMet(ctx.state, term)) return describeGate(ctx, term);
  }
  return { gateLabel: "", gateJump: null };
}

function sourceAction(ctx: SelectorContext, source: SourceDef): SteamActionView {
  const gain = firstEntry(source.gain);
  const resourceId = gain?.[0] ?? "";
  const qty = gain?.[1] ?? ZERO;
  const gainEntries = Object.entries(source.gain);
  const base = {
    id: `gather-${source.id}`,
    kind: "row" as const,
    label: SOURCE_LABELS[source.id] ?? source.id,
    verb: sourceVerb(source.id),
    completeLabel: null,
    command: { kind: "gather" as const, sourceId: source.id },
    visible: true,
    inputsText:
      gainEntries.length === 1
        ? `+${qty.toString()} per action`
        : gainEntries.map(([id, amount]) => `+${amount.toString()} ${steamResourceName(id).toLowerCase()}`).join(" · "),
    outputsText: `${held(ctx.state, resourceId).toString()} held`,
  };
  if (!requirementMet(ctx.state, source.requirement)) {
    const gate = describeGate(ctx, source.requirement);
    return {
      ...base,
      state: "locked",
      blocker: { reason: "locked", args: { gateLabel: gate.gateLabel }, jump: gate.gateJump },
    };
  }
  return { ...base, state: "ready", blocker: null };
}

function recipeAction(ctx: SelectorContext, recipe: RecipeDef): SteamActionView {
  const installId = recipe.installsStationId;
  const complete =
    (installId !== undefined && installationFull(ctx.state, ctx.content, installId)) ||
    (recipe.oneTime === true && (recipe.emitsFactIds ?? []).some((id) => ctx.state.facts[id] === true));
  const inputsText = Object.entries(recipe.inputs)
    .map(([res, count]) => `${steamResourceName(res)} ${held(ctx.state, res).toString()}/${count.toString()}`)
    .join(" · ");
  const outputQty = firstEntry(recipe.outputs)?.[1].toString();
  const outputsText =
    recipe.durationTicks > 0
      ? `+${outputQty ?? "0"} · ${recipe.durationTicks} s`
      : outputQty !== undefined
        ? `+${outputQty}`
        : recipe.stationId === "workbench"
          ? ""
          : recipe.emitsFactIds !== undefined
            ? "Permanent · instant"
            : "Instant";
  const base = {
    id: `recipe-${recipe.id}`,
    kind: "row" as const,
    label: RECIPE_LABELS[recipe.id] ?? recipe.id,
    verb: steamRecipeVerb(recipe.id),
    completeLabel: recipeCompleteLabel(recipe),
    command: { kind: "startRecipe" as const, recipeId: recipe.id },
    visible: true,
    inputsText,
    outputsText,
  };
  if (complete) {
    return { ...base, state: "complete", blocker: { reason: "already-installed", args: {}, jump: null } };
  }
  if (!requirementMet(ctx.state, recipe.requirement)) {
    const gate = describeGate(ctx, recipe.requirement);
    return {
      ...base,
      state: "locked",
      blocker: { reason: "locked", args: { gateLabel: gate.gateLabel }, jump: gate.gateJump },
    };
  }
  const busy = recipe.stationId === "furnace"
    ? ctx.state.furnaces.some((slot, index) => !slot && !ctx.state.furnaceWork[index]?.fire) ? null : ctx.state.furnaces.find(slot => slot) ?? { ticksRemaining: 1 }
    : ctx.state.manualBatch;
  if (recipe.durationTicks > 0 && busy) {
    return {
      ...base,
      state: "busy",
      blocker: {
        reason: "busy",
        args: { scope: "furnace", ticksRemaining: busy.ticksRemaining },
        jump: { tab: "workshop", controlId: "manual-current" },
      },
    };
  }
  for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
    if (held(ctx.state, resourceId).lt(qty)) {
      return {
        ...base,
        state: "locked",
        blocker: {
          reason: "missing-input",
          args: { resourceId, count: qty.sub(held(ctx.state, resourceId)).toNumber() },
          jump: inputJump(ctx, resourceId),
        },
      };
    }
  }
  for (const toolId of recipe.tools ?? []) {
    if (held(ctx.state, toolId).lt(1)) {
      return {
        ...base,
        state: "locked",
        blocker: {
          reason: "missing-input",
          args: { resourceId: toolId, count: 1 },
          jump: inputJump(ctx, toolId),
        },
      };
    }
  }
  if (recipe.stationId === "furnace" && recipe.durationTicks > 0) {
    const fuel = furnaceFuelSpend(ctx.state, ctx.content);
    if (fuel !== null && held(ctx.state, fuel.resourceId).lt(fuel.amount)) {
      return {
        ...base,
        state: "locked",
        blocker: {
          reason: "missing-input",
          args: { resourceId: fuel.resourceId, count: fuel.amount.sub(held(ctx.state, fuel.resourceId)).toNumber() },
          jump: inputJump(ctx, fuel.resourceId),
        },
      };
    }
  }
  return { ...base, state: "ready", blocker: null };
}

function boilerToggleAction(ctx: SelectorContext): SteamActionView {
  const ms = ctx.state.machines["steam-boiler"];
  const enabled = ms?.enabled === true;
  return {
    id: "toggle-steam-boiler",
    kind: "control",
    label: enabled ? "Pause boiler" : "Enable boiler",
    verb: enabled ? "Pause boiler" : "Enable boiler",
    completeLabel: null,
    command: { kind: "toggleMachine", machineId: "steam-boiler" },
    state: enabled ? "ready" : "paused",
    blocker: null,
    visible: ms?.installed === true,
    inputsText: "",
    outputsText: "",
  };
}

function runAction(ctx: SelectorContext): SteamActionView {
  const ms = ctx.state.machines["steam-processor"];
  const boilerInstalled = ctx.state.machines["steam-boiler"]?.installed === true;
  const processorInstalled = ms?.installed === true;
  const mode = ms?.runMode ?? "off";
  const base = {
    id: "run-steam-processor",
    kind: "control" as const,
    label: "Run one batch",
    verb: "Run one batch",
    completeLabel: null,
    command: { kind: "runMachine" as const, machineId: "steam-processor", mode: "once" as const },
    visible: true,
    inputsText: "",
    outputsText: "",
  };
  if (!boilerInstalled || !processorInstalled) {
    const jump = !boilerInstalled
      ? { tab: "power" as const, controlId: "recipe-build-boiler" }
      : { tab: "tower" as const, controlId: "recipe-build-processor" };
    return {
      ...base,
      state: "locked",
      blocker: { reason: "locked", args: { gateLabel: "both Steam machines" }, jump },
    };
  }
  if (mode !== "off") {
    return { ...base, state: "busy", blocker: { reason: "busy", args: { scope: "machine" }, jump: null } };
  }
  return { ...base, state: "ready", blocker: null };
}

function repeatAction(ctx: SelectorContext): SteamActionView {
  const ms = ctx.state.machines["steam-processor"];
  const mode = ms?.runMode ?? "off";
  return {
    id: "repeat-steam-processor",
    kind: "control",
    label: "Repeat batches",
    verb: "Repeat batches",
    completeLabel: null,
    command: { kind: "runMachine", machineId: "steam-processor", mode: "repeat" },
    state: mode !== "off" ? "busy" : "ready",
    blocker: mode !== "off" ? { reason: "busy", args: { scope: "machine" }, jump: null } : null,
    visible: ctx.state.facts["q-first-steam"] === true,
    inputsText: "",
    outputsText: "",
  };
}

function toggleProcessorAction(ctx: SelectorContext): SteamActionView {
  const ms = ctx.state.machines["steam-processor"];
  const mode = ms?.runMode ?? "off";
  const enabled = ms?.enabled === true;
  return {
    id: "toggle-steam-processor",
    kind: "control",
    label: enabled ? "Pause processor" : "Resume processor",
    verb: enabled ? "Pause processor" : "Resume processor",
    completeLabel: null,
    command: { kind: "toggleMachine", machineId: "steam-processor" },
    state: enabled ? "ready" : "paused",
    blocker: null,
    visible: mode !== "off",
    inputsText: "",
    outputsText: "",
  };
}

function stopAction(ctx: SelectorContext): SteamActionView {
  const ms = ctx.state.machines["steam-processor"];
  return {
    id: "stop-repeat-steam-processor",
    kind: "control",
    label: "Finish current batch",
    verb: "Finish current batch",
    completeLabel: null,
    command: { kind: "stopRepeat", machineId: "steam-processor" },
    state: "ready",
    blocker: null,
    visible: (ms?.runMode ?? "off") === "repeat",
    inputsText: "",
    outputsText: "",
  };
}

function machineBlockerView(
  ctx: SelectorContext,
  def: MachineDef,
  ms: SteamMachineState | undefined,
  reason: BlockReason,
): SteamBlockerView {
  switch (reason) {
    case "disabled":
      return { reason, args: {}, jump: null };
    case "no-order":
      return { reason, args: { behavior: def.behavior }, jump: null };
    case "no-water": {
      const entry = firstEntry(def.perTickInputs ?? {});
      return {
        reason,
        args: entry !== null ? { amount: entry[1].toNumber() } : {},
        jump: entry !== null ? inputJump(ctx, entry[0]) : null,
      };
    }
    case "no-fuel": {
      const alt = fuelAlt(def, ms);
      if (alt === undefined) return { reason, args: {}, jump: null };
      return {
        reason,
        args: { resourceId: alt.resourceId, count: alt.amount.sub(held(ctx.state, alt.resourceId)).toNumber() },
        jump: inputJump(ctx, alt.resourceId),
      };
    }
    case "fuel-reserved": {
      const alt = fuelAlt(def, ms);
      if (alt === undefined) return { reason, args: {}, jump: null };
      const reserve = ms?.reserve ?? 0;
      const controlId = `reserve-${def.id}`;
      return {
        reason,
        args: {
          resourceId: alt.resourceId,
          count: d(reserve).add(alt.amount).sub(held(ctx.state, alt.resourceId)).toNumber(),
          reserve,
        },
        jump: { tab: controlTab(ctx.content, controlId), controlId },
      };
    }
    case "insufficient-utility":
      return { reason, args: {}, jump: null };
    case "locked": {
      const recipe = batchRecipeOf(ctx.content, def);
      if (recipe !== null && !requirementMet(ctx.state, recipe.requirement)) {
        const gate = describeGate(ctx, recipe.requirement);
        return { reason, args: { gateLabel: gate.gateLabel }, jump: gate.gateJump };
      }
      return { reason, args: { gateLabel: RECIPE_LABELS[def.id] ?? def.id }, jump: null };
    }
    case "missing-input": {
      const recipe = batchRecipeOf(ctx.content, def);
      if (recipe !== null) {
        for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
          if (held(ctx.state, resourceId).lt(qty)) {
            return {
              reason,
              args: { resourceId, count: qty.sub(held(ctx.state, resourceId)).toNumber() },
              jump: inputJump(ctx, resourceId),
            };
          }
        }
      }
      return { reason, args: {}, jump: null };
    }
    default:
      return { reason, args: {}, jump: null };
  }
}

function machineView(ctx: SelectorContext, def: MachineDef): SteamMachineView {
  const ms = ctx.state.machines[def.id];
  const installed = ms?.installed === true;
  let displayBlocker: SteamBlockerView | null = null;
  if (!installed) {
    const jump = installRecipeJump(ctx, def.id);
    const recipeId = installRecipeId(ctx.content, def.id);
    displayBlocker = {
      reason: "locked",
      args: { gateLabel: recipeId !== null ? steamRecipeLabel(recipeId) : def.id },
      jump,
    };
  } else {
    const reason = ctx.plan.machineBlockers[def.id] ?? null;
    if (reason !== null) displayBlocker = machineBlockerView(ctx, def, ms, reason);
  }
  return {
    installed,
    enabled: ms?.enabled === true,
    runMode: ms?.runMode ?? "off",
    selectedFuel: ms?.selectedFuel ?? null,
    reserve: ms?.reserve ?? 0,
    paidBurnTicks: ms?.paidBurnTicks ?? 0,
    displayBlocker,
  };
}

function legacyRates(state: SteamState): SteamLegacyRatesView {
  const gen = miningContent.generators[0];
  const rates = legacyTickRates(state);
  if (rates === null) {
    return {
      fuelOreId: gen?.fuelOreId ?? "coal",
      fuelBurned: ZERO,
      power: ZERO,
      science: ZERO,
      fleets: [],
    };
  }
  return {
    fuelOreId: rates.fuelOreId,
    fuelBurned: rates.fuelBurned,
    power: rates.power,
    science: rates.science,
    fleets: rates.fleets.map((fleet) => ({ oreId: fleet.oreId, owned: fleet.owned, rate: fleet.rate })),
  };
}

export function selectSteamView(state: SteamState, content: SteamContent, tab: SteamTabId): SteamViewModel {
  const plan = allocateUtilities(state, content);
  const machineViews: Record<string, SteamMachineView> = {};
  const ctx: SelectorContext = { state, content, plan, machineViews };
  for (const def of content.machines) {
    machineViews[def.id] = machineView(ctx, def);
  }
  const supplyDef = content.machines.find((m) => m.behavior === "supply");
  for (const def of content.machines) {
    const view = machineViews[def.id];
    if (view.displayBlocker?.reason === "insufficient-utility" && supplyDef !== undefined) {
      view.displayBlocker = {
        ...view.displayBlocker,
        args: { ...view.displayBlocker.args, supplyMachineId: supplyDef.id },
        jump: machineViews[supplyDef.id]?.displayBlocker?.jump ?? null,
      };
    }
  }

  const actions: SteamActionView[] = [];
  for (const source of content.sources) {
    if (sourceTab(source) !== tab) continue;
    if (source.id === "mine-gold" && state.legacy === undefined) continue;
    actions.push(sourceAction(ctx, source));
  }
  for (const recipe of content.recipes) {
    if (recipe.id === "smelt-batch") continue;
    if (content.machines.some((m) => m.behavior === "batch" && m.allowedRecipeIds.includes(recipe.id))) continue;
    if (controlTab(content, `recipe-${recipe.id}`) !== tab) continue;
    actions.push(recipeAction(ctx, recipe));
  }
  if (tab === "power" && state.machines["steam-boiler"]?.installed === true) {
    actions.push(boilerToggleAction(ctx));
  }
  if (tab === "tower") {
    actions.push(runAction(ctx), repeatAction(ctx), toggleProcessorAction(ctx), stopAction(ctx));
  }

  const reserves: Record<string, Decimal> = {};
  for (const reservation of plan.reservations) {
    reserves[reservation.resourceId] = (reserves[reservation.resourceId] ?? ZERO).add(reservation.amount);
  }
  const net: Record<string, Decimal> = {};
  const addNet = (resourceId: string, qty: Decimal): void => {
    net[resourceId] = (net[resourceId] ?? ZERO).add(qty);
  };
  const netSmeltables = furnaceSmeltables(content);
  for (const load of Object.values(state.furnaceWork)) {
    const ore = Object.keys(load.ores)[0];
    const entry = ore !== undefined ? netSmeltables[ore] : undefined;
    if (load.fire && entry !== undefined) addNet(entry.outputId, entry.perUnit);
  }
  for (const manual of [state.manualBatch, ...state.furnaces]) {
    if (!manual) continue;
    const recipe = content.recipes.find((r) => r.id === manual.recipeId);
    if (recipe !== undefined && recipe.durationTicks > 0) {
      for (const [resourceId, qty] of Object.entries(recipe.outputs)) {
        addNet(resourceId, qty.div(d(recipe.durationTicks)));
      }
    }
  }
  for (const machineId of plan.grantedMachineIds) {
    const def = content.machines.find((m) => m.id === machineId);
    if (def === undefined) continue;
    const ms = state.machines[machineId];
    if (def.behavior === "supply") {
      for (const [resourceId, qty] of Object.entries(def.perTickInputs ?? {})) {
        addNet(resourceId, qty.neg());
      }
      const alt = fuelAlt(def, ms);
      if (alt !== undefined) addNet(alt.resourceId, alt.amount.div(d(alt.paidTicks)).neg());
    } else if (def.behavior === "batch" && ms?.batchRecipeId !== null) {
      const recipe = content.recipes.find((r) => r.id === ms.batchRecipeId);
      if (recipe !== undefined && recipe.durationTicks > 0) {
        for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
          addNet(resourceId, qty.div(d(recipe.durationTicks)).neg());
        }
        for (const [resourceId, qty] of Object.entries(recipe.outputs)) {
          addNet(resourceId, qty.div(d(recipe.durationTicks)));
        }
      }
    }
  }
  const legacy = state.legacy;
  const legacyView = legacy !== undefined ? legacyRates(state) : null;
  if (legacyView !== null && legacy?.enabled === true) {
    addNet(legacyView.fuelOreId, legacyView.fuelBurned.neg());
    for (const fleet of legacyView.fleets) addNet(fleet.oreId, fleet.rate);
  }
  const stockRows: SteamStockRow[] = Object.keys(state.inventory)
    .filter((resourceId) => legacy !== undefined || (resourceId !== "gold" && resourceId !== "science"))
    .filter((resourceId) => held(state, resourceId).gt(ZERO))
    .map((resourceId) => {
      const available = held(state, resourceId);
      const reserved = reserves[resourceId] ?? ZERO;
      const rate = net[resourceId] ?? ZERO;
      return {
        resourceId,
        name: VEIN_MATERIAL_NAMES.get(resourceId) ?? steamResourceName(resourceId),
        available: available.toString(),
        reserved: reserved.gt(ZERO) ? `${reserved.toString()} reserved` : "",
        net: rate.gt(ZERO) || rate.lt(ZERO) ? `${rate.gt(ZERO) ? "+" : ""}${Number(rate.toFixed(2))}/s` : "",
      };
    });

  const goals: SteamGoalView[] = [];
  for (const goal of content.goals) {
    if (!requirementMet(state, goal.prerequisite)) continue;
    const progress = goalProgress(state, goal);
    const complete = state.facts[goal.id] === true;
    goals.push({
      id: goal.id,
      title: questTitle(goal.id),
      complete,
      current: progress.current,
      target: progress.target,
      isProof: goal.events.some((event) => event.kind === "proof"),
      jump: goalJump(ctx, goal.id),
    });
  }

  const activeBatches: SteamBatchView[] = [];
  for (const manualSlot of [state.manualBatch, ...state.furnaces]) {
    if (!manualSlot) continue;
    const recipe = content.recipes.find((r) => r.id === manualSlot.recipeId);
    if (recipe !== undefined) {
      activeBatches.push({
        machineId: recipe.stationId,
        recipeId: recipe.id,
        ticksRemaining: manualSlot.ticksRemaining,
        durationTicks: recipe.durationTicks,
        paused: false,
      });
    }
  }
  for (const def of content.machines) {
    const ms = state.machines[def.id];
    if (def.behavior !== "batch" || ms === undefined || ms.batchRecipeId === null) continue;
    const recipe = content.recipes.find((r) => r.id === ms.batchRecipeId);
    if (recipe === undefined) continue;
    activeBatches.push({
      machineId: def.id,
      recipeId: recipe.id,
      ticksRemaining: ms.batchTicksRemaining,
      durationTicks: recipe.durationTicks,
      paused: machineViews[def.id]?.displayBlocker != null,
    });
  }

  const proofGoal = content.goals.find((goal) => goal.events.some((event) => event.kind === "proof"));
  const proofEvent = proofGoal?.events.find((event) => event.kind === "proof");
  const proof: SteamProofView = {
    ticks: state.proof.ticks,
    ticksTarget: proofEvent !== undefined && proofEvent.kind === "proof" ? proofEvent.ticks : 0,
    batches: state.proof.batches,
    batchesTarget: proofEvent !== undefined && proofEvent.kind === "proof" ? proofEvent.batches : 0,
    won: proofGoal !== undefined && state.facts[proofGoal.id] === true,
  };

  return {
    tab,
    actions,
    stockRows,
    utilityRows: plan.utilities.map((utility) => ({
      utilityId: utility.utilityId,
      supply: utility.supply,
      request: utility.request,
      allocated: utility.allocated,
      unused: utility.unused,
    })),
    goals,
    goalCount: content.goals.length,
    activeBatches,
    proof,
    machineViews,
    legacyRates: legacyView,
    recovery: null,
  };
}

export type QuestBookStatus = "completed" | "available" | "locked";

export interface QuestBookObjective {
  label: string;
  current: number;
  target: number;
  met: boolean;
  jump: SteamJumpTarget | null;
}

function questJump(event: GoalEvent): SteamJumpTarget | null {
  if (event.kind !== "install" && event.kind !== "recipe" && event.kind !== "pickaxe") return null;
  const controlId = eventControlId(steamContent, event);
  return controlId === null ? null : { tab: controlTab(steamContent, controlId), controlId };
}

export function questChapterOrder(chapterName: string): number {
  const index = QUEST_CHAPTERS.findIndex((entry) => entry.name === chapterName);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export interface QuestBookEntry {
  id: string;
  status: QuestBookStatus;
  objectives: readonly QuestBookObjective[];
  requiredTitles: readonly string[];
}

function factTermIds(req: Requirement): string[] {
  if (req.kind === "fact") return [req.id];
  if (req.kind === "all" || req.kind === "any") return req.terms.flatMap(factTermIds);
  return [];
}

function questObjectives(state: SteamState, quest: QuestDef): QuestBookObjective[] {
  const goal: GoalDef = {
    id: quest.id,
    prerequisite: quest.prerequisite,
    events: questEvents(quest),
  };
  const rows: QuestBookObjective[] = [];
  const proofSeen = new Map<GoalEvent, number>();
  for (const objective of quest.objectives) {
    const event = objective.event;
    if (event.kind !== "proof") {
      const index = goal.events.indexOf(event);
      const current = eventProgress(state, goal, index);
      const target = eventTarget(event);
      rows.push({ label: objective.label, current, target, met: current >= target, jump: questJump(event) });
      continue;
    }
    const occurrence = proofSeen.get(event) ?? 0;
    proofSeen.set(event, occurrence + 1);
    if (occurrence === 0) {
      const current = state.proof.batches;
      const target = event.batches;
      rows.push({ label: objective.label, current, target, met: current >= target, jump: questJump(event) });
    } else if (occurrence === 1) {
      const current = state.proof.ticks;
      const target = event.ticks;
      rows.push({ label: objective.label, current, target, met: current >= target, jump: questJump(event) });
    } else {
      const ingot = firstEntry(event.output);
      if (ingot === null) continue;
      const [resourceId, targetQty] = ingot;
      const current = (state.proof.output[resourceId] ?? ZERO).toNumber();
      const target = targetQty.toNumber();
      rows.push({ label: objective.label, current, target, met: current >= target, jump: questJump(event) });
    }
  }
  return rows;
}

export type AdminCategory = "resources" | "materials" | "stations" | "pickaxes" | "quests";

export interface AdminCatalogEntry {
  id: string;
  label: string;
  category: AdminCategory;
  owned: boolean;
  ownedText: string;
  chapter?: string;
}

export interface AdminCategoryGroup {
  id: AdminCategory;
  label: string;
  entries: readonly AdminCatalogEntry[];
}

export type AdminCatalog = readonly AdminCategoryGroup[];

function stationLabel(stationId: string): string {
  return stationId
    .split("-")
    .map((part, index) => (index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function selectAdminCatalog(steam: SteamState, vein: VeinState): AdminCatalog {
  const held = (resourceId: string): { owned: boolean; ownedText: string } => {
    const ownedText = formatInt(steam.inventory[resourceId] ?? ZERO);
    return { owned: ownedText !== "0", ownedText };
  };
  return [
    {
      id: "resources",
      label: "Resources",
      entries: steamContent.resources.map((resourceId) => ({
        id: resourceId,
        label: steamResourceName(resourceId),
        category: "resources" as const,
        ...held(resourceId),
      })),
    },
    {
      id: "materials",
      label: "Vein Materials",
      entries: veinContent.materials.map((material) => ({
        id: material.id,
        label: material.displayName,
        category: "materials" as const,
        ...held(material.id),
      })),
    },
    {
      id: "stations",
      label: "Stations",
      entries: steamContent.machines.map((def) => {
        const installed = steam.machines[def.id]?.installed === true;
        return {
          id: def.id,
          label: stationLabel(def.id),
          category: "stations" as const,
          owned: installed,
          ownedText: installed ? "Installed" : "Not installed",
        };
      }),
    },
    {
      id: "pickaxes",
      label: "Pickaxes",
      entries: veinContent.pickaxes.map((pickaxe) => {
        const owned = vein.pickaxesOwned.includes(pickaxe.tier);
        return {
          id: `pickaxe-${pickaxe.tier}`,
          label: pickaxe.name,
          category: "pickaxes" as const,
          owned,
          ownedText: owned ? "Owned" : "Not owned",
        };
      }),
    },
    {
      id: "quests",
      label: "Quests",
      entries: QUESTS.map((quest) => {
        const owned = steam.facts[quest.id] === true;
        return {
          id: quest.id,
          label: quest.title,
          category: "quests" as const,
          owned,
          ownedText: owned ? "Completed" : "Not completed",
          chapter: quest.chapter,
        };
      }),
    },
  ];
}

export function selectQuestBook(state: SteamState): readonly QuestBookEntry[] {
  return QUESTS.map((quest) => {
    const completed = state.facts[quest.id] === true;
    const unlocked = requirementMet(state, quest.prerequisite);
    const status: QuestBookStatus = completed ? "completed" : unlocked ? "available" : "locked";
    const requiredTitles =
      status === "locked"
        ? factTermIds(quest.prerequisite)
            .filter((termId) => state.facts[termId] !== true)
            .map((termId) => questTitle(termId))
        : [];
    return { id: quest.id, status, objectives: questObjectives(state, quest), requiredTitles };
  });
}

export interface FurnaceFuelView {
  resourceId: string;
  name: string;
  orePerUnitText: string;
  heldText: string;
}

export interface FurnaceUnitPlanView {
  fuelId: string;
  unitsText: string;
  orePerUnitText: string;
  heldText: string;
  hasHeld: boolean;
}

export interface FurnaceUnitView {
  status: "Working" | "Out of fuel" | "Idle";
  unitFuel: string | null;
  oreCount: string;
  ores: { oreId: string; name: string; amountText: string }[];
  nextIngotId: string | null;
  hasFire: boolean;
  fireSmelted: string | null;
  capacityText: string;
  legacy: { label: string; ticks: number } | null;
  plan: FurnaceUnitPlanView | null;
  remainingText: string;
  hasRemaining: boolean;
  hasShortage: boolean;
  shortageText: string;
  canStart: boolean;
  freshStart: boolean;
  loaded: boolean;
  hasLoadedOre: boolean;
}

export interface FurnaceWorkbenchView {
  installed: number;
  working: number;
  shared: string | undefined;
  owned: FurnaceFuelView[];
  units: FurnaceUnitView[];
  rows: { itemId: string; outputId: string }[];
}

function oreCountLabel(count: Decimal): string {
  if (count.eq(ZERO)) return "0";
  return `${count.toString()} ${count.eq(ONE) ? "ore" : "ores"}`;
}

export function selectFurnaceView(state: SteamState, content: SteamContent = steamContent): FurnaceWorkbenchView {
  const fuels = furnaceFuels(content);
  const smeltables = furnaceSmeltables(content);
  const installed = state.furnaces.length;
  const shared = state.machines.furnace?.selectedFuel ?? fuels[0]?.resourceId;
  const owned = fuels
    .filter((fuel) => held(state, fuel.resourceId).gt(ZERO))
    .map((fuel) => ({
      resourceId: fuel.resourceId,
      name: steamResourceName(fuel.resourceId),
      orePerUnitText: fuel.orePerUnit.toString(),
      heldText: held(state, fuel.resourceId).toString(),
    }));
  const units = state.furnaces.map((legacy, index): FurnaceUnitView => {
    const load = furnaceLoad(state, index);
    const count = furnaceOreCount(load);
    const plan = furnaceFuelPlan(state, content, load);
    const capacity = load.fire ? furnaceFireHeatOre(load, fuels) : plan?.capacity ?? ZERO;
    const remaining = count.sub(capacity).max(ZERO);
    const shortage = plan ? plan.units.sub(held(state, plan.fuel.resourceId)).max(ZERO) : ZERO;
    const hasFire = load.fire !== null;
    const hasLegacy = legacy !== null;
    const hasLoadedOre = count.gt(ZERO);
    const nextOre = Object.keys(load.ores)[0];
    return {
      status: hasLegacy || hasFire ? "Working" : load.exhausted ? "Out of fuel" : "Idle",
      unitFuel: load.fuel,
      oreCount: oreCountLabel(count),
      ores: Object.entries(load.ores).map(([oreId, amount]) => ({
        oreId,
        name: steamResourceName(oreId),
        amountText: amount.toString(),
      })),
      nextIngotId: nextOre !== undefined ? smeltables[nextOre]?.outputId ?? null : null,
      hasFire,
      fireSmelted: load.fire?.smelted.toString() ?? null,
      capacityText: capacity.toString(),
      legacy: legacy === null ? null : { label: steamRecipeLabel(legacy.recipeId), ticks: legacy.ticksRemaining },
      plan:
        plan === null
          ? null
          : {
              fuelId: plan.fuel.resourceId,
              unitsText: plan.units.toString(),
              orePerUnitText: plan.fuel.orePerUnit.toString(),
              heldText: held(state, plan.fuel.resourceId).toString(),
              hasHeld: held(state, plan.fuel.resourceId).gt(ZERO),
            },
      remainingText: remaining.toString(),
      hasRemaining: remaining.gt(ZERO),
      hasShortage: shortage.gt(ZERO),
      shortageText: shortage.toString(),
      canStart: !hasFire && !hasLegacy && hasLoadedOre && plan !== null && plan.capacity.gt(ZERO) && shortage.eq(ZERO),
      freshStart: !hasFire && !hasLegacy && count.eq(ZERO),
      loaded: !hasFire && !hasLegacy && hasLoadedOre,
      hasLoadedOre,
    };
  });
  const working = units.filter((unit) => unit.status === "Working").length;
  return {
    installed,
    working,
    shared,
    owned,
    units,
    rows: Object.entries(smeltables)
      .filter(([itemId]) => held(state, itemId).gte(ONE))
      .map(([itemId, entry]) => ({ itemId, outputId: entry.outputId })),
  };
}
