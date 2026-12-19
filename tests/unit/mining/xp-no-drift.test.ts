/**
 * SC-006 — the XP layer touches no gameplay path (contracts/mining-xp.md §5
 * + shaft-consolidation.md §4.6; Constitution IV/VI): identical state + seed
 * run with and without an XP delta → extraction yields, site deposits, RNG
 * stream, credits, prices and unlocks are bit-identical. Levels are
 * feedback-only (FR-012) — no bonus, unlock, price, yield or speed effect.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction } from "../../../src/state/store";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;
const SWINGS = 20;

function baseState(miningXp: Decimal): MiningState {
  const base = createInitialMiningState(miningContent, NOW);
  return { ...base, mine: { ...base.mine, miningXp } };
}

/** Run N identical swings from identical seeds. */
function swingRun(start: MiningState, n: number): MiningState {
  let s = start;
  for (let i = 0; i < n; i++) s = reduceAction(s, { type: "swing" });
  return s;
}

/** Every gameplay-visible slice EXCEPT miningXp — the XP delta must be the
 *  ONLY difference between the two runs. */
function gameplaySlice(state: MiningState): string {
  return JSON.stringify({
    inventory: state.mine.inventory,
    sites: state.mine.sites,
    credits: state.mine.credits,
    unlockedShaftIds: state.mine.unlockedShaftIds,
    activeShaftId: state.mine.activeShaftId,
    pickaxeDurability: state.mine.pickaxeDurability,
    ownedMiners: state.mine.ownedMiners,
    rng: state.rng,
    market: state.market,
    lastTick: state.lastTick,
  });
}

describe("SC-006 — no drift: XP is gameplay-inert", () => {
  it("identical seed with/without XP delta → yields, prices, unlocks bit-identical", () => {
    const without = swingRun(baseState(ZERO), SWINGS);
    const withXp = swingRun(baseState(d("1e9")), SWINGS);

    expect(gameplaySlice(without)).toBe(gameplaySlice(withXp));

    // The runs really mined (the comparison is not vacuous), and the XP did move.
    const gained = Object.values(without.mine.inventory).some((v) => v.gt(ZERO));
    expect(gained).toBe(true);
    expect((withXp.mine.miningXp ?? ZERO).gt(ZERO)).toBe(true);
    expect((withXp.mine.miningXp ?? ZERO).toString()).not.toBe(
      (without.mine.miningXp ?? ZERO).toString(),
    );
  });

  it("a persisted mid-level XP does not change the first swing's yields either", () => {
    // Level 2 threshold (83) — a derived level ≥ 2 must not alter extraction.
    const without = swingRun(baseState(ZERO), 5);
    const atLevel2 = swingRun(baseState(d("83")), 5);
    expect(gameplaySlice(without)).toBe(gameplaySlice(atLevel2));
  });
});