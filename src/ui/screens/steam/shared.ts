import { type ProductionRow } from "../../components/Production";
import { steamContent } from "../../../content";
import {
  steamResourceName,
  steamUnit,
  type SteamActionView,
  type SteamBlockerView,
  type SteamTabId,
  type SteamViewModel,
} from "../../../state/steam-selectors";

export type ScreenTab = SteamTabId | "inventory";

export const LOCATIONS = [
  { id: "forest", label: "Forest" },
  { id: "mine", label: "Mine" },
  { id: "hand", label: "Hand" },
] as const;
export type LocationId = typeof LOCATIONS[number]["id"];
export type TopTab = Exclude<ScreenTab, LocationId> | "gathering";

export interface VeinRow {
  inputs?: ProductionRow["inputs"];
  tool?: ProductionRow["tool"];
  id: string;
  spriteId?: string;
  noun: string;
  detail?: string;
  inputsText?: string;
  outputsText: string;
  verb: string;
  complete?: boolean;
  completeLabel?: string | null;
  reason?: string;
  primary?: boolean;
  onClick: () => void;
}

export function describeBlocker(
  blocker: SteamBlockerView,
  context?: { view?: SteamViewModel },
): string {
  switch (blocker.reason) {
    case "locked":
      return `Requires ${String(blocker.args.gateLabel ?? "")}.`;
    case "missing-input":
      return `Missing ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "busy":
      return blocker.args.scope === "machine"
        ? "A Steam order is already active."
        : `Furnace busy, ${blocker.args.ticksRemaining ?? 0} s remaining.`;
    case "already-installed":
      return "Complete";
    case "disabled":
      return "Paused.";
    case "no-order":
      return blocker.args.behavior === "supply" ? "No demand." : "No order.";
    case "no-water":
      return `No water. Need ${steamUnit(Number(blocker.args.amount ?? 0), "water")}.`;
    case "no-fuel":
      return `No fuel. Need ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "fuel-reserved":
      return `Fuel reserved, need ${blocker.args.count ?? 0} more ${steamResourceName(
        String(blocker.args.resourceId ?? ""),
      ).toLowerCase()} or a lower reserve.`;
    case "insufficient-utility": {
      if (context?.view === undefined) return "Insufficient Steam.";
      const supplyMachineId = blocker.args.supplyMachineId;
      const cause =
        supplyMachineId !== undefined ? context.view.machineViews[supplyMachineId]?.displayBlocker : undefined;
      if (cause == null) return "Insufficient Steam.";
      if (cause.reason === "disabled") return "Insufficient Steam. Boiler paused.";
      return `Insufficient Steam. ${describeBlocker(cause, { view: context.view })}`;
    }
    default:
      return "Action unavailable.";
  }
}

export function rowBlocker(action: SteamActionView) {
  if (!action.blocker) return "";
  if (action.blocker.jump?.controlId === "recipe-alloy-bronze" && action.id !== "gather-spring-water") {
    return "Alloy bronze to unlock this machine.";
  }
  return describeBlocker(action.blocker);
}

export function rowIconName(action: SteamActionView): string {
  const command = action.command;
  if (command !== null && command.kind === "gather") {
    const source = steamContent.sources.find((s) => s.id === command.sourceId);
    const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
    return gain ?? "pick";
  }
  if (command !== null && command.kind === "startRecipe") {
    const recipe = steamContent.recipes.find((r) => r.id === command.recipeId);
    if (recipe !== undefined) {
      const out = Object.keys(recipe.outputs)[0];
      if (out !== undefined) return out;
      if (recipe.installsStationId !== undefined) return recipe.installsStationId;
    }
  }
  return "pick";
}

export function rowMeasure(inputsText: string | undefined, outputsText: string): string {
  return [inputsText, outputsText].filter(Boolean).join(" → ");
}
