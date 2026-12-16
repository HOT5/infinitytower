/**
 * Auto miner engine tests (021, 023).
 *
 * Covers: tickMiner (seeded swing, swing cap, unassigned, full-backpack block),
 * offlineCatchUpMiner (1h elapsed → ore, full-backpack block),
 * buyMinerUpgrade (deduct cost, increment level, max guard),
 * assignMinerShaft (unlocked → success, locked → no-op, null → clears).
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../src/lib/decimal";
import type { Decimal } from "../../src/lib/decimal";
import { miningContent } from "../../src/content/mining";
import { createInitialMiningState } from "../../src/engine/state";
import {
  assignMinerShaft,
  buyMinerUpgrade,
  effectiveSwingIntervalMs,
  effectiveExtraHits,
  effectiveYieldMultiplier,
  offlineCatchUpMiner,
  tickMiner,
} from "../../src/engine/autoMiner";
import type { OwnedMinerState } from "../../src/engine/model";

const NOW = 1_700_000_000_000;

function baseState() {
  return createInitialMiningState(miningContent, NOW);
}

function crawlerMiner(overrides: Partial<OwnedMinerState> = {}): OwnedMinerState {
  return {
    tierId: "crawler",
    assignedShaftId: miningContent.tuning.starterMineId,
    upgradeLevels: {},
    lastSwingMs: NOW,
    ...overrides,
  };
}

const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

/** State with the backpack filled to exactly starter capacity (zero headroom). */
function fullBackpackState() {
  const base = baseState();
  const inv: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) inv[ore.id] = ZERO;
  inv[miningContent.oreTypes[0].id] = base.mine.backpackCapacity;
  return { ...base, mine: { ...base.mine, inventory: inv } };
}

// ============================================================================
// effectiveSwingIntervalMs
// ============================================================================

describe("effectiveSwingIntervalMs", () => {
  it("returns base interval at level 0", () => {
    const miner = crawlerMiner();
    expect(effectiveSwingIntervalMs(miner, crawlerTier)).toBe(crawlerTier.swingIntervalMs);
  });

  it("reduces interval with swing-speed upgrades", () => {
    const miner = crawlerMiner({ upgradeLevels: { "swing-speed": 1 } });
    const effective = effectiveSwingIntervalMs(miner, crawlerTier);
    expect(effective).toBeLessThan(crawlerTier.swingIntervalMs);
  });

  it("floors at 50% of base interval at max speed level", () => {
    const miner = crawlerMiner({ upgradeLevels: { "swing-speed": 5 } });
    const effective = effectiveSwingIntervalMs(miner, crawlerTier);
    expect(effective).toBeGreaterThanOrEqual(crawlerTier.swingIntervalMs / 2);
  });
});

// ============================================================================
// effectiveExtraHits
// ============================================================================

describe("effectiveExtraHits", () => {
  it("returns 0 at level 0", () => {
    const miner = crawlerMiner();
    expect(effectiveExtraHits(miner, crawlerTier)).toBe(0);
  });

  it("returns extra hits per level", () => {
    const miner = crawlerMiner({ upgradeLevels: { "yield-bonus": 2 } });
    expect(effectiveExtraHits(miner, crawlerTier)).toBe(2);
  });
});

describe("effectiveYieldMultiplier", () => {
  it("returns 1 at level 0", () => {
    const miner = crawlerMiner();
    expect(effectiveYieldMultiplier(miner, crawlerTier).toNumber()).toBeCloseTo(1);
  });

  it("returns > 1 with ore-yield upgrades", () => {
    const miner = crawlerMiner({ upgradeLevels: { "ore-yield": 1 } });
    expect(effectiveYieldMultiplier(miner, crawlerTier).toNumber()).toBeGreaterThan(1);
  });
});

// ============================================================================
// tickMiner
// ============================================================================

describe("tickMiner", () => {
  it("unassigned miner: no ore added, no error", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const result = tickMiner(state, miner, NOW + 30_000, miningContent);
    expect(result.miner.lastSwingMs).toBe(NOW); // unchanged
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("fires exactly 1 swing when one interval has elapsed", () => {
    const state = baseState();
    const miner = crawlerMiner();
    // One interval = 10 000 ms
    const result = tickMiner(state, miner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.miner.lastSwingMs).toBeGreaterThan(NOW);
    // Total ore in inventory must be > 0 (a hit happened; may not break a block but RNG advanced)
    // Note: with hit-based mining, a single swing may not always yield ore (still working a block),
    // but RNG should have advanced.
    expect(result.state.rng.counter).toBeGreaterThan(state.rng.counter);
  });

  it("caps at 10 swings even when many intervals have elapsed", () => {
    const state = baseState();
    const miner = crawlerMiner();
    // 50 intervals pending → cap at 10
    const nowMs = NOW + crawlerTier.swingIntervalMs * 50;
    const rngBefore = state.rng.counter;
    const result = tickMiner(state, miner, nowMs, miningContent);
    // Each swing advances the RNG by at least 1; 10 swings means counter advanced
    expect(result.state.rng.counter).toBeGreaterThan(rngBefore);
    // lastSwingMs advanced by exactly 10 * intervalMs
    expect(result.miner.lastSwingMs).toBe(NOW + 10 * crawlerTier.swingIntervalMs);
  });

  it("no swings fired when less than one interval has elapsed", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const result = tickMiner(state, miner, NOW + crawlerTier.swingIntervalMs - 1, miningContent);
    expect(result.miner.lastSwingMs).toBe(NOW);
    expect(result.state.rng.counter).toBe(state.rng.counter);
  });

  it("full backpack blocks the tick: state, veins and RNG untouched (023 FR-019)", () => {
    const state = fullBackpackState();
    const miner = crawlerMiner();
    const result = tickMiner(state, miner, NOW + crawlerTier.swingIntervalMs * 5, miningContent);
    expect(result.state).toBe(state); // same reference — nothing resolved
    expect(result.miner.lastSwingMs).toBe(NOW); // taken === 0
    expect(result.state.rng.counter).toBe(state.rng.counter);
  });

  it("auto-resumes on the next tick once space frees (023 FR-019)", () => {
    const full = fullBackpackState();
    const freed = { ...full, mine: { ...full.mine, backpackCapacity: d(500) } };
    const miner = crawlerMiner();
    const result = tickMiner(freed, miner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.miner.lastSwingMs).toBeGreaterThan(NOW);
    expect(result.state.rng.counter).toBeGreaterThan(freed.rng.counter);
  });
});

