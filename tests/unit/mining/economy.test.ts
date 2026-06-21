/**
 * Economy reducer tests (contracts/economy.md §4 binding).
 *
 * Covers:
 *  - sell math at integer / 0 / 1e9 / 1e30 magnitudes for no drift (SC-006)
 *  - sellAll empty inventory → state unchanged (ref-equal or deep-equal)
 *  - buyUpgrade affordable / exact-cost / insufficient / top-tier paths
 *  - cost-curve invariant: every adjacent pair in the pickaxe chain has
 *    cost ratio ∈ [2.0, 3.0] AND is monotonically increasing (SC-007)
 *  - purity: same input → same output, no RNG drift
 */
import { describe, expect, it } from "vitest";
import { Decimal, d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { sellAll, buyUpgrade } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

function withOre(state: MiningState, ore: Decimal): MiningState {
  return {
    ...state,
    mine: { ...state.mine, inventory: { ...state.mine.inventory, ore } },
  };
}
function withCredits(state: MiningState, credits: Decimal): MiningState {
  return { ...state, mine: { ...state.mine, credits } };
}
function withEquipped(state: MiningState, equippedPickaxeId: string): MiningState {
  return { ...state, mine: { ...state.mine, equippedPickaxeId } };
}

describe("sellAll", () => {
  it.each([
    ["1", d(1)],
    ["10", d(10)],
    ["1000000000", d("1e9")],
    ["1e30", d("1e30")],
  ])("converts ore=%s at sellPrice=1 with no drift (SC-006)", (_label, ore) => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withCredits(withOre(base, ore), d(7));
    const next = sellAll(state, miningContent);
    expect(next.mine.inventory.ore.eq(0)).toBe(true);
    const expectedCredits = d(7).add(ore.mul(miningContent.tuning.sellPrice));
    expect(next.mine.credits.toString()).toBe(expectedCredits.toString());
  });

  it("returns state unchanged when inventory is empty (reject path)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    expect(state.mine.inventory.ore.eq(0)).toBe(true); // sanity
    const next = sellAll(state, miningContent);
    expect(next).toBe(state); // exact ref-equal per contracts/economy.md §3
  });

  it("treats negative ore as no-op (defensive)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withOre(base, d(-1));
    const next = sellAll(state, miningContent);
    expect(next).toBe(state);
  });

  it("is pure — same input produces same output", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withOre(base, d(42));
    const a = sellAll(state, miningContent);
    const b = sellAll(state, miningContent);
    expect(a.mine.credits.toString()).toBe(b.mine.credits.toString());
    expect(a.mine.inventory.ore.toString()).toBe(b.mine.inventory.ore.toString());
  });

  it("preserves the RNG counter (no draws in sellAll)", () => {
    const base = createInitialMiningState(miningContent, 1700000000000);
    const state = withOre(base, d(10));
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
    const state = withCredits(withEquipped(base, "steel"), d(10000));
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
    const state = withOre(withCredits(base, iron.upgradeCost!), d(99));
    const next = buyUpgrade(state, miningContent);
    expect(next.mine.inventory.ore.toString()).toBe("99");
    const siteId = miningContent.mines[0].sites[0].id;
    expect(next.mine.sites[siteId].remaining.toString()).toBe(
      state.mine.sites[siteId].remaining.toString(),
    );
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
