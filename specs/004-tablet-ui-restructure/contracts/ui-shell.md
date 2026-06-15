# Contract: UI Shell, Navigation & Preserved Behavior

**Feature**: 004-tablet-ui-restructure | **Type**: presentational structure + behavior contract

Three contracts in one document:

- **A. Shell structure & screens** — the landscape frame, nav, top bar, settings, and per-screen
  content (FR-001…FR-024).
- **B. ARIA anchors & accessibility** — stable, test-facing accessible names/roles (FR-028).
- **C. Preserved-behavior invariants** — the regression boundary (FR-027; Constitution II–V).

---

## A. Shell structure & screens

### App shell (`App.tsx`)

| Region | Required content |
|--------|------------------|
| Top bar | Spirit Stones balance (left/center) + **gear** settings button (top-right) (FR-009) |
| Nav rail | Icon buttons: **Home · Tower · Stats**, active one indicated (FR-002) |
| Screen area | Exactly one active screen (Home/Tower/Stats); preserves fight state across switches (FR-003) |
| Rotate hint | Below the min landscape width, a "rotate your device" hint; controls stay reachable (FR-025) |

- Default active screen = **Home** (FR-005). Active screen is ephemeral state, never saved.
- The old **bottom** Export/Import/Reset row MUST be **removed** (FR-011).

### Home screen (`HomeScreen.tsx`)

| Element | Requirement |
|---------|-------------|
| Compact player status | At least level, HP, MP, beside the fighter (FR-006); subset of Stats (FR-023) |
| Mob fighter | Current enemy (name, HP, ATK/DEF/XP) + **Punch**; existing combat behavior (FR-007) |
| No-enemy state | If position has no enemy, prompt to choose a zone — no crash/dead-end (FR-008) |

### Tower screen (`TowerScreen.tsx`)

| Element | Requirement |
|---------|-------------|
| Floors & zones | All floors + zones with locked / current / cleared states (FR-013) |
| Per-zone counts | "defeated / remaining" (or cleared badge) per zone, from `zoneProgress()` (FR-014) |
| Selection | Unlocked zone → move fight to its first enemy; locked → visually distinct, non-selectable (FR-015) |
| Ascend | Player-confirmed ascension under existing rules (FR-016) |
| Zone preview | Hover/focus/tap → recommended stats + average drop + enemy roster, from `zonePreview()` (FR-017, FR-020) |

### Stats screen (`StatsScreen.tsx`)

| Element | Requirement |
|---------|-------------|
| Full sheet | Level, XP→next, STR/AGI/INT, HP, MP, Attack, Defence, unspent points, lifetime counters (FR-021) |
| Allocation | Spend point / auto-even-split, existing behavior (FR-022) |
| Resource summary | Read-only Spirit Stones balance + totals; **no** separate Inventory (FR-024) |

### Settings popover (`SettingsMenu.tsx`)

| Element | Requirement |
|---------|-------------|
| Trigger | Top-right gear (FR-009) |
| Actions | Export, Import, Reset — existing behavior incl. Reset confirmation (FR-010) |
| Dismiss | Escape / close / outside-click; focus returns to gear; focus-trapped while open (FR-012, FR-028) |

---

## B. ARIA anchors & accessibility (stable test-facing names)

These accessible names/roles are the **stable anchors** for the updated smoke test and for
assistive tech. They MUST be present:

| Anchor | Role / query | Where |
|--------|--------------|-------|
| `Infinity Tower` | text | top bar title (unchanged) |
| `Spirit Stones` | label (`aria-label`) | top bar balance (unchanged) |
| `Settings` | `button` name `/settings/i` | top-right gear |
| `Home` / `Tower` / `Stats` | `button` names | nav rail items; active has `aria-current="page"` |
| `Combat` | region `aria-label="Combat"` | mob fighter (Home) — unchanged from today |
| `Punch` | `button` name `/punch/i` | mob fighter (Home) — unchanged |
| `Character` | region `aria-label="Character"` | full sheet, now on **Stats** screen |
| `Tower map` | region `aria-label` | Tower screen |
| Zone buttons | `button` per zone | Tower screen; locked → `disabled`/`aria-disabled` |
| Zone preview | associated with its zone (e.g., `aria-describedby`) | reachable by focus, not hover-only |

Accessibility requirements:
- Every interactive control is keyboard-operable with a **visible** focus indicator (FR-028).
- Decorative icons use `aria-hidden="true"` and never remove a control's accessible name.
- The active screen is programmatically determinable (`aria-current`) (FR-028).
- Screen-transition/popover motion respects `prefers-reduced-motion` (FR-029).
- Numbers render via `formatInt`/`formatDecimal` — compact, never clipped/`NaN`/`Infinity`
  (FR-026, SC-011).

---

## C. Preserved-behavior invariants (regression boundary)

The restructure MUST keep all of the following intact (FR-027; Constitution II–V):

### C1. Intents & store (no behavioral change)

| Surface | Must keep dispatching / calling |
|---------|--------------------------------|
| Mob fighter | `{ type: "punch" }` |
| Attribute allocator | `{ type: "allocate", attr }`, `{ type: "autoAllocate" }` |
| Tower zone select | `{ type: "selectZone", floorIndex, zoneIndex }` |
| Ascend | `{ type: "ascend" }` |
| Settings | `store.exportSave()`, `store.importSave()`, `{ type: "reset" }` after confirm |

- The store `Action` union and reducers are **unchanged** — **no new action types**.
- Import failure shows a graceful error and preserves existing progress (FR-010).

### C2. Engine / content / state / save (unchanged)

- **No** edits under `src/content/`, `src/state/store.ts`, `src/engine/save/`, `src/lib/`, or any
  existing `src/engine/*` file. The **only** engine addition is the new, pure
  `src/engine/preview.ts` (read-only; see [preview-selectors.md](./preview-selectors.md)).
- **No** change to `SaveEnvelope` shape or `version` (= 2); **no** migration.
- A save exported before the restructure loads afterward with no migration and no data loss
  (SC-008). The active screen is never written to the save.

### C3. Tests

- All existing **engine/economy/save** unit tests pass **unchanged**.
- `tests/smoke/app.test.tsx` is **updated** to the new shell: it asserts Home is default
  (`Combat` + `Punch` present), then **navigates to Stats** (click the `Stats` nav button) to
  assert the full `Character` sheet / XP growth. It uses the Section B anchors so it is robust to
  styling. New `tests/unit/preview.test.ts` covers the pure selectors.
