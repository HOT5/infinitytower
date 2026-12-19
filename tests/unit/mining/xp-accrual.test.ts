/**
 * Mining XP accrual (036, SC-003/SC-004; contracts/mining-xp.md §1/§5):
 * player swing → XP += scale × Σ extracted yields (exact Decimal); robots
 * (online tick + offlineCatchUpMiner) award exactly ZERO; a backpack-headroom
 * CUT does not reduce the awarded XP; persisted XP round-trips and re-derives
 * the identical level (level is never persisted — FR-013); XP never decreases.
 *
 * All fixtures pin the tier-1 site to a coal-only composition (the 026 V7
 * idiom) so extraction is exact: coal D2 breaks at 6 hits (densityTier ×
 * hitsPerDensityTier); iron lands 2 hits/swing (the block breaks at swing 3,
 * yield 3–5) and plasma lands 6 (EVERY swing breaks, yield 40–52). CI-only
 * per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { miningLevelFromXp } from "../../../src/engine/mining/xp";
import { offlineCatchUpMiner, tickMiner } from "../../../src/engine/autoMiner";
import { reduceAction } from "../../../src/state/store";
import { serialize, deserialize } from "../../../src/engine/save/schema";
import { backpackUsed } from "../../../src/engine/mining/backpack";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;
const SCALE = miningContent.tuning.miningXpPerUnit; // authored d(1) (T012)

function baseState(): MiningState {
  return createInitialMiningState(miningContent, NOW);
}

/** Pin every site of the tier-1 shaft to a coal-only composition. */
function coalOnlySite(state: MiningState): MiningState {
  const siteId = miningContent.mines.find((m) => m.id === "tier-1")!.sites[0].id;
  const remaining: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = ZERO;
  remaining.coal = d(10_000);
  return {
    ...state,
    mine: {
      ...state.mine,
      sites: {
        ...state.mine.sites,
        [siteId]: { remaining, regenCount: 0, blockProgress: null },
      },
    },
  };
}

function invTotal(inv: Record<string, Decimal>): Decimal {
  return Object.values(inv).reduce((a, x) => a.add(x), ZERO);
}

function xpOf(state: MiningState): Decimal {
  return state.mine.miningXp ?? ZERO;
}

/** Equip a fixture pickaxe; optionally override the backpack capacity.
 *  (Absent durability keys read as FULL — toolWear; a handful of swings
 *  never approaches the worn band.) */
function withPickaxe(
  state: MiningState,
  pickaxeId: string,
  backpackCapacity?: Decimal,
): MiningState {
  const mine = {
    ...state.mine,
    equippedPickaxeId: pickaxeId,
    ownedPickaxeIds: [...(state.mine.ownedPickaxeIds ?? []), pickaxeId],
    ...(backpackCapacity !== undefined ? { backpackCapacity } : {}),
  };
  return { ...state, mine };
}

describe("player swing — XP += scale × Σ extracted yields (SC-003, exact)", () => {
  it("fresh headroom: XP delta equals scale × the full inventory delta", () => {
    // Iron lands 2 hits/swing on coal's 6-hit threshold → the block breaks at
    // swing 3 (yield 3–5). Wood (1 hit/swing) would need all 6 swings.
    const state = withPickaxe(coalOnlySite(baseState()), "iron");
    const beforeXp = xpOf(state);
    let next = state;
    for (let i = 0; i < 5; i++) next = reduceAction(next, { type: "swing" });
    const extracted = invTotal(next.mine.inventory).sub(invTotal(state.mine.inventory));
    expect(extracted.gt(ZERO)).toBe(true);
    expect(xpOf(next).eq(beforeXp.add(SCALE.mul(extracted)))).toBe(true);
    expect(xpOf(next).gt(beforeXp)).toBe(true);
  });

  it("seeded determinism: the same fixture + same swings award the same XP", () => {
    const run = () => {
      let s = coalOnlySite(baseState());
      for (let i = 0; i < 5; i++) s = reduceAction(s, { type: "swing" });
      return xpOf(s);
    };
    expect(run().toString()).toBe(run().toString());
  });

  it("a blocked swing (zero headroom) awards no XP — early return before resolve", () => {
    const state = coalOnlySite(baseState());
    const full = {
      ...state,
      mine: {
        ...state.mine,
        inventory: Object.fromEntries(
          miningContent.oreTypes.map((o) => [o.id, state.mine.backpackCapacity]),
        ) as Record<string, Decimal>,
      },
    };
    const next = reduceAction(full, { type: "swing" });
    expect(next).toBe(full); // same reference — nothing resolved
    expect(xpOf(next).toString()).toBe(xpOf(full).toString());
  });
});

