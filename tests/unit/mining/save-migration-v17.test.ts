/**
 * Save migration v16 → v17 (029 smelting) — the 6 scenarios of
 * contracts/save-migration-v17.md §4 verbatim: v16 fixture byte-equality +
 * seeded furnace/bars (SC-004), v15 chain survival, corrupt-furnace grace
 * (seed/clamp/drop + warns, FR-009), corrupt-bars grace (FR-009), v17
 * round-trip with a running batch + huge-exponent Decimals, and walker
 * idempotence at v17.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrate, migrateV16toV17 } from "../../../src/engine/save/migrate";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  serialize,
  type RawEnvelope,
} from "../../../src/engine/save/schema";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

/** A lean but deserialize-complete v16 envelope (no furnace/bars by default —
 *  the migration seeds them; matches the v16-on-disk reality). */
function envelope(opts: { mine?: Record<string, unknown>; version?: number } = {}): RawEnvelope {
  return {
    version: opts.version ?? 16,
    savedAt: NOW,
    state: {
      rng: { seed: "fixture-seed", counter: 7 },
      mine: {
        activeMineId: "copper",
        activeShaftId: "copper",
        unlockedShaftIds: ["copper", "lignite-coal"],
        sites: {
          "copper-site": {
            remaining: { chalcopyrite: "50", iron: "30", pyrite: "15", copper: "8" },
            regenCount: 2,
            blockProgress: null,
          },
        },
        equippedPickaxeId: "iron",
        ownedPickaxeIds: ["wood", "iron"],
        pickaxeDurability: { wood: "100", iron: "150" },
        inventory: {
          ...Object.fromEntries(miningContent.oreTypes.map((o) => [o.id, "0"])),
          copper: "12",
        },
        credits: "1234.5",
        lastRefreshCostByMine: { copper: "10" },
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: "copper",
            upgradeLevels: {},
            lastSwingMs: NOW - 1_000,
            inventory: { coal: "3" },
          },
        ],
        backpackCapacity: "100",
        ...opts.mine,
      },
      market: {
        prices: Object.fromEntries(miningContent.oreTypes.map((o) => [o.id, "1"])),
        lastTickMs: NOW + 1_800_000,
        tickCount: 3,
      },
      lastTick: NOW,
    },
  };
}

type MigratedMine = {
  equippedPickaxeId: string;
  ownedPickaxeIds: string[];
  pickaxeDurability?: Record<string, string>;
  credits: string;
  inventory: Record<string, string>;
  sites: Record<string, unknown>;
  unlockedShaftIds: string[];
  ownedMiners: unknown[];
  backpackCapacity: string;
  furnace?: { level: number; queue: unknown[] };
  bars?: Record<string, string>;
};

function migratedMine(out: { state: unknown }): MigratedMine {
  return ((out.state as Record<string, unknown>).mine as unknown) as MigratedMine;
}

describe("scenario 1 — v16 fixture → v17: seeded fields, zero delta (SC-004)", () => {
  it("furnace/bars seeded; credits/inventory/sites/miners/durability/backpack/rng/market byte-equal", () => {
    const env = envelope();
    const before = env.state as Record<string, unknown>;
    // 036: the v16 → v17 STEP keeps its zero-delta contract (asserted
    // single-step); the walker now continues to the v19 reshape terminus.
    const out = migrateV16toV17(env);
    expect(out.version).toBe(17);
    expect(out.savedAt).toBe(NOW);
    const mine = migratedMine(out);
    expect(mine.furnace).toEqual({ level: 0, queue: [] });
    expect(mine.bars).toEqual({});

    const preservedSlices = (state: Record<string, unknown>): string =>
      JSON.stringify({
        credits: (state.mine as MigratedMine).credits,
        inventory: (state.mine as MigratedMine).inventory,
        sites: (state.mine as MigratedMine).sites,
        unlockedShaftIds: (state.mine as MigratedMine).unlockedShaftIds,
        ownedMiners: (state.mine as MigratedMine).ownedMiners,
        pickaxeDurability: (state.mine as MigratedMine).pickaxeDurability,
        backpackCapacity: (state.mine as MigratedMine).backpackCapacity,
        rng: state.rng,
        market: state.market,
        lastTick: state.lastTick,
      });
    expect(preservedSlices(out.state as unknown as Record<string, unknown>)).toBe(
      preservedSlices(before),
    );
    expect(() => deserialize(out.state as never)).not.toThrow();
    // 036: full walk terminates at v19 — ids/sites remapped there.
    expect(migrate(env).version).toBe(19);
  });

  it("version guard: a foreign envelope throws (walker start-fresh boundary)", () => {
    expect(() => migrateV16toV17({ version: 15, savedAt: NOW, state: {} } as never)).toThrow();
  });
});

