import type { Decimal } from "../../decimal";
import type {
  AmountMap,
  RecipeId,
  ResourceId,
  SourceId,
  StationId,
} from "../../../../content/steam/types";
import type { MachineId, SteamContent } from "../../../../content/steam/steam";

export interface RngState {
  seed: string;
  counter: number;
}

export type BlockReason =
  | "locked"
  | "missing-input"
  | "busy"
  | "already-installed"
  | "disabled"
  | "no-order"
  | "no-water"
  | "no-fuel"
  | "fuel-reserved"
  | "insufficient-utility"
  | "invalid-command"
  | "tool-gap"
  | "exhausted"
  | "reserved";

export type SteamRunMode = "off" | "once" | "repeat";

export interface SteamMachineState {
  installed: boolean;
  enabled: boolean;
  runMode: SteamRunMode;
  batchRecipeId: RecipeId | null;
  batchTicksRemaining: number;
  batchCounted: boolean;
  paidBurnTicks: number;
  selectedFuel: ResourceId | null;
  reserve: number;
  priority: number;
  placement: number;
}

export interface ManualBatchState {
  recipeId: RecipeId;
  ticksRemaining: number;
  gain?: Record<string, number>;
}

export interface FurnaceLoad {
  ores: Record<string, Decimal>;
  fuel: ResourceId | null;
  fire: { resourceId: ResourceId; reserved: Decimal; heat: Decimal; smelted: Decimal } | null;
  exhausted: boolean;
}

export interface SteamProofState {
  batches: number;
  ticks: number;
  output: Record<string, Decimal>;
}

export interface SteamLegacyState {
  enabled: boolean;
  generatorCount: number;
  drillCounts: Record<string, number>;
  labCount: number;
  science: Decimal;
  labSharePercent: number;
  tapOreId: string;
  researchedIds: string[];
  rng: RngState;
}

export interface SteamState {
  inventory: Record<string, Decimal>;
  machines: Record<StationId, SteamMachineState>;
  furnaces: (ManualBatchState | null)[];
  furnaceWork: Record<number, FurnaceLoad>;
  manualBatch: ManualBatchState | null;
  proof: SteamProofState;
  facts: Record<string, boolean>;
  counters: Record<string, number>;
  rng: RngState;
  cursorMs: number;
  remainderMs: number;
  pickaxeTier: number;
  legacy?: SteamLegacyState;
}

export type AdminGrantScope = "resources" | "materials" | "stations" | "quests" | "all";

export type SteamCommand =
  | { kind: "gather"; sourceId: SourceId; nowMs: number }
  | { kind: "startRecipe"; recipeId: RecipeId; nowMs: number }
  | { kind: "startSmeltBatch"; ores: Record<string, number>; nowMs: number }
  | { kind: "runMachine"; machineId: MachineId; mode: "once" | "repeat"; nowMs: number }
  | { kind: "stopRepeat"; machineId: MachineId; nowMs: number }
  | { kind: "toggleMachine"; machineId: MachineId; nowMs: number }
  | { kind: "setFuel"; machineId: MachineId; resourceId: ResourceId; nowMs: number }
  | { kind: "setReserve"; machineId: MachineId; amount: number; nowMs: number }
  | { kind: "adjust"; gain: AmountMap; spend: AmountMap; nowMs: number }
  | { kind: "adminGrant"; scope: AdminGrantScope; nowMs: number }
  | { kind: "pickaxeCrafted"; tier: number; nowMs: number }
  | { kind: "tick"; nowMs: number }
  | { kind: "loadFurnaceOre"; index: number; oreId: ResourceId; amount: Decimal; nowMs: number }
  | { kind: "takeFurnaceOre"; index: number; oreId: ResourceId; nowMs: number }
  | { kind: "setFurnaceFuel"; index: number; resourceId: ResourceId | null; nowMs: number }
  | { kind: "startFurnace"; index: number; nowMs: number }
  | { kind: "setAllFurnaceFuel"; resourceId: ResourceId; nowMs: number };

export type FurnaceCommand = Extract<
  SteamCommand,
  {
    kind: "loadFurnaceOre" | "takeFurnaceOre" | "setFurnaceFuel" | "startFurnace" | "setAllFurnaceFuel";
  }
>;

export type { SteamContent };
