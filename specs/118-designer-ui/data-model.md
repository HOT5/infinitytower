# Phase 1 Data Model: Designer UI Mockup — Steam Shell Reproduction

**Feature**: 118 designer-ui | **Date**: 2026-12-26

This feature introduces **no persisted state and no engine state**. Save schema stays v21
(coal) / v22 (steam); tab selection remains session-only React state; the caption is derived
read-only. All entities below are UI-layer shapes.

## Entities

### ScreenTab

- **Shape**: `"forest" | "mine" | "workshop" | "power" | "tower" | "inventory"`.
- **Owner**: `useState` in `SteamMvpScreen` (session-only, default `"forest"` — D5).
- **Rules**: rail presents exactly the six tabs in that order (FR-001); selection is never
  persisted (a save never carries a tab id); Home/End resolve against the ordered list.

### Shell regions

- **Header bar**: mark (pixel pick icon), brand, era chip (existing `eraText`), wallet,
  Settings chip + dropdown.
- **Tab rail**: six `role="tab"` buttons inside the existing `role="tablist"`; roving focus,
  Arrow/Home/End semantics unchanged (FR-010).
- **Work column**: worksite panels (Forest, Mine, Workshop, Power, Tower, Inventory) +
  offline/recovery notices + action feedback live region.
- **Scene column** (right, persistent): status caption + scene surface + Quest Book +
  Quest goals.

### SceneColumnContent

- **Shape**: `{ scene: "forest" | "vein" | "outpost"; caption: string }`, selected per active tab.
- **Mapping** (FR-005): Forest tab → Forest scene (frozen, 400×250 native); Mine tab → vein
  field (frozen, 400×250 native); Workshop/Power/Tower/Inventory → outpost map (new,
  192×192 native). All CSS-scaled, `image-rendering: pixelated`.
- **Caption ladder** (FR-006), pure read-only derivation from existing state, in priority
  order:
  1. `view.proof.won` → "Steam Age complete"
  2. Steam running (`utilityRow.allocated > 0`) → "Steam running"
  3. Processor demand with no Steam (`request > 0` while not running) → "Steam waiting"
  4. Pickaxe owned (`veinRuntime.state.pickaxesOwned.length > 0`) → pick-ready wording using
     game terminology (D1 — not the mockup's stale "Stone pick ready"; exact wording finalized
     at the frontend-design gate)
  5. otherwise → "Hand gathering"
- **Validation**: no new state may be introduced; the derivation is a pure function of
  existing `SteamRuntimeState` / `VeinState` values.

### OutpostMap inputs (read-only props)

- `installed`: `{ workbench, furnace, boiler, processor }` booleans from
  `state.machines[id].installed`.
- `steamRunning`: boolean from `view.utilityRows[0].allocated > 0`.
- Behavior: buildings render per installed flag; lit + smoke animate only while
  `steamRunning`; reduced motion / hidden document settles the loop like existing scenes
  (FR-018). No props mutate state.

### Chrome assets (code-drawn, design-exact)

- **Palette tokens**: dark teal set — `--bg:#13191c`, `--panel:#1b2227`, `--tile:#242e33`,
  `--border:#414e54`, `--text:#efe8d8`, `--muted:#aebbc1`, `--amber:#e5b472`,
  `--green:#a4bc87`, `--blue:#b5d5df`, wood `#ae784b`, brass `#dcad68`.
- **Icon masks**: 13 design masks (wood, stone, ore, pick, bench, forest, steam, ingot, tower,
  inventory-grid, quest, water, furnace) + game aliases (flint → stone; iron/ores → ore family;
  ingots → ingot). Drawn at 10×10, scaled to ~20px (tabs) / ~26px (row names) via CSS.
- **Plate variants**: timber primary + slate secondary × ready/hover/pressed/locked/complete/
  selected, plus brass focus ring; drawn as 96×24 pixel plates, applied per state with no
  layout shift.

### Stockpile ledger (moved, not new)

- Existing `view.stockRows` (`SteamStockRow[]`: resourceId, name, available, reserved, net)
  now render as the Inventory tab's always-visible content. No shape change; the
  `<details>` wrapper is replaced by the panel body.

### Goals surfaces (relocated, not removed)

- Quest Book (pinned goal, progress meter, jump, Stockpile→Inventory jump) and Quest goals
  list move from the aside into the scene column (desktop: beneath the scene; mobile: stacked
  after it). Pinning, progress and jump behavior unchanged (FR-008, D2).

## State transitions

None. The only state transitions in the diff are session-scoped UI state: active tab (default
Forest), Settings dropdown open/closed, and the existing announcement/pin/offline-dismiss
states — all unchanged in semantics.