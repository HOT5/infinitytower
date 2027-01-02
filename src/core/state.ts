export interface ItemStack {
  itemId: string;
  count: string;
  durability?: string;
}

export interface MineNodeState {
  progress: number;
}

export interface FurnaceInput {
  itemId: string;
  count: number;
}

export interface FurnaceState {
  input: FurnaceInput | null;
  fuelTicks: number;
  progress: number;
}

export interface CoreProfileState {
  version: number;
  seed: number;
  rngState: number;
  elapsedMs: number;
  ticks: number;
  inventory: ItemStack[];
  nodes?: Record<string, MineNodeState>;
  furnace?: FurnaceState;
  settings: Record<string, string | number | boolean>;
}

export function createFreshProfile(seed: number): CoreProfileState {
  return {
    version: 1,
    seed: seed >>> 0,
    rngState: seed >>> 0,
    elapsedMs: 0,
    ticks: 0,
    inventory: [],
    nodes: {},
    settings: {},
  };
}