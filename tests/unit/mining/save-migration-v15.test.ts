/**
 * Save migration v14 → v15 (026 GTNH vein rework) — scenario V6 per
 * contracts/save-migration-v15.md §5. The content universe switches under an
 * unchanged serialized shape: 4 old shafts / 15 fantasy channels → 17 GTNH
 * shafts / 49 material channels.
 *
 * Covers the §5 test contract: preservation table §3, remap merge amounts,
 * exact value-preserved credit delta, site re-seed (bands, ghost-key absence;
 * 036: the walked terminus shows the v19 3-tier-site rebuild), unlock
 * re-derivation + activeShaftId fallback (remapped through v19), determinism,
 * malformed-input graceful degradation (never throws), walker idempotence.
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { migrate, migrateV14toV15 } from "../../../src/engine/save/migrate";
import { deserialize, type RawEnvelope } from "../../../src/engine/save/schema";

const NOW = 1_700_000_000_000;

/** The 15 legacy v14 ore channels (data-model §3). */
const LEGACY_IDS = [
  "copper",
  "tin",
  "iron-ore",
  "silver",
  "gold",
  "platinum",
  "obsidian",
  "titanium",
  "uranium",
  "palladium",
  "iridium",
  "osmium",
  "mythril",
  "adamantite",
  "voidstone",
];

/** Value-preserved legacy ids and their frozen midpoints (contracts §2.4). */
const VALUE_PRESERVED: Array<[string, number]> = [
  ["silver", 6.5],
  ["titanium", 13],
  ["platinum", 32.5],
  ["obsidian", 52.5],
  ["uranium", 77.5],
  ["palladium", 107.5],
  ["iridium", 190],
  ["osmium", 250],
  ["mythril", 335],
  ["adamantite", 435],
  ["voidstone", 600],
];
/** Σ midpoints × 5 units (the fixture amount) = 10 497.5; + robot voidstone 600. */
const EXPECTED_GAINS = "11097.5";
const EXPECTED_CREDITS = d("1000").add(d(EXPECTED_GAINS)).toString(); // "12097.5"

/** A v14 envelope: full 15-channel inventory, a robot, rich unlock state. */
function envelope(opts: {
  mine?: Record<string, unknown>;
  market?: Record<string, unknown>;
  sites?: Record<string, unknown>;
  rng?: { seed: string; counter: number };
} = {}): RawEnvelope {
  return {
    version: 14,
    savedAt: NOW,
    state: {
      rng: opts.rng ?? { seed: "fixture-seed", counter: 7 },
      mine: {
        activeMineId: "fractured-depths",
        activeShaftId: "fractured-depths",
        unlockedShaftIds: ["abandoned-mine", "fractured-depths"],
        sites: opts.sites ?? {
          "abandoned-mine-site": {
            remaining: { copper: "50" },
            regenCount: 4,
            blockProgress: null,
          },
        },
        equippedPickaxeId: "steel",
        ownedPickaxeIds: ["rusty", "iron", "steel", "diamond"],
        inventory: Object.fromEntries(LEGACY_IDS.map((id) => [id, "5"])),
        credits: "1000",
        lastRefreshCostByMine: { "abandoned-mine": "12.5" },
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: "fractured-depths",
            upgradeLevels: { "swing-speed": 1 },
            lastSwingMs: NOW - 1_000_000,
            inventory: { "iron-ore": "3", voidstone: "1" },
          },
        ],
        backpackCapacity: "400",
        ...opts.mine,
      },
      market: {
        prices: { copper: "1.5", gold: "7", tin: "2", silver: "5" },
        lastTickMs: NOW + 1_800_000,
        tickCount: 3,
        ...opts.market,
      },
      lastTick: NOW,
    },
  };
}

type MigratedMine = {
  activeMineId: string;
  activeShaftId: string;
  unlockedShaftIds: string[];
  sites: Record<
    string,
    { remaining: Record<string, string>; regenCount: number; blockProgress: null }
  >;
  equippedPickaxeId: string;
  ownedPickaxeIds: string[];
  inventory: Record<string, string>;
  credits: string;
  lastRefreshCostByMine?: Record<string, string>;
  ownedMiners: Array<{
    tierId: string;
    assignedShaftId: string | null;
    upgradeLevels: Record<string, number>;
    lastSwingMs: number;
    inventory: Record<string, string>;
  }>;
  backpackCapacity: string;
};

