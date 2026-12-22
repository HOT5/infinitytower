/**
 * Store wiring (state layer): holds the single MiningState, dispatches pure
 * action reducers, and notifies subscribers. Framework-agnostic — the UI
 * binds via `subscribe` / `getState` (React `useSyncExternalStore`).
 *
 * MVP has no idle accumulation (`tick` is a no-op; research §R8 — the seam
 * is kept for Tier 1 automation but App.tsx does not schedule it today).
 * Every state change comes from a player action.
 *
 * Action union (FR-001/008/009/011/030):
 *   - `swing`        — extract from the active site via the pure resolver
 *   - `sellAll`      — settle market first, then convert all ore at current prices
 *   - `craftPickaxe` — 028: consume recipe materials, append the tier to owned
 *   - `repairPickaxe`— 028: flat repair cost restores the tier's durability
 *   - `settleMarket` — UI heartbeat (rAF cross-zero) catches the price grid up
 *   - `tick`         — reserved for Tier 1 automation; currently no-op
 *   - `reset`        — clear save + re-seed a fresh starter mine
 *
 * The store reducer is the seam where UI intents meet pure engine functions:
 * it enriches the bare `swing` intent with the equipped-pickaxe id and the
 * active site's node-type id (both looked up from state + content) so the
 * resolver's signature stays `(action, site, content, rng)`.
 *
 * Settle-then-sell ordering (BINDING, R8 + contracts/market.md §4):
 * `sellAll` calls `settleMarket(state, content, Date.now())` FIRST, then
 * `economy.sellAll(settled, content)`. `economy.sellAll` itself is
 * clock-free — moving the settle step here keeps the economy reducer
 * pure (Constitution IV).
 */
import { content } from "../content";
import { buyResearchNode, convertCreditsToResearch, researchYieldFactor } from "../engine/research";
import {
  backpackUpgradeLevel,
  buyBackpackUpgrade,
  computeRefreshCost,
  craftPickaxe,
  repairPickaxe,
  sellAll,
  sellOre,
} from "../engine/economy";
import { settleMarket } from "../engine/market";
import { queueBatch, sellBar, sellBars, settleFurnace, upgradeFurnace } from "../engine/furnace";
import { resolve, type MiningAction } from "../engine/mining/resolver";
import { applyWear } from "../engine/mining/toolWear";
import { backpackHeadroom, depositUpToCapacity } from "../engine/mining/backpack";
import { veinMaterialIds } from "../engine/mining/veins";
import type { MiningState, SiteState } from "../engine/model";
import { ADMIN_ENABLED } from "../lib/admin";
import type { Decimal } from "../lib/decimal";
import { ZERO, d } from "../lib/decimal";
import { assignMinerShaft, buyMinerUpgrade, sellMinerOre, tickMiner } from "../engine/autoMiner";
import { xpForLevel } from "../engine/mining/xp";
import { buyAutomationUpgrade, prestige } from "../engine/prestige";
import { createInitialMiningState, refreshMineRuntimeState } from "../engine/state";
import {
  exportSave as exportSaveString,
  importSave as importSaveString,
  loadGame,
  resetGame,
  saveGame,
  startAutosave,
} from "../engine/save/storage";
import { pushCloudSave } from "../lib/cloudSave";

export type Action =
  | { type: "swing" }
  | { type: "sellAll" }
  | { type: "sellOre"; oreId: string }
  | { type: "craftPickaxe"; tierId: string }
  | { type: "repairPickaxe"; tierId: string }
  | { type: "equipPickaxe"; pickaxeId: string }
  | { type: "buyBackpackUpgrade"; upgradeId: string }
  | { type: "refreshMine" }
  | { type: "setActiveShaft"; shaftId: string }
  | { type: "settleMarket"; nowMs: number }
  | { type: "tick"; nowMs: number }
  | { type: "buyAutoMiner" }
  | { type: "buyMinerUpgrade"; minerTierId: string; upgradeId: string }
  | { type: "assignMinerShaft"; minerTierId: string; shaftId: string | null }
  | { type: "sellMiner"; minerTierId: string }
  | { type: "queueBatch"; recipeId: string }
  | { type: "sellBars" }
  | { type: "sellBar"; barId: string }
  | { type: "upgradeFurnace" }
  | { type: "convertCreditsToResearch" }
  | { type: "buyResearchNode"; nodeId: string }
  | { type: "prestige" }
  | { type: "buyAutomationUpgrade"; upgradeId: string }
  | { type: "adminGrant"; grant: AdminGrant }
  | { type: "reset" };

