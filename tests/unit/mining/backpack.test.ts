/**
 * Backpack clamp tests (023).
 * Covers: depositUpToCapacity (exact fit, clamp-to-headroom, zero headroom,
 * multi-channel insertion-order allocation, no input mutation),
 * backpackUsed / backpackHeadroom, buyBackpackUpgrade (cost curve, max-level
 * and credit guards, level derivation), and the 062 flat tap through
 * `reduceAction` — the swing NEVER gates or clamps anymore (FR-001/FR-012);
 * the tap adds exactly `tapYield.qty` and the vein/RNG stay inert.
 * (The 023 "swing block at zero headroom" era is over on this branch.)
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import {
  backpackHeadroom,
  backpackUsed,
  depositUpToCapacity,
} from "../../../src/engine/mining/backpack";
import { reduceAction } from "../../../src/state/store";
import {
  backpackUpgradeCost,
  backpackUpgradeLevel,
  buyBackpackUpgrade,
} from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;
const UPG = "backpack-capacity";
const starter = miningContent.tuning.backpackStarterCapacity;
const upgrade = miningContent.backpackUpgrades.find((u) => u.id === UPG)!;

function baseState() {
  return createInitialMiningState(miningContent, NOW);
}

// ============================================================================
// backpackUsed / backpackHeadroom
// ============================================================================

describe("backpackUsed / backpackHeadroom", () => {
  it("sums all channels", () => {
    const inv = { copper: d(30), cassiterite: d(20), "iron": d(5) };
    expect(backpackUsed(inv).toString()).toBe("55");
  });

  it("headroom never goes negative", () => {
    const inv = { copper: d(150) };
    expect(backpackHeadroom(d(100), inv).toString()).toBe("0");
  });
});

// ============================================================================
// depositUpToCapacity
// ============================================================================

describe("depositUpToCapacity", () => {
  it("deposits everything when it fits exactly", () => {
    const inv = { copper: d(50), cassiterite: d(0) };
    const out = depositUpToCapacity(inv, { copper: d(30), cassiterite: d(20) }, d(100));
    expect(out.copper.toString()).toBe("80");
    expect(out.cassiterite.toString()).toBe("20");
  });

  it("clamps to headroom and cuts the excess", () => {
    const inv = { copper: d(90), cassiterite: d(0) };
    const out = depositUpToCapacity(inv, { copper: d(5), cassiterite: d(20) }, d(100));
    expect(out.copper.toString()).toBe("95"); // only 10 headroom, but copper asks 5
    expect(out.cassiterite.toString()).toBe("5"); // remaining 5 of 20; 15 cut
  });

  it("deposits nothing when the backpack is full", () => {
    const inv = { copper: d(100) };
    const out = depositUpToCapacity(inv, { copper: d(10) }, d(100));
    expect(out.copper.toString()).toBe("100");
  });

  it("allocates headroom in insertion order across channels", () => {
    const inv = { copper: d(0), cassiterite: d(0) };
    // copper first: takes 60 of 100; cassiterite gets the remaining 40 of 90.
    const out = depositUpToCapacity(inv, { copper: d(60), cassiterite: d(90) }, d(100));
    expect(out.copper.toString()).toBe("60");
    expect(out.cassiterite.toString()).toBe("40");
  });

  it("never mutates the input inventory or adds", () => {
    const inv = { copper: d(95), cassiterite: d(0) };
    const adds = { copper: d(10), cassiterite: d(10) };
    depositUpToCapacity(inv, adds, d(100));
    expect(inv.copper.toString()).toBe("95");
    expect(adds.copper.toString()).toBe("10");
  });

  it("never exceeds capacity even with multiple channels", () => {
    const inv = { copper: d(0), cassiterite: d(0) };
    const out = depositUpToCapacity(inv, { copper: d(80), cassiterite: d(80) }, d(100));
    expect(backpackUsed(out).toString()).toBe("100");
  });
});

// ============================================================================
// reduceAction swing — 062 flat tap: the backpack NEVER gates the tap
// (FR-001/FR-012). The 023 stop-on-full behavior is retired on this branch.
// ============================================================================

/** Inventory filled to exactly `capacity` (zero headroom) or `capacity - 1`. */
function inventoryFilledTo(capacity: Decimal): Record<string, Decimal> {
  const inv: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) inv[ore.id] = ZERO;
  inv[miningContent.oreTypes[0].id] = capacity;
  return inv;
}

