/**
 * Auto miner engine (021 — ore-producing redesign; 024 — robot backpack).
 *
 * Pure functions only — no Math.random(), no Date.now() (Constitution IV).
 *
 * Fill model (owner override 2026-12-17): a robot fills its backpack by
 * CONTINUOUS accumulation proportional to its tier's mining rate —
 * rate × elapsedMs through ONE shared core (`advanceRobotMiner`) that both
 * the live tick and the offline catch-up route through. No discrete swing
 * chunks, no one-shot backlog dumps: blocked/unassigned time idle-advances
 * the clock instead of banking backlog, so resumption is gradual. Robot
 * mining spends no vein and consumes no RNG — the rate is derived from the
 * shaft's node profile (regenMix × pickaxe), mirroring the 021 offline
 * catch-up's long-standing average-yield semantics.
 */
import { d, ZERO } from "../lib/decimal";
import type { Decimal } from "../lib/decimal";
import type { MiningContent, AutoMinerTier, NodeTypeDef, PickaxeTier } from "../content/mining";
import type { MiningState, OwnedMinerState } from "./model";
import { backpackHeadroom, depositUpToCapacity } from "./mining/backpack";
import { expectedDeposit } from "./mining/veins";

const OFFLINE_CAP_MS = 8 * 3600 * 1000;

/** 056: prestige-tree modifiers derived from the prestige slice + authored content. */
export interface AutomationModifiers {
  intervalFactor: number;
  yieldMultiplier: Decimal;
  autoSell: boolean;
}

export function automationModifiers(
  state: MiningState,
  content: MiningContent,
): AutomationModifiers {
  const owned = new Set(state.mine.prestige?.ownedUpgradeIds ?? []);
  const find = (id: string) => content.automationUpgrades.find((u) => u.id === id);
  const speed = owned.has("speed") ? find("speed") : undefined;
  const yieldUpg = owned.has("yield") ? find("yield") : undefined;
  return {
    intervalFactor: speed?.effect.kind === "speed" ? speed.effect.intervalFactor : 1,
    yieldMultiplier:
      yieldUpg?.effect.kind === "yield" ? yieldUpg.effect.multiplier : d(1),
    autoSell: owned.has("auto-sell"),
  };
}

export function effectiveSwingIntervalMs(
  miner: OwnedMinerState,
  tier: AutoMinerTier,
  modifiers?: AutomationModifiers,
): number {
  const upg = tier.upgrades.find((u) => u.upgradeType === "swing-speed");
  const level = miner.upgradeLevels["swing-speed"] ?? 0;
  const reduction = upg ? upg.effectPerLevel * level : 0;
  const factor = modifiers?.intervalFactor ?? 1;
  return Math.max(
    tier.swingIntervalMs * (1 - reduction) * factor,
    tier.swingIntervalMs / 2,
  );
}

