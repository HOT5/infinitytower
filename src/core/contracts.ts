import type { Rng } from "./rng";
import type { CoreProfileState } from "./state";

export interface ItemDef {
  id: string;
  name: string;
  stackSize: number;
  durability?: number;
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
  drops: DropEntry[];
}

export interface MobDef {
  id: string;
  name: string;
  health: number;
  loot: DropEntry[];
}

export interface ContentCatalog {
  items: ItemDef[];
  blocks: BlockDef[];
  mobs: MobDef[];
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
  | { type: "inventory:move"; from: number; to: number };

export interface StageContext {
  content: ContentCatalog;
  rng: Rng;
}

export interface CoreStage {
  id: string;
  applies(action: CoreAction): boolean;
  apply(state: CoreProfileState, action: CoreAction, ctx: StageContext): CoreProfileState;
}