describe("backpack cut does not reduce the awarded XP (research R4)", () => {
  it("identical seed: cut run awards the same XP as the uncut run", () => {
    const start = withPickaxe(coalOnlySite(baseState()), "iron");
    // Uncut run: capacity 100, 5 swings — the block breaks at swing 3 and
    // banks the full 3–5 yield.
    let uncut = start;
    for (let i = 0; i < 5; i++) uncut = reduceAction(uncut, { type: "swing" });
    // Cut run: capacity 1 — the swing-3 break deposits 1, headroom hits zero,
    // swings 4–5 are blocked (early return); the XP was awarded pre-clamp.
    const cutStart: MiningState = {
      ...start,
      mine: { ...start.mine, backpackCapacity: d(1) },
    };
    let cut = cutStart;
    for (let i = 0; i < 5; i++) cut = reduceAction(cut, { type: "swing" });

    // The cut actually cut: banked ≤ capacity while the uncut run banked all.
    expect(backpackUsed(cut.mine.inventory).lte(d(1))).toBe(true);
    expect(invTotal(uncut.mine.inventory).gt(invTotal(cut.mine.inventory))).toBe(true);
    // …and the XP is IDENTICAL — units were extracted, just not banked.
    expect(xpOf(cut).toString()).toBe(xpOf(uncut).toString());
  });
});

describe("robots never award XP (FR-009 — exact zero)", () => {
  const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

  it("offlineCatchUpMiner fills the robot backpack; player XP stays exactly zero", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: miningContent.tuning.starterMineId,
            upgradeLevels: {},
            lastSwingMs: NOW,
            inventory: {},
          },
        ],
      },
    };
    const result = offlineCatchUpMiner(state, state.mine.ownedMiners[0], NOW + 3_600_000, miningContent);
    expect(backpackUsed(result.miner.inventory).gt(ZERO)).toBe(true); // production happened
    expect(result.state).toBe(state); // robot mining never touches the state slice
    expect(xpOf(result.state).eq(ZERO)).toBe(true);
  });

  it("online tickMiner: XP unchanged (state slice same reference)", () => {
    const base = baseState();
    const state: MiningState = {
      ...base,
      mine: {
        ...base.mine,
        ownedMiners: [
          {
            tierId: "crawler",
            assignedShaftId: miningContent.tuning.starterMineId,
            upgradeLevels: {},
            lastSwingMs: NOW,
            inventory: {},
          },
        ],
      },
    };
    const result = tickMiner(state, state.mine.ownedMiners[0], NOW + crawlerTier.swingIntervalMs, miningContent);
    expect(result.state).toBe(state);
    expect(xpOf(result.state).eq(ZERO)).toBe(true);
  });
});

describe("persistence — XP round-trips, level stays derived (FR-013)", () => {
  it("serialize → deserialize preserves XP; the derived level is identical after reload", () => {
    const base = baseState();
    const state: MiningState = { ...base, mine: { ...base.mine, miningXp: d("500") } };
    const round = deserialize(serialize(state) as never);
    expect((round.mine.miningXp ?? ZERO).eq(d("500"))).toBe(true);
    expect(miningLevelFromXp(round.mine.miningXp ?? ZERO)).toBe(miningLevelFromXp(d("500")));
  });
});

describe("XP never decreases", () => {
  it("10 consecutive swings: strictly increasing at every step", () => {
    // Plasma lands 6 hits/swing ≥ coal's 6-hit threshold → EVERY swing breaks
    // (yield 40–52); capacity 10 000 keeps headroom positive so no swing is
    // blocked (a blocked swing would award zero and flatten the sequence).
    let s = withPickaxe(coalOnlySite(baseState()), "plasma", d(10_000));
    let prev = xpOf(s);
    for (let i = 0; i < 10; i++) {
      s = reduceAction(s, { type: "swing" });
      const now = xpOf(s);
      expect(now.gt(prev)).toBe(true);
      prev = now;
    }
  });
});