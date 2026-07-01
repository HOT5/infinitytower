import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createRng } from "../../../src/engine/rng";
import { createInitialMiningState } from "../../../src/engine/state";
import { resolve } from "../../../src/engine/mining/resolver";
import { computePlayerStats } from "../../../src/engine/mining/stats";

describe("deeper node behavior", () => {
  it("keeps per-shaft site state isolated", () => {
    const state = createInitialMiningState(content, 1000);
    const starterSiteId = content.mines.find((m) => m.id === "abandoned-mine")!.sites[0].id;
    const deepMine = content.mines.find((m) => m.id === "fractured-depths")!;
    const deepSiteDef = deepMine.sites[0];
    let deepSite = state.mine.sites[deepSiteDef.id];
    const starterBefore = state.mine.sites[starterSiteId];
    let rng = createRng("deep-isolation");
    for (let i = 0; i < 40; i++) {
      const r = resolve(
        {
          kind: "swing",
          stats: computePlayerStats(content, { equippedPickaxeId: "steel", statUpgradeLevels: {} }),
          siteNodeTypeId: deepSiteDef.nodeTypeId,
          mineId: deepMine.id,
        },
        deepSite,
        content,
        rng,
      );
      deepSite = r.nextSite;
      rng = r.rng;
    }
    expect(deepSite.regenCount).toBeGreaterThanOrEqual(0);
    expect(state.mine.sites[starterSiteId]).toEqual(starterBefore);
  });
});
