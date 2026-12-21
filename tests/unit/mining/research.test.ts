/**
 * Research engine (030 — M-013 Research tree) — contracts/research-engine.md:
 *  - §1 convert scenarios (T003): exact bundle amounts, same-reference reject,
 *    stacking, never-negative balance.
 *  - §2 buy scenarios (T014): every reject path same-reference consuming
 *    nothing; success deducts exactly `cost` and appends the id.
 *  - §3.1 + §4 resolver scenarios (T015): `researchYieldFactor` product,
 *    ×1.25 / ×1.875 byte-exact bonus folds with 0 RNG draws, byte-identical
 *    replay (SC-003), depleted guard unchanged.
 * The two-prerequisite convergence case lands with the US3 content (T022).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import {
  buyResearchNode,
  convertCreditsToResearch,
  researchUnlockState,
  researchYieldFactor,
} from "../../../src/engine/research";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";
import { createRng } from "../../../src/engine/rng";
import { createInitialMiningState } from "../../../src/engine/state";
import { xpForLevel } from "../../../src/engine/mining/xp";
import { researchNodeViews } from "../../../src/engine/research";
import type { MiningState, SiteState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

const bundle = miningContent.tuning.researchConversion; // 10,000 cr → 25 RP
const oreIds = miningContent.oreTypes.map((o) => o.id);

/** A fresh state whose credit balance is overridden for the fixture. */
function stateWithCredits(credits: number | string): MiningState {
  const base = createInitialMiningState(miningContent, NOW);
  return { ...base, mine: { ...base.mine, credits: d(credits) } };
}

/** A fresh state with an explicit research slice. */
function stateWithResearch(points: string, researchedNodeIds: string[] = []): MiningState {
  const base = createInitialMiningState(miningContent, NOW);
  return { ...base, mine: { ...base.mine, research: { points: d(points), researchedNodeIds } } };
}

/** Research state at a given mining level (056 gates). */
function stateAtLevel(level: number, points: string, researchedNodeIds: string[] = []): MiningState {
  const s = stateWithResearch(points, researchedNodeIds);
  return { ...s, mine: { ...s.mine, miningXp: xpForLevel(level) } };
}

describe("§1 convertCreditsToResearch (FR-002, US1)", () => {
  it("affordable convert moves the exact bundle amounts (credits −10,000, points +25)", () => {
    const state = stateWithCredits(10_000);
    const next = convertCreditsToResearch(state, miningContent);
    expect(next).not.toBe(state);
    expect(next.mine.credits.eq(d(0))).toBe(true);
    expect(next.mine.research!.points.eq(d(25))).toBe(true);
    expect(next.mine.research!.researchedNodeIds).toEqual([]);
  });

  it("exact-cost convert succeeds (boundary: credits === creditsCost)", () => {
    const state = stateWithCredits(bundle.creditsCost.toString());
    const next = convertCreditsToResearch(state, miningContent);
    expect(next.mine.credits.eq(d(0))).toBe(true);
  });

  it("unaffordable convert returns the SAME reference and consumes nothing (US1 sc.2)", () => {
    const state = stateWithCredits(9_999);
    const next = convertCreditsToResearch(state, miningContent);
    expect(next).toBe(state);
  });

  it("two converts stack; the balance never goes negative", () => {
    const first = convertCreditsToResearch(stateWithCredits(30_000), miningContent);
    const second = convertCreditsToResearch(first, miningContent);
    expect(second.mine.credits.eq(d(10_000))).toBe(true);
    expect(second.mine.research!.points.eq(d(50))).toBe(true);
    // A third convert at exactly the remaining balance still succeeds; a
    // fourth is rejected same-reference — points never dip below zero.
    const third = convertCreditsToResearch(second, miningContent);
    expect(third.mine.credits.eq(d(0))).toBe(true);
    expect(third.mine.research!.points.eq(d(75))).toBe(true);
    expect(convertCreditsToResearch(third, miningContent)).toBe(third);
  });

  it("absent research slice is treated as the seeded empty slice (research R1)", () => {
    const legacy = stateWithCredits(10_000);
    const state: MiningState = {
      ...legacy,
      mine: { ...legacy.mine, research: undefined },
    };
    const next = convertCreditsToResearch(state, miningContent);
    expect(next.mine.research!.points.eq(d(25))).toBe(true);
    expect(next.mine.research!.researchedNodeIds).toEqual([]);
  });
});

