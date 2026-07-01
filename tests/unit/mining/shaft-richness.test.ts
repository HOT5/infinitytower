import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createRng } from "../../../src/engine/rng";
import { createInitialMiningState } from "../../../src/engine/state";
import { resolve } from "../../../src/engine/mining/resolver";
import { computePlayerStats } from "../../../src/engine/mining/stats";
import type { SiteState } from "../../../src/engine/model";
import { ZERO } from "../../../src/lib/decimal";

const ironStats = computePlayerStats(content, { equippedPickaxeId: "iron", statUpgradeLevels: {} });

function runValue(shaftId: string, swings: number): number {
  const state = createInitialMiningState(content, 1000);
  const mine = content.mines.find((m) => m.id === shaftId)!;
  const siteDef = mine.sites[0];
  let site: SiteState = state.mine.sites[siteDef.id];
  let rng = createRng("shaft-richness-seed");
  let total = ZERO;
  for (let i = 0; i < swings; i++) {
    const r = resolve(
      { kind: "swing", stats: ironStats, siteNodeTypeId: siteDef.nodeTypeId, mineId: shaftId },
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
  it("first deeper shaft averages at least 25% more value than starter", () => {
    const starter = runValue("abandoned-mine", 50);
    const deeper = runValue("fractured-depths", 50);
    expect(deeper).toBeGreaterThanOrEqual(starter * 1.25);
  });
});

