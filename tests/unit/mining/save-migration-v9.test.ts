/**
 * Save migration v8→v9 tests — spec 020 T008.
 * Covers: migrateV8toV9 adds blockProgress:null to all sites, version bump,
 * CURRENT_SAVE_VERSION is 9, loadGame on a v8 envelope produces a valid state.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { migrateV8toV9, migrateV10toV11 } from "../../../src/engine/save/migrate";
import { loadGame } from "../../../src/engine/save/storage";
import { SAVE_KEY, CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import type { RawEnvelope } from "../../../src/engine/save/schema";

describe("migrateV8toV9", () => {
  it("bumps version from 8 to 9", () => {
    const env: RawEnvelope = {
      version: 8,
      savedAt: 1700000000000,
      state: { mine: { sites: {} } },
    };
    const out = migrateV8toV9(env);
    expect(out.version).toBe(9);
  });

  it("adds blockProgress: null to every site", () => {
    const env: RawEnvelope = {
      version: 8,
      savedAt: 1700000000000,
      state: {
        mine: {
          sites: {
            "site-a": { remaining: { copper: "10" }, regenCount: 0 },
            "site-b": { remaining: { tin: "5" }, regenCount: 2 },
          },
        },
      },
    };
    const out = migrateV8toV9(env);
    const sites = (out.state as { mine: { sites: Record<string, unknown> } }).mine.sites;
    expect((sites["site-a"] as { blockProgress: unknown }).blockProgress).toBeNull();
    expect((sites["site-b"] as { blockProgress: unknown }).blockProgress).toBeNull();
  });

  it("preserves all other site fields", () => {
    const env: RawEnvelope = {
      version: 8,
      savedAt: 1700000000000,
      state: {
        mine: {
          sites: {
            "site-a": { remaining: { copper: "42" }, regenCount: 7 },
          },
        },
      },
    };
    const out = migrateV8toV9(env);
    const siteA = (out.state as { mine: { sites: Record<string, Record<string, unknown>> } }).mine.sites["site-a"];
    expect(siteA.regenCount).toBe(7);
    expect((siteA.remaining as Record<string, string>)["copper"]).toBe("42");
  });

  it("preserves all non-mine state fields", () => {
    const env: RawEnvelope = {
      version: 8,
      savedAt: 1700000000000,
      state: {
        mine: { sites: {} },
        market: { tickCount: 5 },
        rng: { seed: "abc", counter: 3 },
      },
    };
    const out = migrateV8toV9(env);
    expect((out.state as { market: { tickCount: number } }).market.tickCount).toBe(5);
    expect((out.state as { rng: { counter: number } }).rng.counter).toBe(3);
  });

  it("handles missing sites gracefully (no sites key)", () => {
    const env: RawEnvelope = {
      version: 8,
      savedAt: 1700000000000,
      state: { mine: {} },
    };
    expect(() => migrateV8toV9(env)).not.toThrow();
    const out = migrateV8toV9(env);
    expect(out.version).toBe(9);
  });

  it("throws if called with wrong version", () => {
    const env: RawEnvelope = { version: 7, savedAt: 0, state: {} };
    expect(() => migrateV8toV9(env)).toThrow();
  });
});

// ============================================================================
// v10 → v11 (021: autoMinerTierId → ownedMiners[])
// ============================================================================

describe("migrateV10toV11", () => {
  const baseV10State = {
    rng: { seed: "test", counter: 0 },
    mine: {
      activeMineId: "abandoned-mine",
      activeShaftId: "abandoned-mine",
      unlockedShaftIds: ["abandoned-mine"],
      equippedPickaxeId: "rusty",
      inventory: { copper: "5", tin: "2" },
      credits: "100",
      sites: {},
    },
    market: { prices: {}, lastTickMs: 1700000000000, tickCount: 0 },
    lastTick: 1700000000000,
  };

  it("bumps version from 10 to 11", () => {
    const env = { version: 10, savedAt: 1700000000000, state: { ...baseV10State } };
    expect(migrateV10toV11(env).version).toBe(11);
  });

  it("produces ownedMiners with one entry when autoMinerTierId was set", () => {
    const env = {
      version: 10,
      savedAt: 1700000000000,
      state: {
        ...baseV10State,
        mine: { ...baseV10State.mine, autoMinerTierId: "crawler" },
      },
    };
    const out = migrateV10toV11(env);
    const mine = (out.state as { mine: Record<string, unknown> }).mine;
    const ownedMiners = mine.ownedMiners as Array<Record<string, unknown>>;
    expect(Array.isArray(ownedMiners)).toBe(true);
    expect(ownedMiners).toHaveLength(1);
    expect(ownedMiners[0].tierId).toBe("crawler");
    expect(ownedMiners[0].assignedShaftId).toBeNull();
    expect(ownedMiners[0].upgradeLevels).toEqual({});
    expect(ownedMiners[0].lastSwingMs).toBe(1700000000000);
  });

  it("produces empty ownedMiners when autoMinerTierId was absent", () => {
    const env = { version: 10, savedAt: 1700000000000, state: { ...baseV10State } };
    const out = migrateV10toV11(env);
    const mine = (out.state as { mine: Record<string, unknown> }).mine;
    expect((mine.ownedMiners as unknown[]).length).toBe(0);
  });

  it("removes autoMinerTierId from mine state", () => {
    const env = {
      version: 10,
      savedAt: 1700000000000,
      state: {
        ...baseV10State,
        mine: { ...baseV10State.mine, autoMinerTierId: "crawler" },
      },
    };
    const out = migrateV10toV11(env);
    const mine = (out.state as { mine: Record<string, unknown> }).mine;
    expect("autoMinerTierId" in mine).toBe(false);
  });

  it("preserves credits and ore inventory unchanged", () => {
    const env = {
      version: 10,
      savedAt: 1700000000000,
      state: {
        ...baseV10State,
        mine: { ...baseV10State.mine, autoMinerTierId: "crawler" },
      },
    };
    const out = migrateV10toV11(env);
    const mine = (out.state as { mine: Record<string, unknown> }).mine;
    expect((mine.credits as string)).toBe("100");
    expect((mine.inventory as Record<string, string>).copper).toBe("5");
  });
});

describe("CURRENT_SAVE_VERSION", () => {
  it("is 11", () => {
    expect(CURRENT_SAVE_VERSION).toBe(11);
  });
});

describe("loadGame — v8 → v9 migration end-to-end", () => {
  beforeEach(() => localStorage.clear());

  it("loads a v8 envelope and returns a valid v9 state with blockProgress on all sites", () => {
    const v8Envelope = {
      version: 8,
      savedAt: 1700000000000,
      state: {
        version: 8,
        rng: { seed: "mine-1700000000000", counter: 0 },
        mine: {
          activeMineId: "abandoned-mine",
          activeShaftId: "abandoned-mine",
          unlockedShaftIds: ["abandoned-mine"],
          equippedPickaxeId: "rusty",
          inventory: { copper: "0", tin: "0" },
          credits: "0",
          sites: {
            "depleted-ore-vein": {
              remaining: { copper: "10", tin: "5" },
              regenCount: 0,
            },
          },
        },
        market: { prices: {}, lastTickMs: 1700000000000, tickCount: 0 },
        lastTick: 1700000000000,
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(v8Envelope));
    const state = loadGame(miningContent, 1700000000000);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    for (const sites of Object.values(state.mine.sites)) {
      expect(Object.prototype.hasOwnProperty.call(sites, "blockProgress")).toBe(true);
      expect(sites.blockProgress).toBeNull();
    }
  });
});
