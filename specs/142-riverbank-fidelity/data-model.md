# Phase 1 Data Model: Forest Riverbank Fidelity

No persisted state changes: no save-schema, migration, version bump, engine, or content-table edit (spec Scope Boundary). Everything below is UI-layer shape or an art constant.

## Entities

### SceneAnimKey (new UI type, forestRiverbankArt.ts)

`RiverbankAction | "flint"` where `RiverbankAction = "water" | "clay" | "gravel" | "dirt"` (unchanged, derived from `RIVERBANK` keys). The single key space for button-triggered scene responses.

### RIVERBANK (edited, forestRiverbankArt.ts)

| Field | Before | After |
|---|---|---|
| `label` | per-action aria-label string | **removed** (dead after hotspot removal; D9) |
| `x`, `y` | scene art coordinates | unchanged |

### FLINT_SPOT (new constant, forestRiverbankArt.ts)

`{ x: 90, y: 163 }` — on the baked footpath band, left bank (research D1). Scene-space coordinates, same system as `RIVERBANK` entries (offset by `SCENE_LEFT`/`SCENE_TOP` at draw time).

### Animation timing (unchanged constants, reused)

- `RIVERBANK_DURATION = 0.6` — action window for all five responses (flint included, FR-007).
- `RIVERBANK_STILL = 0.35` — reduced-motion still-pose timestamp (FR-008).

### ForestSceneHandle (edited, ForestScene.tsx)

| Method | Behavior |
|---|---|
| `fell()` | existing tree-fall trigger — unchanged |
| `pulse(key: SceneAnimKey)` | new: stamps `timeRef.current` for the key (riverbank timestamp ref for the 4 actions; `flintRef` for flint) and bumps `data-forest-flint` counter attribute for `"flint"` (research D6) |

Removed props: `waterLocked`, `onGather` (hotspot block deleted; FR-001/FR-002).

### Riverbank panel rows (new UI data, SteamMvpScreen.tsx)

Four `VeinRow` entries (existing interface, SteamMvpScreen.tsx:206–218), `primary: true`, rendered in `#forest-actions` after the wood/flint rows:

| id | verb (button label) | noun | outputsText | detail (hidden in primary style) | reason (locked water only) |
|---|---|---|---|---|---|
| `forest-water` | Fill up bucket | Water | +5 Water | The river bucket at the bank | `describeBlocker(riverWater.blocker)` → "Alloy bronze to unlock this." pre-bronze, empty after |
| `forest-clay` | Dig clay | Clay | +1 Clay | The left-bank clay seam | — |
| `forest-gravel` | Dig gravel | Gravel | +1 Gravel | The right-bank loose stones | — |
| `forest-dirt` | Dig dirt | Dirt | +1 Dirt | The dry ground at the far left | — |

`inputsText`: "by hand" for clay/gravel/dirt, "with the bucket" for water (both hidden by `.forest-gather` CSS; kept for the row grammar).

## Validation rules (from requirements)

- One press → one activation → at most one grant (`onActionClick` dispatch; gain-diff announcement) — FR-004, edge case "rapid repeated presses".
- Pre-bronze water press: no dispatch (blocker branch announces first), no animation — FR-006.
- Canvas: zero interactive descendants at any time — FR-001/SC-002.
- Reduced motion: still pose at 0.35 s, grant unaffected — FR-008.

## State transitions

None persisted. Per-press UI flow: `onClick` → blocker check (announce + stop) → dispatch → gain diff → announce result → `pulse(key)` → scene draws response for 0.6 s (or 0.35 s still pose).