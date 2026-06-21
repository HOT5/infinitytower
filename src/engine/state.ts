/**
 * State seeding (Constitution IV — pure; no I/O, no wall clock).
 *
 * `createInitialMiningState(content, nowMs)` is the single source of "fresh
 * game". `loadGame` (storage.ts) calls it when the save slot is empty or
 * unreadable; the v4→v5 migration also calls it (via a deferred path in
 * `migrate.ts`) so any pre-v5 save loads into a fresh starter mine. The
 * caller passes `nowMs` because the engine never reads the wall clock.
 *
 * Site `remaining` is hydrated from `content.mines[starter].sites[*]` so
 * adding a new vein is a data-only edit — no engine change needed.
 */
import { ZERO } from "../lib/decimal";
import { createRng } from "./rng";
import type { MineState, MiningState, SiteState } from "./model";
import type { MiningContent } from "../content/mining";

/** v5 schema marker; kept in sync with `save/schema.ts::CURRENT_SAVE_VERSION`. */
const VERSION = 5;

export function createInitialMiningState(content: MiningContent, nowMs: number): MiningState {
  const starterMineId = content.tuning.starterMineId;
  const starterMine = content.mines.find((m) => m.id === starterMineId);
  if (!starterMine) {
    // validateMiningContent guarantees this, but typing forces a guard.
    throw new Error(`starter mine "${starterMineId}" missing from content.mines`);
  }

  const sites: Record<string, SiteState> = {};
  for (const site of starterMine.sites) {
    sites[site.id] = { remaining: site.startingRemaining };
  }

  const mine: MineState = {
    activeMineId: starterMineId,
    sites,
    equippedPickaxeId: content.tuning.starterPickaxeId,
    inventory: { ore: ZERO },
    credits: ZERO,
  };

  return {
    version: VERSION,
    rng: createRng(`mine-${nowMs}`),
    mine,
    lastTick: nowMs,
  };
}
