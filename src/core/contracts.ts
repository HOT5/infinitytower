import type { Rng } from "./rng";
import type { CoreProfileState } from "./state";

export interface ItemDef {
  id: string;
  name: string;
  stackSize: number;
  durability?: number;
  tier?: number;
}

export interface DropEntry {
  item: string;
  min: number;
  max: number;
}

export interface BlockDef {
  id: string;
  name: string;
  hardness: number;
  requiredTier: number;
  drops: DropEntry[];
}

export interface MobDef {
  id: string;
  name: string;
  health: number;
  loot: DropEntry[];
}

export interface PickaxeTier {
  tier: number;
  name: string;
  durability: number;
}

export interface ItemCount {
  itemId: string;
  count: number;
}

export type RecipeSource = "vanilla" | "gtnh";

export interface RecipeDef {
  id: string;
  source: RecipeSource;
  kind: "shaped" | "shapeless";
  pattern?: readonly (readonly (ItemCount | null)[])[];
  inputs?: readonly ItemCount[];
  output: ItemCount;
}

export type GridCell = ItemCount;

export interface SmeltRecipe {
  id: string;
  input: string;
  output: string;
}

export interface FuelDef {
  itemId: string;
  burnTicks: number;
}

export interface ContentCatalog {
  items: ItemDef[];
  blocks: BlockDef[];
  mobs: MobDef[];
  tiers: PickaxeTier[];
  recipes?: readonly RecipeDef[];
  smelting?: readonly SmeltRecipe[];
  fuels?: readonly FuelDef[];
}

export interface CatalogError {
  path: string;
  message: string;
}

export type CoreAction =
  | { type: "time:advance"; dtMs: number }
  | { type: "profile:reset"; seed: number }
  | { type: "inventory:add"; itemId: string; count: number }
  | { type: "inventory:remove"; itemId: string; count: number }
  | { type: "inventory:split"; slot: number; count: number }
  | { type: "inventory:move"; from: number; to: number }
  | { type: "mine:block"; blockId: string }
  | { type: "craft:grid"; grid: readonly (GridCell | null)[] }
  | { type: "furnace:load-input"; itemId: string }
  | { type: "furnace:load-fuel"; itemId: string };

export interface StageContext {
  content: ContentCatalog;
  rng: Rng;
}

export interface CoreStage {
  id: string;
  applies(action: CoreAction): boolean;
  apply(state: CoreProfileState, action: CoreAction, ctx: StageContext): CoreProfileState;
}