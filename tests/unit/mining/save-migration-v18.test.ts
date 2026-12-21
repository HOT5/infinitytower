/**
 * Save migration v17 → v18 (030 research tree) — the 6 scenarios of
 * contracts/save-migration-v18.md §4 verbatim: v17 fixture byte-equality +
 * seeded `research` (SC-002), v16 chain survival (SC-006), corrupt-research
 * grace (seed/clamp/drop/collapse + warns, FR-008), v18 round-trip with a
 * nonzero balance + huge-exponent Decimals, walker idempotence at v18, and a
 * fresh load seeding research.
 *
 * Node-id expectations reference the FINAL authored set (T016/T023 land in
 * the same PR — the chain is empty until then).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrate, migrateV17toV18 } from "../../../src/engine/save/migrate";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  serialize,
  type RawEnvelope,
} from "../../../src/engine/save/schema";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

/** A lean but deserialize-complete v17 envelope (furnace/bars present —
 *  the v17 step seeds them; matches the v17-on-disk reality). */
function envelope(opts: { mine?: Record<string, unknown>; version?: number } = {}): RawEnvelope {
  return {
    version: opts.version ?? 17,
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
        furnace: { level: 0, queue: [] },
        bars: { "copper-bars": "2" },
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
  research?: { points: unknown; researchedNodeIds: unknown };
};

function migratedMine(out: { state: unknown }): MigratedMine {
  return ((out.state as Record<string, unknown>).mine as unknown) as MigratedMine;
}

describe("scenario 1 — v17 fixture → v18: seeded research, zero delta (SC-002)", () => {
  it("credits/inventory/sites/miners/durability/backpack/furnace/bars/rng/market byte-equal; research seeded", () => {
    const env = envelope();
    const before = env.state as Record<string, unknown>;
    // 036: the v17 → v18 STEP keeps its zero-delta contract (asserted
    // single-step); the walker now continues past v18 into the v19 reshape
    // (covered in save-migration-v19.test.ts).
    const out = migrateV17toV18(env);
    expect(out.version).toBe(18);
    expect(out.savedAt).toBe(NOW);
    expect(migratedMine(out).research).toEqual({ points: 0, researchedNodeIds: [] });

    const preservedSlices = (state: Record<string, unknown>): string =>
      JSON.stringify({
        credits: (state.mine as MigratedMine).credits,
        inventory: (state.mine as MigratedMine).inventory,
        sites: (state.mine as MigratedMine).sites,
        unlockedShaftIds: (state.mine as MigratedMine).unlockedShaftIds,
        ownedMiners: (state.mine as MigratedMine).ownedMiners,
        pickaxeDurability: (state.mine as MigratedMine).pickaxeDurability,
        backpackCapacity: (state.mine as MigratedMine).backpackCapacity,
        furnace: (state.mine as MigratedMine).furnace,
        bars: (state.mine as MigratedMine).bars,
        rng: state.rng,
        market: state.market,
        lastTick: state.lastTick,
      });
    expect(preservedSlices(out.state as unknown as Record<string, unknown>)).toBe(
      preservedSlices(before),
    );
    expect(() => deserialize(out.state as never)).not.toThrow();
    // 036: full walk now terminates at v19 — old ids/sites remapped there.
    const walked = migrate(env);
    expect(walked.version).toBe(20);
    expect(() => deserialize(walked.state)).not.toThrow();
  });

  it("version guard: a foreign envelope throws (walker start-fresh boundary)", () => {
    expect(() => migrateV17toV18({ version: 16, savedAt: NOW, state: {} } as never)).toThrow();
  });
});

describe("scenario 2 — v16 fixture chains v16 → v17 → v18 (SC-006)", () => {
  it("furnace/bars still seeded by their own step, research by this step, no error", () => {
    const v16 = envelope({ version: 16, mine: { furnace: undefined, bars: undefined } });
    delete (v16.state.mine as Record<string, unknown>).furnace;
    delete (v16.state.mine as Record<string, unknown>).bars;
    const out = migrate(v16);
    expect(out.version).toBe(20); // 036: the walker terminus moved 18 → 19
    const mine = migratedMine(out);
    expect(mine.furnace).toEqual({ level: 0, queue: [] });
    expect(mine.bars).toEqual({});
    expect(mine.research).toEqual({ points: 0, researchedNodeIds: [] });
    expect(() => deserialize(out.state)).not.toThrow();
  });
});

describe("scenario 3 — corrupt mine.research degrades gracefully (FR-008 edge)", () => {
  it("malformed points / non-string + unknown + duplicate ids: seeds/clamps/drops/collapses with warns, save intact", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // Hand-edited v18 envelope: the walker exits immediately, so the
      // DESERIALIZE layer (contract §3) owns the grace.
      const env = envelope({
        version: 18,
        mine: {
          research: {
            points: "abc",
            researchedNodeIds: ["efficient-mining", "efficient-mining", 42, "not-a-node"],
          },
        },
      });
      const walked = migrate(env);
      expect(walked.version).toBe(20); // 036: v18 fixtures now chain into v19
      const state = deserialize(walked.state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.research!.points.eq(d(0))).toBe(true);
      expect(state.mine.research!.researchedNodeIds).toEqual(["efficient-mining"]);
      // The REST of the save is intact — corrupt research never wipes it.
      expect(state.mine.credits.eq(d("1234.5"))).toBe(true);
      expect(state.mine.bars!["copper-bars"]!.eq(d(2))).toBe(true);
      expect(state.mine.ownedMiners).toHaveLength(1);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("non-object research (hand-edited v18) seeds the empty slice with a warn", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = envelope({ version: 18, mine: { research: 42 } });
      const state = deserialize(migrate(env).state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.research).toEqual({ points: d(0), researchedNodeIds: [] });
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("researchedNodeIds \"x\" (non-array) seeds an empty id list with a warn", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = envelope({ version: 18, mine: { research: { points: "25", researchedNodeIds: "x" } } });
      const state = deserialize(migrate(env).state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.research!.points.eq(d(25))).toBe(true);
      expect(state.mine.research!.researchedNodeIds).toEqual([]);
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe("scenario 4 — v18 round-trip: nonzero balance + huge-exponent Decimals", () => {
  it("serialize → deserialize is identical; huge points round-trip losslessly (FR-001)", () => {
    const state = createInitialMiningState(miningContent, NOW);
    const withResearch: MiningState = {
      ...state,
      mine: {
        ...state.mine,
        research: {
          points: d("1e500000"),
          researchedNodeIds: ["efficient-mining"],
        },
      },
    };
    const round = deserialize(serialize(withResearch) as never);
    expect(round.mine.research).toEqual(withResearch.mine.research);
    expect(round.mine.research!.points.eq(d("1e500000"))).toBe(true);
    expect(round.mine.research!.points.toString()).toBe(d("1e500000").toString());
    expect(round.mine.credits.eq(withResearch.mine.credits)).toBe(true);
    expect(round.mine.inventory).toEqual(withResearch.mine.inventory);
  });

  it("CURRENT_SAVE_VERSION is 20", () => {
    expect(CURRENT_SAVE_VERSION).toBe(20);
  });
});

describe("scenario 5 — walker idempotence at the terminus (036: v19)", () => {
  it("migrating a terminal envelope returns it unchanged", () => {
    const once = migrate(envelope());
    const twice = migrate(once as unknown as RawEnvelope);
    expect(twice.version).toBe(20);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});

describe("scenario 6 — fresh load seeds research", () => {
  it("createInitialMiningState seeds the empty research slice", () => {
    const fresh = createInitialMiningState(miningContent, NOW);
    expect(fresh.mine.research).toEqual({ points: d(0), researchedNodeIds: [] });
    expect(fresh.mine.research!.points.eq(d(0))).toBe(true);
  });
});