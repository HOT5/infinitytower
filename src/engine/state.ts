/**
 * State seeding (Constitution IV — pure; no I/O, no wall clock).
 *
 * `createInitialMiningState(content, nowMs)` is the single source of "fresh
 * game". `loadGame` (storage.ts) calls it when the save slot is empty or
 * unreadable; the v5→v6 migration also reaches it indirectly when an
 * unrecoverable pre-v5 save falls through to the load boundary. The caller
 * passes `nowMs` because the engine never reads the wall clock.
 *
 * v6: site `remaining` is hydrated PER CHANNEL by drawing from
 * `nodeType.regenMix[oreId].{startMin, startMax}` — the same authored
 * bounds the `ensureRegen` stage uses (R6 — single source of truth, no
 * drift between first-spawn and regen-spawn distributions). Inventory is
 * keyed per `OreType.id` with zero balances explicit (channel-key
 * completeness invariant). The top-level `market` slice seeds via one
 * synthetic `settleMarket` tick from `nowMs` so the first render shows
 * deterministic prices in the authored bounds.
 */
import { ZERO } from "../lib/decimal";
import { createRng, rollDecimal } from "./rng";
import { settleMarket } from "./market";
import type { MarketState, MineState, MiningState, RngState, SiteState } from "./model";
import type { MiningContent, NodeTypeDef } from "../content/mining";

/** save schema marker; kept in sync with `save/schema.ts::CURRENT_SAVE_VERSION`. */
const VERSION = 12;

/**
 * Draw a fresh per-channel `remaining` map for the given node type, using the
 * authored `regenMix` bounds. ALSO used by `ensureRegen` to refresh a
 * depleted vein — same algorithm, same authored ranges (R6).
 *
 * Returns the new map plus the advanced RNG. One PRNG draw per declared
 * channel; iteration order is `Object.entries(regenMix)` (V8/SpiderMonkey
 * deterministic for string keys in authored insertion order).
 */
export function rollFreshRemaining(
  nodeType: NodeTypeDef,
  rng: RngState,
): { remaining: Record<string, ReturnType<typeof rollDecimal>["value"]>; rng: RngState } {
  let cur = rng;
  const remaining: Record<string, ReturnType<typeof rollDecimal>["value"]> = {};
  for (const [oreId, bounds] of Object.entries(nodeType.regenMix)) {
    const draw = rollDecimal(cur, bounds.startMin, bounds.startMax);
    remaining[oreId] = draw.value;
    cur = draw.rng;
  }
  return { remaining, rng: cur };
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
  const inventory: Record<string, ReturnType<typeof rollDecimal>["value"]> = {};
  for (const ore of content.oreTypes) inventory[ore.id] = ZERO;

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
    version: VERSION,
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
