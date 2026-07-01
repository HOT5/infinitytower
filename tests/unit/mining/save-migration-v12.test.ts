/**
 * v11 → v12 save migration (022) — adds `statUpgradeLevels: {}` while preserving
 * all prior progress. Contract: contracts/save-migration-v12.md §6 (SC-006 / FR-010).
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { migrate, migrateV11toV12 } from "../../../src/engine/save/migrate";
import { serialize, deserialize, type RawEnvelope } from "../../../src/engine/save/schema";
import type { MiningState } from "../../../src/engine/model";

const SAVED_AT = 1700000000000;

/** A fresh state with distinguishing progress, at the current (v12) shape. */
function progressedState(): MiningState {
  const fresh = createInitialMiningState(miningContent, SAVED_AT);
  return {
    ...fresh,
    mine: {
      ...fresh.mine,
      credits: d(1234),
      equippedPickaxeId: "steel",
      ownedPickaxeIds: ["rusty", "iron", "steel"],
      unlockedShaftIds: ["abandoned-mine", "fractured-depths"],
      statUpgradeLevels: { "lucky-charm": 2 },
    },
  };
}

/** Serialize the progressed state, then strip the v12 field to look like v11. */
function v11Envelope(): RawEnvelope {
  const serialized = serialize(progressedState());
  const mine = { ...serialized.mine } as Record<string, unknown>;
  delete mine.statUpgradeLevels;
  return { version: 11, savedAt: SAVED_AT, state: { ...serialized, mine } as unknown as Record<string, unknown> };
}

describe("migrateV11toV12", () => {
  it("adds statUpgradeLevels: {} and preserves prior progress", () => {
    const out = migrateV11toV12(v11Envelope());
    expect(out.version).toBe(12);
    const mine = (out.state as { mine: Record<string, unknown> }).mine;
    expect(mine.statUpgradeLevels).toEqual({});
    expect(mine.credits).toBe("1234");
    expect(mine.equippedPickaxeId).toBe("steel");
    expect(mine.ownedPickaxeIds).toEqual(["rusty", "iron", "steel"]);
    expect(mine.unlockedShaftIds).toEqual(["abandoned-mine", "fractured-depths"]);
  });

  it("throws when called with the wrong version", () => {
    expect(() => migrateV11toV12({ version: 10, savedAt: SAVED_AT, state: {} })).toThrow();
  });
});

describe("full walker + deserialize (SC-006 / FR-010)", () => {
  it("a v11 save migrates to a live v12 state with all progress intact", () => {
    const migrated = migrate(v11Envelope());
    expect(migrated.version).toBe(12);
    const live = deserialize(migrated.state);
    expect(live.mine.statUpgradeLevels).toEqual({});
    expect(live.mine.credits.eq(d(1234))).toBe(true);
    expect(live.mine.equippedPickaxeId).toBe("steel");
    expect(live.mine.ownedMiners).toEqual([]);
  });

  it("a v12 save round-trips (serialize → deserialize) with levels intact", () => {
    const roundtrip = deserialize(serialize(progressedState()));
    expect(roundtrip.mine.statUpgradeLevels).toEqual({ "lucky-charm": 2 });
  });
});
