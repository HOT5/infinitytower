# Contract — Viewport Scaling & Preference Persistence (`src/lib/viewport.ts`)

The pure / I/O-thin interface the `ui/` layer depends on. This is the binding API surface; signatures and behaviors below are the contract (names may be refined in implementation but behavior is fixed). All math is plain `number` UI-layout math, explicitly outside the `Decimal` mandate (Constitution III), consistent with the existing `fitScale`.

---

## 1. Preset table

```ts
export type UISizePresetId = "small" | "default" | "large";

export interface UISizePreset {
  id: UISizePresetId;
  label: string;   // "Small" | "Default" | "Large"
  width: number;   // 960 | 1280 | 1600  (design label only)
  height: number;  // 540 | 720  | 900   (design label only)
  factor: number;  // 0.75 | 1.0 | 1.25  (scale ceiling — the value math uses)
}

export const UI_SIZE_PRESETS: readonly UISizePreset[]; // exactly 3, in order small, default, large
export const DEFAULT_UI_SIZE: UISizePresetId = "default";
```

**Contract**:
- Exactly three entries; `factor === width/1280 === height/720`; every entry is 16:9.
- `default.factor === 1.0`.
- The array order is the control's display order: `small, default, large`.

---

## 2. `fitScale` — generalized (backward-compatible)

```ts
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

// factor defaults to 1.0 → identical to the feature-008 behavior and existing callers/tests.
export function fitScale(winW: number, winH: number, factor = 1): number;
```

**Behavior (pure)**:

| Inputs | Result |
|---|---|
| `fitScale(1280, 720)` | `1` (default factor; unchanged from 008) |
| `fitScale(1280, 720, 1.25)` | `1.25` — Large is pixel-exact at its native 1600×900 |
| `fitScale(1280, 720, 0.75)` | `0.75` — Small is pixel-exact at its native 960×540 |
| window smaller than the preset (e.g. `fitScale(800, 450, 1.25)`) | `min(1.25, 800/1280, 450/720) = 0.625` — scales down to fit (FR-007) |
| any factor, very wide/tall window | limited by the smaller of `w/1280`, `h/720` (letterbox/pillarbox via centered backdrop) |

**Invariants**:
- `fitScale(w, h, f) === min(f, w/1280, h/720)`. Never exceeds `factor` (no upscale past the preset's native size); never distorts (one factor on both axes — FR-004).
- Pure: no `window`, no DOM, no clock, no RNG. (`window.innerWidth/Height` is read by the *caller* in the `ui/` effect.)

---

## 3. Preference persistence (thin I/O helpers)

```ts
// Returns a valid preset id, applying the fallback chain. Never throws.
export function loadUISize(): UISizePresetId;

// Persists the selection. Best-effort; a storage failure must not throw to the UI.
export function saveUISize(id: UISizePresetId): void;

// Optional convenience: resolve an id (or unknown input) to its preset, defaulting safely.
export function resolveUISizePreset(id: string | null | undefined): UISizePreset;
```

**Contract**:
- Storage key: `infinity-tower/ui-size` (sibling of `infinity-tower/save`; **never** written into the gameplay save).
- `loadUISize()` fallback chain → `"default"` when: key absent (first run, FR-009); value not one of the three ids (legacy/corrupt, FR-010); `localStorage` read throws/unavailable.
- `saveUISize(id)` writes the id string; wraps the write so a quota/permission error is swallowed (never breaks the size change or gameplay).
- No migration, no version field — this preference is intentionally schema-less and disposable (Constitution V N/A).

---

## 4. Unit-test obligations (`tests/unit/viewport.test.ts`)

- `fitScale` with **no** factor still returns the 008 results (existing cases stay green).
- `fitScale` at each preset factor: pixel-exact at native size (`1.0`, `1.25`, `0.75`) and correctly governed by `min` when the window is smaller (FR-007) or non-16:9.
- Preset table integrity: 3 entries, each 16:9, `factor === width/1280`.
- `loadUISize()`/`resolveUISizePreset(...)`: valid id → that id; `null`/absent → `"default"`; unknown string → `"default"`.

*(Visual fit / immediacy / persistence-across-reload are validated manually — jsdom has no layout engine; see `quickstart.md`.)*