/**
 * Dev-only grant intents (owner request — Settings admin panel; gated by
 * src/lib/admin.ts). Every kind mutates existing state fields only — no
 * save-schema change. Amounts are native numbers (bounded click
 * counts, R9); the reducer converts them to Decimal immediately (Principle III).
 * Grants intentionally bypass purchase costs AND the backpack capacity clamp
 * (a dev tool must be able to hand out anything in one click).
 */
export type AdminGrant =
  | { kind: "credits"; amount: number }
  | { kind: "ore"; oreId: string; amount: number }
  | { kind: "pickaxe"; pickaxeId: string }
  | { kind: "miner"; minerTierId: string }
  | { kind: "minerUpgrade"; minerTierId: string; upgradeId: string; amount: number }
  | { kind: "backpackUpgrade"; upgradeId: string; amount: number }
  | { kind: "bars"; barId: string; amount: number }
  | { kind: "xp"; level: number }
  | { kind: "unlockShafts" };

type Listener = () => void;

export interface Store {
  getState(): MiningState;
  subscribe(listener: Listener): () => void;
  dispatch(action: Action): void;
  /** Encode the current save as a portable string. */
  exportSave(): string;
  /** Load state from a portable save string; persists and notifies on success. */
  importSave(text: string): void;
  /** Start autosave. Returns a disposer that persists a final snapshot. */
  start(): () => void;
  /** Set the Telegram user ID for cloud save. Call before start(). */
  setTelegramId(id: number | null): void;
  /** Push current save to cloud. Returns true on success. */
  cloudSave(): Promise<boolean>;
  /** Epoch ms of last successful cloud push, or null if never synced. */
  getLastCloudSyncMs(): number | null;
}

/** Pick the first (MVP: only) site of the active mine in deterministic order. */
function activeSiteId(state: MiningState): string {
  const activeShaftId = state.mine.activeShaftId ?? state.mine.activeMineId;
  const mine = content.mines.find((m) => m.id === activeShaftId);
  if (!mine || mine.sites.length === 0) {
    throw new Error(`active shaft "${activeShaftId}" has no sites`);
  }
  return mine.sites[0].id;
}

/** Look up the SiteDef (for nodeTypeId) for a given site id under the active mine. */
function siteNodeTypeId(state: MiningState, siteId: string): string {
  const activeShaftId = state.mine.activeShaftId ?? state.mine.activeMineId;
  const mine = content.mines.find((m) => m.id === activeShaftId);
  const def = mine?.sites.find((s) => s.id === siteId);
  if (!def) throw new Error(`site "${siteId}" missing from active mine`);
  return def.nodeTypeId;
}

/**
 * Pickaxe ids the player has EVER OWNED (owner decision 2026-12-16): shaft
 * unlocks key off this set, not the equipped pickaxe. The equipped id is
 * always counted even if a hand-edited save lists it nowhere else.
 */
function ownedPickaxeIdSet(state: MiningState): Set<string> {
  const owned = new Set(state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId]);
  owned.add(state.mine.equippedPickaxeId);
  return owned;
}

function isUnlockSatisfied(state: MiningState, shaftId: string): boolean {
  const shaft = content.mines.find((m) => m.id === shaftId);
  const rule = shaft?.unlockRule;
  if (!rule) return true;
  if (rule.kind === "credits-earned") return state.mine.credits.gte(rule.threshold);
  if (rule.kind === "pickaxe-tier") return ownedPickaxeIdSet(state).has(rule.threshold);
  const extracted = Object.values(state.mine.inventory).reduce((a, x) => a.add(x), ZERO);
  return extracted.gte(rule.threshold);
}

