/**
 * Persistence I/O (Constitution V). This is the ONLY module that touches
 * localStorage, the wall clock, and DOM lifecycle events. The load pipeline
 * never throws to the UI and never overwrites a rejected-but-present save
 * (no silent wipe).
 *
 * v5 has no offline progression to settle (MVP has no idle accumulation —
 * `lastTick` is a forward-compat anchor for Tier 1 automation per research
 * §R8). So `loadGame` is just: read → validate envelope → migrate (chain
 * collapses pre-v5 saves to a fresh starter mine) → deserialize → return.
 */
import { createInitialMiningState } from "../state";
import type { MiningState } from "../model";
import type { MiningContent } from "../../content/mining";
import { migrate } from "./migrate";
import { SAVE_KEY, deserialize, toEnvelope, validateEnvelope } from "./schema";

const DEFAULT_AUTOSAVE_MS = 30_000;

/**
 * Read + parse + validate + migrate + deserialize. On ANY failure, returns a
 * fresh initial state and logs a warning — never throws, never writes.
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
    return deserialize(migrated.state);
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
 * Returns a disposer. The ONLY place wall-clock + DOM events are read.
 */
export function startAutosave(
  getState: () => MiningState,
  intervalMs: number = DEFAULT_AUTOSAVE_MS,
): () => void {
  const intervalId = window.setInterval(() => {
    saveGame(getState(), Date.now());
  }, intervalMs);

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveGame(getState(), Date.now());
  };
  const onPageHide = () => {
    saveGame(getState(), Date.now());
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);

  return () => {
    window.clearInterval(intervalId);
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
 */
export function importSave(text: string, _content: MiningContent): MiningState {
  const json = decodeURIComponent(escape(atob(text.trim())));
  const parsed: unknown = JSON.parse(json);
  const validation = validateEnvelope(parsed);
  if (!validation.ok) throw new Error(`Invalid save: ${validation.error}`);
  const migrated = migrate(validation.value);
  return deserialize(migrated.state);
}
