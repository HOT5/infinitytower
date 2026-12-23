/**
 * Auto miner engine tests (021, 023, 024 — owner override 2026-12-17).
 *
 * 024 robot backpack, revised by the owner override:
 *  - Robots fill their OWN backpack (miner.inventory) by CONTINUOUS
 *    accumulation proportional to the tier mining rate (rate × elapsedMs
 *    through the shared `advanceRobotMiner` core) — never in discrete swing
 *    chunks, never as a one-shot backlog dump; the player backpack is never
 *    touched by robot mining (FR-006).
 *  - A full robot backpack BLOCKS production (FR-005): nothing is deposited,
 *    but the clock idle-advances — blocked time is never banked as backlog,
 *    so resumption after a sell is gradual (owner override).
 *  - Sell (replaces manual Collect): `sellMinerOre` converts the robot
 *    backpack to credits at current market prices and empties it; the
 *    player backpack is never involved.
 *  - Effective capacity is derived from tier base + backpack-upgrade levels
 *    (FR-002).
 *
 * Also covers (unchanged semantics): effectiveSwingIntervalMs, extra hits,
 * yield multiplier, offline 8h cap, buyMinerUpgrade (generic purchase path),
 * assignMinerShaft.
 *
 * Rate sanity for the fixtures below (crawler on the starter tier-1 shaft):
 * 036 pools the shaft — wood-eligible materials span the pool (chalcopyrite,
 * copper, lignite, coal, all H2/D2); the fill window derives from the pool's
 * `expectedDeposit` weights, so the per-channel rate moved vs the 026
 * single-vein fixture. Assertions are structural (saturation via clamp,
 * monotonic growth, reference equality) — never exact fractional amounts.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../src/lib/decimal";
import type { Decimal } from "../../src/lib/decimal";
import { miningContent } from "../../src/content/mining";
import { createInitialMiningState } from "../../src/engine/state";
import {
  assignMinerShaft,
  buyMinerUpgrade,
  effectiveBackpackCapacity,
  effectiveExtraHits,
  effectiveSwingIntervalMs,
  effectiveYieldMultiplier,
  minerBackpackValue,
  offlineCatchUpMiner,
  sellMinerOre,
  tickMiner,
} from "../../src/engine/autoMiner";
import { backpackUsed } from "../../src/engine/mining/backpack";
import type { MiningState, OwnedMinerState } from "../../src/engine/model";

const NOW = 1_700_000_000_000;
const ONE_HOUR = 3_600_000;
const ONE_MINUTE = 60_000;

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
    expect(effectiveSwingIntervalMs(miner, crawlerTier)).toBeGreaterThanOrEqual(
      crawlerTier.swingIntervalMs / 2,
    );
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
// tickMiner (024 override: continuous rate × elapsed fill into the ROBOT
// backpack; no resolve(), no vein spend, no RNG, no player-backpack contact)
// ============================================================================

describe("tickMiner", () => {
  it("unassigned miner: no ore, clock idle-advances (time is never banked)", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const now = NOW + 30_000;
    const result = tickMiner(state, miner, now, miningContent);
    expect(result.state).toBe(state); // same reference — robot mining touches no state
    expect(result.miner.lastSwingMs).toBe(now); // idle advance, no backlog banked
    expect(backpackUsed(result.miner.inventory).lte(ZERO)).toBe(true);
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("accumulates continuously over elapsed time — a short window yields a fraction, not swing chunks", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    const result = tickMiner(state, miner, NOW + 1_000, miningContent);
    const used = backpackUsed(result.miner.inventory);
    expect(used.gt(ZERO)).toBe(true); // even 1 s earns a fraction — smooth accumulation
    expect(used.lt(capacity)).toBe(true);
    expect(result.miner.lastSwingMs).toBe(NOW + 1_000); // full elapsed credited (room remains)
    expect(result.state).toBe(state);
  });

  it("fills its OWN backpack over repeated ticks; saturates at capacity; player backpack untouched (US1 scenario 1, FR-006)", () => {
    let state = baseState();
    let miner = crawlerMiner();
    let now = NOW;
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    let full = false;
    for (let i = 0; i < 40 && !full; i++) {
      now += 2 * ONE_MINUTE; // 2 min per tick ≈ 3 ore — fills 50 in ≈ 17 ticks
      const r = tickMiner(state, miner, now, miningContent);
      state = r.state;
      miner = r.miner;
      full = backpackUsed(miner.inventory).gte(capacity);
    }
    expect(full).toBe(true);
    // The clamp makes saturation exact: used never exceeds capacity, and the
    // loop exits only at capacity.
    expect(backpackUsed(miner.inventory).toString()).toBe(capacity.toString());
    // The player backpack never received robot ore (fresh state = the coal grant only).
    for (const ore of miningContent.oreTypes) {
      expect(state.mine.inventory[ore.id].toString()).toBe(
        ore.fuelBound ? miningContent.tuning.starterCoalGrant.qty.toString() : ZERO.toString(),
      );
    }
  });

  it("full robot backpack blocks production; clock idle-advances — no backlog is banked (FR-005, owner override)", () => {
    const state = robotFullState();
    const miner = state.mine.ownedMiners[0];
    const now = NOW + crawlerTier.swingIntervalMs * 5;
    const result = tickMiner(state, miner, now, miningContent);
    expect(result.state).toBe(state); // same reference — nothing resolved, nothing produced
    expect(result.miner.lastSwingMs).toBe(now); // idle advance: blocked time is NOT banked
    expect(backpackUsed(result.miner.inventory).toString()).toBe(
      backpackUsed(miner.inventory).toString(),
    );
  });

  it("resumes GRADUALLY once space frees — the blocked window is not credited in one lump (US1 scenario 3, override)", () => {
    const full = robotFullState();
    const miner = full.mine.ownedMiners[0];
    // Simulate a Sell having emptied the robot backpack.
    const emptiedMiner: OwnedMinerState = { ...miner, inventory: {} };
    const result = tickMiner(full, emptiedMiner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.miner.assignedShaftId).toBe(miner.assignedShaftId); // still assigned
    const used = backpackUsed(result.miner.inventory);
    expect(used.gt(ZERO)).toBe(true); // production resumed
    expect(used.lt(effectiveBackpackCapacity(miner, crawlerTier))).toBe(true); // gradual — one interval ≈ 0.25 ore, not a lump
    expect(result.miner.lastSwingMs).toBe(NOW + crawlerTier.swingIntervalMs);
  });

  it("a full PLAYER backpack does NOT block robot mining (FR-006)", () => {
    const state = baseState();
    const playerFull = {
      ...state,
      mine: { ...state.mine, inventory: playerInventoryWith("copper", state.mine.backpackCapacity) },
    };
    const miner = crawlerMiner();
    const result = tickMiner(playerFull, miner, NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(backpackUsed(result.miner.inventory).gt(ZERO)).toBe(true); // robot accumulated
    expect(result.miner.lastSwingMs).toBe(NOW + crawlerTier.swingIntervalMs);
    // Player inventory untouched by robot mining.
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        playerFull.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("clock regression / zero elapsed: same references, nothing happens", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const same = tickMiner(state, miner, NOW, miningContent);
    expect(same.state).toBe(state);
    expect(same.miner).toBe(miner);
    const earlier = tickMiner(state, miner, NOW - 1_000, miningContent);
    expect(earlier.state).toBe(state);
    expect(earlier.miner).toBe(miner);
  });
});

// ============================================================================
// offlineCatchUpMiner (024 override: the SAME shared fill core as the live
// tick, elapsed capped at 8 h — one rate formula, no fork)
// ============================================================================

describe("offlineCatchUpMiner", () => {
  it("1h backlog saturates the robot backpack at capacity; excess cut; player untouched (US1 scenario 4, SC-001)", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    // 1h ≈ 90 ore ≫ capacity 50 → saturates at exactly capacity (clamp).
    expect(backpackUsed(result.miner.inventory).toString()).toBe(capacity.toString());
    expect(result.state).toBe(state); // robot mining never touches state (no vein/RNG)
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        ore.fuelBound ? miningContent.tuning.starterCoalGrant.qty.toString() : ZERO.toString(),
      );
    }
  });

  it("short absence fills PARTIALLY — proportional to elapsed time, not a lump dump (owner override)", () => {
    const state = baseState();
    const miner = crawlerMiner();
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_MINUTE, miningContent);
    const used = backpackUsed(result.miner.inventory);
    expect(used.gt(ZERO)).toBe(true);
    expect(used.lt(capacity)).toBe(true); // 1 min ≈ 1.5 ore ≪ 50
    expect(result.miner.lastSwingMs).toBe(NOW + ONE_MINUTE);
  });

  it("unassigned miner: no ore, clock idle-advances", () => {
    const state = baseState();
    const miner = crawlerMiner({ assignedShaftId: null });
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    expect(backpackUsed(result.miner.inventory).lte(ZERO)).toBe(true);
    expect(result.miner.lastSwingMs).toBe(NOW + ONE_HOUR);
    for (const ore of miningContent.oreTypes) {
      expect(result.state.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("full robot backpack blocks catch-up: nothing produced, clock idle-advances (override — no surviving backlog)", () => {
    const state = robotFullState();
    const miner = state.mine.ownedMiners[0];
    const result = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    expect(result.state).toBe(state);
    expect(result.miner.lastSwingMs).toBe(NOW + ONE_HOUR); // idle advance, not put
    expect(backpackUsed(result.miner.inventory).toString()).toBe(
      backpackUsed(miner.inventory).toString(),
    );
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
// sellMinerOre + minerBackpackValue (024 owner override — Sell replaces
// manual Collect: robot backpack → credits at CURRENT market prices)
// ============================================================================

describe("sellMinerOre", () => {
  it("converts the whole backpack to credits at current prices; empties it; player backpack untouched", () => {
    const state = stateWithRobot({ copper: d(30), cassiterite: d(10) });
    const priceCopper = state.market.prices.copper;
    const priceCassiterite = state.market.prices.cassiterite;
    const expectedGain = d(30).mul(priceCopper).add(d(10).mul(priceCassiterite));

    const next = sellMinerOre(state, miningContent, "crawler");
    expect(next.mine.credits.toString()).toBe(state.mine.credits.add(expectedGain).toString());
    const robot = next.mine.ownedMiners[0];
    expect(backpackUsed(robot.inventory).lte(ZERO)).toBe(true);
    expect(robot.inventory.copper).toBeUndefined(); // emptied map — nothing carried
    // The player backpack is never involved in a robot sell.
    for (const ore of miningContent.oreTypes) {
      expect(next.mine.inventory[ore.id].toString()).toBe(
        state.mine.inventory[ore.id].toString(),
      );
    }
  });

  it("no-ops by reference: empty robot backpack, unknown tierId, unowned miner", () => {
    const emptyRobot = stateWithRobot({});
    expect(sellMinerOre(emptyRobot, miningContent, "crawler")).toBe(emptyRobot);

    // Unknown tier definition: no-op, no crash.
    const someOre = stateWithRobot({ copper: d(10) });
    expect(sellMinerOre(someOre, miningContent, "no-such-tier")).toBe(someOre);

    // Miner not owned: no-op.
    const noMiner = stateWithRobot({ copper: d(10) });
    expect(sellMinerOre(noMiner, miningContent, "mining-bot")).toBe(noMiner);
  });

  it("selling one robot leaves other robots untouched", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [
          crawlerMiner({ inventory: { copper: d(10) } }),
          { tierId: "mining-bot", assignedShaftId: null, upgradeLevels: {}, lastSwingMs: NOW, inventory: { cassiterite: d(40) } },
        ],
      },
    };
    const priceCopper = state.market.prices.copper;
    const next = sellMinerOre(state, miningContent, "crawler");
    expect(next.mine.credits.toString()).toBe(
      state.mine.credits.add(d(10).mul(priceCopper)).toString(),
    );
    const crawler = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    const bot = next.mine.ownedMiners.find((m) => m.tierId === "mining-bot")!;
    expect(backpackUsed(crawler.inventory).lte(ZERO)).toBe(true);
    expect(bot.inventory.cassiterite.toString()).toBe(d(40).toString()); // untouched
  });

  it("a full PLAYER backpack never blocks selling (the player backpack is not involved)", () => {
    const fullPlayer = stateWithRobot(
      { copper: d(10) },
      playerInventoryWith("copper", d(100)),
    );
    const priceCopper = fullPlayer.market.prices.copper;
    const next = sellMinerOre(fullPlayer, miningContent, "crawler");
    expect(next.mine.credits.toString()).toBe(
      fullPlayer.mine.credits.add(d(10).mul(priceCopper)).toString(),
    );
    expect(backpackUsed(next.mine.ownedMiners[0].inventory).lte(ZERO)).toBe(true);
    // Player inventory untouched (still full copper).
    expect(next.mine.inventory.copper.toString()).toBe(d(100).toString());
  });

  it("minerBackpackValue previews the exact sell gain; ZERO for an unknown miner", () => {
    const state = stateWithRobot({ copper: d(30), cassiterite: d(10) });
    const value = minerBackpackValue(state, miningContent, "crawler");
    expect(value.toString()).toBe(
      d(30).mul(state.market.prices.copper).add(d(10).mul(state.market.prices.cassiterite)).toString(),
    );
    const next = sellMinerOre(state, miningContent, "crawler");
    expect(next.mine.credits.sub(state.mine.credits).toString()).toBe(value.toString());
    expect(minerBackpackValue(state, miningContent, "no-such-tier").toString()).toBe(
      ZERO.toString(),
    );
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
      mine: { ...base.mine, credits: ZERO, ownedMiners: [crawlerMiner()] },
    };
    const next = buyMinerUpgrade(state, miningContent, "crawler", upg.id);
    expect(next).toBe(state);
  });

  it("no-op if already at max level", () => {
    const base = baseState();
    const upg = crawlerTier.upgrades[0];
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
    const state: MiningState = {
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
    const state: MiningState = {
      ...base,
      mine: { ...base.mine, ownedMiners: [crawlerMiner()] },
    };
    const next = assignMinerShaft(state, miningContent, "crawler", "nonexistent-locked-shaft");
    expect(next).toBe(state);
  });

  it("clears assignment when shaftId is null", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: { ...base.mine, ownedMiners: [crawlerMiner()] },
    };
    const next = assignMinerShaft(state, miningContent, "crawler", null);
    const miner = next.mine.ownedMiners.find((m) => m.tierId === "crawler")!;
    expect(miner.assignedShaftId).toBeNull();
  });
});
describe("056 prestige automation modifiers", () => {
  const mods = (owned: string[]) => ({
    intervalFactor: owned.includes("speed") ? 0.75 : 1,
    yieldMultiplier: owned.includes("yield") ? d(1.5) : d(1),
    autoSell: owned.includes("auto-sell"),
  });
  it("speed multiplies interval by 0.75 (floor kept), yield by 1.5", () => {
    const miner = crawlerMiner();
    expect(effectiveSwingIntervalMs(miner, crawlerTier, mods(["speed"]))).toBeCloseTo(
      Math.max(crawlerTier.swingIntervalMs * 0.75, crawlerTier.swingIntervalMs / 2),
    );
    expect(effectiveYieldMultiplier(miner, crawlerTier, mods(["yield"])).toNumber()).toBeCloseTo(1.5);
  });
  it("auto-sell sells full backpack via tickMiner and adds credits", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [crawlerMiner({ inventory: { [miningContent.oreTypes[0].id]: crawlerTier.baseBackpackCapacity } })],
        prestige: { points: 0, ownedUpgradeIds: ["auto-sell"], hasPrestiged: true },
      },
    };
    const result = tickMiner(state, state.mine.ownedMiners[0], NOW + ONE_MINUTE, miningContent);
    expect(result.miner.inventory).toEqual({});
    expect(result.state.mine.credits.gt(state.mine.credits)).toBe(true);
  });
});

// ============================================================================
// 061 uniform cap guard (offline Auto-Sell fix) — contract §2: per
// pass-through, credit at most min(E, 8 h) of production and consume the
// FULL real elapsed against the miner clock; Auto-Sell on credits the
// window closed-form (rate × W) through the byte-unchanged sell step.
// CI-only; assertions structural per the file convention, exact Decimal
// scaling where the arithmetic permits.
// ============================================================================

/** Fresh prestige shape with Auto-Sell owned (the 056 block's inline shape promoted). */
function autoSellPrestige() {
  return { points: 0, ownedUpgradeIds: ["auto-sell"], hasPrestiged: true };
}

