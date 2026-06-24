import { describe, expect, it } from "vitest";
import { migrateV6toV7 } from "../../../src/engine/save/migrate";
import type { RawEnvelope } from "../../../src/engine/save/schema";

describe("v6 to v7 migration", () => {
  it("adds shaft unlock state and valid active shaft", () => {
    const env: RawEnvelope = {
      version: 6,
      savedAt: 1000,
      state: {
        rng: { seed: "x", counter: 0 },
        mine: {
          activeMineId: "fractured-depths",
          equippedPickaxeId: "steel",
          credits: "100",
          sites: {},
          inventory: { copper: "0", tin: "0", "iron-ore": "0" },
        },
        market: { prices: { copper: "1", tin: "2", "iron-ore": "4" }, lastTickMs: 1000, tickCount: 0 },
        lastTick: 1000,
      },
    };
    const out = migrateV6toV7(env);
    const mine = (out.state as { mine: { activeShaftId: string; unlockedShaftIds: string[] } }).mine;
    expect(out.version).toBe(7);
    expect(mine.activeShaftId).toBe("fractured-depths");
    expect(mine.unlockedShaftIds).toContain("abandoned-mine");
    expect(mine.unlockedShaftIds).toContain("fractured-depths");
  });
});

