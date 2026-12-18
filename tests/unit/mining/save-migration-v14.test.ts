/**
 * v13 → v14 migration tests (025 GTNH-style ore deposits).
 *
 * Binding contract: `specs/025-gtnh-ore-deposits/contracts/save-migration.md`
 * §5 — the six mandated assertions:
 *   1. preservation table (§3): credits / inventory / upgrades / unlocks /
 *      miners / backpack / market 1:1
 *   2. `remaining` keys ⊆ authored vein materials; values within authored
 *      bands; `blockProgress === null`; `regenCount` preserved
 *   3. determinism: same envelope → byte-identical output (SC-003)
 *   4. unknown site id → old map kept verbatim, no throw
 *   5. malformed site → graceful reset + warning, no throw (Constitution V)
 *   6. idempotence: `migrate` on the current version is a no-op
 *
 * 026 note: the v14→v15 step (GTNH vein rework) replaces ALL sites wholesale,
 * so the step-level 025 contract assertions call `migrateV13toV14` DIRECTLY —
 * the `migrate()` walker now chains v13→v14→v15 and the v15 step would
 * otherwise mask them. The walker-level tests (idempotence) keep `migrate()`.
 *
 * Pure schema layer only (`migrate*()`); `loadGame` end-to-end semantics for
 * legacy collapses live in migrate.v4tov5.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { d } from "../../../src/lib/decimal";
import { migrate, migrateV13toV14 } from "../../../src/engine/save/migrate";
import { CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import { selectVein, rollDeposit } from "../../../src/engine/mining/veins";
import type { RngState } from "../../../src/engine/model";
import type { NodeTypeDef } from "../../../src/content/mining";

const SAVED_AT = 1_700_000_000_000;
const FX_SEED = "v14-migration-test";
const FX_COUNTER = 7;

const oreIds = miningContent.oreTypes.map((o) => o.id);

/** Known site ids used by the fixture (authored sites in the current content). */
const KNOWN_SITES = ["copper-site", "magnetite-site", "gold-site"] as const;
const GHOST_SITE = "legacy-ghost-vein";

function nodeTypeForSite(siteId: string): NodeTypeDef | undefined {
  for (const mine of miningContent.mines) {
    const siteDef = mine.sites.find((s) => s.id === siteId);
    if (siteDef) {
      return miningContent.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
    }
  }
  return undefined;
}

/** Typed view of the raw v14 envelope (the step returns RawEnvelope). */
type MigratedV14 = {
  version: number;
  savedAt: number;
  state: {
    rng: { seed: string; counter: number };
    mine: {
      credits: string;
      inventory: Record<string, string>;
      equippedPickaxeId: string;
      ownedPickaxeIds: string[];
      activeMineId: string;
      activeShaftId: string;
      unlockedShaftIds: string[];
      ownedMiners: unknown[];
      backpackCapacity: string;
      lastRefreshCostByMine: Record<string, string>;
      sites: Record<
        string,
        { remaining: Record<string, string>; regenCount: number; blockProgress: unknown }
      >;
    };
    market: unknown;
    lastTick: number;
  };
};

const step = (env: Parameters<typeof migrateV13toV14>[0]): MigratedV14 =>
  migrateV13toV14(env) as unknown as MigratedV14;

/** v13 fixture — full serialized shape as emitted by `migrateV12toV13`. */
function v13Envelope() {
  return {
    version: 13,
    savedAt: SAVED_AT,
    state: {
      rng: { seed: FX_SEED, counter: FX_COUNTER },
      mine: {
        activeMineId: miningContent.tuning.starterMineId,
        activeShaftId: miningContent.tuning.starterMineId,
        unlockedShaftIds: [miningContent.tuning.starterMineId],
        sites: {
          "copper-site": {
            // Pre-025 regenMix-style map (may carry channels no vein yields).
            remaining: Object.fromEntries(oreIds.map((id) => [id, id === "copper" ? "120" : "0"])),
            regenCount: 3,
            blockProgress: { oreId: "copper", hitsLanded: 2 },
          },
          "magnetite-site": {
            remaining: Object.fromEntries(oreIds.map((id) => [id, id === "iron" ? "88" : "0"])),
            regenCount: 0,
            blockProgress: null,
          },
          "gold-site": {
            remaining: Object.fromEntries(oreIds.map((id) => [id, id === "gold" ? "44" : "0"])),
            regenCount: 7,
            blockProgress: { oreId: "gold", hitsLanded: 1 },
          },
          // Deleted content — a site id no longer authored anywhere.
          [GHOST_SITE]: { remaining: { "legacy-ghost-ore": "50" }, regenCount: 2, blockProgress: null },
        },
        equippedPickaxeId: "iron",
        ownedPickaxeIds: ["rusty", "iron"],
        inventory: Object.fromEntries(oreIds.map((id, i) => [id, String(i + 1)])),
        credits: "12345.678",
        lastRefreshCostByMine: { "abandoned-mine": "15", "fractured-depths": "40" },
        ownedMiners: [
          {
            tierId: "robot-mk1",
            assignedShaftId: miningContent.tuning.starterMineId,
            upgradeLevels: { speed: 2 },
            lastSwingMs: SAVED_AT - 5_000,
            inventory: { copper: "17" },
          },
        ],
        backpackCapacity: "500",
      },
      market: {
        prices: Object.fromEntries(oreIds.map((id) => [id, "2.5"])),
        lastTickMs: SAVED_AT,
        tickCount: 5,
      },
      lastTick: SAVED_AT,
    },
  };
}

