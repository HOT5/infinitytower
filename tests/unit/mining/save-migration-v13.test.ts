/**
 * Save migration v12→v13 tests (024 robot backpack).
 * Covers: migrateV12toV13 seeds inventory {} per owned miner (preserving a
 * valid map), version bump, field preservation, wrong-version guard, chain
 * collapse to CURRENT_SAVE_VERSION, loadGame end-to-end on a v12
 * envelope with a robot (empty backpack → offline catch-up fills it),
 * malformed robot backpack fallback without throwing, and the
 * serialize/deserialize round-trip (contract §4, §6–7).
 */
import { describe, expect, it, beforeEach } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrateV12toV13, migrate } from "../../../src/engine/save/migrate";
import { createInitialMiningState } from "../../../src/engine/state";
import { loadGame } from "../../../src/engine/save/storage";
import {
  SAVE_KEY,
  CURRENT_SAVE_VERSION,
  serialize,
  deserialize,
  toEnvelope,
  type RawEnvelope,
} from "../../../src/engine/save/schema";
import { backpackUsed } from "../../../src/engine/mining/backpack";

const NOW = 1_700_000_000_000;
const ONE_HOUR = 3_600_000;

const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

/**
 * A fully-valid v12 envelope: fresh state serialized, then ownedMiners
 * replaced with one crawler robot in the true v12 shape (NO `inventory`
 * field). lastSwingMs is 1h before savedAt so load-time offline catch-up
 * fires on load.
 */
function v12Envelope(): RawEnvelope {
  const fresh = createInitialMiningState(miningContent, NOW);
  const state = serialize(fresh) as unknown as Record<string, unknown>;
  const mine = state.mine as Record<string, unknown>;
  mine.ownedMiners = [
    {
      tierId: "crawler",
      assignedShaftId: miningContent.tuning.starterMineId,
      upgradeLevels: { "swing-speed": 1 },
      lastSwingMs: NOW - ONE_HOUR,
    },
  ];
  return { version: 12, savedAt: NOW, state };
}

describe("migrateV12toV13", () => {
  it("bumps version from 12 to 13", () => {
    expect(migrateV12toV13(v12Envelope()).version).toBe(13);
  });

  it("seeds an empty robot backpack for every owned miner (US4 scenario 1)", () => {
    const out = migrateV12toV13(v12Envelope());
    const mine = (out.state as unknown as { mine: { ownedMiners: Record<string, unknown>[] } }).mine;
    expect(mine.ownedMiners).toHaveLength(1);
    expect(mine.ownedMiners[0].inventory).toEqual({});
  });

  it("preserves the other miner fields verbatim", () => {
    const out = migrateV12toV13(v12Envelope());
    const mine = (out.state as unknown as { mine: { ownedMiners: Record<string, unknown>[] } }).mine;
    expect(mine.ownedMiners[0].tierId).toBe("crawler");
    expect(mine.ownedMiners[0].assignedShaftId).toBe(miningContent.tuning.starterMineId);
    expect(mine.ownedMiners[0].upgradeLevels).toEqual({ "swing-speed": 1 });
    expect(mine.ownedMiners[0].lastSwingMs).toBe(NOW - ONE_HOUR);
  });

  it("preserves a valid pre-existing inventory map (hand-edited v12)", () => {
    const env = v12Envelope();
    const miners = (env.state.mine as { ownedMiners: Record<string, unknown>[] }).ownedMiners;
    miners[0].inventory = { copper: "5" };
    const out = migrateV12toV13(env);
    const mine = (out.state as unknown as { mine: { ownedMiners: Record<string, unknown>[] } }).mine;
    expect(mine.ownedMiners[0].inventory).toEqual({ copper: "5" });
  });

  it("replaces a malformed inventory with {}", () => {
    const env = v12Envelope();
    const miners = (env.state.mine as { ownedMiners: Record<string, unknown>[] }).ownedMiners;
    miners[0].inventory = "garbage";
    const out = migrateV12toV13(env);
    const mine = (out.state as unknown as { mine: { ownedMiners: Record<string, unknown>[] } }).mine;
    expect(mine.ownedMiners[0].inventory).toEqual({});
  });

  it("preserves all other mine + top-level fields", () => {
    const env = v12Envelope();
    const out = migrateV12toV13(env);
    const state = out.state as unknown as {
      mine: Record<string, unknown>;
      market: Record<string, unknown>;
      rng: Record<string, unknown>;
    };
    const originalMine = env.state.mine as Record<string, unknown>;
    expect(state.mine.credits).toBe(originalMine.credits);
    expect(state.mine.inventory).toEqual(originalMine.inventory);
    expect(state.mine.backpackCapacity).toBe(originalMine.backpackCapacity);
    expect(state.rng).toEqual(env.state.rng);
    expect(state.market).toEqual(env.state.market);
  });

  it("throws when called with the wrong version", () => {
    expect(() => migrateV12toV13({ ...v12Envelope(), version: 11 })).toThrow();
  });
});

