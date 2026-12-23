/**
 * Persistence I/O (Constitution V). This is the ONLY module that touches
 * localStorage, the wall clock, and DOM lifecycle events. The load pipeline
 * never throws to the UI and never overwrites a rejected-but-present save
 * (no silent wipe).
 *
 * v6: every load runs ONE `settleMarket(state, content, nowMs)` after
 * deserialize. This catches up the periodic-market price grid for any wall
 * time the player was offline (whole tick intervals only — sub-tick remainder
 * stays banked for the next swing of the market clock; see contracts/market.md
 * §1). The settle is the ONLY clock-aware step in the load chain — migration +
 * deserialization stay pure.
 *
 * Forward-compat anchor: `lastTick` is preserved for Tier 1 automation per
 * research §R8 (MVP has no idle ore accumulation).
 */
import { createInitialMiningState } from "../state";
import type { MiningState } from "../model";
import type { MiningContent } from "../../content/mining";
import { settleMarket } from "../market";
import { settleFurnace } from "../furnace";
import { settleProducers } from "../power";
import { offlineCatchUpMiner } from "../autoMiner";
import { migrate } from "./migrate";
import { SAVE_KEY, deserialize, toEnvelope, validateEnvelope } from "./schema";

const DEFAULT_AUTOSAVE_MS = 30_000;

/**
 * Read + parse + validate + migrate + deserialize + settle. On ANY failure,
 * returns a fresh initial state and logs a warning — never throws, never
 * writes.
 *
 * The `settleMarket(state, content, nowMs)` call is BINDING (contracts/
 * market.md §4). Without it, the price grid would stay frozen at the
 * `lastTickMs` saved before page reload — players would never see a fresh
 * market tick after a long offline window.
 */
export function loadGame(content: MiningContent, nowMs: number): MiningState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return createInitialMiningState(content, nowMs);

    const parsed: unknown = JSON.parse(raw);
    const validation = validateEnvelope(parsed);
    if (!validation.ok) {
      console.warn(`[save] invalid save, starting fresh: ${validation.error}`);
      return createInitialMiningState(content, nowMs);
    }

    const migrated = migrate(validation.value);
    const state = deserialize(migrated.state);
    // v6 binding (contracts/market.md §4): catch up the price grid.
    let settled = settleMarket(state, content, nowMs);
    // 021: offline catch-up for each owned auto miner.
    for (const miner of settled.mine.ownedMiners) {
      const result = offlineCatchUpMiner(settled, miner, nowMs, content);
      settled = {
        ...result.state,
        mine: {
          ...result.state.mine,
          ownedMiners: result.state.mine.ownedMiners.map((m) =>
            m.tierId === result.miner.tierId ? result.miner : m,
          ),
        },
      };
    }
    // 029: ONE furnace settle after the miner catch-up — offline credit for
    // completed batches; pending batches start immediately if a slot is free
    // (contracts/furnace-engine.md §2; one pass suffices, research R5).
    const furnaceDone = settleFurnace(settled, content, nowMs);
    const awayMs = nowMs - furnaceDone.lastTick;
    const produced = settleProducers(furnaceDone, content, awayMs);
    return { ...produced, lastTick: nowMs };
  } catch (err) {
    console.warn("[save] load failed, starting fresh:", err);
    return createInitialMiningState(content, nowMs);
  }
}

/** Serialize + write to localStorage under SAVE_KEY. Returns success boolean. */
export function saveGame(state: MiningState, nowMs: number): boolean {
  try {
    const envelope = toEnvelope(state, nowMs);
    localStorage.setItem(SAVE_KEY, JSON.stringify(envelope));
    return true;
  } catch (err) {
    console.warn("[save] write failed:", err);
    return false;
  }
}

/**
 * Start autosave: persists every `intervalMs` and on `visibilitychange`/`pagehide`.
 * Optional `cloudPush` is called on visibility/pagehide events and every 15 min.
 * Returns a disposer. The ONLY place wall-clock + DOM events are read.
 */
export function startAutosave(
  getState: () => MiningState,
  cloudPush?: () => void,
  intervalMs: number = DEFAULT_AUTOSAVE_MS,
): () => void {
  const intervalId = window.setInterval(() => {
    saveGame(getState(), Date.now());
  }, intervalMs);

  // ponytail: 15-min cloud push, skipped if no cloudPush callback
  const cloudIntervalId = cloudPush
    ? window.setInterval(cloudPush, 15 * 60 * 1000)
    : null;

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      saveGame(getState(), Date.now());
      cloudPush?.();
    }
  };
  const onPageHide = () => {
    saveGame(getState(), Date.now());
    cloudPush?.();
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);

  return () => {
    window.clearInterval(intervalId);
    if (cloudIntervalId !== null) window.clearInterval(cloudIntervalId);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
  };
}

/** Clear the save (UI confirms first). */
export function resetGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (err) {
    console.warn("[save] reset failed:", err);
  }
}

/** Encode the current state as a portable base64 save string (FR-015). */
export function exportSave(state: MiningState): string {
  const json = JSON.stringify(toEnvelope(state, Date.now()));
  // btoa needs Latin-1; encodeURIComponent makes the JSON safe for it.
  return btoa(unescape(encodeURIComponent(json)));
}

/**
 * Decode a base64 save string back into a MiningState (inverse of exportSave).
 * Throws on malformed input so the caller can surface an error to the player.
 * v6: runs `settleMarket` after deserialize, same as `loadGame`.
 */
export function importSave(text: string, content: MiningContent): MiningState {
  const json = decodeURIComponent(escape(atob(text.trim())));
  const parsed: unknown = JSON.parse(json);
  const validation = validateEnvelope(parsed);
  if (!validation.ok) throw new Error(`Invalid save: ${validation.error}`);
  const migrated = migrate(validation.value);
  const state = deserialize(migrated.state);
  // 029: furnace offline settle, same one-pass rule as loadGame.
  return settleFurnace(settleMarket(state, content, Date.now()), content, Date.now());
}
