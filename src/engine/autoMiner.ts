/**
 * Auto miner engine (021 — ore-producing redesign).
 *
 * Pure functions only — no Math.random(), no Date.now() (Constitution IV).
 * Live swings call the shared resolve() pipeline; offline catch-up is O(1)
 * via average-yield formula (ponytail: underestimates spread, see §5.4).
 */
import { d, ZERO } from "../lib/decimal";
import type { Decimal } from "../lib/decimal";
import type { MiningContent, AutoMinerTier } from "../content/mining";
import type { MiningState, OwnedMinerState } from "./model";
import { resolve, type MiningAction } from "./mining/resolver";
import { backpackHeadroom, backpackUsed, depositUpToCapacity } from "./mining/backpack";

const MAX_LIVE_SWINGS = 10;
const OFFLINE_CAP_MS = 8 * 3600 * 1000;

export function effectiveSwingIntervalMs(miner: OwnedMinerState, tier: AutoMinerTier): number {
  const upg = tier.upgrades.find((u) => u.upgradeType === "swing-speed");
  const level = miner.upgradeLevels["swing-speed"] ?? 0;
  const reduction = upg ? upg.effectPerLevel * level : 0;
  return Math.max(tier.swingIntervalMs * (1 - reduction), tier.swingIntervalMs / 2);
}

export function effectiveYieldMultiplier(miner: OwnedMinerState, tier: AutoMinerTier): Decimal {
  const upg = tier.upgrades.find((u) => u.upgradeType === "yield-bonus");
  if (!upg) return d(1);
  const level = miner.upgradeLevels[upg.id] ?? 0;
  return d(1 + upg.effectPerLevel * level);
}

/** Extra hits per swing added on top of the pickaxe's base hitsPerSwing. */
export function effectiveExtraHits(miner: OwnedMinerState, tier: AutoMinerTier): number {
  const upg = tier.upgrades.find((u) => u.upgradeType === "hits-per-swing");
  if (!upg) return 0;
  const level = miner.upgradeLevels[upg.id] ?? 0;
  return Math.round(upg.effectPerLevel * level);
}

/**
 * 024: effective robot backpack capacity = tier base + Σ purchased
 * backpack-upgrade levels × capacityPerLevel. Derived, never stored
 * (research §R2) — a second source of truth would desync on purchase.
 */
export function effectiveBackpackCapacity(miner: OwnedMinerState, tier: AutoMinerTier): Decimal {
  const upg = tier.upgrades.find((u) => u.upgradeType === "backpack");
  if (!upg || !upg.capacityPerLevel) return tier.baseBackpackCapacity;
  const level = miner.upgradeLevels[upg.id] ?? 0;
  return tier.baseBackpackCapacity.add(upg.capacityPerLevel.mul(d(level)));
}

/** Online tick: fires up to MAX_LIVE_SWINGS resolver calls for one miner. */
export function tickMiner(
  state: MiningState,
  miner: OwnedMinerState,
  nowMs: number,
  content: MiningContent,
): { state: MiningState; miner: OwnedMinerState } {
  const tier = content.autoMiners.find((t) => t.id === miner.tierId);
  if (!tier || !miner.assignedShaftId) return { state, miner };

  const mineDef = content.mines.find((m) => m.id === miner.assignedShaftId);
  if (!mineDef || mineDef.sites.length === 0) return { state, miner };

  const siteDef = mineDef.sites[0];
  const intervalMs = effectiveSwingIntervalMs(miner, tier);
  const swingCount = Math.min(
    Math.floor((nowMs - miner.lastSwingMs) / intervalMs),
    MAX_LIVE_SWINGS,
  );
  if (swingCount <= 0) return { state, miner };

  const extraHits = effectiveExtraHits(miner, tier);
  const yieldMul = effectiveYieldMultiplier(miner, tier);
  // ponytail: patch pickaxe inline — avoids a new param on resolve(); replace if miner gets own hitsPerSwing field
  const patchedContent = extraHits > 0
    ? { ...content, pickaxes: content.pickaxes.map((p) => p.id === tier.pickaxeId ? { ...p, hitsPerSwing: p.hitsPerSwing + extraHits } : p) }
    : content;
  let cur = state;
  // 024: the robot fills ITS OWN backpack (miner.inventory) — the player
  // backpack is never touched by robot mining (FR-006). A full robot
  // backpack BLOCKS the tick (mirrors 023's player-backpack gate): no swing
  // resolves, no vein spent, no RNG consumed, and lastSwingMs only advances
  // by the swings actually taken — so the robot auto-resumes on the next
  // tick once the player Collects and frees space.
  const minerCapacity = effectiveBackpackCapacity(miner, tier);
  let minerInventory = miner.inventory;
  let taken = 0;

  for (let i = 0; i < swingCount; i++) {
    const siteState = cur.mine.sites[siteDef.id];
    if (!siteState) break;
    if (backpackHeadroom(minerCapacity, minerInventory).lte(ZERO)) break;
    const action: MiningAction = {
      kind: "swing",
      equippedPickaxeId: tier.pickaxeId,
      siteNodeTypeId: siteDef.nodeTypeId,
      mineId: miner.assignedShaftId,
    };
    const result = resolve(action, siteState, patchedContent, cur.rng);
    // yieldMul applied to adds BEFORE the backpack clamp (023 invariant) —
    // the clamp always sees the final number, no double-clamp bug.
    const adds: Record<string, Decimal> = {};
    for (const ore of content.oreTypes) {
      const add = (result.yields[ore.id] ?? ZERO).mul(yieldMul);
      if (add.gt(ZERO)) adds[ore.id] = add;
    }
    minerInventory = depositUpToCapacity(minerInventory, adds, minerCapacity);
    cur = {
      ...cur,
      rng: result.rng,
      mine: {
        ...cur.mine,
        sites: { ...cur.mine.sites, [siteDef.id]: result.nextSite },
      },
    };
    taken += 1;
  }

  return {
    state: cur,
    miner: {
      ...miner,
      inventory: minerInventory,
      lastSwingMs: miner.lastSwingMs + taken * intervalMs,
    },
  };
}

