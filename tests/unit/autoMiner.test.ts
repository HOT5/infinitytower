/**
 * Auto miner engine tests (021, 023, 024).
 *
 * 024 robot backpack: robots mine into their OWN backpack (miner.inventory),
 * never the player's (FR-006); a full robot backpack blocks swings before
 * resolve — no vein spend, no RNG, lastSwingMs put (FR-005); Collect
 * transfers into the player backpack clamped by player headroom with exact
 * conservation (FR-007/FR-008, SC-002); effective capacity is derived from
 * the tier base + backpack-upgrade levels (FR-002).
 *
 * Also covers (unchanged semantics): effectiveSwingIntervalMs, extra hits,
 * yield multiplier, offline 8h cap, buyMinerUpgrade (generic purchase path),
 * assignMinerShaft.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../src/lib/decimal";
import type { Decimal } from "../../src/lib/decimal";
import { miningContent } from "../../src/content/mining";
import { createInitialMiningState } from "../../src/engine/state";
import {
  assignMinerShaft,
  buyMinerUpgrade,
  collectMinerOre,
  effectiveBackpackCapacity,
  effectiveExtraHits,
  effectiveSwingIntervalMs,
  effectiveYieldMultiplier,
  offlineCatchUpMiner,
  tickMiner,
} from "../../src/engine/autoMiner";
import { backpackUsed } from "../../src/engine/mining/backpack";
import type { MiningState, OwnedMinerState } from "../../src/engine/model";

const NOW = 1_700_000_000_000;
const ONE_HOUR = 3_600_000;

function baseState() {
  return createInitialMiningState(miningContent, NOW);
}

function crawlerMiner(overrides: Partial<OwnedMinerState> = {}): OwnedMinerState {
  return {
    tierId: "crawler",
    assignedShaftId: miningContent.tuning.starterMineId,
    upgradeLevels: {},
    lastSwingMs: NOW,
    inventory: {},
    ...overrides,
  };
}

const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

/** State with one owned crawler robot carrying `robotInv`; player inventory defaults to fresh-zero. */
function stateWithRobot(
  robotInv: Record<string, Decimal>,
  playerInv?: Record<string, Decimal>,
): MiningState {
  const base = baseState();
  return {
    ...base,
    mine: {
      ...base.mine,
      inventory: playerInv ?? base.mine.inventory,
      ownedMiners: [crawlerMiner({ inventory: robotInv })],
    },
  };
}

/** Player inventory channel-complete with a single non-zero channel. */
function playerInventoryWith(oreId: string, amount: Decimal): Record<string, Decimal> {
  const inv: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) inv[ore.id] = ZERO;
  inv[oreId] = amount;
  return inv;
}

