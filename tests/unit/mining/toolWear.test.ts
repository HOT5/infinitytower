/**
 * applyWear tests (contracts/tool-economy.md §3 binding) — 028.
 *
 * Player-swing wear only: the EQUIPPED tool loses `wearPerBlock` durability,
 * clamped at 0 (mining stays possible — soft penalty, FR-006). Auto-miners
 * never route through this helper (FR-010 — covered by absence of any call
 * site in the autoMiner/tick path, not by this file).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { applyWear } from "../../../src/engine/mining/toolWear";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const wood = miningContent.pickaxes.find((p) => p.id === "wood")!;

function base(): MiningState {
  return createInitialMiningState(miningContent, 1700000000000);
}

function withDurability(state: MiningState, entries: Record<string, number | string>): MiningState {
  const pickaxeDurability: Record<string, Decimal> = {};
  for (const [id, value] of Object.entries(entries)) pickaxeDurability[id] = d(value);
  return { ...state, mine: { ...state.mine, pickaxeDurability } };
}

describe("applyWear — player-swing durability decrement (§3)", () => {
  it("decrements the equipped tool by wearPerBlock; other owned tools untouched", () => {
    const state = withDurability(base(), { wood: 100, iron: 200 });
    const next = applyWear(state, miningContent);
    expect(next).not.toBe(state);
    expect(next.mine.pickaxeDurability?.wood?.toString()).toBe(String(100 - wood.wearPerBlock.toNumber()));
    expect(next.mine.pickaxeDurability?.iron?.toString()).toBe("200"); // not equipped → untouched
  });

  it("absent map key reads FULL — first wear decrements from durabilityMax", () => {
    // Fresh state (createInitialMiningState seeds no durability map).
    const state = base();
    const next = applyWear(state, miningContent);
    expect(next.mine.pickaxeDurability?.wood?.toString()).toBe(
      wood.durabilityMax.sub(wood.wearPerBlock).toString(),
    );
  });

  it("clamps at 0 — never negative (durability ≤ 0 stays minable)", () => {
    const state = withDurability(base(), { wood: 0.5 }); // less than one wearPerBlock
    const next = applyWear(state, miningContent);
    expect(next.mine.pickaxeDurability?.wood?.toString()).toBe("0");
  });

  it("already at 0 → SAME state reference (no-op re-render skip)", () => {
    const state = withDurability(base(), { wood: 0 });
    expect(applyWear(state, miningContent)).toBe(state);
  });

  it("is pure — same input produces same output, no RNG or clock touched", () => {
    const state = withDurability(base(), { wood: 50 });
    const a = applyWear(state, miningContent);
    const b = applyWear(state, miningContent);
    expect(a.mine.pickaxeDurability?.wood?.toString()).toBe(b.mine.pickaxeDurability?.wood?.toString());
    expect(a.rng.seed).toBe(state.rng.seed);
    expect(a.rng.counter).toBe(state.rng.counter);
    expect(a.lastTick).toBe(state.lastTick);
  });

  it("unknown equipped id → same reference (defense-in-depth)", () => {
    const state = { ...base(), mine: { ...base().mine, equippedPickaxeId: "ghost" } };
    expect(applyWear(state, miningContent)).toBe(state);
  });
});