describe("scenario 2 — v15 fixture chains v15 → v16 → v17", () => {
  it("rusty → wood remap still happens; furnace/bars seeded; no error", () => {
    const v15: RawEnvelope = {
      version: 15,
      savedAt: NOW,
      state: {
        rng: { seed: "fixture-seed", counter: 7 },
        mine: {
          activeMineId: "copper",
          activeShaftId: "copper",
          unlockedShaftIds: ["copper"],
          sites: {
            "copper-site": { remaining: { copper: "50" }, regenCount: 0, blockProgress: null },
          },
          equippedPickaxeId: "rusty",
          ownedPickaxeIds: ["rusty"],
          inventory: Object.fromEntries(miningContent.oreTypes.map((o) => [o.id, "0"])),
          credits: "100",
          ownedMiners: [],
          backpackCapacity: "100",
        },
        market: {
          prices: Object.fromEntries(miningContent.oreTypes.map((o) => [o.id, "1"])),
          lastTickMs: NOW,
          tickCount: 1,
        },
        lastTick: NOW,
      },
    };
    const out = migrate(v15);
    expect(out.version).toBe(19); // 036: walker terminus moved 18 → 19
    const mine = migratedMine(out);
    expect(mine.equippedPickaxeId).toBe("wood");
    expect(mine.ownedPickaxeIds).toEqual(["wood"]);
    expect(mine.furnace).toEqual({ level: 0, queue: [] });
    expect(mine.bars).toEqual({});
    expect(() => deserialize(out.state)).not.toThrow();
  });
});

describe("scenario 3 — corrupt mine.furnace degrades gracefully (FR-009 edge)", () => {
  it("out-of-range level clamps to 0, malformed queue seeds empty, unknown-recipe entry drops — all with warns, save intact", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // Hand-edited v17 envelope: the walker exits immediately, so the
      // DESERIALIZE layer (contract §3) owns the grace.
      const env = envelope({
        version: 17,
        mine: {
          furnace: {
            level: -3,
            queue: [
              { uid: "smelt-copper-1", recipeId: "no-such-recipe", startMs: 0, durationMs: 60_000 },
              { uid: "broken", recipeId: "smelt-iron" }, // malformed times → dropped
              "garbage",
            ],
          },
          bars: { "copper-bars": "2" },
        },
      });
      const walked = migrate(env);
      expect(walked.version).toBe(19); // 036: v17 fixtures chain into v19
      const state = deserialize(walked.state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.furnace).toEqual({ level: 0, queue: [] });
      // The REST of the save is intact — corrupt furnace never wipes it.
      expect(state.mine.credits.eq(d("1234.5"))).toBe(true);
      expect(state.mine.bars!["copper-bars"]!.eq(d(2))).toBe(true);
      expect(state.mine.ownedMiners).toHaveLength(1);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("non-object furnace (hand-edited v17) seeds the default with a warn", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = envelope({ version: 17, mine: { furnace: 42 } });
      const state = deserialize(migrate(env).state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.furnace).toEqual({ level: 0, queue: [] });
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("queue: \"x\" (migration keeps object-shaped furnace; deserialize seeds empty)", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = envelope({ mine: { furnace: { level: 1, queue: "x" } } });
      const state = deserialize(migrate(env).state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.furnace).toEqual({ level: 1, queue: [] });
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe("scenario 4 — corrupt mine.bars degrades gracefully (FR-009)", () => {
  it("non-object → {} + warn; unknown bar keys and malformed values drop; save intact", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = envelope({
        version: 17,
        mine: { bars: { "copper-bars": "3", "not-a-bar": "5", "ruby-bars": "abc" } },
      });
      const state = deserialize(migrate(env).state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.bars).toEqual({ "copper-bars": d(3) });
      expect(state.mine.credits.eq(d("1234.5"))).toBe(true);

      warnSpy.mockClear();
      const nonObject = envelope({ version: 17, mine: { bars: 42 } });
      // Migration seeds {} for non-object bars (belt-and-braces).
      const seeded = deserialize(migrate(nonObject).state as never);
      expect(seeded.mine.bars).toEqual({});
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe("scenario 5 — v17 round-trip: running batch + huge-exponent Decimals", () => {
  it("serialize → deserialize is identical, huge bar values lossless", () => {
    const state = createInitialMiningState(miningContent, NOW);
    const withFurnace: MiningState = {
      ...state,
      mine: {
        ...state.mine,
        furnace: {
          level: 1,
          queue: [
            {
              uid: "smelt-copper-1",
              recipeId: "smelt-copper",
              startMs: NOW - 1_000,
              durationMs: 48_000,
            },
          ],
        },
        bars: { "ruby-bars": d("1e500000"), "copper-bars": d("12345.6789") },
      },
    };
    const round = deserialize(serialize(withFurnace) as never);
    expect(round.mine.furnace).toEqual(withFurnace.mine.furnace);
    expect(round.mine.bars!["ruby-bars"]!.eq(d("1e500000"))).toBe(true);
    expect(round.mine.bars!["ruby-bars"]!.toString()).toBe(d("1e500000").toString());
    expect(round.mine.bars!["copper-bars"]!.eq(d("12345.6789"))).toBe(true);
    expect(round.mine.credits.eq(withFurnace.mine.credits)).toBe(true);
    expect(round.mine.inventory).toEqual(withFurnace.mine.inventory);
  });

  it("CURRENT_SAVE_VERSION is 19", () => {
    expect(CURRENT_SAVE_VERSION).toBe(19);
  });
});

describe("scenario 6 — walker idempotence at the terminus (036: v19)", () => {
  it("migrating a terminal envelope returns it unchanged", () => {
    const once = migrate(envelope());
    const twice = migrate(once as unknown as RawEnvelope);
    expect(twice.version).toBe(19);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});