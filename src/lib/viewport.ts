/**
 * Fixed-stage fit scale (feature 008).
 *
 * Pure function: given the current window size, return the uniform scale factor
 * that fits the 1280×720 (16:9) stage into the window without distortion.
 *
 * ponytail: the scale is computed in JS rather than CSS because CSS `calc()`
 * cannot divide a <length> by a <length> to produce the unitless number that
 * `transform: scale()` needs — a one-liner here beats any layout library.
 *
 * `Math.min(1, …)` never upscales, so the stage is pixel-exact 1:1 on windows
 * at least 1280×720 (centered, with background margin) and scales down
 * uniformly on smaller windows, always preserving the 16:9 design ratio.
 */
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export function fitScale(winW: number, winH: number): number {
  return Math.min(1, winW / STAGE_WIDTH, winH / STAGE_HEIGHT);
}