export function evaluateShaftUnlocks(state: MiningState): MiningState {
  const unlocked = new Set(state.mine.unlockedShaftIds ?? [content.tuning.starterMineId]);
  unlocked.add(content.tuning.starterMineId);
  for (const shaft of content.mines) {
    if (isUnlockSatisfied(state, shaft.id)) unlocked.add(shaft.id);
  }
  const unlockedShaftIds = content.mines.map((m) => m.id).filter((id) => unlocked.has(id));
  const activeShaftId = unlocked.has(state.mine.activeShaftId)
    ? state.mine.activeShaftId
    : content.tuning.starterMineId;
  if (
    activeShaftId === state.mine.activeShaftId &&
    unlockedShaftIds.join("|") === (state.mine.unlockedShaftIds ?? []).join("|")
  ) {
    return state;
  }
  return {
    ...state,
    mine: {
      ...state.mine,
      activeShaftId,
      activeMineId: activeShaftId,
      unlockedShaftIds,
    },
  };
}

export interface ShaftSelectorItem {
  id: string;
  displayName: string;
  locked: boolean;
  richnessTier: string;
  dominantOreIds: string[];
  unlockHint?: string;
}

export interface MineOreRow {
  id: string;
  displayName: string;
  hardnessTier: number;
  densityTier: number;
  remaining: Decimal;
  eligible: boolean;
}

export function selectActiveMineOreRows(state: MiningState): MineOreRow[] {
  const mine = content.mines.find((m) => m.id === state.mine.activeMineId);
  const site = mine ? state.mine.sites[mine.sites[0].id] : undefined;
  const nodeType = mine ? content.nodeTypes.find((n) => n.id === mine.sites[0].nodeTypeId) : undefined;
  const pickaxe = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  if (!mine || !site || !nodeType || !pickaxe) return [];
  // 025: the row universe is the union of the shaft's vein material ids (was:
  // regenMix keys). Output shape + UI components unchanged (FR-011).
  const veinOreIds = new Set(veinMaterialIds(nodeType.veins));
  return content.oreTypes
    .filter((ore) => veinOreIds.has(ore.id))
    .map((ore) => ({
      id: ore.id,
      displayName: ore.displayName,
      hardnessTier: ore.hardnessTier,
      densityTier: ore.densityTier,
      remaining: site.remaining[ore.id] ?? ZERO,
      eligible:
        pickaxe.maxHardnessTier >= ore.hardnessTier &&
        pickaxe.maxDensityTier >= ore.densityTier,
    }));
}

export function isMineDepleted(state: MiningState, mineId: string): boolean {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return false;
  const pickaxe = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  if (!pickaxe) return false;
  let total = ZERO;
  for (const site of mine.sites) {
    const runtime = state.mine.sites[site.id];
    if (!runtime) continue;
    for (const [oreId, remaining] of Object.entries(runtime.remaining)) {
      const ore = content.oreTypes.find((o) => o.id === oreId);
      if (!ore) continue;
      if (pickaxe.maxHardnessTier >= ore.hardnessTier && pickaxe.maxDensityTier >= ore.densityTier) {
        total = total.add(remaining);
      }
    }
  }
  return total.lte(0);
}

export function selectRefreshQuote(state: MiningState, mineId = state.mine.activeMineId) {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return { canRefresh: false, affordable: false, cost: ZERO, reason: "unknown-mine" as const };
  const depleted = isMineDepleted(state, mineId);
  const cost = computeRefreshCost(content, mineId);
  const affordable = state.mine.credits.gte(cost);
  if (!depleted) return { canRefresh: false, affordable, cost, reason: "not-depleted" as const };
  if (!affordable) return { canRefresh: false, affordable: false, cost, reason: "insufficient-funds" as const };
  return { canRefresh: true, affordable: true, cost, reason: "ready" as const };
}

