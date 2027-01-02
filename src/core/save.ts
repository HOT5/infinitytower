import { d } from "../lib/decimal";
import type { CoreProfileState, ItemStack } from "./state";
import { createFreshProfile } from "./state";

export const CORE_SAVE_KEY = "it-core-profile";
export const CORE_SAVE_VERSION = 1;

interface SaveEnvelope {
  format: "core-profile";
  version: number;
  checksum: string;
  payload: unknown;
}

function checksumOf(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDecimalString(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const result = d(value);
  return Number.isFinite(result.mantissa) && Number.isFinite(result.exponent);
}

function isItemStack(value: unknown): value is ItemStack {
  if (!isPlainObject(value)) return false;
  if (typeof value.itemId !== "string" || !isDecimalString(value.count)) return false;
  if (value.durability !== undefined && !isDecimalString(value.durability)) return false;
  return true;
}

function isMineNodes(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  return Object.values(value).every(
    (node) =>
      isPlainObject(node) &&
      typeof node.progress === "number" &&
      Number.isInteger(node.progress) &&
      node.progress >= 0,
  );
}

function isFurnace(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  if (value.input !== null) {
    if (!isPlainObject(value.input)) return false;
    if (typeof value.input.itemId !== "string") return false;
    if (typeof value.input.count !== "number" || !Number.isInteger(value.input.count) || value.input.count < 1) {
      return false;
    }
  }
  if (typeof value.fuelTicks !== "number" || !Number.isFinite(value.fuelTicks) || value.fuelTicks < 0) return false;
  if (typeof value.progress !== "number" || !Number.isInteger(value.progress) || value.progress < 0) return false;
  return true;
}

function isProfilePayload(value: unknown): value is CoreProfileState {
  if (!isPlainObject(value)) return false;
  if (value.version !== CORE_SAVE_VERSION) return false;
  if (typeof value.seed !== "number" || !Number.isInteger(value.seed)) return false;
  if (typeof value.rngState !== "number" || !Number.isInteger(value.rngState)) return false;
  if (typeof value.elapsedMs !== "number" || !Number.isFinite(value.elapsedMs)) return false;
  if (typeof value.ticks !== "number" || !Number.isInteger(value.ticks)) return false;
  if (!Array.isArray(value.inventory) || !value.inventory.every(isItemStack)) return false;
  if (value.nodes !== undefined && !isMineNodes(value.nodes)) return false;
  if (value.furnace !== undefined && !isFurnace(value.furnace)) return false;
  if (!isPlainObject(value.settings)) return false;
  return Object.values(value.settings).every(
    (entry) => typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean",
  );
}

function isEnvelope(value: unknown): value is SaveEnvelope {
  if (!isPlainObject(value)) return false;
  if (value.format !== "core-profile") return false;
  if (typeof value.version !== "number" || typeof value.checksum !== "string") return false;
  return "payload" in value;
}

export function loadCoreProfile(freshSeed: number): CoreProfileState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CORE_SAVE_KEY);
  } catch (err) {
    console.warn("[core-save] read failed, starting fresh:", err);
    return createFreshProfile(freshSeed);
  }
  if (raw === null) return createFreshProfile(freshSeed);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isEnvelope(parsed)) {
      console.warn("[core-save] unknown save format, starting fresh");
      return createFreshProfile(freshSeed);
    }
    if (parsed.version !== CORE_SAVE_VERSION) {
      console.warn(`[core-save] unknown save version ${String(parsed.version)}, starting fresh`);
      return createFreshProfile(freshSeed);
    }
    const payloadText = JSON.stringify(parsed.payload);
    if (checksumOf(payloadText) !== parsed.checksum) {
      console.warn("[core-save] save failed checksum, starting fresh");
      return createFreshProfile(freshSeed);
    }
    if (!isProfilePayload(parsed.payload)) {
      console.warn("[core-save] save payload invalid, starting fresh");
      return createFreshProfile(freshSeed);
    }
    return parsed.payload;
  } catch (err) {
    console.warn("[core-save] load failed, starting fresh:", err);
    return createFreshProfile(freshSeed);
  }
}

export function saveCoreProfile(state: CoreProfileState): boolean {
  try {
    const payloadText = JSON.stringify(state);
    const envelope: SaveEnvelope = {
      format: "core-profile",
      version: CORE_SAVE_VERSION,
      checksum: checksumOf(payloadText),
      payload: state,
    };
    localStorage.setItem(CORE_SAVE_KEY, JSON.stringify(envelope));
    return true;
  } catch (err) {
    console.warn("[core-save] write failed:", err);
    return false;
  }
}

export function resetCoreProfile(): void {
  try {
    localStorage.removeItem(CORE_SAVE_KEY);
  } catch (err) {
    console.warn("[core-save] reset failed:", err);
  }
}