/** Auto-Sell-owned state with the given owned miners. */
function autoSellStateWithMiners(miners: OwnedMinerState[]): MiningState {
  const base = baseState();
  return {
    ...base,
    mine: { ...base.mine, ownedMiners: miners, prestige: autoSellPrestige() },
  };
}

/** State with one Auto-Sell-owning crawler carrying `robotInv`. */
function autoSellState(robotInv: Record<string, Decimal> = {}): MiningState {
  return autoSellStateWithMiners([crawlerMiner({ inventory: robotInv })]);
}

/** Total value one pass conveys: credits delta + the robot backpack's settled
 * value (reuses the exported pricing preview). */
function totalValue(before: MiningState, after: MiningState, tierId = "crawler"): Decimal {
  return after.mine.credits
    .sub(before.mine.credits)
    .add(minerBackpackValue(after, miningContent, tierId));
}

/** Per-tier 8-h reference totals — the maximum legitimate payment per miner
 * (Auto-Sell on, window exactly at the cap: offlineCatchUpMiner at NOW + 8 h). */
function eightHourReference(
  miners: OwnedMinerState[] = [crawlerMiner()],
): Record<string, Decimal> {
  const refs: Record<string, Decimal> = {};
  for (const m of miners) {
    const state = autoSellStateWithMiners(miners);
    const result = offlineCatchUpMiner(state, m, NOW + 8 * ONE_HOUR, miningContent);
    refs[m.tierId] = totalValue(state, result.state, m.tierId);
  }
  return refs;
}