/** Σ remaining per site — the vein-inertness probe (power.test.ts idiom). */
function remainingTotals(state: MiningState): string[] {
  return Object.values(state.mine.sites).map((site) =>
    Object.values(site.remaining).reduce((a, x) => a.add(x), ZERO).toString(),
  );
}

describe("reduceAction swing — flat tap ignores the backpack (062)", () => {
  it("a full backpack still taps: coal rises by exactly tapYield.qty — no reject, no clamp", () => {
    const state = baseState();
    const full = {
      ...state,
      mine: { ...state.mine, inventory: inventoryFilledTo(state.mine.backpackCapacity) },
    };
    const next = reduceAction(full, { type: "swing" });
    expect(next).not.toBe(full); // the tap NEVER gates (FR-001)
    const tapOreId = miningContent.tuning.tapYield.oreId;
    expect(next.mine.inventory[tapOreId].toString()).toBe(
      (full.mine.inventory[tapOreId] ?? ZERO).add(miningContent.tuning.tapYield.qty).toString(),
    );
    // NOT capacity-clamped (FR-012): coal has no storage limit this row —
    // used may exceed capacity after a tap.
    expect(backpackUsed(next.mine.inventory).gt(full.mine.backpackCapacity)).toBe(true);
  });

  it("tap inertness: the vein remaining and the RNG counter never move", () => {
    const state = baseState();
    const before = remainingTotals(state);
    const next = reduceAction(state, { type: "swing" });
    expect(next.rng.counter).toBe(state.rng.counter);
    expect(remainingTotals(next)).toEqual(before);
  });
});

// ============================================================================
// buyBackpackUpgrade
// ============================================================================

describe("buyBackpackUpgrade", () => {
  it("level 0 at starter capacity", () => {
    expect(backpackUpgradeLevel(baseState(), miningContent, UPG)).toBe(0);
  });

  it("cost follows baseCost × costGrowth^level", () => {
    expect(backpackUpgradeCost(miningContent, UPG, 0).toString()).toBe(upgrade.baseCost.toString());
    expect(backpackUpgradeCost(miningContent, UPG, 1).toString()).toBe(
      upgrade.baseCost.mul(upgrade.costGrowth).toString(),
    );
  });

  it("purchases a level: credits deducted, capacity += delta", () => {
    const fresh = baseState();
    let state = { ...fresh, mine: { ...fresh.mine, credits: d(75) } };
    state = buyBackpackUpgrade(state, miningContent, UPG);
    expect(state.mine.credits.toString()).toBe("0");
    expect(state.mine.backpackCapacity.toString()).toBe(starter.add(upgrade.capacityDelta).toString());
    expect(backpackUpgradeLevel(state, miningContent, UPG)).toBe(1);
  });

  it("rejects when credits are insufficient (same reference)", () => {
    const state = baseState();
    expect(buyBackpackUpgrade(state, miningContent, UPG)).toBe(state);
  });

  it("rejects at max level (same reference)", () => {
    const fresh = baseState();
    const maxed = {
      ...fresh,
      mine: {
        ...fresh.mine,
        credits: d(1e9),
        backpackCapacity: starter.add(upgrade.capacityDelta.mul(upgrade.maxLevel)),
      },
    };
    expect(buyBackpackUpgrade(maxed, miningContent, UPG)).toBe(maxed);
  });

  it("rejects unknown upgrade id (same reference)", () => {
    const state = baseState();
    expect(buyBackpackUpgrade(state, miningContent, "nope")).toBe(state);
  });

  it("FR-011: max achievable capacity covers the top pickaxe yieldMax", () => {
    const topYieldMax = miningContent.pickaxes.reduce(
      (m, p) => (p.yieldMax.gt(m) ? p.yieldMax : m),
      d(0),
    );
    const maxCapacity = miningContent.backpackUpgrades.reduce(
      (cap, u) => cap.add(u.capacityDelta.mul(u.maxLevel)),
      starter,
    );
    expect(topYieldMax.lte(maxCapacity)).toBe(true);
  });
});