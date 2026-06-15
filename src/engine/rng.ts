import { Decimal, d } from "../lib/decimal";
import type { RngState } from "./model";

export interface RollResult<T> {
  value: T;
  rng: RngState;
}

const UINT32_MAX_EXCLUSIVE = 0x1_0000_0000;

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mix(seed: string, counter: number): number {
  let value = (hashSeed(seed) + Math.imul(counter + 1, 0x9e3779b9)) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x85ebca6b) >>> 0;
  value ^= value >>> 13;
  value = Math.imul(value, 0xc2b2ae35) >>> 0;
  value ^= value >>> 16;
  return value >>> 0;
}

export function createRng(seedSource: number | string): RngState {
  return { seed: String(seedSource), counter: 0 };
}

export function nextRng(rng: RngState): RollResult<number> {
  const counter = Number.isInteger(rng.counter) && rng.counter >= 0 ? rng.counter : 0;
  const value = mix(rng.seed, counter) / UINT32_MAX_EXCLUSIVE;
  return { value, rng: { seed: rng.seed, counter: counter + 1 } };
}

export function rollInt(rng: RngState, min: number, max: number): RollResult<number> {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new Error(`Invalid integer range ${min}..${max}`);
  }
  const roll = nextRng(rng);
  const span = max - min + 1;
  return { value: min + Math.floor(roll.value * span), rng: roll.rng };
}

export function rollDecimal(
  rng: RngState,
  min: Decimal,
  max: Decimal,
  luck: Decimal = d(0),
): RollResult<Decimal> {
  if (min.gt(max)) {
    throw new Error(`Invalid Decimal range ${min.toString()}..${max.toString()}`);
  }
  const roll = nextRng(rng);
  const clampedLuck = Decimal.max(0, Decimal.min(1, luck));
  const biased = d(roll.value).mul(d(1).sub(clampedLuck)).add(clampedLuck);
  const value = min.add(max.sub(min).mul(biased)).round();
  return { value: Decimal.max(min, Decimal.min(max, value)), rng: roll.rng };
}