describe("061 uniform cap guard (offline Auto-Sell fix)", () => {
  it("(a) reload after a 20-h absence: pays the 8-h plateau, consumes the full gap, the first online tick adds zero (SC-001)", () => {
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const catchUp = offlineCatchUpMiner(state, miner, NOW + 20 * ONE_HOUR, miningContent);

    // Plateau: the pass conveys exactly the 8-h reference — the maximum
    // legitimate payment (the window binds at 8 h; the payout never grows
    // with the absence length).
    expect(totalValue(state, catchUp.state).toString()).toBe(
      eightHourReference().crawler.toString(),
    );
    // Full consumption: the clock advanced by the FULL 20 h, not the window.
    expect(catchUp.miner.lastSwingMs).toBe(NOW + 20 * ONE_HOUR);
    expect(Object.keys(catchUp.miner.inventory)).toEqual(["coal"]);
    expect(catchUp.state.mine.credits.gt(state.mine.credits)).toBe(true);

    // First online tick at the load timestamp: same references — zero beyond
    // the catch-up (the nowMs <= lastSwingMs guard).
    const loadTick = tickMiner(catchUp.state, catchUp.miner, NOW + 20 * ONE_HOUR, miningContent);
    expect(loadTick.state).toBe(catchUp.state);
    expect(loadTick.miner).toBe(catchUp.miner);

    // Frames add only genuine elapsed: exact clock, no premature sale, real production.
    let s = loadTick.state;
    let m = loadTick.miner;
    let now = NOW + 20 * ONE_HOUR;
    const creditsAfterCatchUp = s.mine.credits.toString();
    for (let i = 0; i < 5; i++) {
      now += 16;
      const r = tickMiner(s, m, now, miningContent);
      s = r.state;
      m = r.miner;
    }
    expect(m.lastSwingMs).toBe(now);
    expect(s.mine.credits.toString()).toBe(creditsAfterCatchUp); // headroom stays ≫ P — no sale
    expect(backpackUsed(m.inventory).gt(ZERO)).toBe(true); // genuine elapsed still produces
  });

  it("(a2) plateau: a 72-h absence totals identically to a 20-h one (SC-004)", () => {
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const r20 = offlineCatchUpMiner(state, miner, NOW + 20 * ONE_HOUR, miningContent);
    const r72 = offlineCatchUpMiner(state, miner, NOW + 72 * ONE_HOUR, miningContent);
    expect(totalValue(state, r72.state).toString()).toBe(totalValue(state, r20.state).toString());
    expect(r72.miner.lastSwingMs).toBe(NOW + 72 * ONE_HOUR);
  });

  it("(b) save import via the first tick: the stale-clock gap is capped by tickMiner itself (SC-007)", () => {
    // importSave runs NO miner catch-up (storage.ts:151-160) — modeled purely
    // at engine level (no localStorage/atob): fresh state, stale clock, the
    // FIRST online tick sees the whole 20-h gap.
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const first = tickMiner(state, miner, NOW + 20 * ONE_HOUR, miningContent);
    expect(totalValue(state, first.state).toString()).toBe(
      eightHourReference().crawler.toString(),
    );
    expect(first.miner.lastSwingMs).toBe(NOW + 20 * ONE_HOUR); // full gap consumed

    // A repeat tick at the same timestamp: same-reference no-op.
    const again = tickMiner(first.state, first.miner, NOW + 20 * ONE_HOUR, miningContent);
    expect(again.state).toBe(first.state);
    expect(again.miner).toBe(first.miner);

    // Following frames add only genuine elapsed.
    let s = again.state;
    let m = again.miner;
    let now = NOW + 20 * ONE_HOUR;
    const credits = s.mine.credits.toString();
    for (let i = 0; i < 5; i++) {
      now += 16;
      const r = tickMiner(s, m, now, miningContent);
      s = r.state;
      m = r.miner;
    }
    expect(m.lastSwingMs).toBe(now);
    expect(s.mine.credits.toString()).toBe(credits);
  });

  it("(c) hidden-tab / sleeping-device resume: the first 9-h tick pays the 8-h window and consumes all 9 h (SC-007)", () => {
    // The page stayed open — no load, no offline entry: tickMiner sees the whole gap.
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const r = tickMiner(state, miner, NOW + 9 * ONE_HOUR, miningContent);
    expect(totalValue(state, r.state).toString()).toBe(
      eightHourReference().crawler.toString(),
    );
    expect(r.miner.lastSwingMs).toBe(NOW + 9 * ONE_HOUR); // the FULL 9 h consumed
    expect(Object.keys(r.miner.inventory)).toEqual(["coal"]);

    // Subsequent ticks add nothing beyond genuine elapsed.
    const after = tickMiner(r.state, r.miner, NOW + 9 * ONE_HOUR + 16, miningContent);
    expect(after.state.mine.credits.toString()).toBe(r.state.mine.credits.toString());
    expect(after.miner.lastSwingMs).toBe(NOW + 9 * ONE_HOUR + 16);
  });

  it("within-cap 4-h absence, Auto-Sell on: total == 8-h reference ÷ 2 at the same settled prices (FR-003 parity, SC-002)", () => {
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const r = offlineCatchUpMiner(state, miner, NOW + 4 * ONE_HOUR, miningContent);
    // Exact Decimal scaling: rate × 4h == (rate × 8h) ÷ 2 per channel, and the
    // credit accumulation lands on the same values at the same prices.
    expect(totalValue(state, r.state).toString()).toBe(
      eightHourReference().crawler.div(2).toString(),
    );
    // Full consumption + cycling sold through the existing pricing path.
    expect(r.miner.lastSwingMs).toBe(NOW + 4 * ONE_HOUR);
    expect(Object.keys(r.miner.inventory)).toEqual(["coal"]);
  });

  it("within-cap 4-h absence, Auto-Sell off: single-fill saturation with excess cut; the clock consumes the full absence; nothing after (SC-003)", () => {
    const state = stateWithRobot({});
    const miner = state.mine.ownedMiners[0];
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    const r = offlineCatchUpMiner(state, miner, NOW + 4 * ONE_HOUR, miningContent);
    // 4 h ≈ 360 ore ≫ capacity 50 → one fill saturates exactly (clamp, 023).
    expect(backpackUsed(r.miner.inventory).toString()).toBe(capacity.toString());
    // Full consumption: the clock advanced by the FULL 4 h (061 rule —
    // pre-fix it advanced by the time-to-fill only).
    expect(r.miner.lastSwingMs).toBe(NOW + 4 * ONE_HOUR);
    // Online ticks after load add nothing: the full backpack idles the clock.
    const after = tickMiner(r.state, r.miner, NOW + 4 * ONE_HOUR + 16, miningContent);
    expect(after.state).toBe(r.state);
    expect(backpackUsed(after.miner.inventory).toString()).toBe(
      backpackUsed(r.miner.inventory).toString(),
    );
    expect(after.miner.lastSwingMs).toBe(NOW + 4 * ONE_HOUR + 16);
  });

  it("sub-fill-time absence (1 min), Auto-Sell on: the proportional partial fill stays in the backpack — no sale", () => {
    const state = autoSellState();
    const miner = state.mine.ownedMiners[0];
    const capacity = effectiveBackpackCapacity(miner, crawlerTier);
    const r = offlineCatchUpMiner(state, miner, NOW + ONE_MINUTE, miningContent);
    const used = backpackUsed(r.miner.inventory);
    expect(used.gt(ZERO)).toBe(true);
    expect(used.lt(capacity)).toBe(true); // 1 min ≈ 1.5 ore ≪ 50 — the window never saturates
    expect(r.state.mine.credits.toString()).toBe(state.mine.credits.toString()); // no sale
    expect(r.miner.lastSwingMs).toBe(NOW + ONE_MINUTE);
  });

  it("(d) normal 16-ms frames: clock exact, on/off inventories identical, no premature sale (FR-005, R3)", () => {
    const runFrames = (autoSell: boolean) => {
      const state = autoSell ? autoSellState() : stateWithRobot({});
      let s = state;
      let m = state.mine.ownedMiners[0];
      let now = NOW;
      let monotone = true;
      let prevUsed = ZERO;
      for (let i = 0; i < 200; i++) {
        now += 16;
        const r = tickMiner(s, m, now, miningContent);
        s = r.state;
        m = r.miner;
        const used = backpackUsed(m.inventory);
        if (used.lt(prevUsed)) monotone = false;
        prevUsed = used;
      }
      return { state: s, miner: m, now, monotone };
    };
    const off = runFrames(false);
    const on = runFrames(true);
    // Clock exact after the sequence: NOW + 200 × 16 ms.
    expect(off.now).toBe(NOW + 3200);
    expect(off.miner.lastSwingMs).toBe(NOW + 3200);
    expect(on.miner.lastSwingMs).toBe(NOW + 3200);
    // Auto-Sell does not touch the fill rate: identical inventories.
    for (const ore of miningContent.oreTypes) {
      const a = on.miner.inventory[ore.id] ?? ZERO;
      const b = off.miner.inventory[ore.id] ?? ZERO;
      expect(a.toString()).toBe(b.toString());
    }
    // No premature sale in the on-run: credits unchanged (P ≪ headroom per frame).
    expect(on.state.mine.credits.toString()).toBe(off.state.mine.credits.toString());
    // The off-run grows monotonically and stays sub-capacity.
    expect(off.monotone).toBe(true);
    expect(backpackUsed(off.miner.inventory).gt(ZERO)).toBe(true);
    expect(
      backpackUsed(off.miner.inventory).lt(effectiveBackpackCapacity(crawlerMiner(), crawlerTier)),
    ).toBe(true);
  });

  it("mid-sequence fill + manual sell (Auto-Sell off): saturation, sell, gradual resumption — clock exact throughout (FR-004)", () => {
    const state = stateWithRobot({});
    let s = state;
    let m = state.mine.ownedMiners[0];
    let now = NOW;
    const capacity = effectiveBackpackCapacity(m, crawlerTier);
    let full = false;
    for (let i = 0; i < 40 && !full; i++) {
      now += 2 * ONE_MINUTE; // 2 min per tick ≈ 3 ore — fills 50 in ≈ 17 ticks
      const r = tickMiner(s, m, now, miningContent);
      s = r.state;
      m = r.miner;
      expect(m.lastSwingMs).toBe(now); // clock == NOW + Σelapsed exactly throughout
      full = backpackUsed(m.inventory).gte(capacity);
    }
    expect(full).toBe(true);
    expect(backpackUsed(m.inventory).toString()).toBe(capacity.toString());
    // Mirror the store's merge (store.ts:533-541): tickMiner results are not
    // written back into ownedMiners by the engine — the caller merges.
    const merged: MiningState = { ...s, mine: { ...s.mine, ownedMiners: [m] } };
    const sold = sellMinerOre(merged, miningContent, "crawler");
    expect(sold.mine.credits.gt(merged.mine.credits)).toBe(true);
    expect(Object.keys(sold.mine.ownedMiners[0].inventory)).toEqual(["coal"]);
    // Gradual resumption: one 2-min tick ≈ 3 ore, not a lump.
    now += 2 * ONE_MINUTE;
    const resumed = tickMiner(sold, sold.mine.ownedMiners[0], now, miningContent);
    expect(resumed.miner.lastSwingMs).toBe(now);
    expect(backpackUsed(resumed.miner.inventory).gt(ZERO)).toBe(true);
    expect(backpackUsed(resumed.miner.inventory).lt(capacity)).toBe(true);
  });

  it("mid-sequence fill crossing (Auto-Sell on): the crossing tick sells through maybeAutoSell — credits gained, sellable cleared and coal retained, clock full (R3/R4)", () => {
    const state = autoSellState();
    let s = state;
    let m = state.mine.ownedMiners[0];
    let now = NOW;
    let crossed = false;
    for (let i = 0; i < 40 && !crossed; i++) {
      now += 2 * ONE_MINUTE;
      const before = s.mine.credits.toString();
      const r = tickMiner(s, m, now, miningContent);
      s = r.state;
      m = r.miner;
      expect(m.lastSwingMs).toBe(now); // the clock consumed the full tick
      if (s.mine.credits.toString() !== before) crossed = true;
    }
    expect(crossed).toBe(true);
    expect(Object.keys(m.inventory)).toEqual(["coal"]);
    expect(s.mine.credits.gt(state.mine.credits)).toBe(true);
  });

  it("interaction: full backpack at absence start with Auto-Sell on — no new production, the pre-existing backpack is still sold, clock consumed (R9)", () => {
    const inv: Record<string, Decimal> = {};
    inv[miningContent.oreTypes[0].id] = crawlerTier.baseBackpackCapacity;
    const state = autoSellState(inv);
    const miner = state.mine.ownedMiners[0];
    const r = offlineCatchUpMiner(state, miner, NOW + ONE_HOUR, miningContent);
    // Sold value == the pre-existing backpack's settled value — nothing new was produced.
    const preValue = minerBackpackValue(state, miningContent, "crawler");
    expect(r.state.mine.credits.sub(state.mine.credits).toString()).toBe(preValue.toString());
    expect(backpackUsed(r.miner.inventory).lte(ZERO)).toBe(true);
    expect(r.miner.lastSwingMs).toBe(NOW + ONE_HOUR);
  });

  it("interaction: two owned robots at one timestamp are capped independently — each pays its own 8-h plateau", () => {
    const miners = [crawlerMiner(), { ...crawlerMiner(), tierId: "mining-bot" }];
    const refs = eightHourReference(miners);
    // Advance each robot through a 20-h absence (the loadGame per-miner loop shape).
    let s = autoSellStateWithMiners(miners);
    for (const tierId of ["crawler", "mining-bot"]) {
      const before = s;
      const m = before.mine.ownedMiners.find((x) => x.tierId === tierId)!;
      const r = offlineCatchUpMiner(before, m, NOW + 20 * ONE_HOUR, miningContent);
      s = r.state;
      expect(totalValue(before, r.state, tierId).toString()).toBe(refs[tierId].toString());
      expect(r.miner.lastSwingMs).toBe(NOW + 20 * ONE_HOUR);
    }
  });
});
