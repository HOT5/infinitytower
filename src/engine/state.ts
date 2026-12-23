/**
 * State seeding (Constitution IV — pure; no I/O, no wall clock).
 *
 * `createInitialMiningState(content, nowMs)` is the single source of "fresh
 * game". `loadGame` (storage.ts) calls it when the save slot is empty or
 * unreadable; the v5→v6 migration also reaches it indirectly when an
 * unrecoverable pre-v5 save falls through to the load boundary. The caller
 * passes `nowMs` because the engine never reads the wall clock.
 *
 * v6: site `remaining` is hydrated per channel; 025: via the vein model
 * (`selectVein` + `rollDeposit` over `nodeType.veins`) — the same shared
 * helper the `ensureRegen` stage and paid Resurvey use (R6 — single source
 * of truth, no drift between first-spawn and regen-spawn distributions).
 * Inventory is
 * keyed per `OreType.id` with zero balances explicit (channel-key
 * completeness invariant). The top-level `market` slice seeds via one
 * synthetic `settleMarket` tick from `nowMs` so the first render shows
 * deterministic prices in the authored bounds.
 */
import { ZERO } from "../lib/decimal";
import { createRng } from "./rng";
import { rollDeposit, selectVein } from "./mining/veins";
import { settleMarket } from "./market";
import type { MarketState, MineState, MiningState, RngState, SiteState } from "./model";
import type { Decimal } from "../lib/decimal";
import type { MiningContent, NodeTypeDef } from "../content/mining";
// 026: the save-schema marker is imported, not duplicated — the old local
// `const VERSION = 14` drifted against CURRENT_SAVE_VERSION on every bump.
import { CURRENT_SAVE_VERSION } from "./save/schema";

/**
 * Draw a fresh deposit `remaining` map for the given node type through the
 * 025 vein model: `selectVein` (1 draw, spawn-weight pick) + `rollDeposit`
 * (per-material draws, contract vein-generation.md §1–§2). ALSO used by
 * `refreshMineRuntimeState` (paid Resurvey) — same algorithm, same authored
 * vein content (R6 single source of truth, now vein-based).
 *
 * Signature `(nodeType, rng)` unchanged (contract §6); the returned key set
 * is the selected vein's hit materials (a subset of `veinMaterialIds`).
 */
export function rollFreshRemaining(
  nodeType: NodeTypeDef,
  rng: RngState,
): { remaining: Record<string, Decimal>; rng: RngState } {
  const selected = selectVein(nodeType.veins, rng);
  return rollDeposit(selected.vein, selected.rng);
}

export function createInitialMiningState(content: MiningContent, nowMs: number): MiningState {
  const starterMineId = content.tuning.starterMineId;

  let rng = createRng(`mine-${nowMs}`);

  // Seed every shaft site so switching shafts preserves independent depletion state.
  const sites: Record<string, SiteState> = {};
  for (const mine of content.mines) {
    for (const site of mine.sites) {
      const nodeType = content.nodeTypes.find((n) => n.id === site.nodeTypeId);
      if (!nodeType) throw new Error(`nodeType "${site.nodeTypeId}" missing from content.nodeTypes`);
      const rolled = rollFreshRemaining(nodeType, rng);
      sites[site.id] = { remaining: rolled.remaining, regenCount: 0, blockProgress: null };
      rng = rolled.rng;
    }
  }

  // Per-channel inventory; zero balances are EXPLICIT d(0) (channel-key
  // completeness invariant — see contracts/save-migration.md §3.1).
  const inventory: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) inventory[ore.id] = ZERO;
  // 062 (FR-002): the fresh-game coal seed rides OVER the all-zero
  // channel-complete inventory — both values from content refs (Principle
  // II: no literal ore id / quantity in engine code). NOT clamped by
  // backpack headroom (FR-012 — coal has no storage limit this row).
  inventory[content.tuning.starterCoalGrant.oreId] = content.tuning.starterCoalGrant.qty;

  const mine: MineState = {
    activeMineId: starterMineId,
    activeShaftId: starterMineId,
    unlockedShaftIds: [starterMineId],
    sites,
    equippedPickaxeId: content.tuning.starterPickaxeId,
    ownedPickaxeIds: [content.tuning.starterPickaxeId],
    inventory,
    credits: ZERO,
    lastRefreshCostByMine: Object.fromEntries(content.mines.map((m) => [m.id, ZERO])),
    ownedMiners: [],
    backpackCapacity: content.tuning.backpackStarterCapacity,
    // 029: furnace slice + bar stock seeded fresh (data-model §2).
    furnace: { level: 0, queue: [] },
    bars: {},
    // 030: research slice seeded fresh (data-model §2.2).
    research: { points: ZERO, researchedNodeIds: [] },
    // 036: mining XP seeded fresh (data-model §1.1 — every runtime path seeds it).
    miningXp: ZERO,
    // 056: prestige slice seeded fresh.
    prestige: { points: 0, ownedUpgradeIds: [], hasPrestiged: false },
    // 062 (FR-002): power slice seeded fresh — starter generator count.
    power: {
      generatorCount: content.tuning.starterGenerators,
      drillCount: content.tuning.starterDrills,
      labCount: content.tuning.starterLabs,
      science: ZERO,
      labSharePercent: content.tuning.defaultLabSharePercent,
      researchedIds: [],
    },
  };

  // Initial empty market state: lastTickMs = nowMs, tickCount = 0, prices
  // empty. Then run one synthetic settlement at (nowMs + tickIntervalMs) so
  // prices populate to deterministic in-bounds values via the same reseed
  // protocol the live engine uses. This matches `seedMarketAtMigration`
  // byte-for-byte (see contracts/save-migration.md §6).
  const emptyMarket: MarketState = {
    prices: {},
    lastTickMs: nowMs,
    tickCount: 0,
  };

  const stateBeforeSeed: MiningState = {
    version: CURRENT_SAVE_VERSION,
    rng,
    mine,
    market: emptyMarket,
    lastTick: nowMs,
  };

  return settleMarket(stateBeforeSeed, content, nowMs + content.marketTuning.tickIntervalMs);
}

export function refreshMineRuntimeState(
  state: MiningState,
  content: MiningContent,
  mineId: string,
): MiningState {
  const mine = content.mines.find((m) => m.id === mineId);
  if (!mine) return state;
  let rng = state.rng;
  const sites = { ...state.mine.sites };
  for (const siteDef of mine.sites) {
    const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
    if (!nodeType) continue;
    const rolled = rollFreshRemaining(nodeType, rng);
    const prev = state.mine.sites[siteDef.id];
    sites[siteDef.id] = {
      remaining: rolled.remaining,
      regenCount: (prev?.regenCount ?? 0) + 1,
      blockProgress: null,
    };
    rng = rolled.rng;
  }
  return {
    ...state,
    rng,
    mine: {
      ...state.mine,
      sites,
    },
  };
}
