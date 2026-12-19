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
    // 036: the roster is the 3 consolidated tier shafts — credits 100 unlocks
    // tier-2 (≥ 75); tier-5 (2500) stays locked. The fixture's "magnetite" is
    // retired content (not authored), so the active shaft falls back to the
    // starter — the v6→v7 authored-check precedent.
    expect(mine.activeShaftId).toBe("tier-1");
    expect(mine.unlockedShaftIds).toEqual(["tier-1", "tier-2"]);
    expect(mine.unlockedShaftIds).not.toContain("tier-5");
  });
});

