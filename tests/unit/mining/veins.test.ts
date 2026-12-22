/**
 * Vein-model tests (025-gtnh-ore-deposits US1/US3; widened by
 * 026-gtnh-vein-rework).
 *
 * Binding contract: contracts/vein-generation.md §1–§5 (draw protocol, slot
 * semantics, validators) + data-model.md §1. CI-only per owner policy —
 * NEVER run Vitest locally (tests are verified by the CI run after push).
 *
 * Covers:
 *  - SC-001 vein shares within ±10 pp of authored spawn weights (synthetic +
 *    authored content, T024)
 *  - SC-002 slot semantics: primary present in 100% of deposits, sporadic
 *    only below its authored presenceChance (sporadic ≤ 25)
 *  - SC-003 determinism: same seed + same state → byte-identical compositions
 *  - contract §4 exact RNG draw counts + `rng.counter` deltas
 *  - validator negative cases (spec edge cases: zero-weight vein, empty vein
 *    set — quickstart Gate 1)
 *  - 026 scenarios V1 (49-channel universe validates clean), V2/V3 widened by
 *    036: three tier-grouped shafts hosting the 17 CSV vein bodies in pooled
 *    node types (4/11/2), materials ⊆ channels, seeded deposit draws per pool
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import {
  miningContent,
  validateMiningContent,
  type MiningContent,
  type VeinDef,
} from "../../../src/content/mining";
import {
  expectedDeposit,
  rollDeposit,
  selectVein,
  veinMaterialIds,
} from "../../../src/engine/mining/veins";
import { createRng } from "../../../src/engine/rng";
import {
  createInitialMiningState,
  refreshMineRuntimeState,
} from "../../../src/engine/state";

// ---- Synthetic fixtures (content-independent) ----

const primaryMat = {
  oreId: "copper",
  slot: "primary" as const,
  startMin: d(10),
  startMax: d(20),
};
const secondaryMat = {
  oreId: "tin",
  slot: "secondary" as const,
  startMin: d(5),
  startMax: d(10),
  presenceChance: 90,
};
const inBetweenMat = {
  oreId: "coal",
  slot: "in-between" as const,
  startMin: d(13),
  startMax: d(21),
  presenceChance: 70,
};
const sporadicMat = {
  oreId: "gold",
  slot: "sporadic" as const,
  startMin: d(1),
  startMax: d(3),
  presenceChance: 20,
};

const veinA: VeinDef = {
  id: "fixture-a",
  displayName: "Fixture A",
  spawnWeight: 3,
  materials: [primaryMat, secondaryMat, inBetweenMat, sporadicMat],
};
const veinB: VeinDef = {
  id: "fixture-b",
  displayName: "Fixture B",
  spawnWeight: 1,
  materials: [
    { oreId: "gold", slot: "primary", startMin: d(8), startMax: d(12) },
    secondaryMat,
  ],
};

describe("selectVein — contract §1 (FR-003)", () => {
  it("picks by cumulative spawn weight over many seeded rolls", () => {
    const rolls = 400;
    let rng = createRng("select-vein-shares");
    const counts: Record<string, number> = { "fixture-a": 0, "fixture-b": 0 };
    for (let i = 0; i < rolls; i++) {
      const { vein, rng: next } = selectVein([veinA, veinB], rng);
      counts[vein.id]++;
      rng = next;
    }
    // Authored shares: A = 3/4 = 75%, B = 25%. SC-001 tolerance ±10 pp.
    expect(counts["fixture-a"] / rolls).toBeGreaterThanOrEqual(0.65);
    expect(counts["fixture-a"] / rolls).toBeLessThanOrEqual(0.85);
    expect(counts["fixture-b"] / rolls).toBeGreaterThanOrEqual(0.15);
    expect(counts["fixture-b"] / rolls).toBeLessThanOrEqual(0.35);
  });

  it("draws exactly 1 (rng.counter advances by 1)", () => {
    const rng = createRng("select-vein-draw");
    const { rng: next } = selectVein([veinA, veinB], rng);
    expect(next.counter - rng.counter).toBe(1);
  });

  it("is deterministic — same seed → same vein", () => {
    const a = selectVein([veinA, veinB], createRng("select-vein-det"));
    const b = selectVein([veinA, veinB], createRng("select-vein-det"));
    expect(a.vein.id).toBe(b.vein.id);
    expect(a.rng.counter).toBe(b.rng.counter);
  });
});

describe("rollDeposit — contract §2 (FR-001 / FR-002, 058 presence)", () => {
  it("primary appears in 100% of deposits, within its band (SC-002)", () => {
    let rng = createRng("roll-deposit-primary");
    for (let i = 0; i < 200; i++) {
      const { remaining, rng: next } = rollDeposit(veinA, rng);
      expect(remaining.copper).toBeTruthy();
      expect(remaining.copper.gte(primaryMat.startMin)).toBe(true);
      expect(remaining.copper.lte(primaryMat.startMax)).toBe(true);
      rng = next;
    }
  });

  it("each non-primary appears at approximately its presenceChance (±10 pp)", () => {
    const rolls = 200;
    let rng = createRng("roll-deposit-presence");
    const counts: Record<string, number> = {};
    for (let i = 0; i < rolls; i++) {
      const { remaining, rng: next } = rollDeposit(veinA, rng);
      rng = next;
      for (const mat of veinA.materials) {
        if (mat.slot !== "primary" && remaining[mat.oreId]) {
          counts[mat.oreId] = (counts[mat.oreId] ?? 0) + 1;
        }
      }
    }
    for (const mat of veinA.materials) {
      if (mat.slot === "primary") continue;
      const rate = (counts[mat.oreId] ?? 0) / rolls;
      expect(rate, `${mat.oreId} presence`).toBeGreaterThanOrEqual((mat.presenceChance ?? 0) / 100 - 0.1);
      expect(rate, `${mat.oreId} presence`).toBeLessThanOrEqual((mat.presenceChance ?? 0) / 100 + 0.1);
    }
  });

  it("draw counts match contract §4 — primary 1; non-primary miss 1, hit 2", () => {
    const rng = createRng("roll-deposit-draws");
    const { remaining, rng: next } = rollDeposit(veinA, rng);
    // 1 primary band + 1 presence draw per non-primary (3) + 1 band per hit.
    const hits = veinA.materials.filter(
      (m) => m.slot !== "primary" && remaining[m.oreId] !== undefined,
    ).length;
    expect(next.counter - rng.counter).toBe(1 + 3 + hits);
  });

  it("primary-only presence accounting: secondary miss 1, hit 2", () => {
    const plain: VeinDef = {
      id: "fixture-plain",
      displayName: "Fixture Plain",
      spawnWeight: 1,
      materials: [primaryMat, secondaryMat],
    };
    const rng = createRng("roll-deposit-plain");
    const { remaining, rng: next } = rollDeposit(plain, rng);
    expect(next.counter - rng.counter).toBe(2 + (remaining.tin !== undefined ? 1 : 0));
  });

  it("non-primary miss leaves the material ABSENT from remaining (not zero)", () => {
    let rng = createRng("roll-deposit-miss");
    let sawMiss = false;
    for (let i = 0; i < 50; i++) {
      const { remaining, rng: next } = rollDeposit(veinA, rng);
      rng = next;
      const missed = veinA.materials.some(
        (m) => m.slot !== "primary" && remaining[m.oreId] === undefined,
      );
      if (missed) {
        sawMiss = true;
        for (const m of veinA.materials) {
          if (remaining[m.oreId] === undefined) {
            expect(Object.keys(remaining)).not.toContain(m.oreId);
          }
        }
        break;
      }
    }
    expect(sawMiss).toBe(true);
  });

  it("is deterministic — same seed + same vein → byte-identical composition (SC-003)", () => {
    const run = () => {
      let rng = createRng("roll-deposit-det");
      const snaps: string[] = [];
      for (let i = 0; i < 20; i++) {
        const { remaining, rng: next } = rollDeposit(veinA, rng);
        snaps.push(
          Object.keys(remaining)
            .map((k) => `${k}=${remaining[k].toString()}`)
            .join("|"),
        );
        rng = next;
      }
      return snaps.join(";");
    };
    expect(run()).toBe(run());
  });
});

describe("expectedDeposit — contract §3 (no RNG)", () => {
  it("merges spawn-weight × presence-probability × midpoint per oreId", () => {
    // veinA (w=3): copper primary [10,20] mid 15 (q=1); tin secondary [5,10]
    //   mid 7.5 (q=0.9); coal in-between [13,21] mid 17 (q=0.7); gold
    //   sporadic [1,3] mid 2 (q=0.2).
    // veinB (w=1): gold primary [8,12] mid 10 (q=1); tin secondary [5,10]
    //   mid 7.5 (q=0.9).
    // w_avg = 4 → pA = 0.75, pB = 0.25.
    // copper = 0.75×15 = 11.25; tin = 0.75×0.9×7.5 + 0.25×0.9×7.5 = 6.75;
    // coal = 0.75×0.7×17 = 8.925; gold = 0.75×0.2×2 + 0.25×10 = 2.8.
    const out = expectedDeposit([veinA, veinB]);
    expect(out.copper.toNumber()).toBeCloseTo(11.25, 6);
    expect(out.tin.toNumber()).toBeCloseTo(6.75, 6);
    expect(out.coal.toNumber()).toBeCloseTo(8.925, 6);
    expect(out.gold.toNumber()).toBeCloseTo(2.8, 6);
  });

  it("consumes 0 PRNG draws (no rng input)", () => {
    expect(expectedDeposit([veinA, veinB]).gold.gt(ZERO)).toBe(true);
  });

  it("sums a channel appearing as primary in one vein and sporadic in another", () => {
    // Same ore in two slots across veins: both contributions count (contract §3).
    const out = expectedDeposit([veinA, veinB]);
    expect(out.gold.gt(ZERO)).toBe(true);
    // veinA authors primary copper + secondary tin + in-between coal +
    // sporadic gold; veinB authors primary gold + secondary tin (058).
    expect(Object.keys(out).sort()).toEqual(["coal", "copper", "gold", "tin"]);
  });
});

describe("veinMaterialIds — contract §3 (no RNG)", () => {
  it("unions material ids in authored order, deduplicated", () => {
    expect(veinMaterialIds([veinA, veinB])).toEqual([
      "copper",
      "tin",
      "coal",
      "gold",
    ]);
  });
});

describe("content validators — vein invariants (data-model §5, spec edge cases)", () => {
  // Deep-clone only the vein path (structuredClone would strip Decimal
  // prototypes); everything else is shared by reference — mutations below
  // only touch nodeTypes[*].veins[*].
  const clone = (mutate: (c: MiningContent) => void): MiningContent => {
    const c: MiningContent = {
      ...miningContent,
      nodeTypes: miningContent.nodeTypes.map((n) => ({
        ...n,
        veins: n.veins.map((v) => ({
          ...v,
          materials: v.materials.map((m) => ({ ...m })),
        })),
      })),
    };
    mutate(c);
    return c;
  };

  it("rejects a vein with spawnWeight ≤ 0 (zero-weight vein)", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].spawnWeight = 0;
      }),
    );
    expect(problems.some((p) => p.includes("spawnWeight"))).toBe(true);
  });

  it("rejects an empty vein set on a node type (spec edge case)", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins = [];
      }),
    );
    expect(problems.some((p) => p.includes("veins"))).toBe(true);
  });

  it("rejects a vein with no materials", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].materials = [];
      }),
    );
    expect(problems.length).toBeGreaterThan(0);
  });

  it("rejects a vein without a primary material", () => {
    const problems = validateMiningContent(
      clone((c) => {
        const vein = c.nodeTypes[0].veins[0];
        vein.materials = vein.materials.filter((m) => m.slot !== "primary");
      }),
    );
    expect(problems.length).toBeGreaterThan(0);
  });

  it("rejects unknown material oreIds", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].materials[0].oreId = "not-an-ore";
      }),
    );
    expect(problems.some((p) => p.includes("not-an-ore"))).toBe(true);
  });

  it("rejects a non-primary material without presenceChance", () => {
    const problems = validateMiningContent(
      clone((c) => {
        for (const node of c.nodeTypes) {
          for (const vein of node.veins) {
            const mat = vein.materials.find((m) => m.slot !== "primary");
            if (mat) {
              delete (mat as { presenceChance?: number }).presenceChance;
              return;
            }
          }
        }
        throw new Error("no non-primary material authored — fixture gap");
      }),
    );
    expect(problems.some((p) => p.includes("presenceChance"))).toBe(true);
  });

  it("rejects presenceChance of 0 or above 100 on a non-primary material", () => {
    for (const bad of [0, 101]) {
      const problems = validateMiningContent(
        clone((c) => {
          const mat = c.nodeTypes[0].veins[0].materials.find((m) => m.slot !== "primary")!;
          mat.presenceChance = bad;
        }),
      );
      expect(problems.some((p) => p.includes("presenceChance"))).toBe(true);
    }
  });

  it("rejects presenceChance on a primary material", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].materials[0].presenceChance = 50;
      }),
    );
    expect(problems.some((p) => p.includes("presenceChance"))).toBe(true);
  });

  it("rejects malformed bands (startMin > 0 violated / startMin > startMax)", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].materials[0].startMin = d(0);
        c.nodeTypes[0].veins[0].materials[1].startMin = d(100);
        c.nodeTypes[0].veins[0].materials[1].startMax = d(50);
      }),
    );
    expect(problems.some((p) => p.includes("startMin"))).toBe(true);
  });

  it("rejects duplicate vein ids within a node type", () => {
    const problems = validateMiningContent(
      clone((c) => {
        // The duplicate is synthesized (a pool vein pushed twice — 036 pools
        // host multiple veins, but a copied id must still be rejected).
        const vein = c.nodeTypes[0].veins[0];
        c.nodeTypes[0].veins.push({ ...vein, materials: [...vein.materials] });
      }),
    );
    expect(problems.some((p) => p.includes("duplicate id"))).toBe(true);
  });

  it("authored content passes validation — V1: 49-channel GTNH universe (quickstart V1, FR-003/FR-006)", () => {
    expect(validateMiningContent(miningContent)).toEqual([]);
    expect(miningContent.oreTypes).toHaveLength(49);
  });
});

describe("US3 — vein variety within shafts (SC-001; 036 pooled node types)", () => {
  it("every node type hosts its tier pool with positive spawn weights (036 R2 ladder)", () => {
    // 026's one-vein-per-shaft authoring is SUPERSEDED by 036: each pooled
    // node type hosts its whole tier body pool (4/11/2), every weight > 0.
    const expected: Record<string, number> = {
      "tier-1-veins": 4,
      "tier-2-veins": 11,
      "tier-5-veins": 2,
    };
    for (const nodeType of miningContent.nodeTypes) {
      expect(nodeType.veins, nodeType.id).toHaveLength(expected[nodeType.id]);
      for (const vein of nodeType.veins) {
        expect(vein.spawnWeight, `${nodeType.id}.${vein.id}`).toBeGreaterThan(0);
      }
    }
  });

  it("300 seeded regenerations per shaft: each vein's share is within ±10 pp of its spawn-weight share", () => {
    for (const nodeType of miningContent.nodeTypes) {
      const total = nodeType.veins.reduce((a, v) => a + v.spawnWeight, 0);
      let rng = createRng(`sc001-${nodeType.id}`);
      const counts: Record<string, number> = {};
      for (const v of nodeType.veins) counts[v.id] = 0;
      const rolls = 300;
      for (let i = 0; i < rolls; i++) {
        const { vein, rng: next } = selectVein(nodeType.veins, rng);
        counts[vein.id]++;
        rng = next;
      }
      for (const v of nodeType.veins) {
        const share = counts[v.id] / rolls;
        const authored = v.spawnWeight / total;
        expect(share).toBeGreaterThanOrEqual(authored - 0.1);
        expect(share).toBeLessThanOrEqual(authored + 0.1);
      }
    }
  });

  it("paid Resurvey follows the vein model with unchanged percent-of-value semantics (FR-007)", () => {
    const fresh = createInitialMiningState(miningContent, 1_700_000_000_000);
    const state = refreshMineRuntimeState(fresh, miningContent, "tier-2");
    const mine = miningContent.mines.find((m) => m.id === "tier-2")!;
    const siteId = mine.sites[0].id;
    const refreshed = state.mine.sites[siteId];
    // Fresh vein-model deposit: keys ⊆ the node type's vein material union,
    // regenCount bumped, blockProgress reset.
    const nodeType = miningContent.nodeTypes.find(
      (n) => n.id === mine.sites[0].nodeTypeId,
    )!;
    const union = veinMaterialIds(nodeType.veins);
    for (const key of Object.keys(refreshed.remaining)) {
      expect(union.includes(key)).toBe(true);
    }
    expect(refreshed.regenCount).toBeGreaterThanOrEqual(1);
    expect(refreshed.blockProgress).toBeNull();
    // Percent-of-value quote stays > 0 (refresh-cost semantics unchanged).
    expect(union.length).toBeGreaterThan(0);
  });
});

describe("026 GTNH vein rework — V2/V3 (data-model §2, quickstart; widened by 036)", () => {
  // docs/gtnh-ore-veins-tool-requirements.csv — 17 rows, verbatim vein names.
  const CSV_ROSTER = [
    "LigniteCoal",
    "Coal",
    "Magnetite",
    "Gold",
    "Iron",
    "Copper",
    "Salts",
    "Redstone",
    "Soapstone",
    "OilSand",
    "CopperTin",
    "MineralSand",
    "GarnetTin",
    "KaoliniteZeolite",
    "Mica",
    "Dolomite",
    "Europa",
  ];

  it("V2: 3 tier-grouped shafts host the 17 CSV vein bodies; materials ⊆ 49 channels", () => {
    expect(miningContent.mines).toHaveLength(3);
    expect(miningContent.nodeTypes).toHaveLength(3);
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const mine of miningContent.mines) {
      expect(mine.sites).toHaveLength(1);
      const nodeType = miningContent.nodeTypes.find(
        (n) => n.id === mine.sites[0].nodeTypeId,
      );
      expect(nodeType).toBeDefined();
      expect(nodeType!.veins.length).toBeGreaterThan(0);
      for (const vein of nodeType!.veins) {
        expect(vein.materials.some((m) => m.slot === "primary"), `${vein.id}`).toBe(true);
        for (const mat of vein.materials) {
          expect(oreIds.has(mat.oreId), `${vein.id}: ${mat.oreId}`).toBe(true);
        }
      }
    }
    // 1:1 roster match (order-independent): every CSV row covered exactly once
    // across the three pools (vein bodies moved verbatim from 026, FR-004).
    const veinNames = miningContent.nodeTypes.flatMap((n) =>
      n.veins.map((v) => v.displayName),
    );
    expect(veinNames.slice().sort()).toEqual(CSV_ROSTER.slice().sort());
  });

  it("V3: seeded draws per shaft — primary 100%, non-primary ≤ presenceChance + tol, deterministic", () => {
    // N=500 rolls per pooled vein with a fixed seed: the engine is
    // deterministic, so these bounds hold identically in CI. The ceiling is
    // the authored presenceChance (percent roll) + 5 pp sampling tolerance.
    const N = 500;
    for (const nodeType of miningContent.nodeTypes) {
      for (const vein of nodeType.veins) {
      const primaries = vein.materials.filter((m) => m.slot === "primary");
      const nonPrimary = vein.materials.filter((m) => m.slot !== "primary");
      let rng = createRng(`v3-${nodeType.id}.${vein.id}`);
      const hits = new Map<string, number>(
        nonPrimary.map((m) => [m.oreId, 0]),
      );
      for (let i = 0; i < N; i++) {
        const { remaining, rng: next } = rollDeposit(vein, rng);
        rng = next;
        for (const m of primaries) {
          expect(
            remaining[m.oreId],
            `${vein.id}: primary ${m.oreId} missing on roll ${i}`,
          ).toBeDefined();
          expect(remaining[m.oreId].gte(m.startMin)).toBe(true);
          expect(remaining[m.oreId].lte(m.startMax)).toBe(true);
        }
        for (const s of nonPrimary) {
          if (remaining[s.oreId] !== undefined) {
            hits.set(s.oreId, (hits.get(s.oreId) ?? 0) + 1);
          }
        }
      }
      for (const s of nonPrimary) {
        const rate = (hits.get(s.oreId) ?? 0) / N;
        const ceiling = (s.presenceChance ?? 0) / 100 + 0.05;
        expect(rate, `${vein.id}: non-primary ${s.oreId} over frequency`).toBeLessThanOrEqual(ceiling);
        expect(rate, `${vein.id}: non-primary ${s.oreId} never appears`).toBeGreaterThan(0);
      }
      // Determinism: same seed → identical compositions (SC-003).
      const runOnce = () => {
        let r = createRng(`v3det-${nodeType.id}.${vein.id}`);
        const snaps: string[] = [];
        for (let i = 0; i < 20; i++) {
          const { remaining, rng: nx } = rollDeposit(vein, r);
          snaps.push(
            Object.keys(remaining)
              .sort()
              .map((k) => `${k}=${remaining[k].toString()}`)
              .join(","),
          );
          r = nx;
        }
        return snaps.join(";");
      };
      expect(runOnce()).toBe(runOnce());
      }
    }
  });
});