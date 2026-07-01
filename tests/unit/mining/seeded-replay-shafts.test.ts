import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import { resolve } from "../../../src/engine/mining/resolver";
import { computePlayerStats } from "../../../src/engine/mining/stats";
import { createRng } from "../../../src/engine/rng";

const ironStats = computePlayerStats(content, { equippedPickaxeId: "iron", statUpgradeLevels: {} });

function replay(shaftId: string): string {
  const seeded = createInitialMiningState(content, 1000);
  const shaft = content.mines.find((m) => m.id === shaftId)!;
  const siteDef = shaft.sites[0];
  let site = seeded.mine.sites[siteDef.id];
  let rng = createRng(`replay-${shaftId}`);
  const frames: string[] = [];
  for (let i = 0; i < 25; i++) {
    const r = resolve(
      { kind: "swing", stats: ironStats, siteNodeTypeId: siteDef.nodeTypeId, mineId: shaftId },
      site,
      content,
      rng,
    );
    site = r.nextSite;
    rng = r.rng;
    frames.push(
      content.oreTypes.map((o) => r.yields[o.id].toString()).join(",") + `|${site.regenCount}|${rng.counter}`,
    );
  }
  return frames.join(";");
}

describe("seeded replay across shafts", () => {
  it("is deterministic for identical seed and shaft", () => {
    expect(replay("fractured-depths")).toBe(replay("fractured-depths"));
    expect(replay("molten-chasm")).toBe(replay("molten-chasm"));
  });
});

