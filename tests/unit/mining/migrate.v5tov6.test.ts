/**
 * v5 → v6 preserving migration tests (contracts/save-migration.md §9).
 *
 * The v5 → v6 step is the ONLY preserving step in the chain (v1–v4 still
 * collapse via `discardAndSeed`, then walk one more step through
 * `migrateV5toV6`). This file pins:
 *  - the lift table from §5 (rng / credits / equippedPickaxeId / activeMineId
 *    / lastTick preserved; `inventory.ore` and `site.remaining` lift to the
 *    first authored oreType slot; other channels zero-init; `regenCount` =0)
 *  - the seedMarketAtMigration determinism + bounds + byte-identity with
 *    `settleMarket` (§6)
 *  - the graceful-degradation behavior shared with v4tov5 tests (§7) AND the
 *    malformed-Decimal-in-v6-channel path (new failure surface)
 *  - the v6 round-trip lossless guarantee (§8)
 *
 * The v4 / v3 / v2 / v1 → v6 chain assertions live in `migrate.v4tov5.test.ts`
 * (which was generalised v6-aware in Phase 2); this file is the dedicated
 * v5→v6 *preserving* surface and stays focused on §5 + §6 promises.
 */
import { describe, expect, it } from "vitest";
import { miningContent } from "../../../src/content/mining";
import {
  migrate,
  migrateV5toV6,
  seedMarketAtMigration,
} from "../../../src/engine/save/migrate";
import { settleMarket } from "../../../src/engine/market";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  serialize,
  type RawEnvelope,
  type SerializedState,
} from "../../../src/engine/save/schema";
import { d } from "../../../src/lib/decimal";
import type { MarketState, MiningState } from "../../../src/engine/model";

const SAVED_AT = 1_700_000_000_000;
const TICK = miningContent.marketTuning.tickIntervalMs;
const oreIds = miningContent.oreTypes.map((o) => o.id);
const firstOreId = oreIds[0]; // oreTypes[0] (026: Lignite)
const starterSiteId = miningContent.mines[0].sites[0].id; // authored starter site

/** Build a non-trivial v5 envelope — every preserved field is distinguishable. */
function v5Envelope(savedAt: number, overrides: Partial<{
  seed: string;
  counter: number;
  credits: string;
  equipped: string;
  mineId: string;
  siteId: string;
  remaining: string;
  inventoryOre: string;
  lastTick: number;
}> = {}): RawEnvelope {
  const seed = overrides.seed ?? "v5-seed-abc";
  const counter = overrides.counter ?? 17;
  const credits = overrides.credits ?? "1234";
  const equipped = overrides.equipped ?? "iron";
  const mineId = overrides.mineId ?? "abandoned-mine";
  const siteId = overrides.siteId ?? "depleted-ore-vein";
  const remaining = overrides.remaining ?? "42";
  const inventoryOre = overrides.inventoryOre ?? "7";
  const lastTick = overrides.lastTick ?? savedAt - 5_000;
  return {
    version: 5,
    savedAt,
    state: {
      rng: { seed, counter },
      mine: {
        activeMineId: mineId,
        sites: { [siteId]: { remaining } },
        equippedPickaxeId: equipped,
        inventory: { ore: inventoryOre },
        credits,
      },
      lastTick,
    },
  };
}