export function effectiveYieldMultiplier(
  miner: OwnedMinerState,
  tier: AutoMinerTier,
  modifiers?: AutomationModifiers,
): Decimal {
  const upg = tier.upgrades.find((u) => u.upgradeType === "yield-bonus");
  let base = d(1);
  if (upg) {
    const level = miner.upgradeLevels[upg.id] ?? 0;
    base = d(1 + upg.effectPerLevel * level);
  }
  return base.mul(modifiers?.yieldMultiplier ?? d(1));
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

/**
 * Per-channel fill rate (ore per ms) for a robot working a shaft — the
 * continuous accumulation rate the owner asked for: proportional to the
 * tier's mining rate, no discrete swing chunks. Built in authored
 * `oreTypes` order (deterministic headroom allocation, same convention as
 * the player-side deposit).
 *
 * Derivation mirrors the original 021 offline formula — average yield ×
 * channel share ÷ time-per-completed-block — so the ore earned per elapsed
 * time is unchanged; only the pacing becomes continuous instead of
 * chunked-and-floored. 025: channel weights come from the shaft's expected
 * vein composition (`expectedDeposit` — same authored vein content the
 * player-side generator draws from, research R5); robots still draw no vein
 * RNG and touch no `remaining` (024 continuous-fill semantics). Returns {}
 * when the pickaxe cannot break any channel of the node.
 */
function robotFillRates(
  miner: OwnedMinerState,
  tier: AutoMinerTier,
  nodeType: NodeTypeDef,
  pickaxe: PickaxeTier,
  content: MiningContent,
  modifiers?: AutomationModifiers,
): Record<string, Decimal> {
  const intervalMs = effectiveSwingIntervalMs(miner, tier, modifiers);
  const effectiveHPS = pickaxe.hitsPerSwing + effectiveExtraHits(miner, tier);
  if (effectiveHPS <= 0) return {};

  const hitsPerDensityTier = content.tuning.hitsPerDensityTier;
  // 025: expected vein-model composition as channel weights (0 draws —
  // robots never consume vein RNG, research R5).
  const weights = expectedDeposit(nodeType.veins);
  let totalWeight = 0;
  let weightedHits = 0;
  const midpoints: Record<string, number> = {};
  for (const ore of content.oreTypes) {
    const weight = weights[ore.id];
    if (!weight) continue;
    if (pickaxe.maxHardnessTier < ore.hardnessTier || pickaxe.maxDensityTier < ore.densityTier) continue;
    const mid = weight.toNumber();
    midpoints[ore.id] = mid;
    totalWeight += mid;
    weightedHits += mid * (ore.densityTier * hitsPerDensityTier);
  }
  if (totalWeight <= 0) return {};

  const swingsPerBreak = weightedHits / totalWeight / effectiveHPS;
  if (swingsPerBreak <= 0) return {};
  const windowMs = swingsPerBreak * intervalMs; // ms per completed block

  const avgYield = pickaxe.yieldMin.add(pickaxe.yieldMax).div(2);
  const yieldMul = effectiveYieldMultiplier(miner, tier, modifiers);
  const rates: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    const mid = midpoints[ore.id];
    if (mid === undefined) continue;
    const rate = avgYield.mul(yieldMul).mul(d(mid / totalWeight)).div(d(windowMs));
    if (rate.gt(ZERO)) rates[ore.id] = rate;
  }
  return rates;
}

/**
 * The shared fill core — the ONE path both the live tick and the offline
 * catch-up route through (root fix for the "backpack fills instantly"
 * report: no discrete-swing chunks and no one-shot backlog credit remain
 * anywhere).
 *
 * Semantics (061 uniform cap guard — contract §2):
 *  - The backpack accumulates `rate × windowMs` continuously, where the
 *    credited window is `W = min(elapsedMs, 8 h)` per pass-through. The
 *    cap bounds PRODUCTION, not clock consumption: every path advances
 *    `lastSwingMs` by the FULL real elapsed.
 *  - Auto-Sell on: the whole window's production is credited closed-form
 *    (`rate × W` per channel — in-window sells conceptually restore
 *    headroom) and deposited UNCLAMPED (transient over-capacity that
 *    never persists or renders); the caller's byte-unchanged
 *    `maybeAutoSell` sells the backpack at settled prices in the same
 *    synchronous call. O(1) — no per-cycle loop, no frame replay (FR-009).
 *  - Auto-Sell off: single fill — `min(W, ceil(fullMs))` credited; the `W`
 *    term also caps the slow-robot edge (fill time > 8 h). The deposit
 *    routes through the shared `depositUpToCapacity` clamp — excess cut
 *    (023 semantics unchanged).
 *  - Only workable time is credited. A full backpack (blocked, FR-005), an
 *    unassigned robot, or an unworkable node IDLE-ADVANCES the clock —
 *    blocked time is never banked as backlog and dumped in one lump when
 *    space frees (the old lastSwingMs-put semantics did exactly that).
 *
 * Touches no vein, no RNG, no player backpack (FR-006). Unknown tier →
 * same-reference no-op.
 */