/**
 * Offline catch-up: O(1) formula, 8 h cap.
 * ponytail: uses average yield (not seeded RNG) — deterministic but underestimates spread;
 * upgrade to bounded resolve() loop if yield accuracy matters for prestige layers.
 */
export function offlineCatchUpMiner(
  state: MiningState,
  miner: OwnedMinerState,
  nowMs: number,
  content: MiningContent,
): { state: MiningState; miner: OwnedMinerState } {
  const tier = content.autoMiners.find((t) => t.id === miner.tierId);
  if (!tier || !miner.assignedShaftId) return { state, miner };

  // 024: a FULL ROBOT backpack blocks offline catch-up too (mirrors 023's
  // player-backpack gate): lastSwingMs stays put, so the moment the player
  // Collects, the next catch-up earns the backlog (capped). The player
  // backpack is never touched by robot mining (FR-006).
  const minerCapacity = effectiveBackpackCapacity(miner, tier);
  if (backpackHeadroom(minerCapacity, miner.inventory).lte(ZERO)) {
    return { state, miner };
  }

  const mineDef = content.mines.find((m) => m.id === miner.assignedShaftId);
  if (!mineDef || mineDef.sites.length === 0) return { state, miner };

  const siteDef = mineDef.sites[0];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType) return { state, miner };

  const pickaxe = content.pickaxes.find((p) => p.id === tier.pickaxeId);
  if (!pickaxe) return { state, miner };

  const elapsed = Math.min(nowMs - miner.lastSwingMs, OFFLINE_CAP_MS);
  const intervalMs = effectiveSwingIntervalMs(miner, tier);
  const hitsPerDensityTier = content.tuning.hitsPerDensityTier;
  const extraHits = effectiveExtraHits(miner, tier);
  const effectiveHPS = pickaxe.hitsPerSwing + extraHits;

  // Weighted average hits-threshold across reachable ore channels.
  let totalWeight = 0;
  let weightedHits = 0;
  for (const [oreId, mix] of Object.entries(nodeType.regenMix)) {
    const ore = content.oreTypes.find((o) => o.id === oreId);
    if (!ore) continue;
    if (pickaxe.maxHardnessTier < ore.hardnessTier || pickaxe.maxDensityTier < ore.densityTier) continue;
    const midpoint = (mix.startMin.toNumber() + mix.startMax.toNumber()) / 2;
    totalWeight += midpoint;
    weightedHits += midpoint * (ore.densityTier * hitsPerDensityTier);
  }
  if (totalWeight <= 0) return { state, miner };

  const avgHitsThreshold = weightedHits / totalWeight;
  const swingsPerBreak = avgHitsThreshold / effectiveHPS;
  const completedBreaks = Math.floor(elapsed / intervalMs / swingsPerBreak);
  if (completedBreaks <= 0) return { state, miner };

  const yieldMul = effectiveYieldMultiplier(miner, tier);
  const avgYield = pickaxe.yieldMin.add(pickaxe.yieldMax).div(2);

  // Offline catch-up routes through the same backpack clamp (023) — into the
  // ROBOT backpack (024), bounded by its remaining headroom, excess cut.
  const adds: Record<string, Decimal> = {};
  for (const [oreId, mix] of Object.entries(nodeType.regenMix)) {
    const ore = content.oreTypes.find((o) => o.id === oreId);
    if (!ore) continue;
    if (pickaxe.maxHardnessTier < ore.hardnessTier || pickaxe.maxDensityTier < ore.densityTier) continue;
    const midpoint = (mix.startMin.toNumber() + mix.startMax.toNumber()) / 2;
    const weight = d(midpoint / totalWeight);
    const total = avgYield.mul(d(completedBreaks)).mul(yieldMul).mul(weight);
    if (total.gt(ZERO)) adds[oreId] = total;
  }
  const inventory = depositUpToCapacity(miner.inventory, adds, minerCapacity);

  return {
    state,
    miner: {
      ...miner,
      inventory,
      lastSwingMs: Math.min(
        miner.lastSwingMs + completedBreaks * intervalMs * swingsPerBreak,
        nowMs,
      ),
    },
  };
}

