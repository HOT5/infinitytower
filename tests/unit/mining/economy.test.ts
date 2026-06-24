/**
 * Economy reducer tests (contracts/economy.md §4 binding) — v6 multi-channel.
 *
 * v6 changes:
 *  - `tuning.sellPrice` removed; per-ore prices live in `state.market.prices`.
 *  - `inventory` is keyed over every authored `OreType.id` (every channel
 *    present, zero balances explicit).
 *  - `sellAll` clears EVERY channel + credits += Σ inventory[c] × prices[c].
 *
 * Covers:
 *  - sell math at integer / 0 / 1e9 / 1e30 magnitudes for no drift (SC-006)
 *    on a single seeded channel (copper) → equivalent to v5 sellPrice path
 *  - sellAll empty inventory → state unchanged (ref-equal)
 *  - sellAll clears EVERY channel (post-sell invariant)
 *  - buyUpgrade affordable / exact-cost / insufficient / top-tier paths
 *  - cost-curve invariant: every adjacent pair in the pickaxe chain has
 *    cost ratio ∈ [2.0, 3.0] AND is monotonically increasing (SC-007)
 *  - purity: same input → same output, no RNG drift
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll, buyUpgrade } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const oreIds = miningContent.oreTypes.map((o) => o.id);
const copperId = oreIds[0];

/** Helper: set a single channel's inventory while keeping every other channel at d(0). */
function withInventoryOn(
  state: MiningState,
  channelId: string,
  amount: Decimal,
): MiningState {
  const inventory: Record<string, Decimal> = {};
  for (const id of oreIds) inventory[id] = ZERO;
  inventory[channelId] = amount;
  return {
    ...state,
    mine: { ...state.mine, inventory },
  };
}

function withCredits(state: MiningState, credits: Decimal): MiningState {
  return { ...state, mine: { ...state.mine, credits } };
}
function withEquipped(state: MiningState, equippedPickaxeId: string): MiningState {
  return { ...state, mine: { ...state.mine, equippedPickaxeId } };
}

/** Force a deterministic price grid (overrides whatever the synthetic-tick seed produced). */
function withFixedPrice(state: MiningState, channelId: string, price: Decimal): MiningState {
  const prices: Record<string, Decimal> = { ...state.market.prices };
  prices[channelId] = price;
  return { ...state, market: { ...state.market, prices } };
}

describe("sellAll — v6 multi-channel", () => {
  it.each([
    ["1", d(1)],
    ["10", d(10)],
    ["1000000000", d("1e9")],
    ["1e30", d("1e30")],
  ])("converts copper=%s at price=1 with no drift (SC-006)", (_label, ore) => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, copperId, d(1));
    const state = withCredits(withInventoryOn(withPrice, copperId, ore), d(7));
    const next = sellAll(state, miningContent);
    // Every channel cleared (post-sell invariant).
    for (const id of oreIds) {
      expect(next.mine.inventory[id].eq(0)).toBe(true);
    }
    const expectedCredits = d(7).add(ore); // ore × 1 = ore
    expect(next.mine.credits.toString()).toBe(expectedCredits.toString());
  });

  it("returns state unchanged when inventory is empty across every channel (reject path)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    for (const id of oreIds) {
      expect(state.mine.inventory[id].eq(0)).toBe(true); // sanity
    }
    const next = sellAll(state, miningContent);
    expect(next).toBe(state); // exact ref-equal per contracts/economy.md
  });

  it("treats all-negative inventory as no-op (defensive)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, copperId, d(1));
    const state = withInventoryOn(withPrice, copperId, d(-1));
    const next = sellAll(state, miningContent);
    expect(next).toBe(state);
  });

  it("sums across MULTIPLE channels at their respective prices", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    // Lock in known prices: copper=1, tin=2, iron-ore=5 (matches collapsed-range MVP).
    let state = base;
    state = withFixedPrice(state, oreIds[0], d(1));
    state = withFixedPrice(state, oreIds[1], d(2));
    state = withFixedPrice(state, oreIds[2], d(5));
    // Inventory: 10 copper + 5 tin + 2 iron-ore = 10 + 10 + 10 = 30 credits.
    const inventory: Record<string, Decimal> = {};
    inventory[oreIds[0]] = d(10);
    inventory[oreIds[1]] = d(5);
    inventory[oreIds[2]] = d(2);
    state = { ...state, mine: { ...state.mine, inventory, credits: ZERO } };
    const next = sellAll(state, miningContent);
    expect(next.mine.credits.toString()).toBe("30");
    for (const id of oreIds) expect(next.mine.inventory[id].eq(0)).toBe(true);
  });

  it("is pure — same input produces same output", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, copperId, d(1));
    const state = withInventoryOn(withPrice, copperId, d(42));
    const a = sellAll(state, miningContent);
    const b = sellAll(state, miningContent);
    expect(a.mine.credits.toString()).toBe(b.mine.credits.toString());
    expect(a.mine.inventory[copperId].toString()).toBe(b.mine.inventory[copperId].toString());
  });

  it("preserves the RNG counter (no draws in sellAll)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const withPrice = withFixedPrice(base, copperId, d(1));
    const state = withInventoryOn(withPrice, copperId, d(10));
    const next = sellAll(state, miningContent);
    expect(next.rng.seed).toBe(state.rng.seed);
    expect(next.rng.counter).toBe(state.rng.counter);
  });
});

