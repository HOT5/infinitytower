/**
 * Persistence I/O (Constitution V). This is the ONLY module that touches
 * localStorage, the wall clock, and DOM lifecycle events. The load pipeline never
 * throws to the UI and never overwrites a rejected-but-present save (no silent wipe).
 */
import type { GameContent, GameState } from "../model";
import { settleSkills } from "../skills";
import { createInitialState } from "../state";
import { migrate, reconcileWithContent } from "./migrate";
import {
  SAVE_KEY,
  deserialize,
  toEnvelope,
  validateEnvelope,
} from "./schema";

const DEFAULT_AUTOSAVE_MS = 30_000;

/**
 * Read + parse + validate + migrate + deserialize + reconcile. On ANY failure,
 * returns a fresh initial state and logs a warning — never throws, never writes.
 * Offline catch-up: `settleSkills` credits passive skill XP for the elapsed wall time between
 * the saved `lastTick` and `nowMs`, then re-anchors `lastTick` to `nowMs` (FR-010).
 */
export function loadGame(content: GameContent, nowMs: number): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return createInitialState(content, nowMs);

    const parsed: unknown = JSON.parse(raw);
    const validation = validateEnvelope(parsed);
    if (!validation.ok) {
      console.warn(`[save] invalid save, starting fresh: ${validation.error}`);
      return createInitialState(content, nowMs);
    }

    const migrated = migrate(validation.value);
    const state = deserialize(migrated.state);
    const reconciled = reconcileWithContent(state, content);
    // Settle from the saved lastTick so offline time grants skill XP, then anchor to now.
    return settleSkills(reconciled, content, nowMs);
  } catch (err) {
    console.warn("[save] load failed, starting fresh:", err);
    return createInitialState(content, nowMs);
  }
}

/** Serialize + write to localStorage under SAVE_KEY. Returns success boolean. */
export function saveGame(state: GameState, nowMs: number): boolean {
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
  getState: () => GameState,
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
export function exportSave(state: GameState): string {
  const json = JSON.stringify(toEnvelope(state, Date.now()));
  // btoa needs Latin-1; encodeURIComponent makes the JSON safe for it.
  return btoa(unescape(encodeURIComponent(json)));
}

/**
 * Decode a base64 save string back into a GameState (inverse of exportSave).
 * Throws on malformed input so the caller can surface an error to the player.
 */
export function importSave(text: string, content: GameContent): GameState {
  const json = decodeURIComponent(escape(atob(text.trim())));
  const parsed: unknown = JSON.parse(json);
  const validation = validateEnvelope(parsed);
  if (!validation.ok) throw new Error(`Invalid save: ${validation.error}`);
  const migrated = migrate(validation.value);
  const state = deserialize(migrated.state);
  // Settle offline skill XP from the imported save's lastTick, then anchor to now.
  return settleSkills(reconcileWithContent(state, content), content, Date.now());
}
