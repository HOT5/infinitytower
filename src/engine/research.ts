/**
 * Research engine (030 — M-013 Research tree): pure deterministic reducers
 * implementing contracts/research-engine.md. No wall-clock reads, no RNG, no
 * I/O (Constitution IV). Every reducer returns the SAME state reference on
 * reject / no-op (the repo-wide same-reference convention, research R11).
 *
 */
import { d, Decimal, ZERO } from "../lib/decimal";
import type { MiningContent, ResearchEffect, ResearchNodeDef } from "../content/mining";
import type { MiningState, ResearchState } from "./model";
import { miningLevelFromXp } from "./mining/xp";

/**
 * convertCreditsToResearch (030 §1, FR-002): exchange ONE authored bundle at
 * the fixed rate (`content.tuning.researchConversion` — research R2). Pure;
 * no clock; no RNG.
 *
 * Reject path (same reference, nothing consumed — US1 sc.2):
 *  - `state.mine.credits.lt(bundle.creditsCost)`.
 *
 * The research slice is OPTIONAL on the type (research R1); absent → treated
 * as the seeded empty slice (runtime paths seed it; this reducer never writes
 * through `undefined`). Repeatable: every call converts exactly one bundle;
 * there is NO passive-accrual path anywhere in the engine (US1 sc.3).
 */
export function convertCreditsToResearch(state: MiningState, content: MiningContent): MiningState {
  const bundle = content.tuning.researchConversion;
  if (state.mine.credits.lt(bundle.creditsCost)) return state;
  const research = state.mine.research ?? { points: ZERO, researchedNodeIds: [] };
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(bundle.creditsCost),
      research: { ...research, points: research.points.add(bundle.pointsGain) },
    },
  };
}

/**
 * buyResearchNode (030 §2, FR-004/FR-005): purchase ONE authored node. Pure;
 * no clock; no RNG. Effects take hold IMMEDIATELY (FR-006) because every
 * consumer reads the researched set live.
 *
 * Reject order (each → SAME reference, nothing consumed):
 *  1. unknown nodeId
 *  2. already researched (FR-005 — at most once)
 *  3. any prerequisite NOT researched (FR-004)
 *  4. mining level below `minMiningLevel` (056)
 *  5. cost not affordable
 */
export function buyResearchNode(
  state: MiningState,
  content: MiningContent,
  nodeId: string,
): MiningState {
  const node = content.researchNodes.find((n) => n.id === nodeId);
  if (!node) return state;
  const research = state.mine.research ?? { points: ZERO, researchedNodeIds: [] };
  if (research.researchedNodeIds.includes(nodeId)) return state;
  if (node.prereqNodeIds.some((prereq) => !research.researchedNodeIds.includes(prereq))) {
    return state;
  }
  if (
    node.minMiningLevel !== undefined &&
    miningLevelFromXp(state.mine.miningXp ?? ZERO) < node.minMiningLevel
  ) {
    return state;
  }
  if (research.points.lt(node.cost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      research: {
        ...research,
        points: research.points.sub(node.cost),
        researchedNodeIds: [...research.researchedNodeIds, nodeId],
      },
    },
  };
}

/**
 * researchYieldFactor (030 §3.1): product of `multiplier` over researched
 * `extractionBonus` nodes; d(1) when `research` is undefined or nothing
 * researched carries a bonus.
 *
 * ponytail: inline scan over researchNodes (≤ dozens authored — O(n) per
 * swing is invisible); build an id→multiplier map if the tree grows past ~100.
 */
export function researchYieldFactor(
  research: ResearchState | undefined,
  content: MiningContent,
): Decimal {
  if (!research) return d(1);
  let factor = d(1);
  for (const node of content.researchNodes) {
    if (node.effect.kind !== "extractionBonus") continue;
    if (!research.researchedNodeIds.includes(node.id)) continue;
    factor = factor.mul(node.effect.multiplier);
  }
  return factor;
}

/**
 * researchUnlockState (030 §3.2): the gate truth for one (kind, id) target.
 * Single source of truth = the node's effect, not a field on the target
 * (research R5) — FR-009: research never gates existing content.
 *
 *  - "ungated" — NO authored node unlocks (kind, id) → ordinary content,
 *    always allowed / always visible.
 *  - "unlocked" — a RESEARCHED node declares the unlock.
 *  - "locked" — an unresearched node declares the unlock.
 */
export function researchUnlockState(
  content: MiningContent,
  researchedIds: string[],
  kind: ResearchEffect["kind"],
  id: string,
): "ungated" | "locked" | "unlocked" {
  let declared = false;
  for (const node of content.researchNodes) {
    const e = node.effect;
    const match =
      (kind === "unlockToolTier" && e.kind === "unlockToolTier" && e.tierId === id) ||
      (kind === "unlockRecipe" && e.kind === "unlockRecipe" && e.recipeId === id);
    if (!match) continue;
    declared = true;
    if (researchedIds.includes(node.id)) return "unlocked";
  }
  return declared ? "locked" : "ungated";
}

/** One authored node + its display status (030 §3.3, FR-010/SC-005). */
export interface NodeView {
  node: ResearchNodeDef;
  status: "researched" | "available" | "locked";
  /** Prereq ids not yet researched (empty unless `status === "locked"`). */
  missingPrereqIds: string[];
  /** 056: required mining level, or null when ungated. */
  requiredLevel: number | null;
  /** 056: current level below the required level. */
  levelBlocked: boolean;
}

/**
 * researchNodeViews (030 §3.3): the whole tree as display views in AUTHORED
 * (display) order. Affordability is NOT part of the view — the screen mirrors
 * it for button enablement (§6). Pure; no clock; no RNG.
 */
export function researchNodeViews(state: MiningState, content: MiningContent): NodeView[] {
  const researchedIds = state.mine.research?.researchedNodeIds ?? [];
  const level = miningLevelFromXp(state.mine.miningXp ?? ZERO);
  return content.researchNodes.map((node): NodeView => {
    const requiredLevel = node.minMiningLevel ?? null;
    const levelBlocked = requiredLevel !== null && level < requiredLevel;
    if (researchedIds.includes(node.id)) {
      return { node, status: "researched", missingPrereqIds: [], requiredLevel, levelBlocked };
    }
    const missingPrereqIds = node.prereqNodeIds.filter((id) => !researchedIds.includes(id));
    return {
      node,
      status: missingPrereqIds.length > 0 ? "locked" : "available",
      missingPrereqIds,
      requiredLevel,
      levelBlocked,
    };
  });
}