export function selectShaftSelectorItems(state: MiningState): ShaftSelectorItem[] {
  const unlocked = new Set(state.mine.unlockedShaftIds);
  return content.mines.map((shaft) => ({
    id: shaft.id,
    displayName: shaft.displayName,
    locked: !unlocked.has(shaft.id),
    richnessTier: shaft.summary.richnessTier,
    dominantOreIds: shaft.summary.dominantOreIds,
    unlockHint: shaft.summary.unlockHint,
  }));
}

/**
 * Pure swing reducer (023): BLOCKED when headroom is zero — the same state
 * reference is returned, so no vein is spent and no RNG is consumed. With
 * partial headroom the swing resolves and the deposit clamps: excess over
 * headroom is CUT.
 */
function reduceSwing(state: MiningState): MiningState {
  if (backpackHeadroom(state.mine.backpackCapacity, state.mine.inventory).lte(ZERO)) return state;
  const siteId = activeSiteId(state);
  const site = state.mine.sites[siteId];
  if (!site) throw new Error(`site "${siteId}" missing from state.mine.sites`);
  const action: MiningAction = {
    kind: "swing",
    equippedPickaxeId: state.mine.equippedPickaxeId,
    siteNodeTypeId: siteNodeTypeId(state, siteId),
    mineId: state.mine.activeShaftId ?? state.mine.activeMineId,
    // 028: the equipped tool's live durability (undefined = full hits).
    toolDurability: state.mine.pickaxeDurability?.[state.mine.equippedPickaxeId],
    // 030: researched extraction-bonus product (research R7: robots bypass this).
    researchYieldFactor: researchYieldFactor(state.mine.research, content),
  };
  const result = resolve(action, site, content, state.rng);
  // 036 (contracts/mining-xp.md §1, research R4): mining XP accrues on the
  // EXTRACTED units — scale × Σ yields over all channels (the existing
  // sumDecimalMap idiom). `result.yields` are post tool-effects / per-channel
  // clamp / researchBonus; a backpack-headroom CUT does not reduce XP (units
  // were extracted). Player-only BY CONSTRUCTION: robots never call
  // `reduceSwing` (FR-009 — zero new gating code); a blocked swing returned
  // above and never reaches here. Zero RNG draws added; resolver untouched.
  const minedUnits = Object.values(result.yields).reduce((a, x) => a.add(x), ZERO);
  const miningXp = (state.mine.miningXp ?? ZERO).add(
    content.tuning.miningXpPerUnit.mul(minedUnits),
  );
  // Build adds in authored oreTypes order → deterministic headroom allocation.
  const adds: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) adds[ore.id] = result.yields[ore.id] ?? ZERO;
  const inventory = depositUpToCapacity(
    state.mine.inventory,
    adds,
    state.mine.backpackCapacity,
  );
  const sites: Record<string, SiteState> = {
    ...state.mine.sites,
    [siteId]: result.nextSite,
  };
  const next = evaluateShaftUnlocks({
    ...state,
    rng: result.rng,
    mine: { ...state.mine, inventory, sites, miningXp },
  });
  // 059 (contracts/durability-drain-timing.md §2): wear the EQUIPPED tool
  // ONLY when this swing mined a block out — `applyWear` math unchanged,
  // trigger changed (028 wore per swing). Player-only BY CONSTRUCTION
  // (FR-006 — robots never route through `reduceSwing`); a backpack-blocked
  // swing already returned above and never reaches here; a backpack CUT or
  // clamped-yield break still drains (the block was mined out — same
  // rationale as the 036 XP above).
  return result.blockBroken ? applyWear(next, content) : next;
}

/**
 * Pure admin-grant reducer (dev-only; the store dispatch drops `adminGrant`
 * entirely unless ADMIN_ENABLED). Mirrors the purchase reducers' reject
 * paths (same-reference no-ops on unknown ids / already-owned / max level)
 * minus the credit costs. No RNG, no clock, no vein — pure state edits.
 */
