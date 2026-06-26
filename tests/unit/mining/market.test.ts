/**
 * settleMarket tests — T039 (contracts/market.md §5).
 *
 * Covers: tick math, clock-regression no-op, reseed equivalence (big jump =
 * N steps), price bounds, RNG counter untouched, structural sharing, key
 * completeness, grep gate on the engine module, and a 10k-tick bench.
 */
import { describe, expect, it } from "vitest";
// Vite raw-import: pulls the module source as a string at build time so the
// purity gate scans the actual file the engine ships.
// @ts-expect-error — vite raw query has no .d.ts; treated as default string.
import marketSrc from "../../../src/engine/market.ts?raw";
import { ZERO, d } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { settleMarket } from "../../../src/engine/market";
import { createRng } from "../../../src/engine/rng";
import type { MiningState } from "../../../src/engine/model";

const TICK = miningContent.marketTuning.tickIntervalMs;

function freshState(nowMs: number): MiningState {
  const inventory: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) inventory[ore.id] = ZERO;
  const remaining: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = d(50);
  return {
    version: 6,
    rng: createRng("market-test"),
    mine: {
      activeMineId: "abandoned-mine",
      activeShaftId: "abandoned-mine",
      unlockedShaftIds: ["abandoned-mine"],
      sites: { "depleted-ore-vein": { remaining, regenCount: 0, blockProgress: null } },
      equippedPickaxeId: "rusty",
      inventory,
      credits: ZERO,
      ownedMiners: [],
    },
    market: { prices: {}, lastTickMs: nowMs, tickCount: 0 },
    lastTick: nowMs,
  };
}

describe("settleMarket — tick math", () => {
  const start = 1_700_000_000_000;

  it("0 ticks → same-reference no-op", () => {
    const s = freshState(start);
    expect(settleMarket(s, miningContent, start)).toBe(s);
    expect(settleMarket(s, miningContent, start + TICK - 1)).toBe(s);
  });

  it("clock regression (nowMs < lastTickMs) → same-reference no-op (FR-016)", () => {
    const s = freshState(start);
    expect(settleMarket(s, miningContent, start - 1)).toBe(s);
    expect(settleMarket(s, miningContent, start - 1_000_000)).toBe(s);
  });

  it("1 tick → counters +1, lastTickMs advances by exactly tickInterval", () => {
    const s = freshState(start);
    const out = settleMarket(s, miningContent, start + TICK);
    expect(out.market.tickCount).toBe(1);
    expect(out.market.lastTickMs).toBe(start + TICK);
  });

  it("N ticks → counters +N (tick-grid preserved, NOT nowMs)", () => {
    const s = freshState(start);
    const stray = start + 10 * TICK + 12_345; // mid-grid nowMs
    const out = settleMarket(s, miningContent, stray);
    expect(out.market.tickCount).toBe(10);
    expect(out.market.lastTickMs).toBe(start + 10 * TICK); // NOT stray
  });

  it("state.rng.counter NOT advanced by settlement (R3)", () => {
    const s = freshState(start);
    const out = settleMarket(s, miningContent, start + 5 * TICK);
    expect(out.rng.counter).toBe(s.rng.counter);
    expect(out.rng.seed).toBe(s.rng.seed);
  });

  it("structural sharing: state.mine reference preserved across settlement", () => {
    const s = freshState(start);
    const out = settleMarket(s, miningContent, start + 3 * TICK);
    expect(out.mine).toBe(s.mine);
  });

  it("every authored channel key is present in market.prices (completeness)", () => {
    const s = freshState(start);
    const out = settleMarket(s, miningContent, start + TICK);
    for (const ore of miningContent.oreTypes) {
      expect(out.market.prices).toHaveProperty(ore.id);
    }
  });

  it("per-channel price stays within [sellPriceMin, sellPriceMax] across 20 ticks", () => {
    let s = freshState(start);
    for (let t = 1; t <= 20; t++) {
      s = settleMarket(s, miningContent, start + t * TICK);
      for (const ore of miningContent.oreTypes) {
        const p = s.market.prices[ore.id];
        expect(p.gte(ore.sellPriceMin) && p.lte(ore.sellPriceMax)).toBe(true);
      }
    }
  });

  it("widened prices (P3) actually vary across ticks", () => {
    let s = freshState(start);
    const seen = new Set<string>();
    for (let t = 1; t <= 20; t++) {
      s = settleMarket(s, miningContent, start + t * TICK);
      seen.add(miningContent.oreTypes.map((o) => s.market.prices[o.id].toString()).join("|"));
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe("settleMarket — reseed equivalence (FR-012 / SC-008)", () => {
  const start = 1_700_000_000_000;
  it.each([1, 2, 10, 100, 10_000])(
    "one big-jump settlement equals %i step-by-step settlements",
    (N) => {
      const seed = freshState(start);
      const bigJump = settleMarket(seed, miningContent, start + N * TICK);
      let step = seed;
      for (let t = 1; t <= N; t++) {
        step = settleMarket(step, miningContent, start + t * TICK);
      }
      expect(bigJump.market.tickCount).toBe(step.market.tickCount);
      expect(bigJump.market.lastTickMs).toBe(step.market.lastTickMs);
      for (const ore of miningContent.oreTypes) {
        expect(bigJump.market.prices[ore.id].toString()).toBe(
          step.market.prices[ore.id].toString(),
        );
      }
    },
  );
});

describe("settleMarket — bench (SC-011)", () => {
  it("10,000-tick settlement median < 5 ms over 100 runs", () => {
    const start = 1_700_000_000_000;
    const samples: number[] = [];
    for (let i = 0; i < 100; i++) {
      const s = freshState(start);
      const t0 = performance.now();
      settleMarket(s, miningContent, start + 10_000 * TICK);
      samples.push(performance.now() - t0);
    }
    samples.sort((a, b) => a - b);
    const median = samples[Math.floor(samples.length / 2)];
    expect(median).toBeLessThan(5);
  });
});

describe("settleMarket — purity gate", () => {
  it("src/engine/market.ts contains no Math.random or Date.now (code, not comments)", () => {
    const stripped = marketSrc
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(stripped).not.toMatch(/Math\.random\s*\(/);
    expect(stripped).not.toMatch(/Date\.now\s*\(/);
  });
});