/** Robot backpack filled to exactly its base capacity (zero headroom). */
function robotFullState(): MiningState {
  const inv: Record<string, Decimal> = {};
  inv[miningContent.oreTypes[0].id] = crawlerTier.baseBackpackCapacity;
  return stateWithRobot(inv);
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
// effectiveBackpackCapacity (024 — derived, never stored; FR-002)
// ============================================================================

describe("effectiveBackpackCapacity", () => {
  const bpUpg = crawlerTier.upgrades.find((u) => u.upgradeType === "backpack")!;

  it("returns the tier base at level 0", () => {
    expect(effectiveBackpackCapacity(crawlerMiner(), crawlerTier).toString()).toBe(
      crawlerTier.baseBackpackCapacity.toString(),
    );
  });

  it("adds capacityPerLevel per purchased level (SC-003)", () => {
    const miner = crawlerMiner({ upgradeLevels: { [bpUpg.id]: 3 } });
    const expected = crawlerTier.baseBackpackCapacity.add(bpUpg.capacityPerLevel!.mul(d(3)));
    expect(effectiveBackpackCapacity(miner, crawlerTier).toString()).toBe(expected.toString());
  });

  it("ignores levels of non-backpack upgrades", () => {
    const miner = crawlerMiner({ upgradeLevels: { "swing-speed": 5 } });
    expect(effectiveBackpackCapacity(miner, crawlerTier).toString()).toBe(
      crawlerTier.baseBackpackCapacity.toString(),
    );
  });
});

// ============================================================================
// tickMiner (024: deposits into the ROBOT backpack)
// ============================================================================

describe("tickMiner", () => {
  it("unassigned miner: no ore added, no error", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const result = tickMiner(state, miner, NOW + 30_000, miningContent);
    expect(result.miner.lastSwingMs).toBe(NOW); // unchanged
    expect(backpackUsed(result.miner.inventory).lte(ZERO)).toBe(true);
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
    // Note: with hit-based mining, a single swing may not always yield ore
    // (still working a block), but RNG should have advanced.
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

  it("fills its OWN backpack over repeated ticks; player backpack untouched (US1 scenario 1, FR-006)", () => {
    let state = baseState();
    let miner = crawlerMiner();
    let now = NOW;
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    let full = false;
    for (let i = 0; i < 40 && !full; i++) {
      now += crawlerTier.swingIntervalMs * 10; // up to MAX_LIVE_SWINGS per tick
      const r = tickMiner(state, miner, now, miningContent);
      state = r.state;
      miner = r.miner;
      full = backpackUsed(miner.inventory).gte(capacity);
    }
    expect(full).toBe(true);
    expect(backpackUsed(miner.inventory).toString()).toBe(capacity.toString());
    // The player backpack never received robot ore (fresh state = all-zero channels).
    for (const ore of miningContent.oreTypes) {
      expect(state.mine.inventory[ore.id].toString()).toBe(ZERO.toString());
    }
  });

  it("full robot backpack blocks the tick: no vein spend, no RNG, lastSwingMs put (FR-005, US1 scenario 2)", () => {
    const state = robotFullState();
    const miner = state.mine.ownedMiners[0];
    const result = tickMiner(state, miner, NOW + crawlerTier.swingIntervalMs * 5, miningContent);
    expect(result.state).toBe(state); // same reference — nothing resolved
    expect(result.miner.lastSwingMs).toBe(miner.lastSwingMs); // taken === 0
    expect(result.state.rng.counter).toBe(state.rng.counter);
    expect(backpackUsed(result.miner.inventory).toString()).toBe(
      backpackUsed(miner.inventory).toString(),
    );
  });

  it("auto-resumes on the next tick once space frees — no re-assignment (US1 scenario 3)", () => {
    const full = robotFullState();
    const miner = full.mine.ownedMiners[0];
    // Simulate a Collect having emptied the robot backpack.
    const emptiedMiner: OwnedMinerState = { ...miner, inventory: {} };
    const result = tickMiner(full, emptiedMiner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.miner.assignedShaftId).toBe(miner.assignedShaftId); // still assigned
    expect(result.miner.lastSwingMs).toBeGreaterThan(NOW);
    expect(result.state.rng.counter).toBeGreaterThan(full.rng.counter);
  });

  it("a full PLAYER backpack does NOT block robot mining (FR-006)", () => {
    const state = baseState();
    const playerFull = {
      ...state,
      mine: { ...state.mine, inventory: playerInventoryWith("copper", state.mine.backpackCapacity) },
    };
    const miner = crawlerMiner();
    const result = tickMiner(playerFull, miner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.state.rng.counter).toBeGreaterThan(playerFull.rng.counter); // swing resolved
    expect(result.miner.lastSwingMs).toBeGreaterThan(NOW);
    // Player inventory untouched by robot mining.
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        playerFull.mine.inventory[ore.id].toString(),
      );
    }
  });
});

// ============================================================================
// offlineCatchUpMiner (024: deposits into the ROBOT backpack)
// ============================================================================

describe("offlineCatchUpMiner", () => {
  it("fills the robot backpack over a 1h backlog — clamped to capacity, excess cut, player untouched (US1 scenario 4, SC-001)", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    // 1h backlog ≈ 126 ore ≫ capacity 50 → saturates at exactly capacity.
    expect(backpackUsed(result.miner.inventory).toString()).toBe(capacity.toString());
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(ZERO.toString());
    }
  });

  it("unassigned miner: no ore added", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    expect(backpackUsed(result.miner.inventory).lte(ZERO)).toBe(true);
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("full robot backpack blocks catch-up and leaves lastSwingMs put (US1 scenario 4)", () => {
    const state = robotFullState();
    const miner = state.mine.ownedMiners[0];
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    expect(result.state).toBe(state);
    expect(result.miner.lastSwingMs).toBe(miner.lastSwingMs); // backlog survives until Collect
  });

  it("caps at 8 hours regardless of elapsed time", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const result8h = offlineCatchUpMiner(state, miner, NOW + 8 * ONE_HOUR, miningContent);
    const result24h = offlineCatchUpMiner(state, miner, NOW + 24 * ONE_HOUR, miningContent);
    const used8h = backpackUsed(result8h.miner.inventory);
    const used24h = backpackUsed(result24h.miner.inventory);
    expect(used8h.toString()).toBe(used24h.toString());
    // Both saturate at capacity (8h backlog ≫ 50).
    expect(used8h.toString()).toBe(effectiveBackpackCapacity(miner, crawlerTier).toString());
  });
});

// ============================================================================
// collectMinerOre (024 — manual Collect; FR-007/FR-008, SC-002)
// ============================================================================

