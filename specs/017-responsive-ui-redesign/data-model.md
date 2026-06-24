# Phase 1 — Data Model: Responsive UI Redesign

This feature adds **no gameplay entities** and **no save-schema fields**. The only new data is a tiny UI-layout descriptor table and a single persisted display preference (outside the save). Everything below lives in the `ui/`/`lib/` layer; the `engine/`, `content/`, `state/` model and the versioned save are untouched.

---

## Entity 1 — UI Size Preset

A named, selectable 16:9 render target. The complete, closed set of three (spec §Key Entities, FR-001). Declarative content (Principle II): a small constant table, not per-size code.

| Field | Type | Notes |
|---|---|---|
| `id` | `"small" \| "default" \| "large"` | Stable key; persisted value; used by the Settings control. |
| `label` | `string` | Player-facing name shown in the control: `Small` / `Default` / `Large`. |
| `width` | `number` (px) | Design width — `960` / `1280` / `1600`. Display/labelling only. |
| `height` | `number` (px) | Design height — `540` / `720` / `900`. Display/labelling only. |
| `factor` | `number` | Scale ceiling vs. the 1280×720 surface — `0.75` / `1.0` / `1.25`. **The only value the scaling math consumes.** |

**Derivation / invariants**:
- `factor === width / 1280 === height / 720` (all three are 16:9; `factor` is the single source of truth for scaling — `width`/`height` are derived labels).
- Aspect ratio is exactly `16:9` for every preset (FR-004): `width / height === 16/9`.
- The set is **closed**: exactly these three ids are valid; anything else is invalid input (see Entity 2 fallback).
- `default.factor === 1.0`, so the Default preset reproduces feature 008 behavior exactly (FR-009, SC-010).

**Canonical table** (illustrative shape; final lives in `src/lib/viewport.ts`):

```text
small   → { label: "Small",   width: 960,  height: 540, factor: 0.75 }
default → { label: "Default", width: 1280, height: 720, factor: 1.0  }
large   → { label: "Large",   width: 1600, height: 900, factor: 1.25 }
```

**State transitions**: none intrinsic — a preset is immutable data. The *selection* of which preset is active is Entity 2.

---

## Entity 2 — Display Preference (selected UI size)

The player's currently-selected preset, persisted as a **local display setting**, separate from the gameplay save (spec §Key Entities; FR-008/009/010).

| Field | Type | Notes |
|---|---|---|
| (value) | `UISizePresetId` (`"small" \| "default" \| "large"`) | The selected preset id. |

**Persistence**:
- Key: `infinity-tower/ui-size` in `localStorage` (sibling of `infinity-tower/save`; **not** inside it).
- Written immediately on change; read once at startup.
- **Not** serialized into the gameplay save → no schema change, no migration (Constitution V N/A).

**Validation & lifecycle (load → validate → fallback)**:

| Stored value | Result |
|---|---|
| `"small"` / `"default"` / `"large"` | Use it. |
| key absent (first run) | Fall back to `"default"` (FR-009). |
| unknown / legacy / malformed string | Fall back to `"default"` (FR-010). |
| `localStorage` unavailable / read throws | Fall back to `"default"`; never throw to the UI. |

**State transitions**:

```text
            select(presetId)            persist + recompute --stage-scale
  active ───────────────────────────▶ active'      (immediate, no reload — FR-005)
        \                                   |
         \__ gameplay state UNCHANGED ______/   (FR-006, SC-005)
```

A transition changes only the rendered size: mining progress, credits, inventory, equipment, and the market countdown are byte-for-byte identical before/after (SC-005).

---

## Entity 3 — Stage (existing; parameterized, not redefined)

The fixed-aspect 16:9 design surface all UI renders within (feature 008). This feature **parameterizes its effective scale**, not its internal geometry.

| Aspect | Before (008) | After (this feature) |
|---|---|---|
| Internal dimensions | `1280×720` (fixed) | `1280×720` (**unchanged**) |
| Scale source | `--stage-scale = min(1, w/1280, h/720)` | `--stage-scale = min(factor, w/1280, h/720)` |
| Effective design size | always 1280×720 | `1280·factor × 720·factor` = the selected preset's dimensions |
| Fit-to-window | scale down to fit | **unchanged** — scales down further when the window is smaller than the preset (FR-007) |

**Invariants preserved**: centered, no upscale past the preset's native size, 16:9 always, no internal reflow on resize or on size change, landscape-only + portrait rotate hint at every size (FR-020).

---

## Relationships

```text
UI Size Preset (3, closed table)
      ▲
      │ selected-by id (validated; default fallback)
      │
Display Preference ──drives──▶ factor ──feeds──▶ fitScale(w, h, factor)
                                                      │
                                                      ▼
                                          --stage-scale CSS variable
                                                      │
                                                      ▼
                                   Stage transform: scale(...) (one uniform factor)
                                                      │
                                                      ▼
                                 every element scales proportionally (FR-003/004)
```

---

## Out of scope (explicitly not modeled)

- Arbitrary/custom resolutions, non-16:9 sizes, free-form zoom (spec §Assumptions) — the set is closed at three.
- Any gameplay entity, `Decimal` quantity, RNG stream, or save field — none added or changed.
- Per-device sync of the preference — it is local-only by design.
