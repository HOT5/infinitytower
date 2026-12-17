/**
 * Economy reducers (Constitution III + IV — pure, Decimal-only, RNG-free).
 *
 * The two state transitions that turn ore into upgrades:
 *
 *   sellAll(state, content)     Σ inventory[c] × market.prices[c] → credits;
 *                               every authored channel cleared to d(0).
 *   buyUpgrade(state, content)  credits ↓ cost, equippedPickaxeId → nextTier.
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
import type { MiningContent, PickaxeTier } from "../content/mining";
import { expectedDeposit } from "./mining/veins";

/**
 * sellAll: convert every authored ore channel into credits at the CURRENT
 * `state.market.prices[oreId]`. Reads field-by-field over `content.oreTypes`
 * so a content/state desync (missing key) defaults the missing side to ZERO
 * (defense-in-depth; the deserialize + migration layers guarantee channel-key
 * completeness in practice).
 *
 * Reject paths (return state unchanged, SAME REFERENCE — caller checks
 * `next === state` to skip the no-op re-render):
 *  - empty inventory (every channel is `d(0)`) → totalGain = 0.
 *  - pathological all-zero prices → totalGain = 0 (unreachable under valid
 *    content per validator 11; defense-in-depth).
 */
export function sellAll(state: MiningState, content: MiningContent): MiningState {
  let totalGain = ZERO;
  for (const ore of content.oreTypes) {
    const balance = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    totalGain = totalGain.add(balance.mul(price));
  }
  if (totalGain.lte(0)) return state;

  // Clear EVERY authored channel (including ones already at d(0)) so the
  // post-sell invariant is binding for tests + UI: every authored ore is d(0)
  // in inventory after sellAll.
  const clearedInventory: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) clearedInventory[ore.id] = ZERO;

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
 * buyUpgrade: swap the equipped pickaxe for the next one in the chain, spending
 * its `upgradeCost` in credits. Reject paths (all return state unchanged):
 *  - No next tier (current is top-tier) → FR-013 / US2.5 from spec 012
 *  - Insufficient credits → FR-012 / US2.4 from spec 012
 * Exact-cost purchase succeeds (Edge case: `credits.gte(cost)`).
 *
 * v6: UNCHANGED from v5.
 */
/**
 * sellOre: convert ONE authored ore channel into credits at the CURRENT
 * `state.market.prices[oreId]`. Mirrors `sellAll` scoped to a single ore id.
 *
 * Reject paths (return state unchanged, SAME REFERENCE):
 *  - `oreId` not in `content.oreTypes` → no-op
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
  if (!content.oreTypes.some((o) => o.id === oreId)) return state;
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

export function buyUpgrade(state: MiningState, content: MiningContent): MiningState {
  const nextTier: PickaxeTier | undefined = content.pickaxes.find(
    (t) => t.prereqTierId === state.mine.equippedPickaxeId,
  );
  if (!nextTier || !nextTier.upgradeCost) return state;
  if (state.mine.credits.lt(nextTier.upgradeCost)) return state;
  const ownedPickaxeIds = state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId];
  const owned = ownedPickaxeIds.includes(nextTier.id)
    ? ownedPickaxeIds
    : [...ownedPickaxeIds, nextTier.id];
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(nextTier.upgradeCost),
      equippedPickaxeId: nextTier.id,
      ownedPickaxeIds: owned,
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