describe("migrateV14toV15 — preservation table (contracts §3)", () => {
  it("remaps + value-preserves ore with the exact credit delta", () => {
    const out = migrate(envelope());
    const mine = out.state.mine as unknown as MigratedMine;
    // 036: the walker now chains v14 → … → v18 → v19 (tier reshape terminus).
    expect(out.version).toBe(20);

    // §2.5 — credits = retained 1000 + gains (5 × Σ midpoints) + robot voidstone.
    expect(d(mine.credits).eq(d(EXPECTED_CREDITS))).toBe(true);

    // §2.4 — remapped channels carry the legacy amounts.
    expect(mine.inventory.copper).toBe("5"); // copper → copper
    expect(mine.inventory.gold).toBe("5"); // gold → gold
    expect(mine.inventory.iron).toBe("5"); // iron-ore → iron
    expect(mine.inventory.cassiterite).toBe("5"); // tin → cassiterite

    // Channel-key completeness: all 49 authored channels are explicit keys.
    expect(Object.keys(mine.inventory)).toHaveLength(49);
    for (const ore of miningContent.oreTypes) {
      expect(ore.id in mine.inventory).toBe(true);
    }
    // Value-preserved ids leave no inventory trace (converted to credits).
    for (const [legacyId] of VALUE_PRESERVED) {
      expect(legacyId in mine.inventory).toBe(false);
    }
    // Unknown/malformed keys never enter (fixture has none; a hand-edited
    // ghost would be dropped with a warning — see the malformed test below).
  });

  it("preserves backpack, robots, rng seed, lastTick, market anchors 1:1; pickaxes ride the 028 rusty→wood remap", () => {
    const out = migrate(envelope());
    const state = out.state as unknown as {
      rng: { seed: string; counter: number };
      mine: MigratedMine;
      market: { prices: Record<string, string>; lastTickMs: number; tickCount: number };
      lastTick: number;
    };
    const mine = state.mine;
    expect(mine.equippedPickaxeId).toBe("steel");
    // 028 v16 step: rusty → wood remap, ladder order (v14-era "rusty" ownership
    // survives the chain as the starter tier; equipped steel is untouched).
    expect(mine.ownedPickaxeIds).toEqual(["wood", "iron", "steel", "diamond"]);
    expect(mine.backpackCapacity).toBe("400");
    expect(out.state.lastTick).toBe(NOW);

    // §2.9 — robot instances 1:1; only the backpack inventory remapped.
    // The v15 step keeps the ghost shaft assignment; the v19 step maps the
    // unknown id to null (an unmapped id would idle the robot forever).
    const miner = mine.ownedMiners[0];
    expect(miner.tierId).toBe("crawler");
    expect(miner.assignedShaftId).toBe(null);
    expect(miner.upgradeLevels).toEqual({ "swing-speed": 1 });
    expect(miner.lastSwingMs).toBe(NOW - 1_000_000);
    expect(miner.inventory.iron).toBe("3");
    expect("voidstone" in miner.inventory).toBe(false);

    // §2.2 — rng seed preserved; counter advanced by the re-seed draws.
    expect(state.rng.seed).toBe("fixture-seed");
    expect(state.rng.counter).toBeGreaterThan(7);

    // §2.7 — market anchors 1:1; retained copper/gold; dead keys dropped.
    expect(state.market.lastTickMs).toBe(NOW + 1_800_000);
    expect(state.market.tickCount).toBe(3);
    expect(state.market.prices.copper).toBe("1.5");
    expect(state.market.prices.gold).toBe("7");
    expect(Object.keys(state.market.prices)).toHaveLength(49);
    expect("tin" in state.market.prices).toBe(false);

    // §2.8 — the v15 step drops the stale key (deleted mine ids); the v19
    // terminus rebuilds it on the consolidated tier ids (contracts §2).
    expect(mine.lastRefreshCostByMine).toEqual({
      "tier-1": "0",
      "tier-2": "0",
      "tier-5": "0",
    });
  });
});

