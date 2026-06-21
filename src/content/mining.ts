/**
 * Authored mining content (Constitution II + XI).
 *
 * Adding a new pickaxe tier, mine, node type, or yield channel is a data-only
 * edit in this file (or a sibling content file Tier 1+ may introduce). The
 * engine consumes this content via generic handlers; per-tier or per-resource
 * bespoke engine branches are FORBIDDEN.
 *
 * Validation runs at module load (`validateMiningContent` below) and enforces
 * the 8 invariants in `contracts/mining-content.md` §6: starter id refs are
 * valid, the pickaxe chain is linear with monotone-increasing costs in the
 * `[2.0, 3.0]` ratio band, yield ranges are well-formed, etc. Dev builds
 * throw; prod logs (matching the former `validateTower` pattern).
 */
import { Decimal, d } from "../lib/decimal";

// ============================================================================
// Schema (see contracts/mining-content.md §1–5 + data-model.md §2)
// ============================================================================

/** Global tuning knobs that span multiple content entries. */
export interface MiningTuning {
  /** Credits per unit of ore at the sell desk. MVP: 1 (FR-008). */
  sellPrice: Decimal;
  /** Default starter pickaxe id (must match a `PickaxeTier.id`). */
  starterPickaxeId: string;
  /** Default active mine id (must match a `MineDef.id`). */
  starterMineId: string;
}

/** A mine = container of one or more sites. MVP authors one. */
export interface MineDef {
  id: string;
  displayName: string;
  sites: SiteDef[];
}

/** A site = a specific extractable instance in a mine, referencing a node type. */
export interface SiteDef {
  id: string;
  /** Must reference a `NodeTypeDef.id`. */
  nodeTypeId: string;
  /** Starting `remaining` for this site (lifted to Decimal at authoring time). */
  startingRemaining: Decimal;
}

/** Declarative template a `SiteDef` instantiates. Tier 1+ adds hazards/curves additively. */
export interface NodeTypeDef {
  id: string;
  displayName: string;
}

/** One rung of the pickaxe upgrade ladder. Chain is by `prereqTierId`. */
export interface PickaxeTier {
  id: string;
  displayName: string;
  /** Inclusive yield range per swing (in ore units; both Decimal). */
  yieldMin: Decimal;
  yieldMax: Decimal;
  /** Cost in credits to buy this tier. Absent for the starter tier. */
  upgradeCost?: Decimal;
  /** Tier whose ownership unlocks this one. Absent for the starter tier. */
  prereqTierId?: string;
}

/** The whole authoring surface for Tier 0 mining content. */
export interface MiningContent {
  tuning: MiningTuning;
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];
}

// ============================================================================
// MVP authored content (contracts/mining-content.md §2–5; tuned per spec)
// Tunes so the rusty pickaxe (1–2 yield) depletes the 150-ore starter vein in
// ~100 swings (SC-004 band 50–100, satisfied with margin); cost-ratio 30/10 =
// 3.0 sits at the SC-007 upper bound for the only adjacent pair with costs.
// ============================================================================

export const miningContent: MiningContent = {
  tuning: {
    sellPrice: d(1),
    starterPickaxeId: "rusty",
    starterMineId: "abandoned-mine",
  },
  mines: [
    {
      id: "abandoned-mine",
      displayName: "Abandoned Mine",
      sites: [
        {
          id: "depleted-ore-vein",
          nodeTypeId: "ore-vein",
          startingRemaining: d(150),
        },
      ],
    },
  ],
  nodeTypes: [{ id: "ore-vein", displayName: "Ore Vein" }],
  pickaxes: [
    { id: "rusty", displayName: "Rusty Pickaxe", yieldMin: d(1), yieldMax: d(2) },
    {
      id: "iron",
      displayName: "Iron Pickaxe",
      yieldMin: d(3),
      yieldMax: d(5),
      upgradeCost: d(10),
      prereqTierId: "rusty",
    },
    {
      id: "steel",
      displayName: "Steel Pickaxe",
      yieldMin: d(8),
      yieldMax: d(12),
      upgradeCost: d(30),
      prereqTierId: "iron",
    },
  ],
};

// ============================================================================
// Validation (contracts/mining-content.md §6 — 8 invariants, dev throws, prod logs)
// ============================================================================