describe("§2 buyResearchNode (FR-004/FR-005, US2) — reject order", () => {
  it("unknown nodeId → same reference", () => {
    const state = stateWithResearch("100");
    expect(buyResearchNode(state, miningContent, "not-a-node")).toBe(state);
  });

  it("already researched → same reference (US2 sc.4, FR-005 at most once)", () => {
    const state = stateWithResearch("100", ["efficient-mining"]);
    expect(buyResearchNode(state, miningContent, "efficient-mining")).toBe(state);
  });

  it("any prerequisite unresearched → same reference, nothing consumed (US2 sc.2)", () => {
    // deep-drilling requires efficient-mining — rejected with plenty of points.
    const state = stateWithResearch("100");
    const next = buyResearchNode(state, miningContent, "deep-drilling");
    expect(next).toBe(state);
    expect(next.mine.research!.points.eq(d(100))).toBe(true);
    expect(next.mine.research!.researchedNodeIds).toEqual([]);
  });

  it("unaffordable → same reference (US2 sc.3)", () => {
    const state = stateWithResearch("24"); // 1 short of EM's 25
    expect(buyResearchNode(state, miningContent, "efficient-mining")).toBe(state);
  });

  it("success deducts exactly cost and appends the id", () => {
    const state = stateWithResearch("100");
    const next = buyResearchNode(state, miningContent, "efficient-mining");
    expect(next.mine.research!.points.eq(d("75"))).toBe(true); // 100 − 25
    expect(next.mine.research!.researchedNodeIds).toContain("efficient-mining");
  });

  it("buying is impossible without §1 income — fresh state rejects every node same-reference", () => {
    const fresh = createInitialMiningState(miningContent, NOW);
    expect(fresh.mine.research!.points.eq(ZERO)).toBe(true);
    for (const node of miningContent.researchNodes) {
      expect(buyResearchNode(fresh, miningContent, node.id)).toBe(fresh);
    }
  });

  it("deep-drilling unlocks AFTER its prereq is researched", () => {
    const withEm = buyResearchNode(stateAtLevel(10, "100"), miningContent, "efficient-mining");
    const next = buyResearchNode(withEm, miningContent, "deep-drilling");
    expect(next.mine.research!.points.eq(d("15"))).toBe(true); // 75 − 60
    expect(next.mine.research!.researchedNodeIds).toEqual(["efficient-mining", "deep-drilling"]);
  });
});

