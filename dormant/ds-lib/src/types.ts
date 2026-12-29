export type NavScreen = "mine" | "inventory" | "equipment" | "shop" | "market";

export interface OreChannel {
  id: string;
  displayName: string;
  amount: number;
  eligible?: boolean;
}

export interface ShaftItem {
  id: string;
  displayName: string;
  locked: boolean;
  unlockHint?: string;
  richnessTier?: string;
  dominantOreIds?: string[];
}

export interface PickaxeItem {
  id: string;
  displayName: string;
  tier: number;
  yieldRange: string;
  hardness: string;
  density: string;
  cost?: number;
  /** Derived state for rendering */
  status: "equipped" | "next" | "available" | "locked";
  /** 0–1 cost progress for the disabled buy button underline */
  costProgress?: number;
  deltaLine?: string;
}

export interface MinerTierItem {
  id: string;
  displayName: string;
  swingIntervalSec: number;
  cost: number;
  status: "owned" | "available" | "locked";
  costProgress?: number;
}

export interface OwnedMinerData {
  tierId: string;
  displayName: string;
  intervalSec: number;
  extraHits: number;
  yieldMul: number;
  assignedShaftId: string | null;
  upgrades: UpgradeRow[];
}

export interface UpgradeRow {
  id: string;
  displayName: string;
  level: number;
  maxLevel: number;
  costLabel: string;
  canAfford: boolean;
}

export interface OreMarketRow {
  id: string;
  displayName: string;
  price: number;
  stock: number;
}