/**
 * 024: manual Collect — transfer a robot's carried ore into the player
 * backpack, clamped by the player's remaining headroom (the shared
 * `depositUpToCapacity` helper). The untransferable remainder stays in the
 * robot backpack; total ore across both backpacks is conserved exactly
 * (SC-002): per channel, playerGain + robotRemainder == pre-collect sum.
 *
 * No-op by reference (FR-008) when the robot backpack is empty, the player
 * headroom is zero, the miner is not owned, or the tier definition is
 * missing. Pure: no clock, no RNG (Constitution IV).
 */
export function collectMinerOre(
  state: MiningState,
  content: MiningContent,
  minerTierId: string,
): MiningState {
  const minerIdx = state.mine.ownedMiners.findIndex((m) => m.tierId === minerTierId);
  if (minerIdx < 0) return state;
  const miner = state.mine.ownedMiners[minerIdx];
  const tier = content.autoMiners.find((t) => t.id === minerTierId);
  if (!tier) return state; // edge case: unknown tier definition → no-op, no crash
  if (backpackUsed(miner.inventory).lte(ZERO)) return state;
  if (backpackHeadroom(state.mine.backpackCapacity, state.mine.inventory).lte(ZERO)) return state;

  // Player side: the robot load deposited into the player backpack, clamped
  // to headroom (insertion order = robot-inventory key order → deterministic).
  const playerInv = depositUpToCapacity(
    state.mine.inventory,
    miner.inventory,
    state.mine.backpackCapacity,
  );
  // Robot side: per-channel remainder = carried − transferred, where
  // transferred = the player-inventory delta (depositUpToCapacity only adds,
  // so the delta is within [0, carried] per channel).
  const robotInv: Record<string, Decimal> = { ...miner.inventory };
  for (const [oreId, carried] of Object.entries(miner.inventory)) {
    const before = state.mine.inventory[oreId] ?? ZERO;
    const after = playerInv[oreId] ?? ZERO;
    robotInv[oreId] = carried.sub(after.sub(before));
  }
  const ownedMiners = [...state.mine.ownedMiners];
  ownedMiners[minerIdx] = { ...miner, inventory: robotInv };
  return { ...state, mine: { ...state.mine, inventory: playerInv, ownedMiners } };
}

/** Purchase an upgrade on an owned miner. No-op if at max level or insufficient credits. */
export function buyMinerUpgrade(
  state: MiningState,
  content: MiningContent,
  minerTierId: string,
  upgradeId: string,
): MiningState {
  const minerIdx = state.mine.ownedMiners.findIndex((m) => m.tierId === minerTierId);
  if (minerIdx < 0) return state;
  const miner = state.mine.ownedMiners[minerIdx];
  const tier = content.autoMiners.find((t) => t.id === minerTierId);
  if (!tier) return state;
  const upgrade = tier.upgrades.find((u) => u.id === upgradeId);
  if (!upgrade) return state;
  const currentLevel = miner.upgradeLevels[upgradeId] ?? 0;
  if (currentLevel >= upgrade.maxLevel) return state;
  const cost = upgrade.baseCost.mul(d(Math.pow(upgrade.costGrowth, currentLevel)));
  if (state.mine.credits.lt(cost)) return state;
  const ownedMiners = [...state.mine.ownedMiners];
  ownedMiners[minerIdx] = {
    ...miner,
    upgradeLevels: { ...miner.upgradeLevels, [upgradeId]: currentLevel + 1 },
  };
  return {
    ...state,
    mine: { ...state.mine, credits: state.mine.credits.sub(cost), ownedMiners },
  };
}

/** Assign a miner to a shaft. No-op if shaft is not unlocked. */
export function assignMinerShaft(
  state: MiningState,
  content: MiningContent,
  minerTierId: string,
  shaftId: string | null,
): MiningState {
  void content; // validated at UI boundary (unlockShaftIds checked in state)
  if (shaftId !== null && !state.mine.unlockedShaftIds.includes(shaftId)) return state;
  const ownedMiners = state.mine.ownedMiners.map((m) =>
    m.tierId === minerTierId ? { ...m, assignedShaftId: shaftId } : m,
  );
  return { ...state, mine: { ...state.mine, ownedMiners } };
}
