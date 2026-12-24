import type { Decimal } from "../lib/decimal";

export interface RngState {
  seed: string;
  counter: number;
}

export interface PowerState {
  generatorCount: number;
  drillCount: number;
  labCount: number;
  science: Decimal;
  labSharePercent: number;
  researchedIds: string[];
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
