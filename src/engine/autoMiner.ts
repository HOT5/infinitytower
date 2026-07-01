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
import { computePlayerStats, type PlayerStats } from "./mining/stats";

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
  // Miner effective stats: the tier's pickaxe over base, plus its hits upgrade.
  // (Replaces the old inline pickaxe-patch hack — resolve() now takes stats.)
  const pickaxeStats = computePlayerStats(content, { equippedPickaxeId: tier.pickaxeId, statUpgradeLevels: {} });
  const stats: PlayerStats = { ...pickaxeStats, hitPower: pickaxeStats.hitPower + extraHits };
  let cur = state;

  for (let i = 0; i < swingCount; i++) {
    const siteState = cur.mine.sites[siteDef.id];
    if (!siteState) break;
    const action: MiningAction = {
      kind: "swing",
      stats,
      siteNodeTypeId: siteDef.nodeTypeId,
      mineId: miner.assignedShaftId,
    };
    const result = resolve(action, siteState, content, cur.rng);
    const inventory: Record<string, Decimal> = { ...cur.mine.inventory };
    for (const ore of content.oreTypes) {
      const add = (result.yields[ore.id] ?? ZERO).mul(yieldMul);
      if (add.gt(ZERO)) {
        inventory[ore.id] = (inventory[ore.id] ?? ZERO).add(add);
      }
    }
    cur = {
      ...cur,
      rng: result.rng,
      mine: {
        ...cur.mine,
        inventory,
        sites: { ...cur.mine.sites, [siteDef.id]: result.nextSite },
      },
    };
  }

  return {
    state: cur,
    miner: { ...miner, lastSwingMs: miner.lastSwingMs + swingCount * intervalMs },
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

  const mineDef = content.mines.find((m) => m.id === miner.assignedShaftId);
  if (!mineDef || mineDef.sites.length === 0) return { state, miner };

  const siteDef = mineDef.sites[0];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType) return { state, miner };

  const stats = computePlayerStats(content, { equippedPickaxeId: tier.pickaxeId, statUpgradeLevels: {} });

  const elapsed = Math.min(nowMs - miner.lastSwingMs, OFFLINE_CAP_MS);
  const intervalMs = effectiveSwingIntervalMs(miner, tier);
  const hitsPerDensityTier = content.tuning.hitsPerDensityTier;
  const extraHits = effectiveExtraHits(miner, tier);
  const effectiveHPS = stats.hitPower + extraHits;

  // Weighted average hits-threshold across reachable ore channels.
  let totalWeight = 0;
  let weightedHits = 0;
  for (const [oreId, mix] of Object.entries(nodeType.regenMix)) {
    const ore = content.oreTypes.find((o) => o.id === oreId);
    if (!ore) continue;
    if (stats.hardnessCap < ore.hardnessTier || stats.densityCap < ore.densityTier) continue;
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
  const avgYield = stats.yieldMin.add(stats.yieldMax).div(2);

  const inventory: Record<string, Decimal> = { ...state.mine.inventory };
  for (const [oreId, mix] of Object.entries(nodeType.regenMix)) {
    const ore = content.oreTypes.find((o) => o.id === oreId);
    if (!ore) continue;
    if (stats.hardnessCap < ore.hardnessTier || stats.densityCap < ore.densityTier) continue;
    const midpoint = (mix.startMin.toNumber() + mix.startMax.toNumber()) / 2;
    const weight = d(midpoint / totalWeight);
    const total = avgYield.mul(d(completedBreaks)).mul(yieldMul).mul(weight);
    inventory[oreId] = (inventory[oreId] ?? ZERO).add(total);
  }

  return {
    state: { ...state, mine: { ...state.mine, inventory } },
    miner: {
      ...miner,
      lastSwingMs: Math.min(
        miner.lastSwingMs + completedBreaks * intervalMs * swingsPerBreak,
        nowMs,
      ),
    },
  };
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
