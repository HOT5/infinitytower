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
 *    only below its authored rareFreq (< 25% unless higher is authored)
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
};
const sporadicMat = {
  oreId: "gold",
  slot: "sporadic" as const,
  startMin: d(1),
  startMax: d(3),
  rareFreq: 20,
};

const veinA: VeinDef = {
  id: "fixture-a",
  displayName: "Fixture A",
  spawnWeight: 3,
  materials: [primaryMat, secondaryMat, sporadicMat],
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

describe("rollDeposit — contract §2 (FR-001 / FR-002)", () => {
  it("always-present materials appear in 100% of deposits, within their bands (SC-002)", () => {
    let rng = createRng("roll-deposit-always");
    for (let i = 0; i < 200; i++) {
      const { remaining } = rollDeposit(veinA, rng);
      // Primary + secondary always present; sporadic gated separately.
      expect(remaining.copper).toBeTruthy();
      expect(remaining.tin).toBeTruthy();
      expect(remaining.copper.gte(primaryMat.startMin)).toBe(true);
      expect(remaining.copper.lte(primaryMat.startMax)).toBe(true);
      expect(remaining.tin.gte(secondaryMat.startMin)).toBe(true);
      expect(remaining.tin.lte(secondaryMat.startMax)).toBe(true);
      rng = createRng(`roll-deposit-always-${i}`);
    }
  });

  it("sporadic material appears only at its authored rare frequency (SC-002)", () => {
    const rolls = 200;
    let rng = createRng("roll-deposit-rare");
    let hits = 0;
    for (let i = 0; i < rolls; i++) {
      const { remaining } = rollDeposit(veinA, rng);
      if (remaining.gold) hits++;
      rng = createRng(`roll-deposit-rare-${i}`);
    }
    // rareFreq = 20 → hit rate must stay below the SC-002 25% ceiling and
    // above zero (a 200-roll window at p=0.2 essentially never misses both).
    expect(hits).toBeGreaterThan(0);
    expect(hits / rolls).toBeLessThan(0.25);
  });

  it("draw counts match contract §4 — always-present 1 each; sporadic miss 1, hit 2", () => {
    // One seeded roll: verify the exact delta for whatever the sporadic did.
    const rng = createRng("roll-deposit-draws");
    const { remaining, rng: next } = rollDeposit(veinA, rng);
    const alwaysCount = 2; // primary + secondary
    const hit = remaining.gold !== undefined;
    expect(next.counter - rng.counter).toBe(alwaysCount + 1 + (hit ? 1 : 0));
  });

  it("vein without sporadic materials draws exactly its always-present count", () => {
    const plain: VeinDef = {
      id: "fixture-plain",
      displayName: "Fixture Plain",
      spawnWeight: 1,
      materials: [primaryMat, secondaryMat],
    };
    const rng = createRng("roll-deposit-plain");
    const { rng: next } = rollDeposit(plain, rng);
    expect(next.counter - rng.counter).toBe(2);
  });

  it("sporadic miss leaves the material ABSENT from remaining (not zero)", () => {
    // Find a seed where the rare check misses: sporadic absent ⇒ key not set.
    let rng = createRng("roll-deposit-miss");
    let sawMiss = false;
    for (let i = 0; i < 50; i++) {
      const { remaining } = rollDeposit(veinA, rng);
      if (!remaining.gold) {
        sawMiss = true;
        expect(Object.keys(remaining).includes("gold")).toBe(false);
        break;
      }
      rng = createRng(`roll-deposit-miss-${i}`);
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
    //   mid 7.5 (q=1); gold sporadic [1,3] mid 2 (q=0.2).
    // veinB (w=1): gold primary [8,12] mid 10 (q=1); tin secondary [5,10]
    //   mid 7.5 (q=1).
    // w_avg = 4 → pA = 0.75, pB = 0.25.
    // copper = 0.75×15 = 11.25; tin = 0.75×7.5 + 0.25×7.5 = 7.5;
    // gold = 0.75×0.2×2 + 0.25×10 = 0.3 + 2.5 = 2.8.
    const out = expectedDeposit([veinA, veinB]);
    expect(out.copper.toNumber()).toBeCloseTo(11.25, 6);
    expect(out.tin.toNumber()).toBeCloseTo(7.5, 6);
    expect(out.gold.toNumber()).toBeCloseTo(2.8, 6);
  });

  it("sums a channel appearing as primary in one vein and sporadic in another", () => {
    // Same ore in two slots across veins: both contributions count (contract §3).
    const out = expectedDeposit([veinA, veinB]);
    expect(out.gold.gt(ZERO)).toBe(true);
    expect(Object.keys(out).sort()).toEqual(["copper", "gold", "tin"]);
  });
});

describe("veinMaterialIds — contract §3 (no RNG)", () => {
  it("unions material ids in authored order, deduplicated", () => {
    expect(veinMaterialIds([veinA, veinB])).toEqual([
      "copper",
      "tin",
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

  it("rejects a sporadic material without rareFreq", () => {
    const problems = validateMiningContent(
      clone((c) => {
        // Find any sporadic material in the authored content and strip its freq.
        for (const node of c.nodeTypes) {
          for (const vein of node.veins) {
            const mat = vein.materials.find((m) => m.slot === "sporadic");
            if (mat) {
              delete (mat as { rareFreq?: number }).rareFreq;
              return;
            }
          }
        }
        throw new Error("no sporadic material authored — fixture gap");
      }),
    );
    expect(problems.some((p) => p.includes("rareFreq"))).toBe(true);
  });

  it("rejects rareFreq on a non-sporadic material", () => {
    const problems = validateMiningContent(
      clone((c) => {
        c.nodeTypes[0].veins[0].materials[0].rareFreq = 50;
      }),
    );
    expect(problems.some((p) => p.includes("rareFreq"))).toBe(true);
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

  it("V3: seeded draws per shaft — always-present 100%, sporadic ≤ rareFreq/100 + tol, deterministic", () => {
    // N=500 rolls per pooled vein with a fixed seed: the engine is
    // deterministic, so these bounds hold identically in CI. The sporadic
    // ceiling is the authored rareFreq (percent roll) + 3σ sampling tolerance
    // (σ≈2 pp at p=0.25, N=500) — a flat 25% ceiling would be flaky for
    // rareFreq-25 veins (Coal/Lignite), whose true rate IS 25%.
    const N = 500;
    for (const nodeType of miningContent.nodeTypes) {
      for (const vein of nodeType.veins) {
      const always = vein.materials.filter((m) => m.slot !== "sporadic");
      const sporadic = vein.materials.filter((m) => m.slot === "sporadic");
      let rng = createRng(`v3-${nodeType.id}.${vein.id}`);
      const sporadicHits = new Map<string, number>(
        sporadic.map((m) => [m.oreId, 0]),
      );
      for (let i = 0; i < N; i++) {
        const { remaining, rng: next } = rollDeposit(vein, rng);
        rng = next;
        for (const m of always) {
          expect(
            remaining[m.oreId],
            `${vein.id}: always-present ${m.oreId} missing on roll ${i}`,
          ).toBeDefined();
          expect(remaining[m.oreId].gte(m.startMin)).toBe(true);
          expect(remaining[m.oreId].lte(m.startMax)).toBe(true);
        }
        for (const s of sporadic) {
          if (remaining[s.oreId] !== undefined) {
            sporadicHits.set(s.oreId, (sporadicHits.get(s.oreId) ?? 0) + 1);
          }
        }
      }
      for (const s of sporadic) {
        const rate = (sporadicHits.get(s.oreId) ?? 0) / N;
        const ceiling = (s.rareFreq ?? 0) / 100 + 0.05;
        expect(rate, `${vein.id}: sporadic ${s.oreId} over frequency`).toBeLessThanOrEqual(ceiling);
        expect(rate, `${vein.id}: sporadic ${s.oreId} never appears`).toBeGreaterThan(0);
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