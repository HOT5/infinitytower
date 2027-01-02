import { steamCatalog } from "../../../../content/steam/catalog";
import type { ModuleDescriptor, ModuleContext, ModuleTransition } from "../../registry";
import { validAmounts } from "../stock/stock";
import { handleSteamCommand } from "./commands";
import { productionPhase } from "./production";
import { migrateSteam } from "./migrate";
import type { SteamState } from "./model";
import { createInitialSteamState, steamErrors } from "./state";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validNow(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0;
}

function validId(value: unknown): boolean {
  return typeof value === "string" && value.length > 0;
}

function validOres(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((amount) => Number.isSafeInteger(amount) && (amount as number) >= 1);
}

function validScope(value: unknown): boolean {
  return value === "resources" || value === "materials" || value === "stations" || value === "quests" || value === "all";
}

function validCommand(command: unknown): boolean {
  if (!isRecord(command) || !validNow(command.nowMs) || typeof command.kind !== "string") return false;
  switch (command.kind) {
    case "gather":
      return validId(command.sourceId);
    case "startRecipe":
      return validId(command.recipeId);
    case "startSmeltBatch":
      return validOres(command.ores);
    case "runMachine":
      return validId(command.machineId) && (command.mode === "once" || command.mode === "repeat");
    case "stopRepeat":
    case "toggleMachine":
      return validId(command.machineId);
    case "setFuel":
      return validId(command.machineId) && validId(command.resourceId);
    case "setReserve":
      return validId(command.machineId) && Number.isSafeInteger(command.amount) && (command.amount as number) >= 0;
    case "adjust":
      return validAmounts(command.gain) && validAmounts(command.spend);
    case "adminGrant":
      return validScope(command.scope);
    case "pickaxeCrafted":
      return Number.isSafeInteger(command.tier) && (command.tier as number) >= 0;
    case "tick":
      return true;
    case "loadFurnaceOre":
      return (
        Number.isSafeInteger(command.index) &&
        (command.index as number) >= 0 &&
        validId(command.oreId) &&
        validAmounts({ amount: command.amount })
      );
    case "takeFurnaceOre":
      return Number.isSafeInteger(command.index) && (command.index as number) >= 0 && validId(command.oreId);
    case "setFurnaceFuel":
      return Number.isSafeInteger(command.index) && (command.index as number) >= 0 && (command.resourceId === null || validId(command.resourceId));
    case "startFurnace":
      return Number.isSafeInteger(command.index) && (command.index as number) >= 0;
    case "setAllFurnaceFuel":
      return validId(command.resourceId);
    default:
      return false;
  }
}

export const steamModule: ModuleDescriptor = {
  id: "steam",
  release: "1.0.0",
  hostApi: "^1.0.0",
  stateVersion: 1,
  requires: {},
  optional: { stock: "^1.0.0" },
  packs: [],
  commandSchemas: Object.fromEntries(
    [
      "gather",
      "startRecipe",
      "startSmeltBatch",
      "runMachine",
      "stopRepeat",
      "toggleMachine",
      "setFuel",
      "setReserve",
      "adjust",
      "adminGrant",
      "pickaxeCrafted",
      "tick",
      "loadFurnaceOre",
      "takeFurnaceOre",
      "setFurnaceFuel",
      "startFurnace",
      "setAllFurnaceFuel",
    ].map((kind) => [kind, validCommand]),
  ),
  phases: [productionPhase],
  init(nowMs) {
    return createInitialSteamState(nowMs, steamCatalog);
  },
  migrateOne(raw, fromVersion, nowMs) {
    return migrateSteam(raw, fromVersion, nowMs, steamCatalog);
  },
  validate: steamErrors,
  project(state) {
    return state;
  },
  handleCommand(state, command, context: ModuleContext): ModuleTransition {
    return handleSteamCommand(state as SteamState, command, context, steamCatalog);
  },
};
