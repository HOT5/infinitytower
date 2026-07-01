/**
 * ensureRegen stage tests — US2 (T033).
 * Covers: short-circuit purity, regen bounds, regenCount bump, determinism,
 * authored iteration order, 5-regen no-collision invariant (SC-005).
 */
import { describe, expect, it } from "vitest";
import { ZERO, d } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { ensureRegen } from "../../../src/engine/mining/stages/ensure-regen";
import { computePlayerStats } from "../../../src/engine/mining/stats";
import { createRng } from "../../../src/engine/rng";
import type { ExtractionContext } from "../../../src/engine/mining/extractable";
import type { SiteState } from "../../../src/engine/model";

const nodeType = miningContent.nodeTypes.find((n) => n.id === "ore-vein")!;
const stats = computePlayerStats(miningContent, { equippedPickaxeId: "rusty", statUpgradeLevels: {} });
const oreIds = miningContent.oreTypes.map((o) => o.id);
const nodeOreIds = Object.keys(nodeType.regenMix);

function depleted(): SiteState {
  const r: Record<string, Decimal> = {};
  for (const id of oreIds) r[id] = ZERO;
  return { remaining: r, regenCount: 0, blockProgress: null };
}

function withRemaining(oreId: string, amount: Decimal): SiteState {
  const r: Record<string, Decimal> = {};
  for (const id of oreIds) r[id] = ZERO;
  r[oreId] = amount;
  return { remaining: r, regenCount: 3, blockProgress: null };
}

function ctx(site: SiteState, seed: string): ExtractionContext {
  const yields: Record<string, Decimal> = {};
  for (const id of oreIds) yields[id] = ZERO;
  return { extractable: { site, nodeType, stats, eligibleOreIds: oreIds, allowAutoRegen: true }, yields, rng: createRng(seed) };
}

describe("ensureRegen — US2", () => {
  it("short-circuits when Σremaining > 0 (RNG NOT advanced, ctx returned by reference)", () => {
    const c = ctx(withRemaining(oreIds[0], d(5)), "test-shortcircuit");
    const out = ensureRegen(c, miningContent);
    expect(out).toBe(c); // referential identity
    expect(out.rng.counter).toBe(c.rng.counter);
    expect(out.extractable.site.regenCount).toBe(3);
  });

  it("regens every authored regenMix channel into [startMin, startMax]", () => {
    const c = ctx(depleted(), "test-regen-bounds");
    const out = ensureRegen(c, miningContent);
    for (const [oreId, bounds] of Object.entries(nodeType.regenMix)) {
      const v = out.extractable.site.remaining[oreId];
      expect(v.gte(bounds.startMin)).toBe(true);
      expect(v.lte(bounds.startMax)).toBe(true);
    }
  });

  it("increments regenCount by exactly 1", () => {
    const c = ctx(depleted(), "test-regen-count");
    const out = ensureRegen(c, miningContent);
    expect(out.extractable.site.regenCount).toBe(1);
  });

  it("draws exactly C times (one per regenMix entry)", () => {
    const c = ctx(depleted(), "test-regen-draws");
    const before = c.rng.counter;
    const out = ensureRegen(c, miningContent);
    expect(out.rng.counter - before).toBe(Object.keys(nodeType.regenMix).length);
  });

  it("is deterministic from the same seed (replay byte-identical)", () => {
    const run = () =>
      nodeOreIds
        .map((id) => ensureRegen(ctx(depleted(), "test-regen-replay"), miningContent).extractable.site.remaining[id].toString())
        .join("|");
    expect(run()).toBe(run());
  });

  it("iteration order matches authored regenMix order (reseed-comparison)", () => {
    // Re-run with a synthetic content whose regenMix keys are in a different
    // insertion order; the channel that consumed the FIRST draw must change.
    const reordered = {
      ...miningContent,
      nodeTypes: [
        {
          ...nodeType,
          regenMix: Object.fromEntries(Object.entries(nodeType.regenMix).reverse()),
        },
      ],
    };
    const c1 = ctx(depleted(), "test-order");
    const c2 = {
      ...c1,
      extractable: { ...c1.extractable, nodeType: reordered.nodeTypes[0] },
    };
    const o1 = ensureRegen(c1, miningContent);
    const o2 = ensureRegen(c2, reordered);
    // First-drawn channel differs (front-of-list switched).
    const first1 = Object.keys(nodeType.regenMix)[0];
    const firstReordered = Object.keys(reordered.nodeTypes[0].regenMix)[0];
    expect(first1).not.toBe(firstReordered);
    expect(o1.extractable.site.remaining[first1].toString()).not.toBe(
      o2.extractable.site.remaining[first1].toString(),
    );
  });

  it("5 successive regens stay in bounds AND no two consecutive mixes byte-identical (SC-005)", () => {
    let c = ctx(depleted(), "test-regen-sc005");
    const mixes: string[] = [];
    for (let i = 0; i < 5; i++) {
      c = ensureRegen(c, miningContent);
      const snap = nodeOreIds.map((id) => c.extractable.site.remaining[id].toString()).join("|");
      mixes.push(snap);
      // Validate bounds.
      for (const [oreId, bounds] of Object.entries(nodeType.regenMix)) {
        const v = c.extractable.site.remaining[oreId];
        expect(v.gte(bounds.startMin) && v.lte(bounds.startMax)).toBe(true);
      }
      // Force depletion for the next round.
      const r: Record<string, Decimal> = {};
      for (const id of oreIds) r[id] = ZERO;
      c = { ...c, extractable: { ...c.extractable, site: { ...c.extractable.site, remaining: r } } };
    }
    for (let i = 1; i < mixes.length; i++) expect(mixes[i]).not.toBe(mixes[i - 1]);
  });
});
