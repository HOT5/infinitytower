/**
 * Economy reducers (Constitution III + IV — pure, Decimal-only, RNG-free).
 *
 * The state transitions that turn ore into upgrades:
 *
 *   sellAll(state, content)     Σ inventory[c] × market.prices[c] → credits
 *                               over the SELLABLE channels; every authored
 *                               SELLABLE channel cleared to d(0), every
 *                               fuel-bound channel keeps its exact balance
 *                               (062 contract — coal is generator fuel).
 *   craftPickaxe(state, content, tierId)
 *                               028: recipe materials ↓, tierId appended to
 *                               ownedPickaxeIds — NO auto-equip, credits NOT
 *                               touched (crafting replaces credit purchase).
 *   repairPickaxe(state, content, tierId)
 *                               028: flat repairCost materials ↓, durability
 *                               restored to `durabilityMax`.
 *
 * Both reject invalid inputs by returning state unchanged — no throws, no
 * partial application. The store/UI relies on reference equality (`next ===
 * state`) to skip no-op re-renders. v6: `sellAll` is multi-channel and reads
 * dynamic per-channel prices from `state.market.prices` (NOT the deleted v5
 * `content.tuning.sellPrice`).
 *
 * Settle-then-sell ordering (R8): `economy.sellAll` itself does NOT call
 * `settleMarket` — that responsibility lives in the store dispatch, which
 * settles BEFORE calling this reducer. The economy stays clock-free and
 * test-friendly; the settle step is testable at the store layer.
 *
 * No `Math.random()`, no `Date.now()`, no I/O. Same `(state, content)` →
 * identical output, every time (verified by economy.test.ts grep gate).
 */
import { ZERO, d } from "../lib/decimal";
import type { Decimal } from "../lib/decimal";
import type { MiningState } from "./model";
import type { MiningContent } from "../content/mining";
import { expectedDeposit } from "./mining/veins";
import { researchUnlockState } from "./research";

/**
 * sellAll: convert every authored SELLABLE ore channel into credits at the
 * CURRENT `state.market.prices[oreId]`. Reads field-by-field over
 * `content.oreTypes` so a content/state desync (missing key) defaults the
 * missing side to ZERO (defense-in-depth; the deserialize + migration layers
 * guarantee channel-key completeness in practice).
 *
 * 062 (contracts/fuel-bound-sell.md §2): fuel-bound channels (generator
 * fuel) contribute NO credits and KEEP their exact pre-sell balance — the
 * post-sell invariant NARROWS to: every authored SELLABLE channel is d(0);
 * every fuel-bound channel keeps its balance (the key stays present, so
 * channel-key completeness survives).
 *
 * Reject paths (return state unchanged, SAME REFERENCE — caller checks
 * `next === state` to skip the no-op re-render):
 *  - empty inventory (every SELLABLE channel is `d(0)`) → totalGain = 0 —
 *    a coal-only inventory lands here (SC-008a edge).
 *  - pathological all-zero prices → totalGain = 0 (unreachable under valid
 *    content per validator 11; defense-in-depth).
 */
export function sellAll(state: MiningState, content: MiningContent): MiningState {
  let totalGain = ZERO;
  for (const ore of content.oreTypes) {
    if (ore.fuelBound) continue; // fuel-bound: never sold, never valued
    const balance = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    totalGain = totalGain.add(balance.mul(price));
  }
  if (totalGain.lte(0)) return state;

  // Clear every SELLABLE channel (including ones already at d(0)) and KEEP
  // the fuel-bound balances as-is (062 §2) — the narrowed post-sell
  // invariant is binding for tests + UI.
  const clearedInventory: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    clearedInventory[ore.id] = ore.fuelBound ? state.mine.inventory[ore.id] ?? ZERO : ZERO;
  }

  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: clearedInventory,
      credits: state.mine.credits.add(totalGain),
    },
  };
}

