/**
 * Legacy → current save-version migration tests.
 *
 * Hard reset means every legacy save (v1–v4) loads cleanly into a FRESH
 * starter mine of the CURRENT save version. Pre-v5 saves chain-collapse
 * to v5 (legacy combat data discarded) → then preservation-walk v5→v6
 * adds the new market + per-channel inventory shape on top. Legacy combat
 * data is intentionally discarded — spec-sanctioned outcome per
 * `specs/012-mining-pivot/quickstart.md` Gate 6 and
 * `contracts/save-migration.md`. The migration MUST NOT throw on:
 *   - any well-formed pre-v5 envelope (regardless of legacy field shape)
 *   - the chain-collapse path (v1→…→v6, v2→…→v6, v3→…→v6, v4→…→v6)
 *   - a v6 envelope (idempotent / no-op)
 *
 * And it MUST throw on:
 *   - an envelope at a version with no registered step (FR-016 / FR-017)
 *
 * Loading paths exercised:
 *   1. Direct `migrate()` — schema-layer chain-collapse semantics
 *   2. `loadGame()` end-to-end (localStorage → validate → migrate → deserialize)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { migrate } from "../../../src/engine/save/migrate";
import { loadGame } from "../../../src/engine/save/storage";
import { rollDeposit, selectVein } from "../../../src/engine/mining/veins";
import type { RngState } from "../../../src/engine/model";
import {
  CURRENT_SAVE_VERSION,
  SAVE_KEY,
  serialize,
} from "../../../src/engine/save/schema";
import { createInitialMiningState } from "../../../src/engine/state";

const oreIds = miningContent.oreTypes.map((o) => o.id);

/** Fixture: a v1 combat-era envelope. Field shape intentionally NOT v5. */
function v1Envelope(savedAt: number) {
  return {
    version: 1,
    savedAt,
    state: {
      hp: 250,
      maxHp: 250,
      spiritStones: "1234567",
      currentZoneId: "earthroot-forest",
      currentFloor: 3,
      skills: { sword: 7, defence: 2 },
    },
  };
}

/** Fixture: a v2 envelope with a different combat shape (still legacy). */
function v2Envelope(savedAt: number) {
  return {
    version: 2,
    savedAt,
    state: {
      player: { hp: "500", attack: "120", defence: "55" },
      tower: { currentFloor: 12, highestFloor: 18 },
      inventory: { spiritStones: "9.99e15" },
    },
  };
}

/** Fixture: a v3 envelope, again legacy. */
function v3Envelope(savedAt: number) {
  return {
    version: 3,
    savedAt,
    state: {
      stats: { hp: "1e6", attack: "1e4" },
      skills: { dao: { fire: 3 } },
      zone: { id: "azure-peak", floor: 50 },
    },
  };
}

/** Fixture: a v4 envelope — closest legacy to the new shape but still combat. */
function v4Envelope(savedAt: number) {
  return {
    version: 4,
    savedAt,
    state: {
      player: { hp: "9999", attack: "9999", defence: "9999" },
      progress: { currentZoneId: "void", currentFloor: 999 },
      skills: { settled: { sword: "1e9", defence: "1e9" } },
      spiritStones: "1e30",
      lastTick: savedAt - 60_000,
    },
  };
}

const SAVED_AT = 1_700_000_000_000;

describe("migrate (pure, schema layer)", () => {
  it.each([
    ["v1", v1Envelope(SAVED_AT)],
    ["v2", v2Envelope(SAVED_AT)],
    ["v3", v3Envelope(SAVED_AT)],
    ["v4", v4Envelope(SAVED_AT)],
  ])(
    "collapses %s → v6 (legacy fields discarded; preservation walk applied on top)",
    (_label, env) => {
      const migrated = migrate(env);
      expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
      expect(migrated.savedAt).toBe(SAVED_AT);

      // Fresh starter mine: equippedPickaxeId === starter, credits === 0,
      // every channel "0" except the starter coal grant, sites filled from
      // content (per-channel remaining > 0 on at least one channel).
      expect(migrated.state.mine.equippedPickaxeId).toBe(miningContent.tuning.starterPickaxeId);
      expect(migrated.state.mine.activeMineId).toBe(miningContent.tuning.starterMineId);
      expect(migrated.state.mine.credits).toBe("0");
      const grantOreId = miningContent.tuning.starterCoalGrant.oreId;
      for (const id of oreIds) {
        expect(migrated.state.mine.inventory[id]).toBe(
          id === grantOreId ? miningContent.tuning.starterCoalGrant.qty.toString() : "0",
        );
      }

      // Sites must match all authored shaft-site ids.
      const allSiteIds = miningContent.mines.flatMap((m) => m.sites.map((s) => s.id));
      expect(Object.keys(migrated.state.mine.sites).sort()).toEqual(
        allSiteIds.sort(),
      );

      // RNG must be re-seeded deterministically from savedAt (Constitution IV).
      // The collapse chain draws the vein protocol (selectVein + rollDeposit,
      // sporadic hits roll-dependent) FOUR times over all authored sites:
      //   A. `createInitialMiningState` inside `discardAndSeed` (fresh seed),
      //   B. `migrateV13toV14` re-seeding known sites (025 contract),
      //   C. `migrateV14toV15` wholesale site replacement (026 contract),
      //   D. `migrateV18toV19` tier-site rebuild (036 contract).
      // Replay the same protocol in the same content order, threading the
      // rng through all four passes (bump the loop bound when the chain
      // grows another site-touching step).
      expect(migrated.state.rng.seed).toBe(`mine-${SAVED_AT}`);
      let replay: RngState = { seed: `mine-${SAVED_AT}`, counter: 0 };
      for (let p = 0; p < 4; p++) {
        for (const mine of miningContent.mines) {
          for (const siteDef of mine.sites) {
            const nodeType = miningContent.nodeTypes.find(
              (n) => n.id === siteDef.nodeTypeId,
            );
            if (!nodeType) continue;
            const sel = selectVein(nodeType.veins, replay);
            replay = rollDeposit(sel.vein, sel.rng).rng;
          }
        }
      }
      expect(migrated.state.rng.counter).toBe(replay.counter);

      // v6: market exists with prices for EVERY authored channel.
      expect(migrated.state.market).toBeTruthy();
      for (const id of oreIds) {
        expect(migrated.state.market.prices[id]).toBeTruthy();
      }
    },
  );

  it("is idempotent at the current version (no-op pass-through)", () => {
    const fresh = createInitialMiningState(miningContent, SAVED_AT);
    const env = {
      version: CURRENT_SAVE_VERSION,
      savedAt: SAVED_AT,
      state: serialize(fresh) as unknown as Record<string, unknown>,
    };
    const migrated = migrate(env);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.state.mine.credits).toBe("0");
    expect(migrated.state.rng.seed).toBe(`mine-${SAVED_AT}`);
  });

  it("throws on an unregistered legacy version (caller treats as 'start fresh')", () => {
    expect(() =>
      migrate({ version: 0, savedAt: SAVED_AT, state: {} }),
    ).toThrowError(/No migration step from version 0/);
  });

  it("throws on a future version it has no step for (caller treats as 'start fresh')", () => {
    expect(() =>
      migrate({ version: 99, savedAt: SAVED_AT, state: {} }),
    ).toThrowError(/Unknown save version 99/);
  });

  it("never produces a state with combat fields (hard-reset guarantee)", () => {
    const migrated = migrate(v3Envelope(SAVED_AT));
    const stateJson = JSON.stringify(migrated.state);
    // None of the legacy combat keys may survive the migration.
    expect(stateJson).not.toMatch(
      /\b(hp|attack|defence|skills|spiritStones|tower|zone|floor|dao)\b/,
    );
  });
});