describe("migrateV14toV15 — wholesale site re-seed (§2.3; 036: v19 rebuild)", () => {
  it("terminus sites are the 3 tier sites, re-seeded fresh; bands hold across pools", () => {
    // The v15 step re-seeds its 17-era sites; the v19 step then REBUILDS them
    // into the 3 tier sites (contracts/save-migration-v19.md §2) — the walked
    // terminus therefore shows the 036 site set.
    const out = migrate(envelope());
    const mine = out.state.mine as unknown as MigratedMine;
    const siteIds = miningContent.mines.flatMap((m) => m.sites.map((s) => s.id));
    expect(Object.keys(mine.sites).slice().sort()).toEqual(siteIds.slice().sort());
    expect(Object.keys(mine.sites)).toHaveLength(3);
    expect("abandoned-mine-site" in mine.sites).toBe(false);

    for (const siteId of Object.keys(mine.sites)) {
      const site = mine.sites[siteId];
      expect(site.regenCount).toBe(0);
      expect(site.blockProgress).toBeNull();
      const mineDef = miningContent.mines.find((m) =>
        m.sites.some((s) => s.id === siteId),
      )!;
      const nodeType = miningContent.nodeTypes.find(
        (n) => n.id === mineDef.sites[0].nodeTypeId,
      )!;
      // One body was drawn for the deposit: every key comes from SOME pooled
      // vein within its band, and the drawn body's PRIMARY is present (058:
      // only primaries are guaranteed — non-primary ores can miss their
      // presence roll, so "every always-present material" is no longer the
      // right invariant; primary presence is).
      for (const [oreId, raw] of Object.entries(site.remaining)) {
        const mat = nodeType.veins
          .flatMap((v) => v.materials)
          .find((m) => m.oreId === oreId);
        expect(mat, `${siteId}: ghost channel ${oreId}`).toBeDefined();
        const value = d(raw);
        expect(value.gte(mat!.startMin), `${siteId}.${oreId} below band`).toBe(true);
        expect(value.lte(mat!.startMax), `${siteId}.${oreId} above band`).toBe(true);
      }
      // The drawn vein's primary always survives the presence rolls, so at
      // least one pooled vein's primary must be present in the re-seed.
      const drawnBody = nodeType.veins.find((v) =>
        v.materials.some((m) => m.slot === "primary" && site.remaining[m.oreId] !== undefined),
      );
      expect(drawnBody, `${siteId}: no pooled body's primary present`).toBeDefined();
    }
  });
});

describe("migrateV14toV15 — unlock re-derivation (§2.6)", () => {
  it("rich retained progress unlocks all 3 tier shafts; deleted activeShaftId falls back to starter", () => {
    const out = migrate(envelope());
    const mine = out.state.mine as unknown as MigratedMine;
    // credits 12 097.5 ≥ 2 500 → the v15 re-derivation runs against CURRENT
    // (036) content and unlocks all 3 tier shafts directly; the v19 step
    // passes the already-authored ids through (chain-seam invariant).
    expect(mine.unlockedShaftIds).toHaveLength(3);
    expect(mine.activeShaftId).toBe(miningContent.tuning.starterMineId);
    expect(mine.activeMineId).toBe(miningContent.tuning.starterMineId);
  });

  it("poor retained state unlocks only the starter shaft", () => {
    const out = migrate(
      envelope({
        // ownedMiners: [] drops the default envelope robot — its voidstone "1"
        // value-preserves to +600 credits (§2.4/§2.5), which would unlock
        // milestone shafts this fixture means to test in isolation.
        mine: { credits: "0", inventory: {}, ownedPickaxeIds: ["rusty"], equippedPickaxeId: "rusty", ownedMiners: [] },
      }),
    );
    const mine = out.state.mine as unknown as MigratedMine;
    expect(mine.unlockedShaftIds).toEqual([miningContent.tuning.starterMineId]);
    expect(mine.activeShaftId).toBe(miningContent.tuning.starterMineId);
  });

  it("mid retained state: met 17-era milestones collapse to the tier ids in authored order", () => {
    const out = migrate(
      envelope({
        // ownedMiners: [] — isolate the retained-credits milestone math from
        // the default robot's +600 value-preserved gain (see poor fixture).
        mine: { credits: "100", inventory: {}, ownedPickaxeIds: ["rusty", "iron"], equippedPickaxeId: "iron", ownedMiners: [] },
      }),
    );
    const mine = out.state.mine as unknown as MigratedMine;
    // credits 100 ≥ 75 → the v15 re-derivation (current 036 content) unlocks
    // tier-2; tier-5 (2500) stays locked → [tier-1, tier-2] in authored
    // order (the v19 step passes the authored ids through).
    expect(mine.unlockedShaftIds).toEqual(["tier-1", "tier-2"]);
  });

  it("a retained activeShaftId remaps through the v19 table and stays active", () => {
    const out = migrate(
      envelope({
        mine: { activeMineId: "coal", activeShaftId: "coal", credits: "1000", inventory: {} },
      }),
    );
    const mine = out.state.mine as unknown as MigratedMine;
    // "coal" is retired content — the v15 re-derivation keys off retained
    // credits (1000 + robot gain ≥ 75 → tier-2 unlocked; the retained active
    // "coal" is not authored → starter fallback tier-1), and the v19 step
    // passes the authored tier ids through.
    expect(mine.unlockedShaftIds).toContain("tier-1");
    expect(mine.activeShaftId).toBe("tier-1");
    expect(mine.activeMineId).toBe("tier-1");
  });
});