describe("§3.1 researchYieldFactor + §4 resolver seam (FR-006/FR-007, SC-003)", () => {
  it("research undefined or no researched bonus node → d(1)", () => {
    expect(researchYieldFactor(undefined, miningContent).eq(d(1))).toBe(true);
    expect(researchYieldFactor({ points: d(500), researchedNodeIds: [] }, miningContent).eq(d(1))).toBe(true);
  });

  it("product over researched extractionBonus multipliers (×1.25; ×1.875 stacked)", () => {
    expect(researchYieldFactor({ points: d(0), researchedNodeIds: ["efficient-mining"] }, miningContent).eq(d(1.25))).toBe(true);
    expect(researchYieldFactor({ points: d(0), researchedNodeIds: ["deep-drilling"] }, miningContent).eq(d(1.5))).toBe(true);
    expect(
      researchYieldFactor({ points: d(0), researchedNodeIds: ["efficient-mining", "deep-drilling"] }, miningContent).eq(d(1.875)),
    ).toBe(true);
  });

  // ── resolve seam ──
  const SWING: MiningAction = {
    kind: "swing",
    equippedPickaxeId: "wood",
    siteNodeTypeId: "tier-1-veins",
    mineId: "tier-1",
  };
  const siteId = miningContent.mines[0].sites[0].id;

  /** Fresh initial state + the starter site handle. */
  function freshRun() {
    const state = createInitialMiningState(miningContent, NOW);
    return { state, site: state.mine.sites[siteId] };
  }

  it("no research / factor 1 → yields + RNG counter byte-identical to a factor-less swing", () => {
    const plain = resolve(SWING, freshRun().site, miningContent, createRng("bonus-seed"));
    const withOne = resolve({ ...SWING, researchYieldFactor: d(1) }, freshRun().site, miningContent, createRng("bonus-seed"));
    expect(JSON.stringify(Object.values(withOne.yields))).toBe(JSON.stringify(Object.values(plain.yields)));
    expect(withOne.rng.counter).toBe(plain.rng.counter);
  });

  it("×1.25: the breaking swing's yielded channels are EXACTLY 1.25× the no-bonus result, same RNG counter", () => {
    // Drive both runs from the same seed until the first block breaks.
    const swingUntilBreak = (factor?: Decimal) => {
      let site = createInitialMiningState(miningContent, NOW).mine.sites[siteId];
      let rng = createRng("break-seed");
      for (let i = 0; i < 60; i++) {
        const action = factor === undefined ? SWING : { ...SWING, researchYieldFactor: factor };
        const r = resolve(action, site, miningContent, rng);
        if (Object.values(r.yields).some((y) => y.gt(0))) {
          return {
            base: oreIds.map((id) => r.yields[id].toString()),
            rng: r.rng.counter,
            remaining: JSON.stringify(r.nextSite.remaining),
          };
        }
        site = r.nextSite;
        rng = r.rng;
      }
      return null;
    };

    const plain = swingUntilBreak(undefined);
    expect(plain).not.toBeNull();
    const bonus = swingUntilBreak(d(1.25));
    expect(bonus).not.toBeNull();
    // Exactly ×1.25 on every channel (the picked channel positive; zeros stay zero).
    for (let i = 0; i < oreIds.length; i++) {
      expect(d(bonus!.base[i]).eq(d(plain!.base[i]).mul(d(1.25)))).toBe(true);
    }
    // 0 RNG draws by the bonus stage — counters identical (SC-003).
    expect(bonus!.rng).toBe(plain!.rng);
    // research R3 quirk: the bonus does NOT consume from the vein — remaining identical.
    expect(bonus!.remaining).toBe(plain!.remaining);
  });

  it("×1.875 stacked: both bonus nodes multiply the base roll exactly", () => {
    const factor = researchYieldFactor({ points: d(0), researchedNodeIds: ["efficient-mining", "deep-drilling"] }, miningContent);
    expect(factor.eq(d(1.875))).toBe(true);
    const plain = resolve(SWING, freshRun().site, miningContent, createRng("stack-seed"));
    const stacked = resolve({ ...SWING, researchYieldFactor: factor }, freshRun().site, miningContent, createRng("stack-seed"));
    for (const id of oreIds) {
      expect(stacked.yields[id].eq(plain.yields[id].mul(d(1.875)))).toBe(true);
    }
    expect(stacked.rng.counter).toBe(plain.rng.counter);
  });

  it("same state + seed twice → byte-identical ResolveResult (SC-003)", () => {
    const run = (factor?: Decimal) => {
      const r =
        factor === undefined
          ? resolve(SWING, freshRun().site, miningContent, createRng("replay"))
          : resolve({ ...SWING, researchYieldFactor: factor }, freshRun().site, miningContent, createRng("replay"));
      return JSON.stringify({ yields: Object.values(r.yields).map(String), rng: r.rng.counter, site: JSON.stringify(r.nextSite) });
    };
    expect(run(d(1.25))).toBe(run(d(1.25)));
    expect(run()).toBe(run());
  });

  it("depleted guard unchanged: zeros stay zero, RNG preserved, factor ≠ 1 no-op", () => {
    const remaining: Record<string, Decimal> = {};
    for (const o of miningContent.oreTypes) remaining[o.id] = ZERO;
    const depleted: SiteState = { remaining, regenCount: 0, blockProgress: null };
    const plain = resolve(SWING, depleted, miningContent, createRng("depleted-seed"));
    const bonus = resolve({ ...SWING, researchYieldFactor: d(1.25) }, depleted, miningContent, createRng("depleted-seed"));
    for (const id of oreIds) expect(bonus.yields[id].eq(ZERO)).toBe(true);
    expect(bonus.rng.counter).toBe(plain.rng.counter);
  });
});

describe("§2.1 two-prerequisite purchase — neutronium-forging (FR-004)", () => {
  /** EM → gold-smelting → deep-drilling chain funded, 400 RP on the clock. */
  function stateBothPrereqs(): MiningState {
    let s = buyResearchNode(stateAtLevel(20, "400"), miningContent, "efficient-mining");
    s = buyResearchNode(s, miningContent, "gold-smelting");
    s = buyResearchNode(s, miningContent, "deep-drilling");
    return s;
  }

  it("requires BOTH deep-drilling AND gold-smelting — one alone rejects same-reference", () => {
    let gsOnly = buyResearchNode(stateAtLevel(20, "400"), miningContent, "efficient-mining");
    gsOnly = buyResearchNode(gsOnly, miningContent, "gold-smelting");
    expect(buyResearchNode(gsOnly, miningContent, "neutronium-forging")).toBe(gsOnly);
    expect(gsOnly.mine.research!.points.eq(d(400 - 25 - 50))).toBe(true); // nothing consumed
    // deep-drilling alone (gold-smelting missing) → same reject, nothing consumed.
    let ddOnly = buyResearchNode(stateAtLevel(20, "400"), miningContent, "efficient-mining");
    ddOnly = buyResearchNode(ddOnly, miningContent, "deep-drilling");
    expect(buyResearchNode(ddOnly, miningContent, "neutronium-forging")).toBe(ddOnly);
    expect(ddOnly.mine.research!.points.eq(d(400 - 25 - 60))).toBe(true);
  });

  it("with both prereqs researched → succeeds, deducts exactly 150", () => {
    const state = stateBothPrereqs();
    const before = state.mine.research!.points;
    const next = buyResearchNode(state, miningContent, "neutronium-forging");
    expect(next).not.toBe(state);
    expect(next.mine.research!.points.eq(before.sub(d(150)))).toBe(true);
    expect(next.mine.research!.researchedNodeIds).toContain("neutronium-forging");
  });
});

