/**
 * sellBars tests (029 smelting) — contracts/furnace-engine.md §4 + quickstart
 * table: credits gained equal Σ bars × sellPrice with every authored bar
 * cleared to zero; zero-stock no-op (same reference, US2 sc.3); and the SC-003
 * value margin — every recipe's bar output strictly out-earns its input ore
 * at the ore band MAX (validator-enforced; this is the runtime regression
 * guard, US2 sc.1).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { sellBar, sellBars } from "../../../src/engine/furnace";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;

function withBars(entries: Record<string, number>): MiningState {
  const base = createInitialMiningState(miningContent, T0);
  const bars = { ...base.mine.bars };
  for (const [id, qty] of Object.entries(entries)) bars[id] = d(qty);
  return { ...base, mine: { ...base.mine, bars } };
}

describe("sellBars (US2 sc.1/3)", () => {
  it("credits Σ bars × sellPrice and clears EVERY authored bar to zero", () => {
    const state = withBars({ "copper-bars": 3, "ruby-bars": 2 });
    const sold = sellBars(state, miningContent);
    const copper = miningContent.bars.find((b) => b.id === "copper-bars")!;
    const ruby = miningContent.bars.find((b) => b.id === "ruby-bars")!;
    const expected = d(3).mul(copper.sellPrice).add(d(2).mul(ruby.sellPrice));
    expect(sold.mine.credits.eq(expected)).toBe(true);
    for (const bar of miningContent.bars) {
      expect(sold.mine.bars![bar.id]!.eq(ZERO)).toBe(true);
    }
  });

  it("zero bars → same-reference no-op, credits untouched (US2 sc.3)", () => {
    const state = createInitialMiningState(miningContent, T0);
    expect(sellBars(state, miningContent)).toBe(state);
    const withZeroes = withBars({ "copper-bars": 0 });
    expect(sellBars(withZeroes, miningContent)).toBe(withZeroes);
  });

  it("bars are separate from the ore inventory — selling leaves inventory intact", () => {
    const state = withBars({ "copper-bars": 5 });
    const sold = sellBars(state, miningContent);
    expect(sold.mine.inventory).toEqual(state.mine.inventory);
  });
});

describe("sellBar (031 per-type; contracts/bar-sales.md §1/§4)", () => {
  it("held 3 × sellPrice 45 → credits +135, that type d(0), others + inventory reference-equal", () => {
    // iron-bars sellPrice = 45 (content-driven; 3 × 45 = 135 per §4.1).
    const state = withBars({ "iron-bars": 3, "copper-bars": 2 });
    const sold = sellBar(state, miningContent, "iron-bars");
    expect(sold.mine.credits.sub(state.mine.credits).eq(d(135))).toBe(true);
    expect(sold.mine.bars!["iron-bars"]!.eq(ZERO)).toBe(true);
    // Scope guarantee (FR-005): every other entry carried through by reference.
    expect(sold.mine.bars!["copper-bars"]).toBe(state.mine.bars!["copper-bars"]);
    expect(sold.mine.inventory).toBe(state.mine.inventory);
    for (const bar of miningContent.bars) {
      if (bar.id !== "iron-bars") {
        expect(sold.mine.bars![bar.id]).toBe(state.mine.bars![bar.id]);
      }
    }
  });

  it("unknown barId → same-reference no-op", () => {
    const state = withBars({ "iron-bars": 1 });
    expect(sellBar(state, miningContent, "not-a-bar")).toBe(state);
  });

  it("zero holding → same-reference no-op", () => {
    const state = withBars({ "iron-bars": 0 });
    expect(sellBar(state, miningContent, "iron-bars")).toBe(state);
    const missing = createInitialMiningState(miningContent, T0);
    expect(sellBar(missing, miningContent, "copper-bars")).toBe(missing);
  });
});

describe("SC-003 value margin — bars strictly out-earn input ore at band MAX", () => {
  it("every authored recipe: bar.sellPrice × outputQty > inputQty × ore.sellPriceMax", () => {
    for (const recipe of miningContent.smeltRecipes) {
      const ore = miningContent.oreTypes.find((o) => o.id === recipe.inputOreId)!;
      const bar = miningContent.bars.find((b) => b.id === recipe.outputBarId)!;
      const barValue = bar.sellPrice.mul(recipe.outputQty);
      const oreValue = recipe.inputQty.mul(ore.sellPriceMax);
      expect(
        barValue.gt(oreValue),
        `${recipe.id}: ${barValue.toString()} ≤ ${oreValue.toString()}`,
      ).toBe(true);
    }
  });
});