function advanceRobotMiner(
  miner: OwnedMinerState,
  elapsedMs: number,
  content: MiningContent,
  modifiers?: AutomationModifiers,
): OwnedMinerState {
  const tier = content.autoMiners.find((t) => t.id === miner.tierId);
  if (!tier) return miner;
  // Idle: the clock advances, nothing is produced (the robot is not mining).
  const idle = (): OwnedMinerState => ({ ...miner, lastSwingMs: miner.lastSwingMs + elapsedMs });

  if (!miner.assignedShaftId) return idle();
  const mineDef = content.mines.find((m) => m.id === miner.assignedShaftId);
  if (!mineDef || mineDef.sites.length === 0) return idle();
  const siteDef = mineDef.sites[0];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType) return idle();
  const pickaxe = content.pickaxes.find((p) => p.id === tier.pickaxeId);
  if (!pickaxe) return idle();

  const rates = robotFillRates(miner, tier, nodeType, pickaxe, content, modifiers);
  let totalRate = ZERO;
  for (const rate of Object.values(rates)) totalRate = totalRate.add(rate);
  if (totalRate.lte(ZERO)) return idle(); // pickaxe cannot break any channel here

  const capacity = effectiveBackpackCapacity(miner, tier);
  const headroom = backpackHeadroom(capacity, miner.inventory);
  if (headroom.lte(ZERO)) return idle(); // full → blocked: no production, clock idles

  // 061 guard: the production window never exceeds 8 h per pass-through,
  // while the clock consumes the FULL real elapsed on every path.
  const windowMs = Math.min(elapsedMs, OFFLINE_CAP_MS);

  const adds: Record<string, Decimal> = {};
  if (modifiers?.autoSell) {
    // Closed-form cycling credit (research R4): the whole window's
    // production lands in one unclamped deposit — transient over-capacity
    // (data-model §4) that the caller's unchanged maybeAutoSell sells at
    // settled prices in the same synchronous call.
    for (const [oreId, rate] of Object.entries(rates)) {
      const add = rate.mul(d(windowMs));
      if (add.gt(ZERO)) adds[oreId] = add;
    }
    const inventory = { ...miner.inventory };
    for (const [oreId, add] of Object.entries(adds)) {
      inventory[oreId] = (inventory[oreId] ?? ZERO).add(add);
    }
    return { ...miner, inventory, lastSwingMs: miner.lastSwingMs + elapsedMs };
  }

  const fullMs = headroom.div(totalRate).toNumber();
  const creditedMs = fullMs >= windowMs ? windowMs : Math.ceil(fullMs);
  for (const [oreId, rate] of Object.entries(rates)) {
    const add = rate.mul(d(creditedMs));
    if (add.gt(ZERO)) adds[oreId] = add;
  }
  return {
    ...miner,
    inventory: depositUpToCapacity(miner.inventory, adds, capacity),
    lastSwingMs: miner.lastSwingMs + elapsedMs,
  };
}

/**
 * Online tick — continuous fill over the time elapsed since the previous
 * tick (rAF cadence): the backpack accumulates rate × elapsed smoothly.
 * 061: the SAME uniform cap guard applies here — a hidden-tab /
 * sleeping-device gap credits at most an 8-h window while the clock
 * consumes the full elapsed (no per-entry special cases). Returns the
 * input `state` reference unchanged — robot mining no longer resolves
 * swings, so vein, RNG, and the player backpack are untouched (FR-006).
 * Clock regression / zero elapsed → same references.
 */
/** 056: auto-sell — after an advance, if owned and the backpack is full and
 * non-empty, sell the SELLABLE entries via the `sellMinerOre` pricing path.
 * 062 (contracts/fuel-bound-sell.md §4): fuel-bound entries are RETAINED,
 * never sold — a coal-only backpack can never auto-sell (inert pause, owner-
 * accepted scope decision 6); the per-tick no-op costs a few Decimal
 * comparisons, no short-circuit caching this row (YAGNI). */
function maybeAutoSell(
  state: MiningState,
  miner: OwnedMinerState,
  content: MiningContent,
  modifiers: AutomationModifiers,
): { state: MiningState; miner: OwnedMinerState } {
  if (!modifiers.autoSell) return { state, miner };
  const tier = content.autoMiners.find((t) => t.id === miner.tierId);
  if (!tier) return { state, miner };
  const capacity = effectiveBackpackCapacity(miner, tier);
  if (backpackHeadroom(capacity, miner.inventory).gt(ZERO)) return { state, miner };
  if (Object.values(miner.inventory).every((v) => v.lte(ZERO))) return { state, miner };
  const withMiner: MiningState = {
    ...state,
    mine: {
      ...state.mine,
      ownedMiners: state.mine.ownedMiners.map((m) => (m.tierId === miner.tierId ? miner : m)),
    },
  };
  const sold = sellMinerOre(withMiner, content, miner.tierId);
  // 062 §4.3: nothing sellable → the SAME reference flows through untouched
  // (no phantom emptying of the backpack); otherwise the post-sell miner
  // keeps its fuel-bound entries via the shared retention filter.
  if (sold === withMiner) return { state, miner };
  return { state: sold, miner: { ...miner, inventory: retainedFuelBound(miner.inventory, content) } };
}