// ============================================================================
// offlineCatchUpMiner
// ============================================================================

describe("offlineCatchUpMiner", () => {
  it("deposits ore after 1 hour offline", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const ONE_HOUR = 3_600_000;
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    const totalBefore = Object.values(state.mine.inventory).reduce((s, v) => s.add(v), ZERO);
    const totalAfter = Object.values(result.state.mine.inventory).reduce((s, v) => s.add(v), ZERO);
    expect(totalAfter.gt(totalBefore)).toBe(true);
  });

  it("unassigned miner: no ore added", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const result = offlineCatchUpMiner(state, miner, NOW + 3_600_000, miningContent);
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("full backpack blocks catch-up and leaves lastSwingMs put (023 FR-019)", () => {
    const state = fullBackpackState();
    const miner = crawlerMiner();
    const result = offlineCatchUpMiner(state, miner, NOW + 3_600_000, miningContent);
    expect(result.state).toBe(state);
    expect(result.miner.lastSwingMs).toBe(NOW); // backlog survives until the player sells
  });

  it("caps at 8 hours regardless of elapsed time", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const result8h = offlineCatchUpMiner(state, miner, NOW + 8 * 3_600_000, miningContent);
    const result24h = offlineCatchUpMiner(state, miner, NOW + 24 * 3_600_000, miningContent);
    // Both should produce the same ore (8h cap applied to both)
    const total8h = Object.values(result8h.state.mine.inventory).reduce((s, v) => s.add(v), ZERO);
    const total24h = Object.values(result24h.state.mine.inventory).reduce((s, v) => s.add(v), ZERO);
    expect(total8h.toString()).toBe(total24h.toString());
  });
});

// ============================================================================
// buyMinerUpgrade
// ============================================================================

describe("buyMinerUpgrade", () => {
  it("deducts cost and increments upgrade level", () => {
    const base = baseState();
    const upg = crawlerTier.upgrades.find((u) => u.upgradeType === "swing-speed")!;
    const state = {
      ...base,
      mine: {
        ...base.mine,
        credits: upg.baseCost.mul(10), // plenty of credits
        ownedMiners: [crawlerMiner()],
      },
    };
    const next = buyMinerUpgrade(state, miningContent, "crawler", upg.id);
    const miner = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    expect(miner.upgradeLevels[upg.id]).toBe(1);
    expect(next.mine.credits.lt(state.mine.credits)).toBe(true);
  });

  it("no-op if insufficient credits", () => {
    const base = baseState();
    const upg = crawlerTier.upgrades[0];
    const state = {
      ...base,
      mine: {
        ...base.mine,
        credits: ZERO,
        ownedMiners: [crawlerMiner()],
      },
    };
    const next = buyMinerUpgrade(state, miningContent, "crawler", upg.id);
    expect(next).toBe(state);
  });

  it("no-op if already at max level", () => {
    const base = baseState();
    const upg = crawlerTier.upgrades.find((u) => u.upgradeType === "swing-speed")!;
    const state = {
      ...base,
      mine: {
        ...base.mine,
        credits: upg.baseCost.mul(1000),
        ownedMiners: [crawlerMiner({ upgradeLevels: { [upg.id]: upg.maxLevel } })],
      },
    };
    const next = buyMinerUpgrade(state, miningContent, "crawler", upg.id);
    expect(next).toBe(state);
  });
});

// ============================================================================
// assignMinerShaft
// ============================================================================

describe("assignMinerShaft", () => {
  it("assigns to an unlocked shaft", () => {
    const base = baseState();
    const state = {
      ...base,
      mine: { ...base.mine, ownedMiners: [crawlerMiner({ assignedShaftId: null })] },
    };
    const shaftId = state.mine.unlockedShaftIds[0];
    const next = assignMinerShaft(state, miningContent, "crawler", shaftId);
    const miner = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    expect(miner.assignedShaftId).toBe(shaftId);
  });

  it("no-op for a locked shaft", () => {
    const base = baseState();
    const state = {
      ...base,
      mine: { ...base.mine, ownedMiners: [crawlerMiner()] },
    };
    const next = assignMinerShaft(state, miningContent, "crawler", "nonexistent-locked-shaft");
    expect(next).toBe(state);
  });

  it("clears assignment when shaftId is null", () => {
    const base = baseState();
    const state = {
      ...base,
      mine: { ...base.mine, ownedMiners: [crawlerMiner()] },
    };
    const next = assignMinerShaft(state, miningContent, "crawler", null);
    const miner = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    expect(miner.assignedShaftId).toBeNull();
  });
});
