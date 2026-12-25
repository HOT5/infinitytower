import type { Decimal } from "../lib/decimal";
import type { GoalId, RecipeId, SourceId, StationId } from "../content/steam";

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
  | "invalid-command";

export interface SteamMachineState {
  installed: boolean;
}

export interface ManualBatchState {
  recipeId: RecipeId;
  ticksRemaining: number;
}

export interface SteamState {
  inventory: Record<string, Decimal>;
  machines: Record<StationId, SteamMachineState>;
  manualBatch: ManualBatchState | null;
  facts: Record<string, boolean>;
  counters: Record<string, number>;
  cursorMs: number;
  remainderMs: number;
}

export type SteamCommand =
  | { kind: "gather"; sourceId: SourceId; nowMs: number }
  | { kind: "startRecipe"; recipeId: RecipeId; nowMs: number }
  | { kind: "tick"; nowMs: number };

export interface Transition {
  state: SteamState;
  blockReason: BlockReason | null;
  facts: GoalId[];
}

export interface ReplaySummary {
  elapsedMs: number;
  simulatedTicks: number;
  inventoryDelta: Record<string, Decimal>;
  completedRecipeCounts: Record<string, number>;
  wonDuringReplay: boolean;
}

export interface ReplayResult {
  state: SteamState;
  summary: ReplaySummary;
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