describe("collectMinerOre", () => {
  it("transfers everything when the player backpack has room (US2 scenario 1)", () => {
    const state = stateWithRobot({ copper: d(30), tin: d(10) });
    const next = collectMinerOre(state, miningContent, "crawler");
    const robot = next.mine.ownedMiners[0];
    expect(backpackUsed(robot.inventory).lte(ZERO)).toBe(true);
    expect(next.mine.inventory.copper.toString()).toBe(d(30).toString());
    expect(next.mine.inventory.tin.toString()).toBe(d(10).toString());
  });

  it("clamps to player headroom; excess stays in the robot backpack — conservation exact (US2 scenario 2, SC-002)", () => {
    // Player capacity 100, copper 90 → headroom 10. Robot carries 30 copper.
    const state = stateWithRobot({ copper: d(30) }, playerInventoryWith("copper", d(90)));
    const robotBefore = d(30);
    const next = collectMinerOre(state, miningContent, "crawler");
    expect(next.mine.inventory.copper.toString()).toBe(d(100).toString()); // player fills to capacity
    const robot = next.mine.ownedMiners[0];
    expect(robot.inventory.copper.toString()).toBe(d(20).toString()); // remainder stays
    // Conservation: player gain + robot remainder == pre-collect load.
    const total = next.mine.inventory.copper.add(robot.inventory.copper);
    expect(total.toString()).toBe(state.mine.inventory.copper.add(robotBefore).toString());
  });

  it("allocates headroom across channels in robot-inventory insertion order", () => {
    // Headroom 25 (player copper 75); robot carries copper 20 then tin 10.
    const state = stateWithRobot({ copper: d(20), tin: d(10) }, playerInventoryWith("copper", d(75)));
    const next = collectMinerOre(state, miningContent, "crawler");
    expect(next.mine.inventory.copper.toString()).toBe(d(95).toString());
    expect(next.mine.inventory.tin.toString()).toBe(d(5).toString());
    const robot = next.mine.ownedMiners[0];
    expect(robot.inventory.copper.toString()).toBe(d(0).toString());
    expect(robot.inventory.tin.toString()).toBe(d(5).toString());
  });

  it("no-ops by reference: empty robot, zero player headroom, unknown tier, unowned miner (FR-008)", () => {
    const emptyRobot = stateWithRobot({});
    expect(collectMinerOre(emptyRobot, miningContent, "crawler")).toBe(emptyRobot);

    // Player headroom zero (copper at capacity 100).
    const fullPlayer = stateWithRobot({ copper: d(10) }, playerInventoryWith("copper", d(100)));
    expect(collectMinerOre(fullPlayer, miningContent, "crawler")).toBe(fullPlayer);

    // Unknown tier definition (spec edge case): no-op, no crash.
    const unknownTier = stateWithRobot({ copper: d(10) });
    expect(collectMinerOre(unknownTier, miningContent, "no-such-tier")).toBe(unknownTier);

    // Miner not owned: no-op.
    const noMiner = stateWithRobot({ copper: d(10) });
    expect(collectMinerOre(noMiner, miningContent, "mining-bot")).toBe(noMiner);
  });

  it("collecting one robot leaves other robots untouched (US2 scenario 4)", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [
          crawlerMiner({ inventory: { copper: d(10) } }),
          { tierId: "mining-bot", assignedShaftId: null, upgradeLevels: {}, lastSwingMs: NOW, inventory: { tin: d(40) } },
        ],
      },
    };
    const next = collectMinerOre(state, miningContent, "crawler");
    expect(next.mine.inventory.copper.toString()).toBe(d(10).toString());
    expect(next.mine.inventory.tin.toString()).toBe(ZERO.toString());
    const crawler = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    const bot = next.mine.ownedMiners.find((m) => m.tierId === "mining-bot")!;
    expect(backpackUsed(crawler.inventory).lte(ZERO)).toBe(true);
    expect(bot.inventory.tin.toString()).toBe(d(40).toString());
  });
});

// ============================================================================
// buyMinerUpgrade (generic path — 024 backpack rows ride it for free)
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

describe("buyMinerUpgrade — backpack type (024, US3 scenarios 1–3 / SC-003)", () => {
  const bpUpg = crawlerTier.upgrades.find((u) => u.upgradeType === "backpack")!;

  it("deducts cost, bumps the level, and raises effective capacity", () => {
    const base = baseState();
    const state = {
      ...base,
      mine: {
        ...base.mine,
        credits: bpUpg.baseCost.mul(10),
        ownedMiners: [crawlerMiner()],
      },
    };
    const next = buyMinerUpgrade(state, miningContent, "crawler", bpUpg.id);
    const miner = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    expect(miner.upgradeLevels[bpUpg.id]).toBe(1);
    expect(next.mine.credits.toString()).toBe(bpUpg.baseCost.mul(9).toString());
    expect(effectiveBackpackCapacity(miner, crawlerTier).toString()).toBe(
      crawlerTier.baseBackpackCapacity.add(bpUpg.capacityPerLevel!).toString(),
    );
  });

  it("refuses at max level and on insufficient credits", () => {
    const base = baseState();
    const maxed = {
      ...base,
      mine: {
        ...base.mine,
        credits: bpUpg.baseCost.mul(100),
        ownedMiners: [crawlerMiner({ upgradeLevels: { [bpUpg.id]: bpUpg.maxLevel } })],
      },
    };
    expect(buyMinerUpgrade(maxed, miningContent, "crawler", bpUpg.id)).toBe(maxed);
    const broke = {
      ...base,
      mine: { ...base.mine, credits: ZERO, ownedMiners: [crawlerMiner()] },
    };
    expect(buyMinerUpgrade(broke, miningContent, "crawler", bpUpg.id)).toBe(broke);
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