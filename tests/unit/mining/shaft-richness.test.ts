import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createRng } from "../../../src/engine/rng";
import { createInitialMiningState } from "../../../src/engine/state";
import { resolve } from "../../../src/engine/mining/resolver";
import type { SiteState } from "../../../src/engine/model";
import { ZERO } from "../../../src/lib/decimal";

function runValue(shaftId: string, swings: number, pickaxeId: string): number {
  const state = createInitialMiningState(content, 1000);
  const mine = content.mines.find((m) => m.id === shaftId)!;
  const siteDef = mine.sites[0];
  let site: SiteState = state.mine.sites[siteDef.id];
  let rng = createRng("shaft-richness-seed");
  let total = ZERO;
  for (let i = 0; i < swings; i++) {
    const r = resolve(
      { kind: "swing", equippedPickaxeId: pickaxeId, siteNodeTypeId: siteDef.nodeTypeId, mineId: shaftId },
      site,
      content,
      rng,
    );
    site = r.nextSite;
    rng = r.rng;
    for (const ore of content.oreTypes) {
      total = total.add(r.yields[ore.id].mul(ore.sellPriceMax));
    }
  }
  return Number(total.toString());
}

describe("shaft richness", () => {
  it("a deeper shaft averages at least 25% more value than starter", () => {
    // Quantum (tier 7) mines every material — the richness gap is price-band
    // driven (Copper 0.5–1/1–2 vs Redstone 40–80/6–12), not pickaxe-gated.
    const starter = runValue("copper", 50, "quantum");
    const deeper = runValue("redstone", 50, "quantum");
    expect(deeper).toBeGreaterThanOrEqual(starter * 1.25);
  });
});