describe("migrate chain — older saves arrive at the current version", () => {
  it("v12 arrives at CURRENT_SAVE_VERSION", () => {
    const out = migrate(v12Envelope());
    expect(out.version).toBe(CURRENT_SAVE_VERSION);
  });

  it("v1 chain-collapses all the way to the current version", () => {
    const v1: RawEnvelope = { version: 1, savedAt: NOW, state: {} };
    const out = migrate(v1);
    expect(out.version).toBe(CURRENT_SAVE_VERSION);
    const mine = (out.state as unknown as { mine: Record<string, unknown> }).mine;
    expect(mine.ownedMiners).toEqual([]);
  });
});

describe("loadGame — v12 end-to-end", () => {
  beforeEach(() => localStorage.clear());

  it("loads a v12 robot save: empty backpack at migration, then offline catch-up fills it (US1 scenario 4, SC-004)", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(v12Envelope()));
    const state = loadGame(miningContent, NOW);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    const miner = state.mine.ownedMiners[0];
    // 1h backlog ≫ crawler capacity → clamped to exactly the base capacity.
    expect(backpackUsed(miner.inventory).toString()).toBe(crawlerTier.baseBackpackCapacity.toString());
    // The player backpack never received robot ore (the fresh coal grant is the only non-zero channel).
    for (const ore of miningContent.oreTypes) {
      expect(state.mine.inventory[ore.id].toString()).toBe(
        ore.fuelBound ? miningContent.tuning.starterCoalGrant.qty.toString() : ZERO.toString(),
      );
    }
  });

  it("malformed robot inventory falls back to empty without throwing (US4 scenario 2)", () => {
    const env = v12Envelope();
    // No catch-up interference: park lastSwingMs at load time.
    (env.state.mine as { ownedMiners: Record<string, unknown>[] }).ownedMiners[0].lastSwingMs = NOW;
    localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    const state = loadGame(miningContent, NOW);
    // v12 shape has no inventory key at all → migration seeds {}.
    expect(backpackUsed(state.mine.ownedMiners[0].inventory).lte(ZERO)).toBe(true);

    // Now corrupt the v13 shape directly: malformed map → {} + warn, load succeeds.
    const v13 = migrate({ ...env, version: 12 });
    const miners = (v13.state as unknown as { mine: { ownedMiners: Record<string, unknown>[] } }).mine.ownedMiners;
    miners[0].inventory = "not-an-object";
    localStorage.setItem(SAVE_KEY, JSON.stringify(v13));
    const loaded = loadGame(miningContent, NOW);
    expect(backpackUsed(loaded.mine.ownedMiners[0].inventory).toString()).toBe(ZERO.toString());
  });

  it("serialize/deserialize round-trip keeps robot backpacks lossless (contract §6)", () => {
    const base = createInitialMiningState(miningContent, NOW);
    const withRobot = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: miningContent.tuning.starterMineId,
            upgradeLevels: {},
            lastSwingMs: NOW,
            inventory: { copper: d(7), cassiterite: d("3.5") },
          },
        ],
      },
    };
    const envelope = toEnvelope(withRobot, NOW);
    const parsed = JSON.parse(JSON.stringify(envelope));
    const round = deserialize(parsed.state);
    const miner = round.mine.ownedMiners[0];
    expect(miner.inventory.copper.toString()).toBe(d(7).toString());
    expect(miner.inventory.cassiterite.toString()).toBe(d("3.5").toString());
  });
});