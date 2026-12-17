/**
 * GTNH-style vein deposit generation (025 — pure helpers, Constitution IV).
 *
 * ONE shared module serves every generation call site (initial seeding,
 * auto-regen, paid Resurvey, robot fill rates, stock quote — research R2),
 * so no path can bypass or drift from the authored vein model. Binding
 * algorithm: `specs/025-gtnh-ore-deposits/contracts/vein-generation.md`
 * §1–§4 (draw-for-draw exact).
 *
 * Pure: no `Math.random()`, no `Date.now()`, no module state. All variance
 * comes from the seeded PRNG threaded through `RngState`.
 */
import type { VeinDef } from "../../content/mining";
import { d, ZERO } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import { nextRng, rollDecimal } from "../rng";
import type { RngState } from "../model";

/**
 * Select a vein by spawn weight through the seeded PRNG (contract §1 —
 * FR-003). Exactly 1 draw: cumulative-weight walk in authored array order,
 * strict `>` on the float in [0,1); the last vein is the boundary fallback.
 * Assumes `veins.length ≥ 1` and every `spawnWeight > 0` (content validation
 * guarantees both).
 */
export function selectVein(
  veins: VeinDef[],
  rng: RngState,
): { vein: VeinDef; rng: RngState } {
  const total = veins.reduce((a, v) => a + v.spawnWeight, 0);
  const roll = nextRng(rng);
  let cumulative = 0;
  for (const vein of veins) {
    cumulative += vein.spawnWeight;
    if (cumulative > roll.value * total) return { vein, rng: roll.rng };
  }
  return { vein: veins[veins.length - 1], rng: roll.rng };
}

/**
 * Roll a fresh deposit composition for one vein (contract §2 — FR-001/002).
 * Materials iterate in authored order: always-present slots (primary /
 * secondary / in-between) draw their Decimal band once; a sporadic material
 * draws 1 rare-check percent roll and — only on hit (`value × 100 <
 * rareFreq`) — 1 band roll. A miss leaves the material ABSENT from
 * `remaining` (not zero — matches the pre-025 subset convention).
 *
 * Independence: the only inputs are `(vein, rng)` — a new composition never
 * depends on the previous deposit (spec edge case).
 */
export function rollDeposit(
  vein: VeinDef,
  rng: RngState,
): { remaining: Record<string, Decimal>; rng: RngState } {
  let cur = rng;
  const remaining: Record<string, Decimal> = {};
  for (const mat of vein.materials) {
    if (mat.slot === "sporadic") {
      const check = nextRng(cur);
      cur = check.rng;
      if (check.value * 100 >= (mat.rareFreq ?? 0)) continue; // miss → absent
    }
    const roll = rollDecimal(cur, mat.startMin, mat.startMax);
    remaining[mat.oreId] = roll.value;
    cur = roll.rng;
  }
  return { remaining, rng: cur };
}

/**
 * Expected (RNG-free) composition of a shaft's vein set (contract §3) — the
 * stock-quote basis (`computeMineStockValue`) and robot fill weights
 * (`robotFillRates`, research R5). Per vein: spawn-weight share
 * `p = spawnWeight / Σ spawnWeight`; per material: presence probability
 * `q` = 1 (always-present) or `rareFreq / 100` (sporadic); expected amount
 * `q × midpoint`. Contributions merge per `oreId` across veins. Draws: 0.
 */
export function expectedDeposit(veins: VeinDef[]): Record<string, Decimal> {
  const weightSum = veins.reduce((a, v) => a + v.spawnWeight, 0);
  const out: Record<string, Decimal> = {};
  for (const vein of veins) {
    const share = d(vein.spawnWeight).div(d(weightSum));
    for (const mat of vein.materials) {
      const presence =
        mat.slot === "sporadic" ? d(mat.rareFreq ?? 0).div(100) : d(1);
      const midpoint = mat.startMin.add(mat.startMax).div(2);
      const contribution = share.mul(presence).mul(midpoint);
      out[mat.oreId] = (out[mat.oreId] ?? ZERO).add(contribution);
    }
  }
  return out;
}

/**
 * Union of every material id across the vein set, in authored order,
 * deduplicated (contract §3 — 0 draws). Defines what channels this node type
 * can yield: resolver allowed set + the UI ore-row list (FR-011 — output
 * shape unchanged).
 */
export function veinMaterialIds(veins: VeinDef[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const vein of veins) {
    for (const mat of vein.materials) {
      if (!seen.has(mat.oreId)) {
        seen.add(mat.oreId);
        ids.push(mat.oreId);
      }
    }
  }
  return ids;
}