function reduceAdminGrant(state: MiningState, grant: AdminGrant): MiningState {
  switch (grant.kind) {
    case "credits":
      return { ...state, mine: { ...state.mine, credits: state.mine.credits.add(d(grant.amount)) } };
    case "ore": {
      if (!content.oreTypes.some((o) => o.id === grant.oreId)) return state;
      return {
        ...state,
        mine: {
          ...state.mine,
          inventory: {
            ...state.mine.inventory,
            [grant.oreId]: (state.mine.inventory[grant.oreId] ?? ZERO).add(d(grant.amount)),
          },
        },
      };
    }
    case "pickaxe": {
      const tier = content.pickaxes.find((p) => p.id === grant.pickaxeId);
      if (!tier) return state;
      if (ownedPickaxeIdSet(state).has(grant.pickaxeId)) return state;
      const owned = [...(state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId]), grant.pickaxeId];
      // Ownership drives shaft unlock rules — re-evaluate so granting a
      // pickaxe-tier unlock opens its shaft immediately.
      return evaluateShaftUnlocks({
        ...state,
        mine: {
          ...state.mine,
          ownedPickaxeIds: owned,
          // 028: granted tools start at FULL durability.
          pickaxeDurability: {
            ...state.mine.pickaxeDurability,
            [grant.pickaxeId]: tier.durabilityMax,
          },
        },
      });
    }
    case "miner": {
      const tier = content.autoMiners.find((t) => t.id === grant.minerTierId);
      if (!tier || state.mine.ownedMiners.some((m) => m.tierId === grant.minerTierId)) return state;
      return {
        ...state,
        mine: {
          ...state.mine,
          ownedMiners: [
            ...state.mine.ownedMiners,
            // Same instance shape `buyAutoMiner` seeds: empty robot backpack
            // (024 FR-013), idle shaft.
            { tierId: tier.id, assignedShaftId: null, upgradeLevels: {}, lastSwingMs: state.lastTick, inventory: {} },
          ],
        },
      };
    }
    case "minerUpgrade": {
      const minerIdx = state.mine.ownedMiners.findIndex((m) => m.tierId === grant.minerTierId);
      if (minerIdx < 0) return state;
      const miner = state.mine.ownedMiners[minerIdx];
      const upgrade = content.autoMiners
        .find((t) => t.id === grant.minerTierId)
        ?.upgrades.find((u) => u.id === grant.upgradeId);
      if (!upgrade) return state;
      const current = miner.upgradeLevels[upgrade.id] ?? 0;
      const level = Math.min(current + grant.amount, upgrade.maxLevel);
      if (level === current) return state;
      const ownedMiners = [...state.mine.ownedMiners];
      ownedMiners[minerIdx] = { ...miner, upgradeLevels: { ...miner.upgradeLevels, [upgrade.id]: level } };
      return { ...state, mine: { ...state.mine, ownedMiners } };
    }
    case "backpackUpgrade": {
      const def = content.backpackUpgrades.find((u) => u.id === grant.upgradeId);
      if (!def) return state;
      const level = backpackUpgradeLevel(state, content, grant.upgradeId);
      if (level >= def.maxLevel) return state;
      const added = Math.min(grant.amount, def.maxLevel - level);
      return {
        ...state,
        mine: {
          ...state.mine,
          backpackCapacity: state.mine.backpackCapacity.add(def.capacityDelta.mul(d(added))),
        },
      };
    }
    case "bars": {
      // 029: dev convenience — mirrors the ore grant (same-reference reject
      // on unknown bar id).
      if (!content.bars.some((b) => b.id === grant.barId)) return state;
      const bars = state.mine.bars ?? {};
      return {
        ...state,
        mine: {
          ...state.mine,
          bars: { ...bars, [grant.barId]: (bars[grant.barId] ?? ZERO).add(d(grant.amount)) },
        },
      };
    }
    case "xp": {
      return { ...state, mine: { ...state.mine, miningXp: xpForLevel(grant.level) } };
    }
    case "unlockShafts": {
      const unlockedShaftIds = content.mines.map((m) => m.id);
      if (unlockedShaftIds.join("|") === (state.mine.unlockedShaftIds ?? []).join("|")) return state;
      return { ...state, mine: { ...state.mine, unlockedShaftIds } };
    }
  }
}

