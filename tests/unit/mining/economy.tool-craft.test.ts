/**
 * Tool economy reducers (contracts/tool-economy.md §1–§2 binding) — 028.
 *
 * Crafting replaces credit purchase entirely (owner decision 2): `craftPickaxe`
 * consumes recipe materials, appends to ownedPickaxeIds, NEVER auto-equips and
 * never touches credits. `repairPickaxe` restores durability to max for the
 * flat repair cost. Both use the reject-path convention: failures return the
 * SAME state reference and consume NOTHING (FR-007, US3 scenario 5, SC-004).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { craftPickaxe, repairPickaxe } from "../../../src/engine/economy";
import { createInitialMiningState } from "../../../src/engine/state";
import { researchUnlockState } from "../../../src/engine/research";
import type { MiningState } from "../../../src/engine/model";

const oreIds = miningContent.oreTypes.map((o) => o.id);
const iron = miningContent.pickaxes.find((p) => p.id === "iron")!;
const wood = miningContent.pickaxes.find((p) => p.id === miningContent.tuning.starterPickaxeId)!;

/** Set an arbitrary channel map; every other channel stays explicit d(0). */
function withChannels(state: MiningState, entries: Record<string, Decimal>): MiningState {
  const inventory: Record<string, Decimal> = {};
  for (const id of oreIds) inventory[id] = ZERO;
  for (const [id, amount] of Object.entries(entries)) inventory[id] = amount;
  return { ...state, mine: { ...state.mine, inventory } };
}

function withOwned(
  state: MiningState,
  ownedPickaxeIds: string[],
  pickaxeDurability?: Record<string, Decimal>,
): MiningState {
  return {
    ...state,
    mine: { ...state.mine, ownedPickaxeIds, pickaxeDurability },
  };
}

function base(): MiningState {
  return createInitialMiningState(miningContent, 1700000000000);
}

describe("craftPickaxe — accept paths (§1)", () => {
  it("crafts iron with exact stock: materials subtracted, owned appended, NOT auto-equipped, credits untouched", () => {
    // wood owned by default; recipe = chalcopyrite×30 + coal×15.
    const state = withChannels(base(), {
      chalcopyrite: d(30),
      coal: d(15),
      copper: d(99), // unrelated channel must not move
    });
    const next = craftPickaxe(state, miningContent, "iron");
    expect(next).not.toBe(state);
    expect(next.mine.inventory.chalcopyrite.eq(0)).toBe(true);
    expect(next.mine.inventory.coal.eq(0)).toBe(true);
    expect(next.mine.inventory.copper.toString()).toBe("99");
    expect(next.mine.ownedPickaxeIds).toContain("iron");
    // No auto-equip (US2 scenario 1) — the Equip flow equips.
    expect(next.mine.equippedPickaxeId).toBe(wood.id);
    // Credits are NOT touched by crafting.
    expect(next.mine.credits.eq(state.mine.credits)).toBe(true);
  });

  it("crafts over stock: only the recipe quantities subtract", () => {
    const state = withChannels(base(), { chalcopyrite: d(120), coal: d(15) });
    const next = craftPickaxe(state, miningContent, "iron");
    expect(next.mine.inventory.chalcopyrite.eq(d(90))).toBe(true);
    expect(next.mine.inventory.coal.eq(0)).toBe(true);
  });

  it("is pure — same input produces same output, no RNG draws", () => {
    const state = withChannels(base(), { chalcopyrite: d(30), coal: d(15) });
    const a = craftPickaxe(state, miningContent, "iron");
    const b = craftPickaxe(state, miningContent, "iron");
    expect(a.mine.ownedPickaxeIds).toEqual(b.mine.ownedPickaxeIds);
    expect(a.mine.inventory.chalcopyrite.toString()).toBe(b.mine.inventory.chalcopyrite.toString());
    expect(a.rng.seed).toBe(state.rng.seed);
    expect(a.rng.counter).toBe(state.rng.counter);
  });

  it("legacy-owned state (ownedPickaxeIds absent) falls back to [equipped]", () => {
    // Condition 2 reads `ownedPickaxeIds ?? [equipped]` — wood via equipped.
    const state = withChannels(base(), { chalcopyrite: d(30), coal: d(15) });
    const legacy: MiningState = {
      ...state,
      mine: { ...state.mine, ownedPickaxeIds: undefined },
    };
    const next = craftPickaxe(legacy, miningContent, "iron");
    expect(next.mine.ownedPickaxeIds).toContain("iron");
  });
});

describe("craftPickaxe — reject paths: SAME reference, nothing consumed (§1)", () => {
  const stock = { chalcopyrite: d(30), coal: d(15) };

  it("starter has no recipe → reject", () => {
    const state = withChannels(base(), stock);
    expect(craftPickaxe(state, miningContent, wood.id)).toBe(state);
  });

  it("already owned → reject (no duplicate craft)", () => {
    const state = withOwned(withChannels(base(), stock), ["wood", "iron"]);
    expect(craftPickaxe(state, miningContent, "iron")).toBe(state);
  });

  it("prerequisite not owned → reject (wood missing)", () => {
    const state = withOwned(withChannels(base(), stock), []);
    expect(craftPickaxe(state, miningContent, "iron")).toBe(state);
  });

  it("stock one short on any entry → reject, nothing consumed", () => {
    const state = withChannels(base(), { chalcopyrite: d(30), coal: d(14) });
    expect(craftPickaxe(state, miningContent, "iron")).toBe(state);
    expect(state.mine.inventory.chalcopyrite.eq(d(30))).toBe(true); // untouched
  });

  it("unknown tierId → reject", () => {
    const state = withChannels(base(), stock);
    expect(craftPickaxe(state, miningContent, "ghost-pickaxe")).toBe(state);
  });
});

