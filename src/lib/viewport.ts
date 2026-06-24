/**
 * Fixed-stage fit scale (feature 008) + UI size presets (feature 017).
 *
 * Pure function: given the current window size and a chosen size factor, return
 * the uniform scale factor that fits the 1280×720 (16:9) stage into the window
 * without distortion. The internal stage is always 1280×720; the three UI sizes
 * are simply that one surface scaled by 0.75× / 1.0× / 1.25× (all 16:9), so a
 * single factor reproduces the identical layout at every size (feature 017).
 *
 * Scale is computed in JS rather than CSS because CSS `calc()` cannot divide a
 * `<length>` by a `<length>` to produce the unitless number that
 * `transform: scale()` requires — a one-liner here beats any layout library.
 *
 * `Math.min(factor, …)` never upscales past the chosen size, so the stage is
 * pixel-exact at its native size (centered, with background margin) and scales
 * down uniformly on smaller windows, always preserving the 16:9 design ratio.
 * The default `factor = 1` reproduces the feature-008 behavior byte-for-byte.
 */
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export function fitScale(winW: number, winH: number, factor = 1): number {
  return Math.min(factor, winW / STAGE_WIDTH, winH / STAGE_HEIGHT);
}

/* ---------- UI size presets (feature 017) ---------- */

export type UISizePresetId = "small" | "default" | "large";

export interface UISizePreset {
  id: UISizePresetId;
  label: string;
  width: number; // design label only
  height: number; // design label only
  factor: number; // scale ceiling — the value the math uses; === width / STAGE_WIDTH
}

/** Exactly three, in display order; every entry is 16:9 with factor === width/1280. */
export const UI_SIZE_PRESETS: readonly UISizePreset[] = [
  { id: "small", label: "Small", width: 960, height: 540, factor: 0.75 },
  { id: "default", label: "Default", width: 1280, height: 720, factor: 1 },
  { id: "large", label: "Large", width: 1600, height: 900, factor: 1.25 },
];

export const DEFAULT_UI_SIZE: UISizePresetId = "default";

const UI_SIZE_STORAGE_KEY = "infinity-tower/ui-size";

/** Resolve any id (or unknown/absent input) to its preset, defaulting safely. */
export function resolveUISizePreset(id: string | null | undefined): UISizePreset {
  const match = UI_SIZE_PRESETS.find((p) => p.id === id);
  return match ?? UI_SIZE_PRESETS.find((p) => p.id === DEFAULT_UI_SIZE)!;
}

/**
 * Returns a valid preset id, applying the fallback chain → "default" on absent,
 * unknown/legacy, or unavailable storage. Never throws to the UI. Never touches
 * the gameplay save key.
 */
export function loadUISize(): UISizePresetId {
  try {
    return resolveUISizePreset(localStorage.getItem(UI_SIZE_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_UI_SIZE;
  }
}

/** Persists the selection. Best-effort; a quota/permission error is swallowed. */
export function saveUISize(id: UISizePresetId): void {
  try {
    localStorage.setItem(UI_SIZE_STORAGE_KEY, id);
  } catch {
    /* ponytail: storage unavailable (private mode/quota) — a lost size pref is harmless. */
  }
}
