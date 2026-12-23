/**
 * Durability drain timing (059) — REWORKED for 062: the flat tap never
 * wears and never breaks blocks (FR-001 — the resolver is bypassed), so the
 * store-level swing suites now prove the INERTNESS of the legacy wear
 * machinery: durability never moves, blockProgress never appears, the vein
 * never spends, the RNG never draws, and coal rises by exactly
 * `tapYield.qty` per tap. The wear machinery itself stays covered at engine
 * level — `toolWear.test.ts` calls `applyWear` directly and is untouched
 * (scope decision 1: the legacy machinery is inert on this branch, not
 * deleted). The file's non-swing coverage — the repair path (US3 s3) and
 * the robot structural exemption (US3 s4) — stays byte-identical.
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction } from "../../../src/state/store";
import { serialize, deserialize, CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import { offlineCatchUpMiner, tickMiner } from "../../../src/engine/autoMiner";
import { backpackUsed } from "../../../src/engine/mining/backpack";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

const iron = miningContent.pickaxes.find((p) => p.id === "iron")!; // 2 hits/swing, max 400
const plasma = miningContent.pickaxes.find((p) => p.id === "plasma")!; // 6 hits/swing, max 1200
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

/** Equipped tool's durability — an ABSENT map key reads FULL (toolWear semantics). */
function durOf(state: MiningState, pickaxeId: string): Decimal {
  const tier = miningContent.pickaxes.find((p) => p.id === pickaxeId)!;
  return state.mine.pickaxeDurability?.[pickaxeId] ?? tier.durabilityMax;
}

/** Equip a fixture pickaxe; optionally override the backpack capacity. */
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

function withDurability(
  state: MiningState,
  entries: Record<string, number | string>,
): MiningState {
  const pickaxeDurability: Record<string, Decimal> = {};
  for (const [id, value] of Object.entries(entries)) pickaxeDurability[id] = d(value);
  return { ...state, mine: { ...state.mine, pickaxeDurability } };
}

function swing(state: MiningState): MiningState {
  return reduceAction(state, { type: "swing" });
}

/** Σ remaining for one site — the vein-inertness probe. */
function siteRemainingTotal(state: MiningState, siteId: string): Decimal {
  return Object.values(state.mine.sites[siteId]?.remaining ?? {}).reduce((a, x) => a.add(x), ZERO);
}