/**
 * sellOre: convert ONE authored SELLABLE ore channel into credits at the
 * CURRENT `state.market.prices[oreId]`. Mirrors `sellAll` scoped to a single
 * ore id.
 *
 * Reject paths (return state unchanged, SAME REFERENCE):
 *  - `oreId` not in `content.oreTypes` → no-op
 *  - `oreId` is fuel-bound (062 §3 — generator fuel, never sold) → no-op
 *  - inventory balance for that ore is zero → no-op
 *  - price is zero → no-op (unreachable under valid content; defense-in-depth)
 *
 * Settle-then-sell ordering (R8 / contracts/sell-ore.md §Ordering): the store
 * dispatches `settleMarket` BEFORE calling this reducer. `sellOre` itself is
 * clock-free.
 */
export function sellOre(
  state: MiningState,
  content: MiningContent,
  oreId: string,
): MiningState {
  const ore = content.oreTypes.find((o) => o.id === oreId);
  if (!ore) return state;
  if (ore.fuelBound) return state; // 062 §3: fuel-bound — same reference, never sold
  const balance = state.mine.inventory[oreId] ?? ZERO;
  const price = state.market.prices[oreId] ?? ZERO;
  const gain = balance.mul(price);
  if (gain.lte(0)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [oreId]: ZERO },
      credits: state.mine.credits.add(gain),
    },
  };
}

/**
 * craftPickaxe (028, contracts/tool-economy.md §1): consume a tier's recipe
 * materials, append the tier to ownedPickaxeIds. NO auto-equip (the existing
 * Equip flow equips) and credits are NOT touched — crafting replaces credit
 * purchase entirely (owner decision 2).
 *
 * Reject paths (return state unchanged, SAME REFERENCE — nothing consumed):
 *  - unknown tierId, or the tier has no recipe (the starter)
 *  - tier already owned (`ownedPickaxeIds ?? [equipped]`)
 *  - prerequisite tier not owned
 *  - live inventory short on ANY recipe entry (exact stock succeeds)
 */
export function craftPickaxe(
  state: MiningState,
  content: MiningContent,
  tierId: string,
): MiningState {
  const tier = content.pickaxes.find((t) => t.id === tierId);
  if (!tier || !tier.recipe) return state;
  const owned = state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId];
  if (owned.includes(tierId)) return state;
  if (tier.prereqTierId && !owned.includes(tier.prereqTierId)) return state;
  for (const entry of tier.recipe) {
    if (!(state.mine.inventory[entry.oreId] ?? ZERO).gte(entry.qty)) return state;
  }
  // 030 research gate (contracts/research-engine.md §5.1): a tier declared by
  // an UNRESEARCHED node is rejected same-reference; every existing tier is
  // "ungated" and byte-identical to today (FR-009).
  const researchedIds = state.mine.research?.researchedNodeIds ?? [];
  if (researchUnlockState(content, researchedIds, "unlockToolTier", tierId) === "locked") {
    return state;
  }
  const inventory = { ...state.mine.inventory };
  for (const entry of tier.recipe) {
    inventory[entry.oreId] = (inventory[entry.oreId] ?? ZERO).sub(entry.qty);
  }
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory,
      ownedPickaxeIds: [...owned, tierId],
    },
  };
}

/**
 * repairPickaxe (028, contracts/tool-economy.md §2): restore an owned tier's
 * durability to `durabilityMax` for its FLAT repairCost (R7 — partial
 * durability costs the same as full).
 *
 * Reject paths (return state unchanged, SAME REFERENCE — nothing consumed):
 *  - unknown tierId, or the tier is not owned
 *  - durability (`pickaxeDurability[id] ?? durabilityMax`) is already max
 *    (FR-007 / US3 scenario 4)
 *  - live inventory short on ANY repairCost entry
 */