describe("migrateV5toV6 — preserving lift (§5 binding)", () => {
  it("preserves rng / credits / equippedPickaxeId / activeMineId / lastTick verbatim", () => {
    const env = v5Envelope(SAVED_AT);
    const out = migrateV5toV6(env);
    const s = out.state as unknown as SerializedState;
    expect(out.version).toBe(6);
    expect(out.savedAt).toBe(SAVED_AT);
    expect(s.rng.seed).toBe("v5-seed-abc");
    expect(s.rng.counter).toBe(17);
    expect(s.mine.credits).toBe("1234");
    expect(s.mine.equippedPickaxeId).toBe("iron");
    expect(s.mine.activeMineId).toBe("abandoned-mine");
    expect(s.lastTick).toBe(SAVED_AT - 5_000);
  });

  it("lifts inventory.ore → first authored oreType slot; other channels zero-init", () => {
    const env = v5Envelope(SAVED_AT, { inventoryOre: "42" });
    const out = migrateV5toV6(env);
    const s = out.state as unknown as SerializedState;
    expect(s.mine.inventory[firstOreId]).toBe("42");
    for (const id of oreIds.slice(1)) {
      expect(s.mine.inventory[id]).toBe("0");
    }
  });

  it("lifts site.remaining → first oreType slot; inits regenCount = 0; other channels zero-init", () => {
    const env = v5Envelope(SAVED_AT, { remaining: "100", siteId: "depleted-ore-vein" });
    const out = migrateV5toV6(env);
    const s = out.state as unknown as SerializedState;
    const site = s.mine.sites["depleted-ore-vein"];
    expect(site.regenCount).toBe(0);
    expect(site.remaining[firstOreId]).toBe("100");
    for (const id of oreIds.slice(1)) {
      expect(site.remaining[id]).toBe("0");
    }
  });

  it("seeds market deterministically (two same-input runs → byte-identical prices)", () => {
    const a = migrateV5toV6(v5Envelope(SAVED_AT, { seed: "deterministic" }));
    const b = migrateV5toV6(v5Envelope(SAVED_AT, { seed: "deterministic" }));
    const sa = a.state as unknown as SerializedState;
    const sb = b.state as unknown as SerializedState;
    expect(sa.market.prices).toEqual(sb.market.prices);
    expect(sa.market.lastTickMs).toBe(SAVED_AT + TICK);
    expect(sb.market.lastTickMs).toBe(SAVED_AT + TICK);
    expect(sa.market.tickCount).toBe(1);
    expect(sb.market.tickCount).toBe(1);
  });

  it("seeded prices land inside [sellPriceMin, sellPriceMax] for every authored channel", () => {
    const env = v5Envelope(SAVED_AT);
    const s = migrateV5toV6(env).state as unknown as SerializedState;
    for (const ore of miningContent.oreTypes) {
      const price = d(s.market.prices[ore.id]);
      expect(price.gte(ore.sellPriceMin)).toBe(true);
      expect(price.lte(ore.sellPriceMax)).toBe(true);
    }
  });

  it("is pure — same env → byte-identical state across two calls", () => {
    const a = migrateV5toV6(v5Envelope(SAVED_AT));
    const b = migrateV5toV6(v5Envelope(SAVED_AT));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("throws on a non-v5 envelope (defensive)", () => {
    const env = { version: 6, savedAt: SAVED_AT, state: {} };
    expect(() => migrateV5toV6(env as RawEnvelope)).toThrow(
      /migrateV5toV6 called with version 6/,
    );
  });

  it("throws on a malformed rng → load boundary catches as 'start fresh'", () => {
    const env: RawEnvelope = {
      version: 5,
      savedAt: SAVED_AT,
      state: { mine: {}, lastTick: SAVED_AT },
    };
    expect(() => migrateV5toV6(env)).toThrow(/invalid rng state/);
  });
});

describe("seedMarketAtMigration — byte-identical to settleMarket (§6)", () => {
  it("matches one synthetic settleMarket tick from an empty market state", () => {
    const seed = "compare-seed";
    const seeded = seedMarketAtMigration(seed, SAVED_AT, miningContent);

    const emptyState: MiningState = {
      version: 6,
      rng: { seed, counter: 0 },
      mine: {
        activeMineId: "abandoned-mine",
        activeShaftId: "abandoned-mine",
        unlockedShaftIds: ["abandoned-mine"],
        sites: {},
        equippedPickaxeId: "rusty",
        inventory: Object.fromEntries(oreIds.map((id) => [id, d(0)])),
        credits: d(0),
        ownedMiners: [],
        backpackCapacity: d(100),
      },
      market: { prices: {}, lastTickMs: SAVED_AT, tickCount: 0 } satisfies MarketState,
      lastTick: SAVED_AT,
    };
    const settled = settleMarket(emptyState, miningContent, SAVED_AT + TICK);

    expect(settled.market.tickCount).toBe(seeded.tickCount);
    expect(settled.market.lastTickMs).toBe(seeded.lastTickMs);
    for (const ore of miningContent.oreTypes) {
      expect(settled.market.prices[ore.id].toString()).toBe(seeded.prices[ore.id]);
    }
  });

  it("does not advance the source RNG counter (settlement is self-reseeding; §6)", () => {
    // Just verifies the helper does not need an externally-advanced rng.
    const a = seedMarketAtMigration("seed-x", SAVED_AT, miningContent);
    const b = seedMarketAtMigration("seed-x", SAVED_AT, miningContent);
    expect(a).toEqual(b);
  });
});

describe("migrate — chain + idempotency for v5 / v6 / v7", () => {
  it("v5 envelope walks to current version preserving v5 fields", () => {
    const env = v5Envelope(SAVED_AT);
    const out = migrate(env);
    expect(out.version).toBe(CURRENT_SAVE_VERSION);
    // Sanity: v5 fields preserved.
    expect(out.state.rng.seed).toBe("v5-seed-abc");
    expect(out.state.mine.credits).toBe("1234");
  });

  it("v6 envelope migrates once, then is idempotent at current version", () => {
    const env = v5Envelope(SAVED_AT);
    const once = migrate(env);
    const twice = migrate({
      version: CURRENT_SAVE_VERSION,
      savedAt: SAVED_AT,
      state: once.state as unknown as Record<string, unknown>,
    });
    expect(JSON.stringify(once)).toBe(JSON.stringify(twice));
  });
});

describe("v6 round-trip — byte-identical (§8)", () => {
  it("mid-game state with non-zero counter / partial inventory / mid-tier / partial remaining / nonzero tickCount round-trips losslessly", () => {
    // Build a mid-game v6 state by deserializing a migrated v5 first, then
    // mutating a few fields to make it "mid-game".
    const env = v5Envelope(SAVED_AT, {
      seed: "midgame",
      counter: 42,
      credits: "999",
      equipped: "iron",
      remaining: "33",
      inventoryOre: "11",
      lastTick: SAVED_AT - 1_000,
    });
    const migrated = migrate(env);
    const state = deserialize(migrated.state);
    // Mutate: bump tickCount + inject inventory in a non-first channel.
    const mid: MiningState = {
      ...state,
      mine: {
        ...state.mine,
        inventory: {
          ...state.mine.inventory,
          [oreIds[1]]: d(5),
          [oreIds[2]]: d(2),
        },
        sites: {
          ...state.mine.sites,
          [starterSiteId]: {
            remaining: {
              ...state.mine.sites[starterSiteId].remaining,
              [oreIds[1]]: d(20),
            },
            regenCount: 3,
            blockProgress: null,
          },
        },
      },
      market: {
        ...state.market,
        tickCount: state.market.tickCount + 5,
      },
    };
    const env2: RawEnvelope = {
      version: CURRENT_SAVE_VERSION,
      savedAt: SAVED_AT,
      state: serialize(mid) as unknown as Record<string, unknown>,
    };
    const reloaded = deserialize(migrate(env2).state);

    expect(reloaded.rng).toEqual(mid.rng);
    expect(reloaded.mine.activeMineId).toBe(mid.mine.activeMineId);
    expect(reloaded.mine.equippedPickaxeId).toBe(mid.mine.equippedPickaxeId);
    expect(reloaded.mine.credits.toString()).toBe(mid.mine.credits.toString());
    for (const id of oreIds) {
      expect(reloaded.mine.inventory[id].toString()).toBe(mid.mine.inventory[id].toString());
    }
    const reloadedSite = reloaded.mine.sites[starterSiteId];
    const midSite = mid.mine.sites[starterSiteId];
    expect(reloadedSite.regenCount).toBe(midSite.regenCount);
    for (const id of Object.keys(midSite.remaining)) {
      expect(reloadedSite.remaining[id].toString()).toBe(midSite.remaining[id].toString());
    }
    expect(reloaded.market.tickCount).toBe(mid.market.tickCount);
    expect(reloaded.market.lastTickMs).toBe(mid.market.lastTickMs);
    for (const id of oreIds) {
      expect(reloaded.market.prices[id].toString()).toBe(mid.market.prices[id].toString());
    }
  });
});

describe("malformed-channel deserialize → throws (caller treats as 'start fresh')", () => {
  it("throws on malformed Decimal in inventory channel", () => {
    const fresh: SerializedState = {
      rng: { seed: "x", counter: 0 },
      mine: {
        activeMineId: "abandoned-mine",
        activeShaftId: "abandoned-mine",
        unlockedShaftIds: ["abandoned-mine"],
        sites: {
          "depleted-ore-vein": {
            remaining: Object.fromEntries(oreIds.map((id) => [id, "0"])),
            regenCount: 0,
          },
        },
        equippedPickaxeId: "rusty",
        inventory: { ...Object.fromEntries(oreIds.map((id) => [id, "0"])), [firstOreId]: "not-a-number" },
        credits: "0",
        ownedMiners: [],
        backpackCapacity: "100",
      },
      market: {
        prices: Object.fromEntries(oreIds.map((id) => [id, "1"])),
        lastTickMs: SAVED_AT,
        tickCount: 0,
      },
      lastTick: SAVED_AT,
    };
    expect(() => deserialize(fresh)).toThrow(/Malformed Decimal/);
  });

  it("throws on missing-key inventory (channel-key completeness)", () => {
    const fresh: SerializedState = {
      rng: { seed: "x", counter: 0 },
      mine: {
        activeMineId: "abandoned-mine",
        activeShaftId: "abandoned-mine",
        unlockedShaftIds: ["abandoned-mine"],
        sites: {
          "depleted-ore-vein": {
            remaining: Object.fromEntries(oreIds.map((id) => [id, "0"])),
            regenCount: 0,
          },
        },
        equippedPickaxeId: "rusty",
        // Missing every channel key except the first.
        inventory: { [firstOreId]: "0" },
        credits: "0",
        ownedMiners: [],
        backpackCapacity: "100",
      },
      market: {
        prices: Object.fromEntries(oreIds.map((id) => [id, "1"])),
        lastTickMs: SAVED_AT,
        tickCount: 0,
      },
      lastTick: SAVED_AT,
    };
    expect(() => deserialize(fresh)).toThrow(/Missing oreType/);
  });
});
