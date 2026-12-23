/**
 * Mining XP accrual (036, SC-003/SC-004; contracts/mining-xp.md §1/§5) —
 * REWORKED for 062: the flat tap bypasses the resolver entirely (FR-001), so
 * NO XP accrues from a swing on this branch. The store-level suites now
 * prove the inertness of the accrual path (XP exactly flat across taps;
 * coal rises by exactly `tapYield.qty`; the vein never spends; capacity is
 * irrelevant). The XP machinery itself stays covered where it lives: the
 * robots-never-award suite and the persistence/level-derivation suite below
 * are unchanged, and engine-level suites that call `resolve` directly stay
 * valid (scope decision 1 — inert, not deleted). CI-only per owner policy —
 * never run Vitest locally.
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
const TIER1_SITE = miningContent.mines.find((m) => m.id === "tier-1")!.sites[0].id;
const tapOreId = miningContent.tuning.tapYield.oreId;
const tapQty = miningContent.tuning.tapYield.qty;

function baseState(): MiningState {
  return createInitialMiningState(miningContent, NOW);
}

/** Pin every site of the tier-1 shaft to a coal-only composition. */
function coalOnlySite(state: MiningState): MiningState {
  const remaining: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = ZERO;
  remaining.coal = d(10_000);
  return {
    ...state,
    mine: {
      ...state.mine,
      sites: {
        ...state.mine.sites,
        [TIER1_SITE]: { remaining, regenCount: 0, blockProgress: null },
      },
    },
  };
}

function xpOf(state: MiningState): Decimal {
  return state.mine.miningXp ?? ZERO;
}

/** Σ remaining for one site — the vein-inertness probe. */
function siteRemainingTotal(state: MiningState, siteId: string): Decimal {
  return Object.values(state.mine.sites[siteId]?.remaining ?? {}).reduce((a, x) => a.add(x), ZERO);
}

/** Equip a fixture pickaxe; optionally override the backpack capacity.
 *  (Absent durability keys read as FULL — toolWear; the tap never wears.) */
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

describe("062 — the tap awards no XP (the resolver is bypassed; FR-001)", () => {
  it("5 taps: XP stays EXACTLY flat; coal rises by exactly 5 × tapYield.qty; the vein never spends", () => {
    const state = withPickaxe(coalOnlySite(baseState()), "iron");
    const beforeXp = xpOf(state);
    const coalBefore = state.mine.inventory[tapOreId] ?? ZERO;
    const veinBefore = siteRemainingTotal(state, TIER1_SITE);
    let next = state;
    for (let i = 0; i < 5; i++) next = reduceAction(next, { type: "swing" });
    expect(xpOf(next).eq(beforeXp)).toBe(true); // no accrual path runs
    expect((next.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(
      coalBefore.add(tapQty.mul(5)).toString(),
    );
    expect(siteRemainingTotal(next, TIER1_SITE).eq(veinBefore)).toBe(true);
  });

  it("seeded determinism: the same fixture + same taps reproduce the same state (XP flat, coal exact)", () => {
    const run = () => {
      let s = coalOnlySite(baseState());
      for (let i = 0; i < 5; i++) s = reduceAction(s, { type: "swing" });
      return `${xpOf(s)}|${s.mine.inventory[tapOreId]}`;
    };
    expect(run()).toBe(run());
  });

  it("a full backpack never blocks the tap — and awards no XP either way (FR-012)", () => {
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
    expect(next).not.toBe(full); // the tap NEVER gates
    expect(xpOf(next).toString()).toBe(xpOf(full).toString()); // XP never moves
    expect((next.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(
      (full.mine.inventory[tapOreId] ?? ZERO).add(tapQty).toString(),
    );
  });
});

describe("capacity is irrelevant to the tap (the cut mechanic is retired on this branch)", () => {
  it("identical seed: the cut run is identical to the uncut run — XP flat, coal exact, capacity exceeded", () => {
    const start = withPickaxe(coalOnlySite(baseState()), "iron");
    let uncut = start;
    for (let i = 0; i < 5; i++) uncut = reduceAction(uncut, { type: "swing" });
    const cutStart: MiningState = {
      ...start,
      mine: { ...start.mine, backpackCapacity: d(1) },
    };
    let cut = cutStart;
    for (let i = 0; i < 5; i++) cut = reduceAction(cut, { type: "swing" });
    // Coal rises identically in both runs — the tap ignores capacity.
    expect((cut.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(
      (uncut.mine.inventory[tapOreId] ?? ZERO).toString(),
    );
    expect(xpOf(cut).toString()).toBe(xpOf(uncut).toString());
    // …and the cut run genuinely exceeds its capacity (no clamp exists).
    expect(backpackUsed(cut.mine.inventory).gt(d(1))).toBe(true);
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

describe("XP never decreases — and never moves from a tap", () => {
  it("10 consecutive taps: XP stays exactly flat at every step (the accrual path is bypassed)", () => {
    let s = withPickaxe(coalOnlySite(baseState()), "plasma", d(10_000));
    const flat = xpOf(s).toString();
    for (let i = 0; i < 10; i++) {
      s = reduceAction(s, { type: "swing" });
      expect(xpOf(s).toString()).toBe(flat); // never up, never down
    }
  });
});