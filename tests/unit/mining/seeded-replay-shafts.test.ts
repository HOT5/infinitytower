import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import { resolve } from "../../../src/engine/mining/resolver";
import { selectVein } from "../../../src/engine/mining/veins";
import { createRng } from "../../../src/engine/rng";

function replay(shaftId: string): string {
  const seeded = createInitialMiningState(content, 1000);
  const shaft = content.mines.find((m) => m.id === shaftId)!;
  const siteDef = shaft.sites[0];
  let site = seeded.mine.sites[siteDef.id];
  let rng = createRng(`replay-${shaftId}`);
  const frames: string[] = [];
  for (let i = 0; i < 25; i++) {
    const r = resolve(
      { kind: "swing", equippedPickaxeId: "iron", siteNodeTypeId: siteDef.nodeTypeId, mineId: shaftId },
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
  it("is deterministic for identical seed and shaft (036: pooled tier shafts)", () => {
    expect(replay("tier-1")).toBe(replay("tier-1"));
    expect(replay("tier-2")).toBe(replay("tier-2"));
    expect(replay("tier-5")).toBe(replay("tier-5"));
  });
});

describe("036 — tier-pool seeded draws (contracts/shaft-consolidation.md §2/§4.2)", () => {
  // R2 ladder endpoints per pool: bulk = top weight, rare = bottom weight.
  const R2_BULK: Record<string, string> = {
    "tier-1-veins": "copper-body", // w=4
    "tier-2-veins": "magnetite-body", // w=11
    "tier-5-veins": "gold-body", // w=2
  };
  const R2_RARE: Record<string, string> = {
    "tier-1-veins": "copper-tin-body", // w=1
    "tier-2-veins": "mica-body", // w=1
    "tier-5-veins": "redstone-body", // w=1
  };

  it("(a) drawn bodies come ONLY from the shaft's tier pool (SC-002)", () => {
    for (const nodeType of content.nodeTypes) {
      const pool = new Set(nodeType.veins.map((v) => v.id));
      let rng = createRng(`pool-only-${nodeType.id}`);
      for (let i = 0; i < 500; i++) {
        const { vein, rng: next } = selectVein(nodeType.veins, rng);
        expect(pool.has(vein.id), `${nodeType.id}: ${vein.id}`).toBe(true);
        rng = next;
      }
    }
  });

  it("(b) the rarest body draws less often than the bulk body per pool (R2 ladder, fixed seed)", () => {
    const N = 660;
    for (const nodeType of content.nodeTypes) {
      let rng = createRng(`ladder-${nodeType.id}`);
      const counts: Record<string, number> = {};
      for (const v of nodeType.veins) counts[v.id] = 0;
      for (let i = 0; i < N; i++) {
        const { vein, rng: next } = selectVein(nodeType.veins, rng);
        counts[vein.id]++;
        rng = next;
      }
      const bulk = R2_BULK[nodeType.id];
      const rare = R2_RARE[nodeType.id];
      expect(counts[bulk], `${nodeType.id}: bulk ${bulk} > rare ${rare}`).toBeGreaterThan(counts[rare]);
    }
  });

  it("(c)+(d) deterministic draw sequence; every fresh deposit consumes exactly ONE vein draw", () => {
    for (const nodeType of content.nodeTypes) {
      const draws = () => {
        let rng = createRng(`pool-det-${nodeType.id}`);
        const ids: string[] = [];
        let deltas = 0;
        for (let i = 0; i < 50; i++) {
          const { vein, rng: next } = selectVein(nodeType.veins, rng);
          ids.push(vein.id);
          deltas += next.counter - rng.counter;
          rng = next;
        }
        return `${ids.join(",")}|${deltas}`;
      };
      expect(draws()).toBe(draws()); // Constitution IV — no Math.random
      let rng = createRng(`pool-draws-${nodeType.id}`);
      for (let i = 0; i < 50; i++) {
        const { rng: next } = selectVein(nodeType.veins, rng);
        expect(next.counter - rng.counter, `${nodeType.id} roll ${i}`).toBe(1);
        rng = next;
      }
    }
  });
});

