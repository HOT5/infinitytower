import { steamCatalog } from "../../../../content/steam/catalog";
import type { VeinCommand } from "../../../model";
import type { ModuleContext, ModuleDescriptor, ModuleTransition } from "../../registry";
import { handleSteamCommand } from "../steam/commands";
import { updateInventory } from "../steam/inventory";
import type { SteamState } from "../steam/model";
import { creditStock, debitStock } from "../stock/stock";
import { veinCatalog } from "../vein/content";
import type { VeinSlice } from "../vein/model";
import { applyVeinCommand } from "../vein/simulation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validVeinCommand(command: unknown): boolean {
  if (!isRecord(command)) return false;
  switch (command.kind) {
    case "discover":
    case "mineBlock":
      return true;
    case "mineVein":
      return Number.isSafeInteger(command.cellIndex) && (command.cellIndex as number) >= 0;
    case "craftPickaxe":
      return Number.isSafeInteger(command.tier) && (command.tier as number) >= 1;
    default:
      return false;
  }
}

function isBridgeCommand(command: unknown): command is { kind: "dispatchVein"; command: VeinCommand } {
  return isRecord(command) && command.kind === "dispatchVein" && validVeinCommand(command.command);
}

function handleBridge(command: unknown, context: ModuleContext): ModuleTransition {
  if (!isBridgeCommand(command)) return { state: null, blockReason: "invalid-command", facts: [] };
  const veinSlice = context.modules.vein as VeinSlice | undefined;
  const steamSlice = context.modules.steam as SteamState | undefined;
  if (veinSlice === undefined || steamSlice === undefined) {
    return { state: null, blockReason: "invalid-command", facts: [] };
  }
  const veinCommand = command.command;
  const result = applyVeinCommand(veinSlice, veinCommand, veinCatalog);
  if (result.blockReason !== null) return { state: null, blockReason: result.blockReason, facts: [] };
  const patches: Record<string, unknown> = { vein: result.state };
  const gain = result.gain ?? {};
  const spend = result.spend ?? {};
  let steam = steamSlice;
  let steamChanged = false;
  let facts: string[] = [];
  if (Object.keys(gain).length > 0 || Object.keys(spend).length > 0) {
    const updated = updateInventory(steam, context, [
      (stock) => debitStock(stock, spend),
      (stock) => creditStock(stock, gain),
    ]);
    if (updated.blockReason !== null) return { state: null, blockReason: updated.blockReason, facts: [] };
    steam = updated.state;
    steamChanged = true;
    if (updated.stock !== null) patches.stock = updated.stock;
  }
  if (veinCommand.kind === "craftPickaxe") {
    const synced = handleSteamCommand(
      steam,
      { kind: "pickaxeCrafted", tier: veinCommand.tier, nowMs: context.nowMs },
      { nowMs: context.nowMs, modules: { ...context.modules, steam } },
      steamCatalog,
    );
    if (synced.blockReason !== null) return { state: null, blockReason: synced.blockReason, facts: [] };
    steam = synced.state as SteamState;
    steamChanged = true;
    facts = synced.facts;
  }
  if (steamChanged) patches.steam = steam;
  return { state: null, patches, blockReason: null, facts };
}

export const bridgeModule: ModuleDescriptor = {
  id: "steam-vein",
  release: "1.0.0",
  hostApi: "^1.0.0",
  stateVersion: 1,
  requires: { steam: "^1.0.0", vein: "^1.0.0" },
  optional: {},
  packs: [],
  commandSchemas: {
    dispatchVein: isBridgeCommand,
  },
  phases: [],
  init() {
    return null;
  },
  migrateOne() {
    return null;
  },
  validate(state) {
    return state === null ? [] : ["state"];
  },
  project(state) {
    return state;
  },
  handleCommand(_state, command, context) {
    return handleBridge(command, context);
  },
};