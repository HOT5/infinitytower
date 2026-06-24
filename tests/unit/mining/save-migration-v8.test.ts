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
          activeMineId: "fractured-depths",
          activeShaftId: "fractured-depths",
          unlockedShaftIds: ["abandoned-mine", "fractured-depths"],
          equippedPickaxeId: "steel",
          inventory: { copper: "0", tin: "0", "iron-ore": "0" },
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
    expect(mine.ownedPickaxeIds).toContain("rusty");
    expect(mine.ownedPickaxeIds).toContain("steel");
    expect(Object.keys(mine.lastRefreshCostByMine).length).toBeGreaterThanOrEqual(4);
  });
});

