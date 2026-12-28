import type { Decimal } from "../lib/decimal";
import type {
  GoalId,
  MachineId,
  RecipeId,
  ResourceId,
  SourceId,
  StationId,
  UtilityId,
} from "../content/steam";

export interface RngState {
  seed: string;
  counter: number;
}

export interface PowerState {
  generatorCount: number;
  drillCounts: Record<string, number>;
  tapOreId: string;
  labCount: number;
  science: Decimal;
  labSharePercent: number;
  researchedIds: string[];
  houseCount: number;
  population: number;
  stokerCount: number;
  minerCount: number;
  researcherCount: number;
  arrivalAccumulatorMs: number;
}

export interface MineState {
  inventory: Record<string, Decimal>;
  power: PowerState;
}

export interface MiningState {
  version: number;
  rng: RngState;
  mine: MineState;
  lastTick: number;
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
  | "exhausted";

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
  limit: Decimal;
  fire: { resourceId: ResourceId; reserved: Decimal; heat: Decimal; smelted: Decimal } | null;
  exhausted: boolean;
}

export type FurnaceCommand =
  | { kind: "loadFurnaceOre"; index: number; oreId: ResourceId; amount: Decimal; nowMs: number }
  | { kind: "takeFurnaceOre"; index: number; oreId: ResourceId; nowMs: number }
  | { kind: "setFurnaceFuel"; index: number; resourceId: ResourceId | null; nowMs: number }
  | { kind: "setFurnaceFuelLimit"; index: number; limit: Decimal; nowMs: number }
  | { kind: "startFurnace"; index: number; nowMs: number }
  | { kind: "setAllFurnaceFuel"; resourceId: ResourceId; nowMs: number };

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
  cursorMs: number;
  remainderMs: number;
  legacy?: SteamLegacyState;
}

export type AdminGrantScope = "resources" | "materials" | "stations" | "quests" | "all";

export type SteamCommand =
  | FurnaceCommand
  | { kind: "gather"; sourceId: SourceId; nowMs: number }
  | { kind: "startRecipe"; recipeId: RecipeId; nowMs: number }
  | { kind: "startSmeltBatch"; ores: Record<string, number>; nowMs: number }
  | { kind: "runMachine"; machineId: MachineId; mode: "once" | "repeat"; nowMs: number }
  | { kind: "stopRepeat"; machineId: MachineId; nowMs: number }
  | { kind: "toggleMachine"; machineId: MachineId; nowMs: number }
  | { kind: "setFuel"; machineId: MachineId; resourceId: ResourceId; nowMs: number }
  | { kind: "setReserve"; machineId: MachineId; amount: number; nowMs: number }
  | { kind: "adjust"; gain: Record<string, Decimal>; spend: Record<string, Decimal>; nowMs: number }
  | { kind: "adminGrant"; scope: AdminGrantScope; nowMs: number }
  | { kind: "pickaxeCrafted"; tier: number; nowMs: number }
  | { kind: "tick"; nowMs: number };

export interface Transition {
  state: SteamState;
  blockReason: BlockReason | null;
  facts: GoalId[];
}

export interface VeinCell {
  mixId: string;
  layerIndex: number;
  remainders: [Decimal, Decimal, Decimal, Decimal];
  discoveredProgress: number;
  identified: boolean;
}

export interface VeinState {
  version: number;
  rng: RngState;
  cells: VeinCell[];
  pickaxesOwned: number[];
  characterCell: number;
}

export type VeinCommand =
  | { kind: "discover" }
  | { kind: "mineBlock" }
  | { kind: "mineVein"; cellIndex: number }
  | { kind: "craftPickaxe"; tier: number };

export interface VeinTransition {
  state: VeinState;
  blockReason: BlockReason | null;
  gain?: Record<string, Decimal>;
  spend?: Record<string, Decimal>;
}

export interface ReplaySummary {
  elapsedMs: number;
  simulatedTicks: number;
  inventoryDelta: Record<string, Decimal>;
  completedRecipeCounts: Record<string, number>;
  machineBlockers: Record<MachineId, BlockReason | null>;
  wonDuringReplay: boolean;
}

export interface ReplayResult {
  state: SteamState;
  summary: ReplaySummary;
}

export type ResumeResult =
  | { ok: true; state: SteamState; summary: ReplaySummary }
  | { ok: false; raw: unknown; reason: string };

export interface UtilityReservation {
  machineId: MachineId;
  resourceId: ResourceId;
  amount: Decimal;
}

export interface UtilityRateView {
  utilityId: UtilityId;
  supply: Decimal;
  request: Decimal;
  allocated: Decimal;
  unused: Decimal;
}

export interface UtilityAllocation {
  reservations: readonly UtilityReservation[];
  utilities: readonly UtilityRateView[];
  grantedMachineIds: readonly MachineId[];
  blockedMachineIds: readonly MachineId[];
  machineBlockers: Readonly<Record<MachineId, BlockReason | null>>;
}

export type {
  AmountMap,
  FuelAlternative,
  GoalDef,
  GoalEvent,
  GoalId,
  MachineBehavior,
  MachineDef,
  MachineId,
  RecipeDef,
  RecipeId,
  Requirement,
  ResourceId,
  SourceDef,
  SourceId,
  StationId,
  SteamContent,
  UtilityConversion,
  UtilityId,
  UtilityRateMap,
} from "../content/steam";
