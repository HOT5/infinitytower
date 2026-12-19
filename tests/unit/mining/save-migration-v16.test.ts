/**
 * Save migration v15 → v16 (028 tool rework) — the 7 scenarios of
 * contracts/save-migration-v16.md §4: rusty → wood remap (dedupe), full
 * durability seeding, preservation byte-equality, malformed-input grace,
 * walker idempotence, and the v14 → v15 → v16 full-chain smoke (research R8
 * convergence).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrate, migrateV15toV16 } from "../../../src/engine/save/migrate";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  type RawEnvelope,
} from "../../../src/engine/save/schema";

const NOW = 1_700_000_000_000;

/** Full durability map (id → durabilityMax string) for every authored tier. */
const FULL_DURABILITY: Record<string, string> = Object.fromEntries(
  miningContent.pickaxes.map((p) => [p.id, p.durabilityMax.toString()]),
);

/** A lean but deserialize-complete v15 envelope (no rusty anywhere by default). */
function envelope(opts: { mine?: Record<string, unknown>; version?: number } = {}): RawEnvelope {
  return {
    version: opts.version ?? 15,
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
        inventory: {
          ...Object.fromEntries(miningContent.oreTypes.map((o) => [o.id, "0"])),
          coal: "12",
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
};

function migratedMine(out: ReturnType<typeof migrate>): MigratedMine {
  return out.state.mine as unknown as MigratedMine;
}

describe("migrateV15toV16 — scenario 1: rusty equipped AND owned (dedupe)", () => {
  it("remaps both references to wood without duplication", () => {
    const out = migrate(
      envelope({ mine: { equippedPickaxeId: "rusty", ownedPickaxeIds: ["rusty"] } }),
    );
    expect(out.version).toBe(19); // 036: walker chains v15 → … → v18 → v19
    const mine = migratedMine(out);
    expect(mine.equippedPickaxeId).toBe("wood");
    expect(mine.ownedPickaxeIds).toEqual(["wood"]);
    expect(mine.pickaxeDurability).toEqual({ wood: FULL_DURABILITY.wood });
    expect("rusty" in (mine.pickaxeDurability ?? {})).toBe(false);
  });

  it("a rusty+wood owned list collapses to a single wood entry", () => {
    const out = migrate(
      envelope({ mine: { equippedPickaxeId: "wood", ownedPickaxeIds: ["wood", "rusty"] } }),
    );
    expect(migratedMine(out).ownedPickaxeIds).toEqual(["wood"]);
  });
});

describe("migrateV15toV16 — scenario 2: iron…quantum preserved at full durability", () => {
  it("every owned tier survives and is seeded at its durabilityMax", () => {
    const out = migrate(
      envelope({
        mine: {
          equippedPickaxeId: "rusty",
          ownedPickaxeIds: ["rusty", "iron", "steel", "tungsten", "diamond", "plasma", "quantum"],
        },
      }),
    );
    const mine = migratedMine(out);
    expect(mine.equippedPickaxeId).toBe("wood");
    expect(mine.ownedPickaxeIds).toEqual([
      "wood",
      "iron",
      "steel",
      "tungsten",
      "diamond",
      "plasma",
      "quantum",
    ]);
    // Authored-ladder order + full durability for EVERY owned id (§2.2).
    // 030 appended the neutronium tier to content.pickaxes; this scenario
    // only owns up to quantum, so compare against the owned entries only.
    const ownedIds = ["wood", "iron", "steel", "tungsten", "diamond", "plasma", "quantum"];
    expect(mine.pickaxeDurability).toEqual(
      Object.fromEntries(ownedIds.map((id) => [id, FULL_DURABILITY[id]])),
    );
  });
});

describe("migrateV15toV16 — scenario 3: nothing rusty anywhere (SC-005)", () => {
  it("owned/equipped unchanged; durability seeded for the owned ids only", () => {
    const out = migrate(envelope());
    const mine = migratedMine(out);
    expect(mine.equippedPickaxeId).toBe("iron");
    expect(mine.ownedPickaxeIds).toEqual(["wood", "iron"]);
    expect(mine.pickaxeDurability).toEqual({
      wood: FULL_DURABILITY.wood,
      iron: FULL_DURABILITY.iron,
    });
    // SC-005: no other progress delta.
    expect(mine.credits).toBe("1234.5");
  });
});

describe("migrateV15toV16 — scenario 4: preservation byte-equality", () => {
  it("credits, inventory, sites, unlocks, miners, backpack, rng, market ride 1:1", () => {
    const env = envelope();
    const before = env.state as Record<string, unknown>;
    // 036: asserted single-step — the v19 reshape legitimately rebuilds
    // sites/unlocks/miner assignments (save-migration-v19.test.ts).
    const out = migrateV15toV16(env);
    const after = out.state as unknown as Record<string, unknown>;

    const preservedSlices = (state: Record<string, unknown>): string =>
      JSON.stringify({
        credits: (state.mine as MigratedMine).credits,
        inventory: (state.mine as MigratedMine).inventory,
        sites: (state.mine as MigratedMine).sites,
        unlockedShaftIds: (state.mine as MigratedMine).unlockedShaftIds,
        ownedMiners: (state.mine as MigratedMine).ownedMiners,
        backpackCapacity: (state.mine as MigratedMine).backpackCapacity,
        rng: state.rng,
        market: state.market,
        lastTick: state.lastTick,
      });
    expect(preservedSlices(after)).toBe(preservedSlices(before));
  });
});

describe("migrateV15toV16 — scenario 5: malformed input degrades gracefully", () => {
  it("non-string equipped falls back to the starter with a warn, never throws", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const out = migrate(envelope({ mine: { equippedPickaxeId: 42 } }));
      expect(warnSpy).toHaveBeenCalled();
      const mine = migratedMine(out);
      expect(mine.equippedPickaxeId).toBe(miningContent.tuning.starterPickaxeId);
      // Equipped always counts as owned (v7→v8 precedent) → starter in owned.
      expect(mine.ownedPickaxeIds).toContain(miningContent.tuning.starterPickaxeId);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("non-array ownedPickaxeIds drops to the equipped-only set, never throws", () => {
    const out = migrate(envelope({ mine: { ownedPickaxeIds: "garbage" } }));
    const mine = migratedMine(out);
    expect(mine.ownedPickaxeIds).toEqual(["iron"]);
    expect(mine.pickaxeDurability).toEqual({ iron: FULL_DURABILITY.iron });
  });

  it("hand-edited v16 with garbage pickaxeDurability deserializes to full, never throws", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(CURRENT_SAVE_VERSION).toBe(19);
      // 036: the walker chains v16 → … → v19 (seed steps zero-delta; the v19
      // reshape remaps ids); deserialize seeds the malformed map.
      const env = envelope({
        version: 16,
        mine: { pickaxeDurability: 42 },
      });
      const walked = migrate(env);
      expect(walked.version).toBe(19);
      const state = deserialize(walked.state as never);
      expect(warnSpy).toHaveBeenCalled();
      expect(state.mine.pickaxeDurability).toEqual({
        wood: d(FULL_DURABILITY.wood),
        iron: d(FULL_DURABILITY.iron),
      });

      // Per-entry fallback: one malformed VALUE seeds full for that id only.
      warnSpy.mockClear();
      const mixed = deserialize(
        migrate(
          envelope({
            version: 16,
            mine: { pickaxeDurability: { wood: "abc", iron: "150" } },
          }),
        ).state as never,
      );
      expect(warnSpy).toHaveBeenCalled();
      expect(mixed.mine.pickaxeDurability).toEqual({
        wood: d(FULL_DURABILITY.wood),
        iron: d(150),
      });
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("version guard: a foreign envelope throws (walker start-fresh boundary)", () => {
    expect(() => migrateV15toV16({ version: 14, savedAt: NOW, state: {} } as never)).toThrow();
  });
});

describe("migrateV15toV16 — scenario 6: walker idempotence at v16", () => {
  it("migrating the walked output is a no-op at the current version", () => {
    const once = migrate(envelope());
    const twice = migrate(once as unknown as RawEnvelope);
    expect(twice.version).toBe(19);
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});

describe("migrateV15toV16 — scenario 7: v14 → v15 → v16 full-chain smoke", () => {
  it("a rusty-equipped v14 save lands on v16 with equipped resolving on the wood ladder", () => {
    const v14: RawEnvelope = {
      version: 14,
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
          ownedPickaxeIds: ["rusty", "iron"],
          inventory: { copper: "5", gold: "2", silver: "3" },
          credits: "100",
          ownedMiners: [],
          backpackCapacity: "100",
        },
        market: { prices: { copper: "1.5" }, lastTickMs: NOW, tickCount: 1 },
        lastTick: NOW,
      },
    };
    const out = migrate(v14);
    expect(out.version).toBe(19); // 036: walker chains v15 → … → v18 → v19
    const mine = migratedMine(out);
    // rusty → wood on both references; iron preserved (R8 convergence).
    expect(mine.equippedPickaxeId).toBe("wood");
    expect(mine.ownedPickaxeIds).toEqual(["wood", "iron"]);
    expect(mine.pickaxeDurability).toEqual({
      wood: FULL_DURABILITY.wood,
      iron: FULL_DURABILITY.iron,
    });
    // v14→v15 value-preserved silver (3 × 6.5) still lands in credits.
    expect(d(mine.credits).eq(d("119.5"))).toBe(true);
    // Equipped resolves against the authored wood ladder + strict deserialize.
    expect(miningContent.pickaxes.some((p) => p.id === mine.equippedPickaxeId)).toBe(true);
    expect(() => deserialize(out.state)).not.toThrow();
  });
});