/**
 * Dispatch reducer. v6 wires:
 *   - `sellAll`        → settle first, then economy.sellAll (BINDING ordering)
 *   - `settleMarket`   → catch up the periodic-market price grid (UI heartbeat)
 * `tick` remains a no-op (research §R8).
 */
export function reduceAction(state: MiningState, action: Action): MiningState {
  switch (action.type) {
    case "swing":
      return reduceSwing(state);
    case "sellAll": {
      // Settle-then-sell: ensures the player always sells at the most-recent
      // tick's prices, never at the stale ones from the last interaction.
      const settled = settleMarket(state, content, Date.now());
      return evaluateShaftUnlocks(sellAll(settled, content));
    }
    case "sellOre": {
      const settled = settleMarket(state, content, Date.now());
      return evaluateShaftUnlocks(sellOre(settled, content, action.oreId));
    }
    case "craftPickaxe":
      // Ownership drives shaft unlock rules — re-evaluate so crafting a
      // pickaxe-tier unlock opens its shaft immediately.
      return evaluateShaftUnlocks(craftPickaxe(state, content, action.tierId));
    case "repairPickaxe":
      return repairPickaxe(state, content, action.tierId);
    case "equipPickaxe": {
      // Free switch between already-owned pickaxes. Unlocks never re-evaluate:
      // they key off ownership (which equip does not change), and mining
      // thresholds + the auto-miner keep reading equippedPickaxeId.
      if (!content.pickaxes.some((p) => p.id === action.pickaxeId)) return state;
      if (!ownedPickaxeIdSet(state).has(action.pickaxeId)) return state;
      if (state.mine.equippedPickaxeId === action.pickaxeId) return state;
      return {
        ...state,
        mine: { ...state.mine, equippedPickaxeId: action.pickaxeId },
      };
    }
    case "buyBackpackUpgrade":
      return buyBackpackUpgrade(state, content, action.upgradeId);
    case "refreshMine": {
      const mineId = state.mine.activeMineId;
      const quote = selectRefreshQuote(state, mineId);
      if (!quote.canRefresh) return state;
      const refreshed = refreshMineRuntimeState(state, content, mineId);
      return {
        ...refreshed,
        mine: {
          ...refreshed.mine,
          credits: refreshed.mine.credits.sub(quote.cost),
          lastRefreshCostByMine: {
            ...(refreshed.mine.lastRefreshCostByMine ?? {}),
            [mineId]: quote.cost,
          },
        },
      };
    }
    case "setActiveShaft": {
      if (!(state.mine.unlockedShaftIds ?? []).includes(action.shaftId)) return state;
      if (state.mine.activeShaftId === action.shaftId) return state;
      return {
        ...state,
        mine: {
          ...state.mine,
          activeShaftId: action.shaftId,
          activeMineId: action.shaftId,
        },
      };
    }
    case "settleMarket":
      // UI rAF heartbeat (MarketPanel) calls this when the countdown crosses
      // zero. Pure: identical to load-time settle, just at a different clock.
      return settleMarket(state, content, action.nowMs);
    case "tick": {
      let next = { ...state, lastTick: action.nowMs };
      for (const miner of state.mine.ownedMiners) {
        const result = tickMiner(next, miner, action.nowMs, content);
        next = result.state;
        // update the miner's lastSwingMs in the ownedMiners array
        next = {
          ...next,
          mine: {
            ...next.mine,
            ownedMiners: next.mine.ownedMiners.map((m) =>
              m.tierId === result.miner.tierId ? result.miner : m,
            ),
          },
        };
      }
      // 029: ONE line — live furnace progress rides the existing rAF tick,
      // alongside the miner fan-out (contract furnace-engine.md §6).
      return settleFurnace(next, content, action.nowMs);
    }
    case "buyAutoMiner": {
      const ownedIds = new Set(state.mine.ownedMiners.map((m) => m.tierId));
      const next = content.autoMiners.find(
        (t) => !ownedIds.has(t.id) && (!t.prereqTierId || ownedIds.has(t.prereqTierId)),
      );
      if (!next || state.mine.credits.lt(next.cost)) return state;
      return {
        ...state,
        mine: {
          ...state.mine,
          credits: state.mine.credits.sub(next.cost),
          ownedMiners: [
            ...state.mine.ownedMiners,
            // 024 FR-013: a newly purchased robot starts with an empty backpack.
            { tierId: next.id, assignedShaftId: null, upgradeLevels: {}, lastSwingMs: state.lastTick, inventory: {} },
          ],
        },
      };
    }
    case "buyMinerUpgrade":
      return buyMinerUpgrade(state, content, action.minerTierId, action.upgradeId);
    case "assignMinerShaft":
      return assignMinerShaft(state, content, action.minerTierId, action.shaftId);
    case "sellMiner": {
      // 024 owner override (2026-12-17): SELL the robot backpack — settle-then-sell
      // (BINDING ordering, mirrors sellAll/sellOre): carried ore converts to credits
      // at current market prices and the robot backpack empties. The player backpack
      // is never involved.
      const settled = settleMarket(state, content, Date.now());
      return evaluateShaftUnlocks(sellMinerOre(settled, content, action.minerTierId));
    }
    case "queueBatch": {
      // 029: the ONLY clock read for the furnace path — Date.now() feeds the
      // pending stamp via the next settle. `queueSeq` comes from the queue
      // state itself (contract §3 binding); the engine never reads a clock.
      return queueBatch(
        state,
        content,
        action.recipeId,
        (state.mine.furnace?.queue.length ?? 0) + 1,
        Date.now(),
      );
    }
    case "sellBars":
      return sellBars(state, content);
    case "sellBar":
      // No settle step — bar prices are the fixed authored price (FR-007);
      // the settle-then-sell ordering above exists only for dynamic ore prices.
      return sellBar(state, content, action.barId);
    case "upgradeFurnace":
      return upgradeFurnace(state, content);
    case "convertCreditsToResearch":
      // 030: player-driven conversion only — no tick/settle wiring (data-model §4).
      return convertCreditsToResearch(state, content);
    case "buyResearchNode":
      return buyResearchNode(state, content, action.nodeId);
    case "prestige":
      return prestige(state);
    case "buyAutomationUpgrade":
      return buyAutomationUpgrade(state, content, action.upgradeId);
    case "adminGrant":
      // Double gate: the UI never renders the panel off-localhost/off-dev
      // (src/lib/admin.ts), and any stray dispatch is dropped here.
      if (!ADMIN_ENABLED) return state;
      return reduceAdminGrant(state, action.grant);
    default:
      return state;
  }
}