describe("loadGame end-to-end (localStorage → migrate → deserialize)", () => {
  const originalWarn = console.warn;
  beforeEach(() => {
    localStorage.clear();
    console.warn = vi.fn(); // silence the expected warnings in error paths
  });
  afterEach(() => {
    console.warn = originalWarn;
  });

  it.each([
    ["v1", v1Envelope(SAVED_AT)],
    ["v2", v2Envelope(SAVED_AT)],
    ["v3", v3Envelope(SAVED_AT)],
    ["v4", v4Envelope(SAVED_AT)],
  ])("loads %s without throwing into a fresh v6 starter mine", (_label, env) => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    const state = loadGame(miningContent, Date.now());
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.mine.equippedPickaxeId).toBe(miningContent.tuning.starterPickaxeId);
    expect(state.mine.credits.eq(0)).toBe(true);
    const grantOreId = miningContent.tuning.starterCoalGrant.oreId;
    for (const id of oreIds) {
      if (id === grantOreId) {
        expect(state.mine.inventory[id].eq(miningContent.tuning.starterCoalGrant.qty)).toBe(true);
      } else {
        expect(state.mine.inventory[id].eq(0)).toBe(true);
      }
    }
    expect(state.rng.seed).toBe(`mine-${SAVED_AT}`);
  });

  it("returns a fresh state when storage is empty (first run)", () => {
    const now = 1_800_000_000_000;
    const state = loadGame(miningContent, now);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.rng.seed).toBe(`mine-${now}`);
  });

  it("returns a fresh state on malformed JSON (silent recovery, never throw)", () => {
    localStorage.setItem(SAVE_KEY, "{not valid json");
    const now = 1_800_000_000_000;
    const state = loadGame(miningContent, now);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.rng.seed).toBe(`mine-${now}`); // re-seeded with the fresh-load nowMs
  });

  it("returns a fresh state on a structurally-invalid envelope (no overwrite from caller)", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ not: "an envelope" }));
    const now = 1_800_000_000_000;
    const state = loadGame(miningContent, now);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.rng.seed).toBe(`mine-${now}`);
  });

  it("returns a fresh state on an unknown future version (graceful)", () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: 99, savedAt: SAVED_AT, state: {} }),
    );
    const now = 1_800_000_000_000;
    const state = loadGame(miningContent, now);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.rng.seed).toBe(`mine-${now}`);
  });

  it("round-trips a v6 save losslessly (save → load → identical state)", () => {
    const fresh = createInitialMiningState(miningContent, SAVED_AT);
    const env = {
      version: CURRENT_SAVE_VERSION,
      savedAt: SAVED_AT,
      state: serialize(fresh),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    // Pin nowMs to savedAt so settleMarket is a no-op (preserves the saved prices/tickCount).
    const loaded = loadGame(miningContent, SAVED_AT);
    expect(loaded.version).toBe(CURRENT_SAVE_VERSION);
    expect(loaded.mine.activeMineId).toBe(fresh.mine.activeMineId);
    expect(loaded.mine.equippedPickaxeId).toBe(fresh.mine.equippedPickaxeId);
    for (const id of oreIds) {
      expect(loaded.mine.inventory[id].toString()).toBe(fresh.mine.inventory[id].toString());
    }
    expect(loaded.mine.credits.toString()).toBe(fresh.mine.credits.toString());
    expect(loaded.rng.seed).toBe(fresh.rng.seed);
    expect(loaded.rng.counter).toBe(fresh.rng.counter);
    for (const [id, site] of Object.entries(fresh.mine.sites)) {
      for (const channelId of Object.keys(site.remaining)) {
        expect(loaded.mine.sites[id].remaining[channelId].toString()).toBe(
          site.remaining[channelId].toString(),
        );
      }
    }
  });
});
