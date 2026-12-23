import { createInitialMiningState } from "../state";
import type { MiningState } from "../model";
import type { MiningContent } from "../../content/mining";
import { settleProducers } from "../power";
import { migrate } from "./migrate";
import { SAVE_KEY, deserialize, toEnvelope, validateEnvelope } from "./schema";

const DEFAULT_AUTOSAVE_MS = 30_000;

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
    const state = deserialize(migrated.state as never);
    const produced = settleProducers(state, content, nowMs - state.lastTick);
    return { ...produced, lastTick: nowMs };
  } catch (err) {
    console.warn("[save] load failed, starting fresh:", err);
    return createInitialMiningState(content, nowMs);
  }
}

export function saveGame(state: MiningState, nowMs: number): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(state, nowMs)));
    return true;
  } catch (err) {
    console.warn("[save] write failed:", err);
    return false;
  }
}

export function startAutosave(getState: () => MiningState, intervalMs: number = DEFAULT_AUTOSAVE_MS): () => void {
  const intervalId = window.setInterval(() => {
    saveGame(getState(), Date.now());
  }, intervalMs);
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveGame(getState(), Date.now());
  };
  const onPageHide = () => saveGame(getState(), Date.now());
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
  };
}

export function resetGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (err) {
    console.warn("[save] reset failed:", err);
  }
}

export function exportSave(state: MiningState): string {
  const json = JSON.stringify(toEnvelope(state, Date.now()));
  return btoa(unescape(encodeURIComponent(json)));
}

export function importSave(text: string, content: MiningContent): MiningState {
  const json = decodeURIComponent(escape(atob(text.trim())));
  const parsed: unknown = JSON.parse(json);
  const validation = validateEnvelope(parsed);
  if (!validation.ok) throw new Error(`Invalid save: ${validation.error}`);
  const migrated = migrate(validation.value);
  const state = deserialize(migrated.state as never);
  return settleProducers(state, content, Date.now() - state.lastTick);
}
