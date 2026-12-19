import { describe, expect, it } from "vitest";
import { migrateV7toV8 } from "../../../src/engine/save/migrate";
import type { RawEnvelope } from "../../../src/engine/save/schema";

describe("v7 to v8 migration", () => {
  it("preserves progression and initializes owned pickaxes + refresh cost map", () => {
    const env: RawEnvelope = {
      version: 7,
      savedAt: 1234,
      state: {
        rng: { seed: "s", counter: 1 },
        mine: {
          activeMineId: "magnetite",
          activeShaftId: "magnetite",
          unlockedShaftIds: ["copper", "magnetite"],
          equippedPickaxeId: "steel",
          inventory: { copper: "0", cassiterite: "0", iron: "0" },
          sites: {},
          credits: "99",
        },
        market: { prices: {}, lastTickMs: 1234, tickCount: 0 },
        lastTick: 1234,
      },
    };
    const out = migrateV7toV8(env);
    const mine = (out.state as { mine: { ownedPickaxeIds: string[]; lastRefreshCostByMine: Record<string, string> } }).mine;
    expect(out.version).toBe(8);
    expect(mine.ownedPickaxeIds).toContain("wood");
    expect(mine.ownedPickaxeIds).toContain("steel");
    // 036: the refresh-cost cache covers every authored mine — the 3 tier
    // shafts, each seeded "0".
    expect(Object.keys(mine.lastRefreshCostByMine).sort()).toEqual(["tier-1", "tier-2", "tier-5"]);
  });
});