describe("migrateV14toV15 — determinism + strict deserialize", () => {
  it("same input envelope → byte-identical output (SC-004)", () => {
    expect(JSON.stringify(migrate(envelope()))).toBe(JSON.stringify(migrate(envelope())));
  });

  it("the migrated state passes strict deserialize (channel-key completeness)", () => {
    const out = migrate(envelope());
    expect(() => deserialize(out.state)).not.toThrow();
  });
});

describe("migrateV14toV15 — failure policy (Constitution V: never throws)", () => {
  it("malformed inventory/credits/market/sites degrade gracefully with warnings", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      let out!: ReturnType<typeof migrate>;
      expect(() => {
        out = migrate(
          envelope({
            // ownedMiners: [] — the degradation assertions pin the credits
            // field to zero; the default robot's voidstone would legitimately
            // value-preserve to +600 (contract §2.4/§2.5, covered by test 1).
            mine: { inventory: "not-an-object", credits: "abc", ownedMiners: [] },
            market: { prices: 42 },
            sites: { "garbage-site": 42 },
          }),
        );
      }).not.toThrow();
      expect(warnSpy).toHaveBeenCalled();
      const mine = out.state.mine as unknown as MigratedMine;
      // Malformed inventory → empty map → 49 explicit zeros (completeness).
      expect(Object.keys(mine.inventory)).toHaveLength(49);
      for (const ore of miningContent.oreTypes) {
        expect(mine.inventory[ore.id]).toBe("0");
      }
      // Malformed credits → zero; no gains (inventory AND robots empty).
      expect(mine.credits).toBe("0");
      // Malformed market → reseeded from content bounds.
      const market = (out.state as unknown as { market: { prices: Record<string, string> } }).market;
      expect(Object.keys(market.prices)).toHaveLength(49);
      // Garbage old sites are dropped wholesale (sites are never read); the
      // v19 terminus rebuilds the 3 tier sites regardless.
      expect("garbage-site" in mine.sites).toBe(false);
      expect(Object.keys(mine.sites)).toHaveLength(3);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("unknown legacy inventory keys drop with a warning", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const out = migrate(envelope({ mine: { inventory: { "ghost-ore": "9" } } }));
      expect(warnSpy).toHaveBeenCalled();
      const mine = out.state.mine as unknown as MigratedMine;
      expect("ghost-ore" in mine.inventory).toBe(false);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("version guard: a foreign envelope throws (walker start-fresh boundary)", () => {
    expect(() =>
      migrateV14toV15({ version: 13, savedAt: NOW, state: {} } as never),
    ).toThrow();
  });
});

describe("migrateV14toV15 — walker idempotence", () => {
  it("migrate on the walked output is a no-op at the current version", () => {
    const once = migrate(envelope());
    const twice = migrate(once as unknown as RawEnvelope);
    expect(twice.version).toBe(20); // 036: walker chains v14 → … → v19
    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });
});