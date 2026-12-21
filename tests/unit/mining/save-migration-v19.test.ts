/**
 * Save migration v18 → v19 (036 tier-grouped shafts + mining XP) — the
 * scenarios of contracts/save-migration-v19.md §4: the 17→3 shaft-id remap
 * (all-17 unlocked + active "mica", authored order, starter fallback), miner
 * reassignment ("redstone" → tier-5, unknown → null), pre-v18 chain survival,
 * missing/malformed `miningXp` grace at deserialize (never throws), and
 * walker idempotence at the v19 terminus.
 *
 * NOTE (contract discrepancy, reported on Item 45): contract §4 scenario 1
 * expects `unlockedShaftIds = [tier-1, tier-2]` for an all-17 fixture, but the
 * contract's own §2.1 and data-model §4.1 map gold/redstone → tier-5. The
 * union semantics ("unlocked never re-locks") make [tier-1, tier-2, tier-5]
 * the only correct result; the test asserts that.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it, vi } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrate, migrateV18toV19 } from "../../../src/engine/save/migrate";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  serialize,
  type RawEnvelope,
} from "../../../src/engine/save/schema";
import { createInitialMiningState } from "../../../src/engine/state";

const NOW = 1_700_000_000_000;

/** The retired v18 shaft roster — all 17 (data-model §4.1). */
const ALL_V18_SHAFTS = [
  "copper",
  "lignite-coal",
  "coal",
  "copper-tin",
  "magnetite",
  "iron",
  "europa",
  "mineral-sand",
  "garnet-tin",
  "kaolinite-zeolite",
  "salts",
  "soapstone",
  "oil-sand",
  "dolomite",
  "mica",
  "gold",
  "redstone",
] as const;

/** A lean but deserialize-complete v18 envelope (research/bars/furnace
 *  present — matches the v18-on-disk reality). */
