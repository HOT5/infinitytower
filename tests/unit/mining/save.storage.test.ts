/**
 * save.storage — loadGame settlement on offline catch-up (T040).
 *
 * Covers contracts/market.md §4.1 + SC-008: when a saved v6 has
 * `lastTickMs + tickIntervalMs < nowMs`, loadGame() advances the price grid
 * by the elapsed whole ticks, byte-identical to N step-by-step settlements.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { ZERO, d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { loadGame } from "../../../src/engine/save/storage";
import { settleMarket } from "../../../src/engine/market";
import { SAVE_KEY, toEnvelope, CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import { createRng } from "../../../src/engine/rng";
import type { MiningState } from "../../../src/engine/model";

const TICK = miningContent.marketTuning.tickIntervalMs;

function buildSavedV6(savedAt: number): MiningState {
  // First seed prices via the same one-tick init the engine uses.
  const inventory: Record<string, ReturnType<typeof d>> = {};
  for (const ore of miningContent.oreTypes) inventory[ore.id] = ZERO;
  const remaining: Record<string, ReturnType<typeof d>> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = d(50);
  const base: MiningState = {
    version: CURRENT_SAVE_VERSION,
    rng: createRng("storage-test"),
    mine: {
      activeMineId: "abandoned-mine",
      activeShaftId: "abandoned-mine",
      unlockedShaftIds: ["abandoned-mine"],
      sites: { "depleted-ore-vein": { remaining, regenCount: 0, blockProgress: null } },
      equippedPickaxeId: "rusty",
      inventory,
      credits: ZERO,
      ownedMiners: [],
      backpackCapacity: d(100),
    },
    market: { prices: {}, lastTickMs: savedAt, tickCount: 0 },
    lastTick: savedAt,
  };
  return settleMarket(base, miningContent, savedAt + TICK);
}

describe("loadGame — periodic-market catch-up", () => {
  beforeEach(() => localStorage.clear());

  it("advances market.tickCount past the saved lastTickMs (FR-014.a)", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildSavedV6(savedAt);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt + TICK)));
    // Boot 8 ticks later than the seed-tick anchor (lastTickMs = savedAt + TICK).
    const nowMs = saved.market.lastTickMs + 8 * TICK + 1234;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.market.tickCount).toBe(saved.market.tickCount + 8);
    expect(loaded.market.lastTickMs).toBe(saved.market.lastTickMs + 8 * TICK);
  });

  it("4-hour offline catch-up = exactly 8 ticks (SC-008) byte-identical to step-by-step", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildSavedV6(savedAt);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt + TICK)));
    const fourHours = 4 * 60 * 60 * 1000;
    const nowMs = saved.market.lastTickMs + fourHours;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.market.tickCount - saved.market.tickCount).toBe(8);

    let stepped = saved;
    for (let i = 1; i <= 8; i++) {
      stepped = settleMarket(stepped, miningContent, saved.market.lastTickMs + i * TICK);
    }
    for (const ore of miningContent.oreTypes) {
      expect(loaded.market.prices[ore.id].toString()).toBe(
        stepped.market.prices[ore.id].toString(),
      );
    }
  });
});