describe("062 — the flat tap is inert for every legacy wear mechanic (store level)", () => {
  it("s1: iron on a coal-only site — 9 taps: coal rises by exactly 9 × tapYield.qty; durability, vein and blockProgress never move", () => {
    const state = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    const durBefore = durOf(state, "iron");
    const coalBefore = state.mine.inventory[tapOreId] ?? ZERO;
    const veinBefore = siteRemainingTotal(state, TIER1_SITE);
    let s = state;
    for (let i = 0; i < 9; i++) s = swing(s);
    // Coal rises by exactly N × tapYield.qty — the ONLY channel a tap moves.
    expect((s.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(
      coalBefore.add(tapQty.mul(9)).toString(),
    );
    // Durability never moves — no block ever breaks on the tap path.
    expect(durOf(s, "iron").eq(durBefore)).toBe(true);
    // The vein never spends; no block progress ever appears.
    expect(siteRemainingTotal(s, TIER1_SITE).eq(veinBefore)).toBe(true);
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
  });

  it("s2: the RNG is byte-identical across taps — no draws on the tap path", () => {
    const state = baseState();
    const s = swing(swing(swing(state)));
    expect(s.rng.counter).toBe(state.rng.counter);
    expect(s.rng.seed).toBe(state.rng.seed);
  });

  it("s5 (re-pointed): depleted site — the tap STILL succeeds (never gated); the vein stays zero; durability unchanged", () => {
    // percent-of-value shaft (tier-2): the old depleted guard is gone — the
    // tap has no vein contact at all, so depletion cannot block it.
    const state = withPickaxe(baseState(), "iron");
    const depleted: MiningState = {
      ...state,
      mine: {
        ...state.mine,
        activeShaftId: "tier-2",
        activeMineId: "tier-2",
        sites: {
          ...state.mine.sites,
          "tier-2-site": {
            remaining: Object.fromEntries(
              miningContent.oreTypes.map((o) => [o.id, ZERO]),
            ) as Record<string, Decimal>,
            regenCount: 0,
            blockProgress: null,
          },
        },
      },
    };
    const coalBefore = depleted.mine.inventory[tapOreId] ?? ZERO;
    const s = swing(depleted);
    expect(s.mine.sites["tier-2-site"]!.blockProgress).toBeNull();
    expect(siteRemainingTotal(s, "tier-2-site").eq(ZERO)).toBe(true); // vein untouched
    expect((s.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(coalBefore.add(tapQty).toString());
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true); // no drop
  });

  it("s6 (re-pointed): full backpack — the tap still succeeds; no same-reference block; durability unchanged", () => {
    const state = withPickaxe(coalOnlySite(baseState()), "iron");
    const full = {
      ...state,
      mine: {
        ...state.mine,
        inventory: Object.fromEntries(
          miningContent.oreTypes.map((o) => [o.id, state.mine.backpackCapacity]),
        ) as Record<string, Decimal>,
      },
    };
    const coalBefore = full.mine.inventory[tapOreId] ?? ZERO;
    const s = reduceAction(full, { type: "swing" });
    expect(s).not.toBe(full); // the tap NEVER gates (FR-001)
    expect((s.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(coalBefore.add(tapQty).toString());
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true);
  });

  it("the soft-penalty narratives are retired: worn (0.5) and zero durability never move — the tap is unaffected", () => {
    for (const seed of [0.5, 0]) {
      let s = withDurability(withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)), {
        iron: seed,
      });
      const coalBefore = s.mine.inventory[tapOreId] ?? ZERO;
      for (let i = 0; i < 6; i++) s = swing(s);
      expect(durOf(s, "iron").toString()).toBe(String(seed)); // never moved, toward a floor or otherwise
      expect((s.mine.inventory[tapOreId] ?? ZERO).toString()).toBe(
        coalBefore.add(tapQty.mul(6)).toString(),
      );
    }
  });

  it("US2 mechanics inert: taps never set blockProgress — across a shaft switch and a save round-trip", () => {
    let s = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    s = swing(s);
    s = swing(s);
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull(); // nothing accumulates

    // Abandon-and-return (the old US2 s1 fixture): progress never engages.
    s = { ...s, mine: { ...s.mine, unlockedShaftIds: [...s.mine.unlockedShaftIds, "tier-2"] } };
    s = reduceAction(s, { type: "setActiveShaft", shaftId: "tier-2" });
    expect(s.mine.activeShaftId).toBe("tier-2");
    s = reduceAction(s, { type: "setActiveShaft", shaftId: "tier-1" });
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();

    // Save round-trip: the coal stock rides, no phantom progress appears.
    const round = deserialize(serialize(s) as never);
    expect(round.version).toBe(CURRENT_SAVE_VERSION); // no migration step (FR-009)
    expect(round.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
    expect(round.mine.inventory[tapOreId].toString()).toBe(s.mine.inventory[tapOreId].toString());
  });
});

describe("US3 — repair, robots unchanged (028 regression; 062: the wear-penalty narratives retired to the inertness suite above)", () => {
  it("s3: repair restores max for the flat cost; unknown/unowned/at-max/insufficient reject same-ref (FR-007)", () => {
    const withMats = (state: MiningState, copper: number, coalAmt: number): MiningState => ({
      ...state,
      mine: {
        ...state.mine,
        inventory: { ...state.mine.inventory, copper: d(copper), coal: d(coalAmt) },
      },
    });
    // iron repairCost: copper d(10) + coal d(5) — flat.
    const stocked = withDurability(
      withPickaxe(withMats(coalOnlySite(baseState()), 50, 100), "iron"),
      { iron: 50 },
    );
    const fixed = reduceAction(stocked, { type: "repairPickaxe", tierId: "iron" });
    expect(durOf(fixed, "iron").eq(iron.durabilityMax)).toBe(true); // restored to max
    expect(fixed.mine.inventory["copper"]!.eq(d(40))).toBe(true); // 50 − 10
    expect(fixed.mine.inventory["coal"]!.eq(d(95))).toBe(true); // 100 − 5
    // reject paths — unchanged same-reference no-ops:
    expect(reduceAction(fixed, { type: "repairPickaxe", tierId: "ghost-tier" })).toBe(fixed); // unknown
    expect(reduceAction(fixed, { type: "repairPickaxe", tierId: "steel" })).toBe(fixed); // unowned
    expect(reduceAction(fixed, { type: "repairPickaxe", tierId: "iron" })).toBe(fixed); // already at max
    const worn = withDurability(
      withPickaxe(withMats(coalOnlySite(baseState()), 1, 0), "iron"),
      { iron: 50 },
    );
    expect(reduceAction(worn, { type: "repairPickaxe", tierId: "iron" })).toBe(worn); // insufficient materials
  });

  it("s4: robot cycles produce zero durability change across ALL owned tools (SC-005 — structural exemption)", () => {
    const crawler = miningContent.autoMiners.find((t) => t.id === "crawler")!;
    const base = withDurability(
      withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)),
      { iron: 300, wood: 100 },
    );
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
    // Multi-cycle run: online ticks, then an offline catch-up over an hour.
    let s = state;
    let m = state.mine.ownedMiners[0];
    for (let i = 1; i <= 5; i++) {
      const ticked = tickMiner(s, m, NOW + i * crawler.swingIntervalMs, miningContent);
      s = ticked.state;
      m = ticked.miner;
    }
    const caughtUp = offlineCatchUpMiner(s, m, NOW + 3_600_000, miningContent);
    s = caughtUp.state;
    m = caughtUp.miner;
    // Production happened across the cycles (non-vacuous)...
    expect(backpackUsed(m.inventory).gt(ZERO)).toBe(true);
    // ...and NO owned tool's durability moved — robots never wear (FR-006):
    // the robot path never routes through reduceSwing, so the wear gate is
    // structurally unreachable for them.
    expect(s.mine.pickaxeDurability?.iron?.eq(d(300))).toBe(true);
    expect(s.mine.pickaxeDurability?.wood?.eq(d(100))).toBe(true);
    expect(durOf(s, "plasma").eq(plasma.durabilityMax)).toBe(true); // unlisted tool: still full
  });
});