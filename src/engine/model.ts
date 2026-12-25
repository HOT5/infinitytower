import type { Decimal } from "../lib/decimal";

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