export function createStore(): Store {
  let state: MiningState = loadGame(content, Date.now());
  const listeners = new Set<Listener>();
  let telegramId: number | null = null;
  let lastCloudSyncMs: number | null = null;

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const dispatch = (action: Action): void => {
    if (action.type === "reset") {
      resetGame();
      state = createInitialMiningState(content, Date.now());
      emit();
      return;
    }
    const next = reduceAction(state, action);
    if (next !== state) {
      state = next;
      emit();
    }
  };

  const cloudSave = async (): Promise<boolean> => {
    if (telegramId === null) return false;
    const now = Date.now();
    const ok = await pushCloudSave(telegramId, exportSaveString(state), now);
    if (ok) lastCloudSyncMs = now;
    return ok;
  };

  const start = (): (() => void) => {
    // ponytail: fire-and-forget cloudPush; failures are logged inside pushCloudSave
    const cloudPush = telegramId !== null ? () => { void cloudSave(); } : undefined;
    const stopAutosave = startAutosave(() => state, cloudPush);
    return () => {
      stopAutosave();
      saveGame(state, Date.now());
      if (cloudPush) cloudPush();
    };
  };

  return {
    getState: () => state,
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch,
    exportSave: () => exportSaveString(state),
    importSave: (text: string) => {
      state = importSaveString(text, content);
      saveGame(state, Date.now());
      emit();
    },
    start,
    setTelegramId: (id) => { telegramId = id; },
    cloudSave,
    getLastCloudSyncMs: () => lastCloudSyncMs,
  };
}

/** App-wide singleton store. */
export const store = createStore();