describe("buyUpgrade", () => {
  const iron = miningContent.pickaxes.find((p) => p.id === "iron")!;
  const steel = miningContent.pickaxes.find((p) => p.id === "steel")!;

  it("swaps tier and deducts exact cost when credits === cost (edge case)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(base, iron.upgradeCost!);
    const next = buyUpgrade(state, miningContent);
    expect(next.mine.equippedPickaxeId).toBe("iron");
    expect(next.mine.credits.eq(0)).toBe(true);
  });

  it("swaps tier and deducts cost when credits > cost", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(base, iron.upgradeCost!.mul(2));
    const next = buyUpgrade(state, miningContent);
    expect(next.mine.equippedPickaxeId).toBe("iron");
    expect(next.mine.credits.toString()).toBe(iron.upgradeCost!.toString());
  });

  it("returns state unchanged when credits < cost (reject path, FR-012)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(base, iron.upgradeCost!.sub(1));
    const next = buyUpgrade(state, miningContent);
    expect(next).toBe(state);
  });

  it("returns state unchanged at top tier with no next (FR-013)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const topTier = miningContent.pickaxes[miningContent.pickaxes.length - 1].id;
    const state = withCredits(withEquipped(base, topTier), d(10000));
    const next = buyUpgrade(state, miningContent);
    expect(next).toBe(state);
  });

  it("buys the next tier in the chain (iron→steel), not by array position", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(withEquipped(base, "iron"), steel.upgradeCost!);
    const next = buyUpgrade(state, miningContent);
    expect(next.mine.equippedPickaxeId).toBe("steel");
    expect(next.mine.credits.eq(0)).toBe(true);
  });

  it("is pure — same input produces same output", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(base, iron.upgradeCost!);
    const a = buyUpgrade(state, miningContent);
    const b = buyUpgrade(state, miningContent);
    expect(a.mine.equippedPickaxeId).toBe(b.mine.equippedPickaxeId);
    expect(a.mine.credits.toString()).toBe(b.mine.credits.toString());
  });

  it("preserves the RNG counter (no draws in buyUpgrade)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(base, iron.upgradeCost!);
    const next = buyUpgrade(state, miningContent);
    expect(next.rng.seed).toBe(state.rng.seed);
    expect(next.rng.counter).toBe(state.rng.counter);
  });

  it("preserves the inventory + the vein remaining (only credits + tier change)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withInventoryOn(withCredits(base, iron.upgradeCost!), copperId, d(99));
    const next = buyUpgrade(state, miningContent);
    expect(next.mine.inventory[copperId].toString()).toBe("99");
    const siteId = miningContent.mines[0].sites[0].id;
    // remaining is a Record now — compare per-channel.
    for (const id of Object.keys(state.mine.sites[siteId].remaining)) {
      expect(next.mine.sites[siteId].remaining[id].toString()).toBe(
        state.mine.sites[siteId].remaining[id].toString(),
      );
    }
  });
});

describe("cost-curve invariant (SC-007)", () => {
  it("every adjacent tier pair has cost ratio ∈ [2.0, 3.0] and monotone-increasing", () => {
    const chain: typeof miningContent.pickaxes = [];
    const starter = miningContent.pickaxes.find((p) => p.prereqTierId === undefined);
    if (!starter) throw new Error("no starter tier");
    let cur: (typeof miningContent.pickaxes)[number] | undefined = starter;
    while (cur) {
      chain.push(cur);
      cur = miningContent.pickaxes.find((p) => p.prereqTierId === cur!.id);
    }
    expect(chain.length).toBe(miningContent.pickaxes.length); // linear, no orphans
    for (let i = 1; i < chain.length; i++) {
      const prev = chain[i - 1];
      const curr = chain[i];
      if (prev.upgradeCost && curr.upgradeCost) {
        expect(curr.upgradeCost.gt(prev.upgradeCost)).toBe(true); // monotone
        const ratio = curr.upgradeCost.div(prev.upgradeCost).toNumber();
        expect(ratio).toBeGreaterThanOrEqual(2.0);
        expect(ratio).toBeLessThanOrEqual(3.0);
      }
    }
  });
});