/** Return a list of human-readable invariant violations; empty list = valid. */
export function validateMiningContent(content: MiningContent): string[] {
  const problems: string[] = [];

  const pickaxeIds = new Set(content.pickaxes.map((p) => p.id));
  const mineIds = new Set(content.mines.map((m) => m.id));
  const nodeTypeIds = new Set(content.nodeTypes.map((n) => n.id));

  // (1) starter pickaxe id references a real tier
  if (!pickaxeIds.has(content.tuning.starterPickaxeId)) {
    problems.push(`tuning.starterPickaxeId "${content.tuning.starterPickaxeId}" not in pickaxes`);
  }
  // (2) starter mine id references a real mine
  if (!mineIds.has(content.tuning.starterMineId)) {
    problems.push(`tuning.starterMineId "${content.tuning.starterMineId}" not in mines`);
  }
  // (3) every SiteDef.nodeTypeId references a real node type
  for (const mine of content.mines) {
    for (const site of mine.sites) {
      if (!nodeTypeIds.has(site.nodeTypeId)) {
        problems.push(
          `mines[${mine.id}].sites[${site.id}].nodeTypeId "${site.nodeTypeId}" not in nodeTypes`,
        );
      }
      // (8) startingRemaining > 0
      if (site.startingRemaining.lte(0)) {
        problems.push(`mines[${mine.id}].sites[${site.id}].startingRemaining must be > 0`);
      }
    }
  }
  // (4) yieldMin ≤ yieldMax per tier; (5) upgradeCost > 0 when present
  for (const tier of content.pickaxes) {
    if (tier.yieldMin.gt(tier.yieldMax)) {
      problems.push(`pickaxes[${tier.id}] yieldMin > yieldMax`);
    }
    if (tier.upgradeCost && tier.upgradeCost.lte(0)) {
      problems.push(`pickaxes[${tier.id}].upgradeCost must be > 0 when present`);
    }
  }
  // (6) tier chain is linear: exactly one starter (prereq undefined), the rest
  //     form a single chain via prereqTierId, no cycles, no orphans.
  const starters = content.pickaxes.filter((t) => t.prereqTierId === undefined);
  if (starters.length !== 1) {
    problems.push(`exactly one starter tier required (got ${starters.length})`);
  }
  const chain: PickaxeTier[] = [];
  if (starters.length === 1) {
    const seen = new Set<string>();
    let cur: PickaxeTier | undefined = starters[0];
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.push(cur);
      cur = content.pickaxes.find((t) => t.prereqTierId === cur!.id);
    }
    if (cur) problems.push(`cycle detected in pickaxe chain at "${cur.id}"`);
    if (chain.length !== content.pickaxes.length) {
      const missing = content.pickaxes.filter((t) => !seen.has(t.id)).map((t) => t.id);
      problems.push(`orphan pickaxe tiers not in chain: ${missing.join(",")}`);
    }
  }
  // (7) adjacent upgradeCosts monotonic increasing with ratio in [2, 3]
  //     (SC-007). Only pairs where BOTH tiers have a cost are checked — the
  //     starter has no cost so the (rusty→iron) jump is exempt.
  for (let i = 1; i < chain.length; i++) {
    const prev = chain[i - 1];
    const curr = chain[i];
    if (prev.upgradeCost && curr.upgradeCost) {
      if (curr.upgradeCost.lte(prev.upgradeCost)) {
        problems.push(
          `pickaxes[${curr.id}].upgradeCost must exceed pickaxes[${prev.id}].upgradeCost (monotone)`,
        );
      }
      const ratio = curr.upgradeCost.div(prev.upgradeCost).toNumber();
      if (ratio < 2 || ratio > 3) {
        problems.push(
          `cost ratio ${prev.id}→${curr.id} = ${ratio} is outside [2.0, 3.0] (SC-007)`,
        );
      }
    }
  }

  return problems;
}

// Inline validation at module load — surfaces typos before they ship (matches
// the former `validateTower` pattern). Dev throws so a bad authoring change is
// blocked immediately; prod logs and continues so a downstream-validation miss
// degrades to a console error rather than a white screen.
const __problems = validateMiningContent(miningContent);
if (__problems.length > 0) {
  const message = `Invalid mining content:\n - ${__problems.join("\n - ")}`;
  const isDev = (import.meta as { env?: { DEV?: boolean } }).env?.DEV ?? false;
  if (isDev) throw new Error(message);
  else console.error(`[content] ${message}`);
}