function envelope(opts: { mine?: Record<string, unknown>; version?: number } = {}): RawEnvelope {
  return {
    version: opts.version ?? 18,
    savedAt: NOW,
    state: {
      rng: { seed: "fixture-seed", counter: 7 },
      mine: {
        activeMineId: "mica",
        activeShaftId: "mica",
        unlockedShaftIds: [...ALL_V18_SHAFTS],
        sites: {
          "copper-site": {
            remaining: { chalcopyrite: "50", copper: "8" },
            regenCount: 2,
            blockProgress: null,
          },
          "mica-site": {
            remaining: { muscovite: "20" },
            regenCount: 1,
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
        lastRefreshCostByMine: { copper: "10", mica: "25" },
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: "mica",
            upgradeLevels: {},
            lastSwingMs: NOW - 1_000,
            inventory: { coal: "3" },
          },
        ],
        backpackCapacity: "100",
        furnace: { level: 1, queue: [] },
        bars: { "copper-bars": "2" },
        research: { points: "25", researchedNodeIds: ["efficient-mining"] },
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

/** Slice-by-slice preservation check (contract §2.6 / SC-005). */
function preservedSlices(state: unknown): string {
  const s = state as Record<string, unknown>;
  const m = s.mine as Record<string, unknown>;
  return JSON.stringify({
    credits: m.credits,
    inventory: m.inventory,
    equippedPickaxeId: m.equippedPickaxeId,
    ownedPickaxeIds: m.ownedPickaxeIds,
    pickaxeDurability: m.pickaxeDurability,
    backpackCapacity: m.backpackCapacity,
    furnace: m.furnace,
    bars: m.bars,
    research: m.research,
    rngSeed: (s.rng as { seed?: unknown }).seed,
    market: s.market,
    lastTick: s.lastTick,
  });
}

describe("scenario 1 — v18 all-17 fixture → v19 reshape", () => {
  it("ids remapped to authored tier order, active mica → tier-2, sites rebuilt, XP seeded, preserved slices bit-identical", () => {
    const env = envelope();
    const before = JSON.parse(JSON.stringify(env));
    const out = migrateV18toV19(env);
    expect(out.version).toBe(19);
    expect(out.savedAt).toBe(NOW);

    const m = (out.state as Record<string, unknown>).mine as Record<string, unknown>;

    // §2.1 — all 17 unlock → all 3 tiers, in authored content order
    // (contract §4.1's [tier-1, tier-2] omission contradicts its own §2.1 +
    // data-model §4.1 — see header note; union semantics require tier-5).
    expect(m.unlockedShaftIds).toEqual(["tier-1", "tier-2", "tier-5"]);
    // active "mica" → tier-2 (unlocked in the mapped set → no starter fallback)
    expect(m.activeShaftId).toBe("tier-2");
    expect(m.activeMineId).toBe("tier-2");

    // §2.2 — sites REBUILD: exactly the 3 consolidated ids, well-formed.
    const sites = m.sites as Record<string, { remaining: Record<string, string>; regenCount: number; blockProgress: unknown }>;
    expect(Object.keys(sites).sort()).toEqual(["tier-1-site", "tier-2-site", "tier-5-site"]);
    for (const mineDef of miningContent.mines) {
      for (const siteDef of mineDef.sites) {
        const site = sites[siteDef.id];
        expect(site.regenCount).toBe(0);
        expect(site.blockProgress).toBeNull();
        const nodeType = miningContent.nodeTypes.find((n) => n.id === siteDef.nodeTypeId)!;
        const poolMaterials = new Set(
          nodeType.veins.flatMap((v) => v.materials.map((mat) => mat.oreId)),
        );
        const keys = Object.keys(site.remaining);
        expect(keys.length).toBeGreaterThan(0);
        for (const oreId of keys) {
          expect(poolMaterials.has(oreId)).toBe(true);
          expect(() => d(site.remaining[oreId])).not.toThrow();
        }
      }
    }

    // §2.3 — the fixture miner ("mica") rides the remap.
    expect((m.ownedMiners as Array<{ assignedShaftId: unknown }>)[0].assignedShaftId).toBe("tier-2");

    // §2.4 — refresh cache rebuilt on consolidated ids.
    expect(m.lastRefreshCostByMine).toEqual({ "tier-1": "0", "tier-2": "0", "tier-5": "0" });

    // §2.5 — XP always seeded.
    expect(m.miningXp).toBe("0");

    // §2.6 — preserved slices bit-identical (SC-005).
    expect(preservedSlices(out.state)).toBe(preservedSlices(before.state));

    // §3 determinism — the save's own RNG seeded the sites (counter moves,
    // seed preserved); same input → byte-identical output (pure step).
    const outRng = (out.state as { rng: { seed: string; counter: number } }).rng;
    expect(outRng.seed).toBe("fixture-seed");
    expect(outRng.counter).not.toBe(7);
    expect(JSON.stringify(migrateV18toV19(envelope()))).toBe(JSON.stringify(out));

    expect(() => deserialize(out.state as never)).not.toThrow();
  });

  it("version guard: a foreign envelope throws (step contract)", () => {
    expect(() => migrateV18toV19({ version: 17, savedAt: NOW, state: {} } as never)).toThrow();
  });
});

describe("scenario 2 — miner reassignment", () => {
  it("\"redstone\" → tier-5; unknown \"bogus\" → null; null stays null", () => {
    const env = envelope({
      mine: {
        ownedMiners: [
          { tierId: "crawler", assignedShaftId: "redstone", upgradeLevels: {}, lastSwingMs: NOW, inventory: {} },
          { tierId: "hauler", assignedShaftId: "bogus", upgradeLevels: {}, lastSwingMs: NOW, inventory: {} },
          { tierId: "drill", assignedShaftId: null, upgradeLevels: {}, lastSwingMs: NOW, inventory: {} },
        ],
      },
    });
    const out = migrateV18toV19(env);
    const miners = ((out.state as Record<string, unknown>).mine as { ownedMiners: Array<{ assignedShaftId: unknown }> }).ownedMiners;
    expect(miners.map((m) => m.assignedShaftId)).toEqual(["tier-5", null, null]);
  });
});

describe("scenario 3 — pre-v18 fixtures reach v19 through the walker", () => {
  it("a v17 envelope chains v17 → v18 → v19 without error", () => {
    const v17 = envelope({ version: 17 });
    const walked = migrate(v17);
    expect(walked.version).toBe(20);
    expect(() => deserialize(walked.state)).not.toThrow();
  });
});

describe("scenario 4 — missing/malformed miningXp grace (deserialize, never throws)", () => {
  it("hand-edited v19 without miningXp seeds d(0) + warns", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const fresh = createInitialMiningState(miningContent, NOW);
      // serialize() returns the bare SerializedState (no version envelope —
      // deserialize consumes it directly).
      const raw = JSON.parse(JSON.stringify(serialize(fresh))) as {
        mine: Record<string, unknown>;
      };
      delete raw.mine.miningXp;
      const state = deserialize(raw as never);
      expect(warnSpy).toHaveBeenCalled();
      expect((state.mine.miningXp ?? ZERO).eq(d(0))).toBe(true);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("malformed miningXp seeds d(0) + warns, the rest of the save intact", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const fresh = createInitialMiningState(miningContent, NOW);
      const raw = JSON.parse(JSON.stringify(serialize(fresh))) as {
        mine: Record<string, unknown>;
      };
      raw.mine.miningXp = "abc";
      const state = deserialize(raw as never);
      expect(warnSpy).toHaveBeenCalled();
      expect((state.mine.miningXp ?? ZERO).eq(d(0))).toBe(true);
      expect(state.mine.credits.eq(fresh.mine.credits)).toBe(true);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("CURRENT_SAVE_VERSION is 20", () => {
    expect(CURRENT_SAVE_VERSION).toBe(20);
  });
});

describe("043 F-11 — absent pickaxeDurability grace (console-silent)", () => {
  it("a fresh v19 save with the map omitted seeds FULL durability for owned ∪ equipped ids and warns zero times", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const fresh = createInitialMiningState(miningContent, NOW);
      // serialize() omits the undefined map (schema.ts "absent map stays absent");
      // the delete pins the contract even if a future state seeds it.
      const raw = JSON.parse(JSON.stringify(serialize(fresh))) as {
        mine: Record<string, unknown>;
      };
      delete raw.mine.pickaxeDurability;
      const state = deserialize(raw as never);
      // (a) the legitimate-absent case is silent (043 F-11) — malformed input
      // keeps warning (covered by the untouched v16 tests).
      expect(warnSpy).not.toHaveBeenCalled();
      // (b) the seeded map carries full durabilityMax for every owned ∪ equipped id.
      const seeded = state.mine.pickaxeDurability ?? {};
      const ids = new Set([...(fresh.mine.ownedPickaxeIds ?? []), fresh.mine.equippedPickaxeId]);
      expect(ids.size).toBeGreaterThan(0);
      for (const id of ids) {
        const max = miningContent.pickaxes.find((p) => p.id === id)?.durabilityMax;
        expect(max).toBeDefined();
        expect(seeded[id]?.eq(max!)).toBe(true);
      }
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe("scenario 5 — walker idempotence at the v19 terminus", () => {
  it("migrating a terminal envelope returns it unchanged", () => {
    const once = migrate(envelope());
    const twice = migrate(once as unknown as RawEnvelope);
    expect(twice.version).toBe(20);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});