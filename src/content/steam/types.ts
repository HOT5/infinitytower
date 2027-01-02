import type { Decimal } from "../../lib/decimal";

export type ResourceId = string;
export type SourceId = string;
export type StationId = string;
export type RecipeId = string;
export type GoalId = string;

export type AmountMap = Readonly<Record<ResourceId, Decimal>>;

export type Requirement =
  | { kind: "fact"; id: GoalId }
  | { kind: "installed"; stationId: StationId }
  | { kind: "legacy-access"; oreId: ResourceId }
  | { kind: "pickaxe-tier"; minTier: number }
  | { kind: "all"; terms: readonly Requirement[] }
  | { kind: "any"; terms: readonly Requirement[] };

export type GoalEvent =
  | { kind: "gather"; sourceId: SourceId; target: number }
  | { kind: "install"; stationId: StationId; target: number }
  | { kind: "recipe"; recipeId: RecipeId; target: number }
  | { kind: "smelt"; ingotId: ResourceId; target: number }
  | { kind: "pickaxe"; tier: number; target: number }
  | { kind: "proof"; recipeId: RecipeId; batches: number; ticks: number; output: AmountMap };