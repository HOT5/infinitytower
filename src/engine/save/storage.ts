import { createInitialMiningState } from "../state";
import { createInitialSteamState, zeroSummary } from "../steam";
import { createInitialVeinState } from "../vein";
import type { MiningState, ResumeResult, SteamState, VeinState } from "../model";
import type { MiningContent } from "../../content/mining";
import type { SteamContent } from "../../content/steam";
import type { VeinContent } from "../../content/veins";
import { settleProducers } from "../power";
import { carriedStockFromLegacy, migrate, migrateVeinV1ToV3, migrateVeinV2ToV3, resumeSteamSave } from "./migrate";
import {
  SAVE_KEY,
  STEAM_BACKUP_KEY,
  STEAM_SAVE_KEY,
  VEIN_SAVE_KEY,
  deserialize,
  deserializeVein,
  toEnvelope,
  toSteamEnvelope,
  toVeinEnvelope,
  validateEnvelope,
} from "./schema";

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

export function startAutosave(getState: () => MiningState, now: () => number, intervalMs: number = DEFAULT_AUTOSAVE_MS): () => void {
  const intervalId = window.setInterval(() => {
    saveGame(getState(), now());
  }, intervalMs);
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveGame(getState(), now());
  };
  const onPageHide = () => saveGame(getState(), now());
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

export function exportSave(state: MiningState, nowMs: number): string {
  const json = JSON.stringify(toEnvelope(state, nowMs));
  return btoa(unescape(encodeURIComponent(json)));
}

export function importSave(text: string, nowMs: number, content: MiningContent): MiningState {
  const json = decodeURIComponent(escape(atob(text.trim())));
  const parsed: unknown = JSON.parse(json);
  const validation = validateEnvelope(parsed);
  if (!validation.ok) throw new Error(`Invalid save: ${validation.error}`);
  const migrated = migrate(validation.value);
  const state = deserialize(migrated.state as never);
  return settleProducers(state, content, nowMs - state.lastTick);
}

let steamSlotProtected = false;

export function loadSteamGame(nowMs: number, content: SteamContent): ResumeResult {
  steamSlotProtected = false;
  let steamRaw: string | null = null;
  let legacyRaw: string | null = null;
  try {
    steamRaw = localStorage.getItem(STEAM_SAVE_KEY);
    legacyRaw = localStorage.getItem(SAVE_KEY);
  } catch (err) {
    console.warn("[steam-save] read failed:", err);
    steamSlotProtected = true;
    return { ok: false, raw: null, reason: "storage read failed" };
  }
  const candidateRaw = steamRaw ?? legacyRaw;
  if (candidateRaw === null) {
    const fresh = createInitialSteamState(nowMs, content);
    return { ok: true, state: fresh, summary: zeroSummary(fresh, content, 0) };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidateRaw);
  } catch (err) {
    console.warn("[steam-save] invalid payload, preserving bytes:", err);
    steamSlotProtected = true;
    return { ok: false, raw: candidateRaw, reason: "invalid JSON payload" };
  }
  const result = resumeSteamSave(parsed, nowMs, content);
  if (!result.ok) {
    steamSlotProtected = true;
    return result;
  }
  saveSteamGame(result.state, nowMs);
  return result;
}

export function saveSteamGame(state: SteamState, nowMs: number): boolean {
  if (steamSlotProtected) return false;
  try {
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(state, nowMs)));
    return true;
  } catch (err) {
    console.warn("[steam-save] write failed:", err);
    return false;
  }
}

export function exportSteamSave(state: SteamState, nowMs: number): string {
  const json = JSON.stringify(toSteamEnvelope(state, nowMs));
  return btoa(unescape(encodeURIComponent(json)));
}

export function importSteamSave(text: string, nowMs: number, content: SteamContent): ResumeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeURIComponent(escape(atob(text.trim()))));
  } catch (err) {
    console.warn("[steam-save] import decode failed:", err);
    return { ok: false, raw: text, reason: "invalid save text" };
  }
  const result = resumeSteamSave(parsed, nowMs, content);
  if (!result.ok) return result;
  try {
    const current = localStorage.getItem(STEAM_SAVE_KEY);
    if (current !== null) localStorage.setItem(STEAM_BACKUP_KEY, current);
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(result.state, nowMs)));
    steamSlotProtected = false;
    return result;
  } catch (err) {
    console.warn("[steam-save] import write failed; active slot preserved:", err);
    return { ok: false, raw: parsed, reason: "backup or write failed; active slot preserved" };
  }
}

export function startSteamAutosave(
  getState: () => SteamState,
  now: () => number,
  intervalMs: number = DEFAULT_AUTOSAVE_MS,
): () => void {
  const intervalId = window.setInterval(() => {
    saveSteamGame(getState(), now());
  }, intervalMs);
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveSteamGame(getState(), now());
  };
  const onPageHide = () => saveSteamGame(getState(), now());
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function freshVeinState(nowMs: number, content: VeinContent): VeinState {
  const fresh = createInitialVeinState(nowMs, content);
  let coalRaw: string | null = null;
  let steamRaw: string | null = null;
  try {
    coalRaw = localStorage.getItem(SAVE_KEY);
    steamRaw = localStorage.getItem(STEAM_SAVE_KEY);
  } catch (err) {
    console.warn("[vein-save] legacy read failed, carrying nothing:", err);
    return fresh;
  }
  const carried = carriedStockFromLegacy(coalRaw, steamRaw, content);
  return Object.keys(carried).length === 0 ? fresh : { ...fresh, stock: carried };
}

export function loadVeinGame(nowMs: number, content: VeinContent): VeinState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(VEIN_SAVE_KEY);
  } catch (err) {
    console.warn("[vein-save] read failed, starting fresh:", err);
    return freshVeinState(nowMs, content);
  }
  if (raw === null) return freshVeinState(nowMs, content);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isPlainObject(parsed) && parsed.version === 1) {
      return migrateVeinV1ToV3(parsed, content);
    }
    if (isPlainObject(parsed) && parsed.version === 2) {
      return migrateVeinV2ToV3(parsed, content);
    }
    return deserializeVein(parsed, content);
  } catch (err) {
    console.warn("[vein-save] invalid save, starting fresh:", err);
    return freshVeinState(nowMs, content);
  }
}

export function saveVeinGame(state: VeinState, nowMs: number): boolean {
  try {
    localStorage.setItem(VEIN_SAVE_KEY, JSON.stringify(toVeinEnvelope(state, nowMs)));
    return true;
  } catch (err) {
    console.warn("[vein-save] write failed:", err);
    return false;
  }
}

export function startVeinAutosave(
  getState: () => VeinState,
  now: () => number,
  intervalMs: number = DEFAULT_AUTOSAVE_MS,
): () => void {
  const intervalId = window.setInterval(() => {
    saveVeinGame(getState(), now());
  }, intervalMs);
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveVeinGame(getState(), now());
  };
  const onPageHide = () => saveVeinGame(getState(), now());
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
  };
}