export function tickMiner(
  state: MiningState,
  miner: OwnedMinerState,
  nowMs: number,
  content: MiningContent,
): { state: MiningState; miner: OwnedMinerState } {
  if (nowMs <= miner.lastSwingMs) return { state, miner };
  const modifiers = automationModifiers(state, content);
  const advanced = advanceRobotMiner(miner, nowMs - miner.lastSwingMs, content, modifiers);
  return maybeAutoSell(state, advanced, content, modifiers);
}

/**
 * Offline catch-up — 061: a one-line delegation to `tickMiner`. Both
 * entries route through the shared fill core's uniform cap guard, so the
 * 8-h cap lives in exactly ONE place. The entry-level cap line was
 * DELETED: keeping it double-pays (research R5 — the core would consume
 * only the pre-capped window and leak the real remainder to the first
 * online tick, which credits another full window). Public name stable for
 * `loadGame`'s per-miner loop (storage.ts).
 */
export function offlineCatchUpMiner(
  state: MiningState,
  miner: OwnedMinerState,
  nowMs: number,
  content: MiningContent,
): { state: MiningState; miner: OwnedMinerState } {
  return tickMiner(state, miner, nowMs, content);
}

/**
 * The retained fuel-bound entries (062 §4, contracts/fuel-bound-sell.md) —
 * ONE shared filter for `sellMinerOre` and `maybeAutoSell`: keeps every
 * fuel-bound entry as-is, drops every non-fuel entry. No new abstraction
 * (Ponytail rung 6); the string of any ore id appears in NO engine file.
 */
function retainedFuelBound(
  inventory: Record<string, Decimal>,
  content: MiningContent,
): Record<string, Decimal> {
  const kept: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    if (ore.fuelBound && inventory[ore.id]) kept[ore.id] = inventory[ore.id];
  }
  return kept;
}

/**
 * Expected credits from selling a robot's backpack at CURRENT market
 * prices — the Sell-button preview in `AutoMinerCard` and the exact math
 * behind `sellMinerOre`. Same pricing path as `economy.sellAll`/`sellOre`
 * (`state.market.prices`, settled by the store before dispatch). 062 §4.1:
 * fuel-bound channels are SKIPPED (one pricing path drives both the
 * preview and the sell gain). Pure, clock-free; ZERO for an unknown miner.
 */
export function minerBackpackValue(
  state: MiningState,
  content: MiningContent,
  minerTierId: string,
): Decimal {
  const miner = state.mine.ownedMiners.find((m) => m.tierId === minerTierId);
  if (!miner) return ZERO;
  let value = ZERO;
  for (const ore of content.oreTypes) {
    if (ore.fuelBound) continue; // 062: fuel-bound coal contributes no value
    const balance = miner.inventory[ore.id];
    if (!balance) continue;
    value = value.add(balance.mul(state.market.prices[ore.id] ?? ZERO));
  }
  return value;
}

/**
 * 024 owner override (2026-12-17) — REPLACES the manual Collect: SELL a
 * robot's carried ore. Converts every SELLABLE entry into credits at the
 * current market prices; 062 §4.2: fuel-bound entries are RETAINED as-is
 * (coal is generator fuel — never sold), the non-fuel entries drop. The
 * player backpack is never involved (no headroom clamp, no ore transfer).
 *
 * No-op by reference when the miner is unknown or nothing is sellable
 * (empty backpack; a coal-only backpack; pathological all-zero prices).
 * The store settles the market BEFORE dispatching (settle-then-sell
 * BINDING ordering, mirrors `sellAll`/`sellOre`). Pure: no clock, no RNG
 * (Constitution IV).
 */
export function sellMinerOre(
  state: MiningState,
  content: MiningContent,
  minerTierId: string,
): MiningState {
  const minerIdx = state.mine.ownedMiners.findIndex((m) => m.tierId === minerTierId);
  if (minerIdx < 0) return state;
  const gain = minerBackpackValue(state, content, minerTierId);
  if (gain.lte(ZERO)) return state;
  const ownedMiners = [...state.mine.ownedMiners];
  ownedMiners[minerIdx] = {
    ...ownedMiners[minerIdx],
    inventory: retainedFuelBound(ownedMiners[minerIdx].inventory, content),
  };
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.add(gain),
      ownedMiners,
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