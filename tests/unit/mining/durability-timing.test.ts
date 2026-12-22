/**
 * Durability drain timing (059) — acceptance suite (SC-001; contracts/
 * durability-drain-timing.md §6 FR-001/002/003/005 mapping).
 *
 * Store-level `reduceAction` on a pinned coal-only tier-1 fixture (the 026 V7
 * idiom, 036 `xp-accrual.test.ts` pattern): seeded RNG, exact Decimal
 * assertions. Coal D2 breaks at 6 landed hits; iron lands 2 hits/swing (block
 * breaks every 3rd swing, yield 3–5) and plasma lands 6 (EVERY swing breaks,
 * yield 40–52). CI-only per owner policy — never run Vitest locally.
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
const steel = miningContent.pickaxes.find((p) => p.id === "steel")!; // 3 hits/swing, max 600
const plasma = miningContent.pickaxes.find((p) => p.id === "plasma")!; // 6 hits/swing, max 1200
const coal = miningContent.oreTypes.find((o) => o.id === "coal")!;
const COAL_THRESHOLD = coal.densityTier * miningContent.tuning.hitsPerDensityTier; // 6
const TIER1_SITE = miningContent.mines.find((m) => m.id === "tier-1")!.sites[0].id;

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

function invTotal(inv: Record<string, Decimal>): Decimal {
  return Object.values(inv).reduce((a, x) => a.add(x), ZERO);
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

describe("US1 — durability drains when a block is mined out (SC-001)", () => {
  it("s1–s2: partial swings leave durability untouched; the breaking swing drops exactly one wearPerBlock", () => {
    // Iron lands 2 hits/swing on coal's 6-hit threshold → breaks at swing 3.
    const state = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    const before = durOf(state, "iron");
    expect(before.eq(iron.durabilityMax)).toBe(true); // absent key reads FULL

    let s = state;
    s = swing(s); // hits 2 < 6 → partial
    expect(durOf(s, "iron").eq(before)).toBe(true);
    s = swing(s); // hits 4 < 6 → partial
    expect(durOf(s, "iron").eq(before)).toBe(true);
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).not.toBeNull();

    s = swing(s); // hits 6 ≥ 6 → BREAK, yield 3–5
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
    expect(invTotal(s.mine.inventory).gt(ZERO)).toBe(true); // ore banked
    expect(durOf(s, "iron").eq(before.sub(iron.wearPerBlock))).toBe(true); // exactly −d(1)
  });

  it("s3: a single-swing break (plasma, 6 hits/swing) still drops exactly one — never more (FR-003)", () => {
    let s = withPickaxe(coalOnlySite(baseState()), "plasma", d(10_000));
    for (let i = 0; i < 4; i++) {
      const before = durOf(s, "plasma");
      s = swing(s); // plasma's 6 hits ≥ threshold → EVERY swing breaks a block
      expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
      expect(durOf(s, "plasma").eq(before.sub(plasma.wearPerBlock))).toBe(true);
    }
  });

  it("s4 / SC-001: N blocks → exactly N × wearPerBlock; intervening partials add zero drops", () => {
    const state = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    const start = durOf(state, "iron");
    let s = state;
    let breaks = 0;
    for (let i = 0; i < 9; i++) {
      const before = durOf(s, "iron");
      const invBefore = invTotal(s.mine.inventory);
      s = swing(s);
      const delta = before.sub(durOf(s, "iron"));
      if (invTotal(s.mine.inventory).gt(invBefore)) {
        breaks++;
        expect(delta.eq(iron.wearPerBlock)).toBe(true); // break swing: exactly one wear
      } else {
        expect(delta.eq(ZERO)).toBe(true); // partial swing: zero wear
      }
    }
    expect(breaks).toBe(3); // iron: break every 3rd swing → 9 swings = 3 blocks
    // SC-001 arithmetic: 3 blocks → exactly 3 × wearPerBlock, zero extra.
    expect(start.sub(durOf(s, "iron")).eq(iron.wearPerBlock.mul(3))).toBe(true);
  });

  it("s5: depleted site → no block mined out, no drop (depleted guard)", () => {
    // percent-of-value shaft (tier-2): allowAutoRegen=false, so ensureRegen
    // short-circuits and hitExtract's depleted guard fires on Σeligible ≤ 0.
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
    const s = swing(depleted);
    expect(s.mine.sites["tier-2-site"]!.blockProgress).toBeNull(); // nothing picked
    expect(
      Object.values(s.mine.sites["tier-2-site"]!.remaining).reduce((a, x) => a.add(x), ZERO).eq(ZERO),
    ).toBe(true); // vein untouched
    expect(invTotal(s.mine.inventory).eq(ZERO)).toBe(true); // no yield
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true); // no drop
  });

  it("s6: zero-headroom backpack → blocked before resolve, no drop (023 guard)", () => {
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
    const s = reduceAction(full, { type: "swing" });
    expect(s).toBe(full); // same reference — nothing resolved
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true);
  });

  it("clamp-at-0 interacts with drain: a break below one wear amount floors at 0, never negative", () => {
    // 0.5 < wornThresholdFraction(0.25) × 400 → worn band: 1 hit/swing →
    // coal breaks at swing 6, and the 0.5 → 0.5 − 1 wear clamps to 0.
    let s = withDurability(
      withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)),
      { iron: 0.5 },
    );
    for (let i = 0; i < COAL_THRESHOLD; i++) {
      s = swing(s);
      expect(durOf(s, "iron").gte(ZERO)).toBe(true); // floor holds at every step
    }
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull(); // the block broke
    expect(durOf(s, "iron").eq(ZERO)).toBe(true); // clamped, never negative
  });
});

describe("US2 — unfinished blocks are free (FR-002 regression)", () => {
  it("s1: abandoned progress is free — switch shaft and back, then mining the block out drops exactly one", () => {
    let s = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    s = { ...s, mine: { ...s.mine, unlockedShaftIds: [...s.mine.unlockedShaftIds, "tier-2"] } };
    s = swing(s); // hits 2 — partial
    s = swing(s); // hits 4 — partial
    const before = durOf(s, "iron");
    expect(before.eq(iron.durabilityMax)).toBe(true); // nothing drained for the partials

    // Abandon the block: switch shaft and back. Zero durability delta.
    s = reduceAction(s, { type: "setActiveShaft", shaftId: "tier-2" });
    expect(s.mine.activeShaftId).toBe("tier-2");
    s = reduceAction(s, { type: "setActiveShaft", shaftId: "tier-1" });
    expect(durOf(s, "iron").eq(before)).toBe(true);

    // Mine the block out from whatever point it resumed or restarted
    // (progress is per-site and persists the switch): exactly one wear.
    const invBefore = invTotal(s.mine.inventory);
    let swings = 0;
    while (invTotal(s.mine.inventory).eq(invBefore) && swings < COAL_THRESHOLD) {
      s = swing(s);
      swings++;
    }
    expect(invTotal(s.mine.inventory).gt(invBefore)).toBe(true); // the block broke
    expect(swings).toBeLessThanOrEqual(3); // iron: ≤ 3 swings from any resumed point
    expect(durOf(s, "iron").eq(before.sub(iron.wearPerBlock))).toBe(true);
  });

  it("s2: save round-trip mid-block — progress + durability intact; finishing the block drops exactly 1 (SC-004)", () => {
    let s = withDurability(
      withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)),
      { iron: 399 },
    );
    s = swing(s); // hits 2 — partial
    s = swing(s); // hits 4 — partial; the 399 held (no drain without a break)
    expect(durOf(s, "iron").eq(d(399))).toBe(true);
    expect(s.mine.sites[TIER1_SITE]!.blockProgress?.hitsLanded).toBe(4);

    const round = deserialize(serialize(s) as never);
    expect(round.version).toBe(CURRENT_SAVE_VERSION); // no migration step (FR-009)
    expect(round.mine.sites[TIER1_SITE]!.blockProgress).toEqual(
      s.mine.sites[TIER1_SITE]!.blockProgress,
    );
    expect(round.mine.pickaxeDurability?.iron?.eq(d(399))).toBe(true);

    const done = swing(round); // hits 6 → BREAK after reload
    expect(done.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
    // Exactly one drain — no double-drain, no skip.
    expect(durOf(done, "iron").eq(d(398))).toBe(true);
  });

  it("s3: tool swap mid-block — wear follows the tool equipped at BREAK time", () => {
    let s = withPickaxe(coalOnlySite(baseState()), "iron", d(10_000));
    s = {
      ...s,
      mine: { ...s.mine, ownedPickaxeIds: [...(s.mine.ownedPickaxeIds ?? []), "steel"] },
    };
    s = swing(s); // iron lands 2 — partial
    s = swing(s); // iron lands 4 — partial; iron never drained (absent = full)
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true);

    s = reduceAction(s, { type: "equipPickaxe", pickaxeId: "steel" });
    expect(s.mine.equippedPickaxeId).toBe("steel");

    s = swing(s); // steel lands 3 → 7 ≥ 6 → BREAK; wear hits the EQUIPPED tool
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
    expect(durOf(s, "steel").eq(steel.durabilityMax.sub(steel.wearPerBlock))).toBe(true);
    expect(durOf(s, "iron").eq(iron.durabilityMax)).toBe(true); // the partial-hitter never drained
  });
});

describe("US3 — penalty, zero durability, repair, robots unchanged (028 regression)", () => {
  it("s1: worn band unchanged — below 25% max the swing lands 0.5× hits; a worn break still drops exactly one", () => {
    // iron 50 < wornThresholdFraction(0.25) × 400 → worn band: 2 × 0.5 = 1
    // hit/swing → coal (6 hits) breaks at swing 6, not 3 (resolver.ts untouched).
    let s = withDurability(
      withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)),
      { iron: 50 },
    );
    const before = durOf(s, "iron");
    s = swing(s); // first worn swing
    expect(s.mine.sites[TIER1_SITE]!.blockProgress!.hitsLanded).toBe(
      iron.hitsPerSwing * miningContent.tuning.wornHitsFactor,
    ); // worn rate: 1
    for (let i = 1; i < COAL_THRESHOLD - 1; i++) {
      s = swing(s);
      expect(durOf(s, "iron").eq(before)).toBe(true); // partials: no drain
    }
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).not.toBeNull(); // 5 worn swings: still unbroken
    s = swing(s); // 6th: 5×1 + 1 = 6 → BREAK
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull();
    expect(durOf(s, "iron").eq(before.sub(iron.wearPerBlock))).toBe(true); // exactly one wear
  });

  it("s2: zero durability never hard-blocks — blocks still break and yield; the floor holds at 0 (SC-003)", () => {
    let s = withDurability(
      withPickaxe(coalOnlySite(baseState()), "iron", d(10_000)),
      { iron: 0 },
    );
    const invBefore = invTotal(s.mine.inventory);
    for (let i = 0; i < COAL_THRESHOLD; i++) s = swing(s); // worn rate: breaks at swing 6
    expect(s.mine.sites[TIER1_SITE]!.blockProgress).toBeNull(); // block broke — mining never stopped
    expect(invTotal(s.mine.inventory).gt(invBefore)).toBe(true); // ore still yielded
    expect(durOf(s, "iron").eq(ZERO)).toBe(true); // floor: exactly 0, never negative
  });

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