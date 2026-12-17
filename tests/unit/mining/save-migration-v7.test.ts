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
          activeMineId: "magnetite",
          equippedPickaxeId: "steel",
          credits: "100",
          sites: {},
          inventory: { copper: "0", cassiterite: "0", iron: "0" },
        },
        market: { prices: { copper: "1", cassiterite: "2", iron: "4" }, lastTickMs: 1000, tickCount: 0 },
        lastTick: 1000,
      },
    };
    const out = migrateV6toV7(env);
    const mine = (out.state as { mine: { activeShaftId: string; unlockedShaftIds: string[] } }).mine;
    expect(out.version).toBe(7);
    // credits 100 unlocks the ≤100 ladder rungs (copper…iron); magnetite is
    // authored AND unlocked, so it survives as the active shaft.
    expect(mine.activeShaftId).toBe("magnetite");
    expect(mine.unlockedShaftIds).toContain("copper");
    expect(mine.unlockedShaftIds).toContain("magnetite");
    expect(mine.unlockedShaftIds).not.toContain("redstone"); // diamond-gated
  });
});