describe("repairPickaxe — accept paths (§2)", () => {
  function wornIron(durability: Decimal | undefined): MiningState {
    return withOwned(
      withChannels(base(), { copper: d(10), coal: d(5) }),
      ["wood", "iron"],
      durability === undefined ? undefined : { iron: durability },
    );
  }

  it("restores partial durability to max for the FLAT cost (R7: same cost at any wear)", () => {
    const state = wornIron(d(1)); // 1 point left — costs the same as full
    const next = repairPickaxe(state, miningContent, "iron");
    expect(next).not.toBe(state);
    expect(next.mine.pickaxeDurability?.iron?.eq(iron.durabilityMax)).toBe(true);
    // Flat repairCost = copper×10 + coal×5 → drained exactly.
    expect(next.mine.inventory.copper.eq(0)).toBe(true);
    expect(next.mine.inventory.coal.eq(0)).toBe(true);
  });

  it("absent durability key = FULL → nothing to repair, reject with stock present", () => {
    // wornIron(undefined) seeds no map → `?? durabilityMax` reads full.
    const state = wornIron(undefined);
    expect(repairPickaxe(state, miningContent, "iron")).toBe(state);
  });

  it("is pure — same input produces same output, no RNG draws", () => {
    const state = wornIron(d(50));
    const a = repairPickaxe(state, miningContent, "iron");
    const b = repairPickaxe(state, miningContent, "iron");
    expect(a.mine.pickaxeDurability?.iron?.toString()).toBe(
      b.mine.pickaxeDurability?.iron?.toString(),
    );
    expect(a.rng.counter).toBe(state.rng.counter);
  });
});

describe("repairPickaxe — reject paths: SAME reference, nothing consumed (§2)", () => {
  it("not owned → reject", () => {
    const state = withChannels(base(), { copper: d(10), coal: d(5) });
    expect(repairPickaxe(state, miningContent, "iron")).toBe(state);
  });

  it("durability at max → reject (FR-007 / US3 scenario 4)", () => {
    const state = withOwned(
      withChannels(base(), { copper: d(10), coal: d(5) }),
      ["wood", "iron"],
      { iron: iron.durabilityMax },
    );
    expect(repairPickaxe(state, miningContent, "iron")).toBe(state);
    expect(state.mine.inventory.copper.eq(d(10))).toBe(true); // untouched
  });

  it("stock short on any repair entry → reject, durability untouched", () => {
    const state = withOwned(
      withChannels(base(), { copper: d(9) }), // coal missing entirely
      ["wood", "iron"],
      { iron: d(5) },
    );
    expect(repairPickaxe(state, miningContent, "iron")).toBe(state);
    expect(state.mine.pickaxeDurability?.iron?.eq(d(5))).toBe(true);
  });

  it("unknown tierId → reject", () => {
    const state = withOwned(base(), ["wood"], { "ghost-pickaxe": d(1) });
    expect(repairPickaxe(state, miningContent, "ghost-pickaxe")).toBe(state);
  });

  it("starter (wood) is repairable — R7 says the starter IS repairable when worn", () => {
    // Accept-path sanity for the starter's own repairCost (lignite×5).
    const state = withOwned(
      withChannels(base(), { lignite: d(5) }),
      [wood.id],
      { [wood.id]: d(3) },
    );
    const next = repairPickaxe(state, miningContent, wood.id);
    expect(next).not.toBe(state);
    expect(next.mine.pickaxeDurability?.[wood.id]?.eq(wood.durabilityMax)).toBe(true);
  });
});

/**
 * 030 (contracts/research-engine.md §5.1, US3 sc.1): the research gate on
 * craftPickaxe. Neutronium is declared by `neutronium-forging`; every other
 * tier is ungated and byte-identical to 028 (FR-009).
 */
describe("craftPickaxe — 030 research gate (§5.1)", () => {
  const ladderToQuantum = [
    "wood",
    "iron",
    "steel",
    "tungsten",
    "diamond",
    "plasma",
    "quantum",
  ];
  const recipeStock = { gold: d(100), redstone: d(100) };

  function stateWithResearch(researchedNodeIds: string[]): MiningState {
    const s = withOwned(withChannels(base(), recipeStock), ladderToQuantum);
    return { ...s, mine: { ...s.mine, research: { points: ZERO, researchedNodeIds } } };
  }

  it("locked tier → reject SAME reference, nothing consumed (research unresearched)", () => {
    const state = stateWithResearch([]);
    expect(craftPickaxe(state, miningContent, "neutronium")).toBe(state);
    // Full stock present but untouched — the gate rejects before the drain.
    expect(state.mine.inventory.gold.eq(d(100))).toBe(true);
    expect(state.mine.inventory.redstone.eq(d(100))).toBe(true);
  });

  it("after researching neutronium-forging → craft succeeds with unchanged economics", () => {
    const state = stateWithResearch(["neutronium-forging"]);
    const next = craftPickaxe(state, miningContent, "neutronium");
    expect(next).not.toBe(state);
    expect(next.mine.inventory.gold.eq(0)).toBe(true);
    expect(next.mine.inventory.redstone.eq(0)).toBe(true);
    expect(next.mine.ownedPickaxeIds).toContain("neutronium");
    // NO auto-equip; credits untouched — identical rules to 028.
    expect(next.mine.equippedPickaxeId).toBe(wood.id);
    expect(next.mine.credits.eq(state.mine.credits)).toBe(true);
  });

  it("FR-009 regression: every pre-030 tier is ungated — research never gates existing content", () => {
    for (const tier of miningContent.pickaxes) {
      if (tier.id === "neutronium") continue;
      expect(researchUnlockState(miningContent, [], "unlockToolTier", tier.id)).toBe("ungated");
    }
  });
});