describe("migrateV13toV14 (contracts/save-migration.md §5)", () => {
  it("preserves credits / inventory / upgrades / unlocks / miners / backpack / market 1:1", () => {
    const fx = v13Envelope();
    const migrated = step(fx);

    expect(migrated.version).toBe(14);
    expect(migrated.savedAt).toBe(SAVED_AT);
    const m = migrated.state.mine;
    expect(m.credits).toBe(fx.state.mine.credits);
    expect(m.inventory).toEqual(fx.state.mine.inventory);
    expect(m.equippedPickaxeId).toBe(fx.state.mine.equippedPickaxeId);
    expect(m.ownedPickaxeIds).toEqual(fx.state.mine.ownedPickaxeIds);
    expect(m.activeMineId).toBe(fx.state.mine.activeMineId);
    expect(m.activeShaftId).toBe(fx.state.mine.activeShaftId);
    expect(m.unlockedShaftIds).toEqual(fx.state.mine.unlockedShaftIds);
    expect(m.ownedMiners).toEqual(fx.state.mine.ownedMiners);
    expect(m.backpackCapacity).toBe(fx.state.mine.backpackCapacity);
    expect(m.lastRefreshCostByMine).toEqual(fx.state.mine.lastRefreshCostByMine);
    expect(migrated.state.market).toEqual(fx.state.market);
    expect(migrated.state.lastTick).toBe(fx.state.lastTick);
  });

  it("re-seeds every known site through the vein model, preserving regenCount, clearing blockProgress", () => {
    const migrated = step(v13Envelope());

    for (const siteId of KNOWN_SITES) {
      const nodeType = nodeTypeForSite(siteId)!;
      const allMaterials = nodeType.veins.flatMap((v) => v.materials);
      const unionIds = new Set(allMaterials.map((mat) => mat.oreId));
      const site = migrated.state.mine.sites[siteId];

      // At least one material always lands (every vein has ≥1 primary, band > 0).
      expect(Object.keys(site.remaining).length).toBeGreaterThan(0);
      for (const [oreId, value] of Object.entries(site.remaining)) {
        // Keys ⊆ the shaft's authored vein-material union (contract §5.2).
        expect(unionIds.has(oreId)).toBe(true);
        // Value within the union of authored bands for this oreId in this shaft.
        const mats = allMaterials.filter((mat) => mat.oreId === oreId);
        const min = mats.reduce((a, mat) => (mat.startMin.lt(a) ? mat.startMin : a), mats[0].startMin);
        const max = mats.reduce((a, mat) => (mat.startMax.gt(a) ? mat.startMax : a), mats[0].startMax);
        const v = d(value);
        expect(v.gte(min)).toBe(true);
        expect(v.lte(max)).toBe(true);
      }
      expect(site.blockProgress).toBeNull();
    }

    // regenCount is a lifetime counter — preserved 1:1.
    expect(migrated.state.mine.sites["copper-site"].regenCount).toBe(3);
    expect(migrated.state.mine.sites["magnetite-site"].regenCount).toBe(0);
    expect(migrated.state.mine.sites["gold-site"].regenCount).toBe(7);
  });

  it("threads the save's own RNG: seed preserved, counter advanced by the re-seed draws", () => {
    const fx = v13Envelope();
    const migrated = step(fx);

    // Replay the contract draw protocol (vein-generation.md §4) over the same
    // site order to predict the exact counter advance; ghost site draws none.
    let rng: RngState = { seed: fx.state.rng.seed, counter: fx.state.rng.counter };
    for (const siteId of Object.keys(fx.state.mine.sites)) {
      const nodeType = nodeTypeForSite(siteId);
      if (!nodeType) continue;
      const sel = selectVein(nodeType.veins, rng);
      rng = rollDeposit(sel.vein, sel.rng).rng;
    }
    expect(migrated.state.rng.seed).toBe(FX_SEED);
    expect(migrated.state.rng.counter).toBe(rng.counter);
  });

  it("is deterministic: same envelope → byte-identical output (SC-003)", () => {
    const a = step(v13Envelope());
    const b = step(v13Envelope());
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("keeps an unknown site's old map verbatim without throwing", () => {
    const fx = v13Envelope();
    const ghost = fx.state.mine.sites[GHOST_SITE];
    const migrated = step(fx);
    expect(migrated.state.mine.sites[GHOST_SITE]).toEqual(ghost);
  });

  it("resets a malformed site gracefully with a warning (never throws)", () => {
    const fx = v13Envelope();
    (fx.state.mine.sites as Record<string, unknown>)["magnetite-site"] = 42;
    expect(() => migrateV13toV14(fx)).not.toThrow();
    const migrated = step(fx);
    expect(migrated.state.mine.sites["magnetite-site"]).toEqual({
      remaining: {},
      regenCount: 0,
      blockProgress: null,
    });
  });
});

describe("migrate walker — v13 chains through the current version (026; 028 extends to v16)", () => {
  it("is idempotent at the current version: migrate on the walked output is a no-op", () => {
    const once = migrate(v13Envelope());
    expect(once.version).toBe(CURRENT_SAVE_VERSION);
    const twice = migrate({
      version: once.version,
      savedAt: once.savedAt,
      state: once.state as unknown as Record<string, unknown>,
    });
    expect(twice.version).toBe(CURRENT_SAVE_VERSION);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});

describe("loadGame boundary (Constitution V — never throws to the UI)", () => {
  const originalWarn = console.warn;
  beforeEach(() => {
    console.warn = vi.fn();
  });
  afterEach(() => {
    console.warn = originalWarn;
  });

  it("warns (not throws) on a malformed known site inside a v13 save", () => {
    const fx = v13Envelope();
    (fx.state.mine.sites as Record<string, unknown>)["copper-site"] = "not an object";
    expect(() => migrateV13toV14(fx)).not.toThrow();
    expect(console.warn).toHaveBeenCalled();
  });
});