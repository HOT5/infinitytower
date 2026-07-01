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
 *   - `buyUpgrade`   — spend credits to switch equipped pickaxe one tier up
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
import { buyUpgrade, computeRefreshCost, sellAll, sellOre } from "../engine/economy";
import { settleMarket } from "../engine/market";
import { resolve, type MiningAction } from "../engine/mining/resolver";
import { computePlayerStats, type PlayerStats } from "../engine/mining/stats";
import type { MiningState, SiteState } from "../engine/model";
import type { Decimal } from "../lib/decimal";
import { ZERO, d } from "../lib/decimal";
import { assignMinerShaft, buyMinerUpgrade, tickMiner } from "../engine/autoMiner";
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
  | { type: "buyUpgrade" }
  | { type: "refreshMine" }
  | { type: "setActiveShaft"; shaftId: string }
  | { type: "settleMarket"; nowMs: number }
  | { type: "tick"; nowMs: number }
  | { type: "buyAutoMiner" }
  | { type: "buyMinerUpgrade"; minerTierId: string; upgradeId: string }
  | { type: "assignMinerShaft"; minerTierId: string; shaftId: string | null }
  | { type: "buyStatUpgrade"; upgradeId: string }
  | { type: "reset" };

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

function isUnlockSatisfied(state: MiningState, shaftId: string): boolean {
  const shaft = content.mines.find((m) => m.id === shaftId);
  const rule = shaft?.unlockRule;
  if (!rule) return true;
  if (rule.kind === "credits-earned") return state.mine.credits.gte(rule.threshold);
  if (rule.kind === "pickaxe-tier") return state.mine.equippedPickaxeId === rule.threshold;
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

/** Effective player stats (base + equipped pickaxe + stat upgrades) — 022. */
export function selectPlayerStats(state: MiningState): PlayerStats {
  return computePlayerStats(content, {
    equippedPickaxeId: state.mine.equippedPickaxeId,
    statUpgradeLevels: state.mine.statUpgradeLevels ?? {},
  });
}

/** Pure base stats (no equipped pickaxe, no upgrades) — the stat-table baseline. */
export function selectBaseStats(): PlayerStats {
  return computePlayerStats(content, { equippedPickaxeId: "", statUpgradeLevels: {} });
}

/** Effective stats if `pickaxeId` were equipped, keeping current stat upgrades
 *  — powers the "Next Upgrade" before-buy preview. */
export function selectStatsWithPickaxe(state: MiningState, pickaxeId: string): PlayerStats {
  return computePlayerStats(content, {
    equippedPickaxeId: pickaxeId,
    statUpgradeLevels: state.mine.statUpgradeLevels ?? {},
  });
}

/** Short label for a stat key, used by upgrade effect strings + the stat table. */
export const STAT_LABELS: Record<string, string> = {
  hitPower: "hit power",
  yieldMin: "min yield",
  yieldMax: "max yield",
  luck: "luck",
  hardnessCap: "hardness",
  densityCap: "density",
};

/** Next-level cost of a stat upgrade at a given current level. */
export function statUpgradeCost(baseCost: Decimal, costGrowth: number, level: number): Decimal {
  return baseCost.mul(d(Math.pow(costGrowth, level)));
}

/** Purchase one level of a non-pickaxe stat upgrade (022 FR-012). No-op when
 *  unknown, maxed, or unaffordable (reference-equal return preserves the store
 *  no-emit contract). */
export function buyStatUpgrade(state: MiningState, upgradeId: string): MiningState {
  const def = content.statUpgrades.find((u) => u.id === upgradeId);
  if (!def) return state;
  const level = state.mine.statUpgradeLevels[upgradeId] ?? 0;
  if (level >= def.maxLevel) return state;
  const cost = statUpgradeCost(def.baseCost, def.costGrowth, level);
  if (state.mine.credits.lt(cost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(cost),
      statUpgradeLevels: { ...state.mine.statUpgradeLevels, [upgradeId]: level + 1 },
    },
  };
}

export interface StatUpgradeRow {
  id: string;
  displayName: string;
  /** e.g. "+0.1 luck / level" or "+10% max yield / level". */
  effect: string;
  level: number;
  maxLevel: number;
  /** Next-level cost, or null when maxed. */
  nextCost: Decimal | null;
  maxed: boolean;
  affordable: boolean;
}

export function selectStatUpgradeRows(state: MiningState): StatUpgradeRow[] {
  return content.statUpgrades.map((up) => {
    const level = state.mine.statUpgradeLevels[up.id] ?? 0;
    const maxed = level >= up.maxLevel;
    const nextCost = maxed ? null : statUpgradeCost(up.baseCost, up.costGrowth, level);
    const label = STAT_LABELS[up.stat] ?? up.stat;
    const per = up.op === "pct" ? `+${up.valuePerLevel.mul(100).toNumber()}%` : `+${up.valuePerLevel.toNumber()}`;
    return {
      id: up.id,
      displayName: up.displayName,
      effect: `${per} ${label} / level`,
      level,
      maxLevel: up.maxLevel,
      nextCost,
      maxed,
      affordable: nextCost !== null && state.mine.credits.gte(nextCost),
    };
  });
}

export function selectActiveMineOreRows(state: MiningState): MineOreRow[] {
  const mine = content.mines.find((m) => m.id === state.mine.activeMineId);
  const site = mine ? state.mine.sites[mine.sites[0].id] : undefined;
  const nodeType = mine ? content.nodeTypes.find((n) => n.id === mine.sites[0].nodeTypeId) : undefined;
  const stats = selectPlayerStats(state);
  if (!mine || !site || !nodeType) return [];
  return content.oreTypes
    .filter((ore) => nodeType.regenMix[ore.id])
    .map((ore) => ({
      id: ore.id,
      displayName: ore.displayName,
      hardnessTier: ore.hardnessTier,
      densityTier: ore.densityTier,
      remaining: site.remaining[ore.id] ?? ZERO,
      eligible:
        stats.hardnessCap >= ore.hardnessTier &&
        stats.densityCap >= ore.densityTier,
    }));
}

export function isMineDepleted(state: MiningState, mineId: string): boolean {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return false;
  const stats = selectPlayerStats(state);
  let total = ZERO;
  for (const site of mine.sites) {
    const runtime = state.mine.sites[site.id];
    if (!runtime) continue;
    for (const [oreId, remaining] of Object.entries(runtime.remaining)) {
      const ore = content.oreTypes.find((o) => o.id === oreId);
      if (!ore) continue;
      if (stats.hardnessCap >= ore.hardnessTier && stats.densityCap >= ore.densityTier) {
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
 * Pure swing reducer — calls resolver and folds per-channel yields into
 * inventory. v6: every authored ore channel gets its `result.yields[c]`
 * added to `state.mine.inventory[c]` (the resolver guarantees every authored
 * key is present in `yields` via `Object.fromEntries(...oreTypes...)`).
 */
function reduceSwing(state: MiningState): MiningState {
  const siteId = activeSiteId(state);
  const site = state.mine.sites[siteId];
  if (!site) throw new Error(`site "${siteId}" missing from state.mine.sites`);
  const action: MiningAction = {
    kind: "swing",
    stats: computePlayerStats(content, {
      equippedPickaxeId: state.mine.equippedPickaxeId,
      statUpgradeLevels: state.mine.statUpgradeLevels ?? {},
    }),
    siteNodeTypeId: siteNodeTypeId(state, siteId),
    mineId: state.mine.activeShaftId ?? state.mine.activeMineId,
  };
  const result = resolve(action, site, content, state.rng);
  const inventory: Record<string, Decimal> = { ...state.mine.inventory };
  for (const ore of content.oreTypes) {
    const prev = inventory[ore.id] ?? ZERO;
    const add = result.yields[ore.id] ?? ZERO;
    inventory[ore.id] = prev.add(add);
  }
  const sites: Record<string, SiteState> = {
    ...state.mine.sites,
    [siteId]: result.nextSite,
  };
  return evaluateShaftUnlocks({
    ...state,
    rng: result.rng,
    mine: { ...state.mine, inventory, sites },
  });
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
    case "buyUpgrade":
      return evaluateShaftUnlocks(buyUpgrade(state, content));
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
      return next;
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
            { tierId: next.id, assignedShaftId: null, upgradeLevels: {}, lastSwingMs: state.lastTick },
          ],
        },
      };
    }
    case "buyMinerUpgrade":
      return buyMinerUpgrade(state, content, action.minerTierId, action.upgradeId);
    case "assignMinerShaft":
      return assignMinerShaft(state, content, action.minerTierId, action.shaftId);
    case "buyStatUpgrade":
      return buyStatUpgrade(state, action.upgradeId);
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
