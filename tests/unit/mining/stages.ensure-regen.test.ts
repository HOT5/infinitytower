/**
 * ensureRegen stage tests — US2 (T033), updated for the 025 vein model (T020).
 * Covers: short-circuit purity, regen bounds, regenCount bump, the contract §4
 * draw-protocol wiring (selectVein + rollDeposit on the site's node type),
 * determinism, 5-regen no-collision invariant (SC-005).
 *
 * A regen now REPLACES `site.remaining` with the selected vein's hit-material
 * map (keys vary per roll), so snapshots use sorted entries rather than a
 * fixed channel list. Helper semantics are pinned by veins.test.ts; here we
 * pin the stage's wiring against them.
 */
import { describe, expect, it } from "vitest";
import { ZERO, d } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { ensureRegen } from "../../../src/engine/mining/stages/ensure-regen";
import { createRng } from "../../../src/engine/rng";
import { rollDeposit, selectVein, veinMaterialIds } from "../../../src/engine/mining/veins";
import type { ExtractionContext } from "../../../src/engine/mining/extractable";
import type { SiteState } from "../../../src/engine/model";

const nodeType = miningContent.nodeTypes.find((n) => n.id === "tier-1-veins")!;
const pickaxe = miningContent.pickaxes.find((p) => p.id === "wood")!;
const oreIds = miningContent.oreTypes.map((o) => o.id);
const nodeOreIds = veinMaterialIds(nodeType.veins);
const shaftMaterials = nodeType.veins.flatMap((v) => v.materials);

/** Union band for an oreId across every authored vein of this shaft. */
function bandFor(oreId: string) {
  const mats = shaftMaterials.filter((m) => m.oreId === oreId);
  const min = mats.reduce((a, m) => (m.startMin.lt(a) ? m.startMin : a), mats[0].startMin);
  const max = mats.reduce((a, m) => (m.startMax.gt(a) ? m.startMax : a), mats[0].startMax);
  return { min, max };
}

/** Key-stable snapshot of a deposit (keys vary with the selected vein). */
function snapshot(site: SiteState): string {
  return Object.entries(site.remaining)
    .map(([id, v]) => `${id}:${v.toString()}`)
    .join("|");
}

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
  return { extractable: { site, nodeType, pickaxe, effectiveHitsPerSwing: pickaxe.hitsPerSwing, eligibleOreIds: oreIds, allowAutoRegen: true, researchYieldFactor: d(1) }, yields, rng: createRng(seed) };
}

describe("ensureRegen — US2 (vein model)", () => {
  it("short-circuits when Σremaining > 0 (RNG NOT advanced, ctx returned by reference)", () => {
    const c = ctx(withRemaining(oreIds[0], d(5)), "test-shortcircuit");
    const out = ensureRegen(c, miningContent);
    expect(out).toBe(c); // referential identity
    expect(out.rng.counter).toBe(c.rng.counter);
    expect(out.extractable.site.regenCount).toBe(3);
  });

  it("regens a fresh vein deposit: keys ⊆ the shaft's vein union, values in authored bands", () => {
    const c = ctx(depleted(), "test-regen-bounds");
    const out = ensureRegen(c, miningContent);
    const remaining = out.extractable.site.remaining;
    expect(Object.keys(remaining).length).toBeGreaterThan(0);
    for (const [oreId, v] of Object.entries(remaining)) {
      expect(nodeOreIds).toContain(oreId);
      const { min, max } = bandFor(oreId);
      expect(v.gte(min)).toBe(true);
      expect(v.lte(max)).toBe(true);
    }
  });

  it("increments regenCount by exactly 1", () => {
    const c = ctx(depleted(), "test-regen-count");
    const out = ensureRegen(c, miningContent);
    expect(out.extractable.site.regenCount).toBe(1);
  });

  it("consumes exactly the contract §4 draw protocol on the site's node type", () => {
    const c = ctx(depleted(), "test-regen-draws");
    // Oracle: replay the contract protocol (vein-generation.md §4) from the
    // same seed — selectVein 1 draw, rollDeposit per-material draws.
    const sel = selectVein(nodeType.veins, c.rng);
    const rolled = rollDeposit(sel.vein, sel.rng);
    const out = ensureRegen(c, miningContent);
    expect(out.rng.counter).toBe(rolled.rng.counter);
    // The deposit equals the replayed roll, key for key.
    expect(Object.keys(out.extractable.site.remaining).sort()).toEqual(Object.keys(rolled.remaining).sort());
    for (const [oreId, v] of Object.entries(out.extractable.site.remaining)) {
      expect(v.toString()).toBe(rolled.remaining[oreId].toString());
    }
  });

  it("is deterministic from the same seed (replay byte-identical)", () => {
    const run = () => snapshot(ensureRegen(ctx(depleted(), "test-regen-replay"), miningContent).extractable.site);
    expect(run()).toBe(run());
  });

  it("5 successive regens stay in bounds AND no two consecutive deposits byte-identical (SC-005)", () => {
    let c = ctx(depleted(), "test-regen-sc005");
    const mixes: string[] = [];
    for (let i = 0; i < 5; i++) {
      c = ensureRegen(c, miningContent);
      mixes.push(snapshot(c.extractable.site));
      // Validate bounds against the shaft's authored bands.
      for (const [oreId, v] of Object.entries(c.extractable.site.remaining)) {
        const { min, max } = bandFor(oreId);
        expect(v.gte(min) && v.lte(max)).toBe(true);
      }
      // Force depletion for the next round.
      const r: Record<string, Decimal> = {};
      for (const id of oreIds) r[id] = ZERO;
      c = { ...c, extractable: { ...c.extractable, site: { ...c.extractable.site, remaining: r } } };
    }
    for (let i = 1; i < mixes.length; i++) expect(mixes[i]).not.toBe(mixes[i - 1]);
  });
});