describe("§3.2 researchUnlockState (R5/R6)", () => {
  it("ungated — no node declares the unlock (existing tools/recipes, FR-009)", () => {
    expect(researchUnlockState(miningContent, [], "unlockToolTier", "iron")).toBe("ungated");
    expect(researchUnlockState(miningContent, ["gold-smelting"], "unlockToolTier", "wood")).toBe("ungated");
    expect(researchUnlockState(miningContent, [], "unlockRecipe", "smelt-copper")).toBe("ungated");
  });

  it("locked — an UNRESEARCHED node declares the unlock", () => {
    expect(researchUnlockState(miningContent, [], "unlockToolTier", "neutronium")).toBe("locked");
    expect(researchUnlockState(miningContent, ["efficient-mining"], "unlockRecipe", "smelt-gold")).toBe("locked");
    expect(researchUnlockState(miningContent, [], "unlockRecipe", "smelt-redstone")).toBe("locked");
  });

  it("unlocked — a RESEARCHED node declares the unlock", () => {
    expect(
      researchUnlockState(miningContent, ["neutronium-forging"], "unlockToolTier", "neutronium"),
    ).toBe("unlocked");
    expect(researchUnlockState(miningContent, ["gold-smelting"], "unlockRecipe", "smelt-gold")).toBe("unlocked");
    expect(
      researchUnlockState(miningContent, ["redstone-smelting"], "unlockRecipe", "smelt-redstone"),
    ).toBe("unlocked");
  });
});

describe("056 research level gates", () => {
  const gates: Array<[string, number, string[]]> = [
    ["gold-smelting", 8, ["efficient-mining"]],
    ["deep-drilling", 10, ["efficient-mining"]],
    ["redstone-smelting", 15, ["gold-smelting"]],
    ["neutronium-forging", 20, ["deep-drilling", "gold-smelting"]],
  ];
  for (const [id, gate, prereqs] of gates) {
    it(`${id} rejects at ${gate - 1} and succeeds at ${gate}`, () => {
      const below = stateAtLevel(gate - 1, "1000", prereqs);
      expect(buyResearchNode(below, miningContent, id)).toBe(below);
      const at = stateAtLevel(gate, "1000", prereqs);
      expect(buyResearchNode(at, miningContent, id)).not.toBe(at);
    });
  }
  it("efficient-mining is ungated at level 1", () => {
    const state = stateAtLevel(1, "100");
    expect(buyResearchNode(state, miningContent, "efficient-mining")).not.toBe(state);
  });
  it("level check precedes cost; already-researched precedes level; prereq precedes level", () => {
    const lowLevelLowRp = stateAtLevel(7, "0", ["efficient-mining"]);
    expect(buyResearchNode(lowLevelLowRp, miningContent, "gold-smelting")).toBe(lowLevelLowRp);
    const already = stateAtLevel(1, "100", ["gold-smelting"]);
    expect(buyResearchNode(already, miningContent, "gold-smelting")).toBe(already);
    const missingPrereq = stateAtLevel(7, "1000");
    expect(buyResearchNode(missingPrereq, miningContent, "gold-smelting")).toBe(missingPrereq);
  });
  it("researchNodeViews exposes requiredLevel/levelBlocked", () => {
    const views = researchNodeViews(stateAtLevel(7, "1000", ["efficient-mining"]), miningContent);
    const gs = views.find((v) => v.node.id === "gold-smelting")!;
    expect(gs.requiredLevel).toBe(8);
    expect(gs.levelBlocked).toBe(true);
    expect(views.find((v) => v.node.id === "efficient-mining")!.requiredLevel).toBeNull();
    // Both prereq and level reasons apply for a gated node with missing prereqs.
    const locked = researchNodeViews(stateAtLevel(7, "1000"), miningContent).find(
      (v) => v.node.id === "redstone-smelting",
    )!;
    expect(locked.status).toBe("locked");
    expect(locked.levelBlocked).toBe(true);
    expect(locked.missingPrereqIds).toContain("gold-smelting");
  });
});