export function repairPickaxe(
  state: MiningState,
  content: MiningContent,
  tierId: string,
): MiningState {
  const tier = content.pickaxes.find((t) => t.id === tierId);
  if (!tier) return state;
  const owned = state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId];
  if (!owned.includes(tierId)) return state;
  const current = state.mine.pickaxeDurability?.[tierId] ?? tier.durabilityMax;
  if (!current.lt(tier.durabilityMax)) return state;
  for (const entry of tier.repairCost) {
    if (!(state.mine.inventory[entry.oreId] ?? ZERO).gte(entry.qty)) return state;
  }
  const inventory = { ...state.mine.inventory };
  for (const entry of tier.repairCost) {
    inventory[entry.oreId] = (inventory[entry.oreId] ?? ZERO).sub(entry.qty);
  }
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory,
      pickaxeDurability: { ...state.mine.pickaxeDurability, [tierId]: tier.durabilityMax },
    },
  };
}

/** Derive the purchased backpack-upgrade level from capacity alone (023).
 *  Exact because capacity only ever changes by whole `capacityDelta` steps:
 *  level = floor((capacity − starter) / delta). */
export function backpackUpgradeLevel(
  state: MiningState,
  content: MiningContent,
  upgradeId: string,
): number {
  const def = content.backpackUpgrades.find((u) => u.id === upgradeId);
  if (!def) return 0;
  const gained = state.mine.backpackCapacity.sub(content.tuning.backpackStarterCapacity);
  return Math.max(0, Math.floor(gained.div(def.capacityDelta).toNumber()));
}

/** Price of the NEXT level for `upgradeId` (level `L` costs baseCost × costGrowth^L). */
export function backpackUpgradeCost(content: MiningContent, upgradeId: string, level: number): Decimal {
  const def = content.backpackUpgrades.find((u) => u.id === upgradeId);
  if (!def) return ZERO;
  return def.baseCost.mul(Math.pow(def.costGrowth, level));
}

/**
 * buyBackpackUpgrade: spend credits to raise `mine.backpackCapacity` by
 * `capacityDelta` (023). Reject paths (return state unchanged, SAME REFERENCE):
 *  - unknown upgradeId → no-op
 *  - level already at maxLevel → no-op
 *  - insufficient credits → no-op (exact-cost purchase succeeds)
 */
export function buyBackpackUpgrade(
  state: MiningState,
  content: MiningContent,
  upgradeId: string,
): MiningState {
  const def = content.backpackUpgrades.find((u) => u.id === upgradeId);
  if (!def) return state;
  const level = backpackUpgradeLevel(state, content, upgradeId);
  if (level >= def.maxLevel) return state;
  const cost = backpackUpgradeCost(content, upgradeId, level);
  if (state.mine.credits.lt(cost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(cost),
      backpackCapacity: state.mine.backpackCapacity.add(def.capacityDelta),
    },
  };
}

export function computeMineStockValue(content: MiningContent, mineId: string): Decimal {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return ZERO;
  let total = ZERO;
  for (const site of mine.sites) {
    const nodeType = content.nodeTypes.find((n) => n.id === site.nodeTypeId);
    if (!nodeType) continue;
    // 025: expected vein-model composition (spawn-weight × presence ×
    // midpoint, contract vein-generation.md §3) replaces flat regenMix
    // midpoints. Percent-of-value refresh semantics unchanged (FR-007).
    for (const [oreId, qty] of Object.entries(expectedDeposit(nodeType.veins))) {
      const ore = content.oreTypes.find((o) => o.id === oreId);
      if (!ore) continue;
      const price = ore.sellPriceMin.add(ore.sellPriceMax).div(2);
      total = total.add(qty.mul(price));
    }
  }
  return total;
}

export function computeRefreshCost(content: MiningContent, mineId: string): Decimal {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return ZERO;
  if (mine.refreshPolicy === "free-unlimited") return ZERO;
  const percent = mine.refreshPercent ?? d(0.25);
  return computeMineStockValue(content, mineId).mul(percent);
}
