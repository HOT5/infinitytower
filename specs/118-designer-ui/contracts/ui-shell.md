# UI Shell Contract: Designer UI Mockup — Steam Shell Reproduction

**Feature**: 118 designer-ui | **Date**: 2026-12-26

Binding contract between the shipped shell and the design handoff. Values marked DESIGN are
transcribed from the read-only mockup; values marked KEEP are the current shipped behavior
that must survive the reskin byte-for-byte in semantics.

## 1. Tab rail

| # | id | label | panel | icon mask |
|---|----|-------|-------|-----------|
| 1 | `tab-forest` | Forest | `#forest` | forest |
| 2 | `tab-mine` | Mine | `#mine` | pick |
| 3 | `tab-workshop` | Workshop | `#workshop` | bench |
| 4 | `tab-power` | Power | `#power` | steam |
| 5 | `tab-tower` | Tower | `#tower` | tower |
| 6 | `tab-inventory` | Inventory | `#inventory` | inventory-grid |

- DESIGN order exactly as above; fresh session selects tab 1 (Forest).
- KEEP: `role="tablist"` / `role="tab"` / `role="tabpanel"` semantics, `aria-controls`,
  `aria-selected`, roving `tabIndex`, ArrowLeft/ArrowRight wrap, Home → Forest, End →
  Inventory, `tabRefs` focus management.
- DESIGN selected state: wood-tone forge plate + bright text; idle: muted.

## 2. Header bar

Left → right: mark, brand, era chip, wallet (margin-left auto), Settings chip.

- Mark: 10×10 pick pixel icon replaces the `⚒` glyph (KEEP `aria-hidden`).
- Era chip: KEEP existing `eraText` values and `#era` id.
- Wallet tokens (KEEP ids, values, aria-labels; DESIGN pixel icons):

| token | resource | icon mask | value id |
|-------|----------|-----------|----------|
| 1 | Wood | wood | `bar-wood` |
| 2 | Flint | stone | `bar-flint` |
| 3 | Cu ingot | ingot | `bar-copper-ingot` |
| 4 | Fe ingot | ingot | `bar-iron-ingot` |

- Settings chip (D4): labeled "Settings", top-right of the bar, present on every tab.
  Opens a dropdown popover (KEEP: `#export-save`, `#original-option` hidden-when-null,
  `#import-save` file input, `#storage-status` — all handlers unchanged). Dropdown:
  `aria-expanded` on the chip, closes on Escape and outside click, returns focus to the chip.

## 3. Scene column (right, ≥960px; stacked below work <960px)

- Order top → bottom: status caption, scene surface, Quest Book, Quest goals.
- Scene per tab: Forest → `#forest-scene` canvas (KEEP 400×250, frozen art);
  Mine → `.vein-field` canvas (KEEP 400×250, frozen art); Workshop/Power/Tower/Inventory →
  outpost map canvas (DESIGN 192×192 native, code-drawn).
- All scene canvases: KEEP `image-rendering: pixelated`, CSS-scaled to column width, frozen
  `width`/`height` attributes.
- Status caption (DESIGN, above the scene): `● <status>` where status follows the ladder in
  [data-model.md](../data-model.md) § SceneColumnContent; derived read-only, no new state.
- Outpost map (DESIGN): terrain/roads/trees base; a building appears per installed equipment
  (workbench, furnace, boiler, processor); boiler/processor render lit with smoke particles
  only while Steam is actually running; reduced motion and hidden document settle the loop.

## 4. Action rows

KEEP structure and information; DESIGN row layout.

- Column 1: pixel icon (~26px) + bold name + detail small.
- Column 2: inputs small + outputs small (KEEP hide-held rule for wood/stone gather rows).
- Column 3: action button containing a tool-stamp pixel icon + verb label, reason small
  (`KEEP` ids `${action.id}-reason`, `aria-describedby`, `aria-disabled`, `aria-label`),
  jump button (KEEP `data-jump`, hidden logic, `jumpLabel` text).
- KEEP: `data-command`, `data-item`, `data-state`, forest primary-button large wooden-plate
  treatment (FR-016, Excalifont), complete labels, `awaiting` gating removed with the lanes.

## 5. Chrome tokens (DESIGN)

- Palette: `--bg:#13191c` `--panel:#1b2227` `--tile:#242e33` `--border:#414e54`
  `--text:#efe8d8` `--muted:#aebbc1` `--amber:#e5b472` `--green:#a4bc87` `--blue:#b5d5df`;
  forge wood `#ae784b`, brass `#dcad68`.
- Panels: square corners, inset bevel highlight, `--tile` inner surfaces for kv/inputs.
- Buttons: forged pixel plates — timber primary / slate secondary × ready / hover / pressed
  (inset shift) / locked (hatch + padlock mark) / complete (muted) / selected; brass focus
  ring; no layout shift between states. Behavior, enable/disable semantics and labels: KEEP.
- Progress (quest pin meter, manual batch, Steam batch, proof): segmented amber pixel bars;
  KEEP `<progress>` elements, values, `aria-label`s.
- Display type: Excalifont on brand, panel headings, Inventory summary, Forest primary
  button; body keeps the current stack.
- Notices (offline, recovery), jump links, shortage text, focus outlines: DESIGN colors and
  square chrome; KEEP behavior and text.

## 6. Breakpoints (DESIGN)

- ≥960px: `main` grid `minmax(0,65fr) minmax(0,35fr)` — work left, scene column right;
  crossing the breakpoint loses no tab selection, scene state or focus; canvases keep native
  resolution.
- ≤959px: single column — work first, scene column directly below, goals surfaces stacked
  after the scene.
- ≤470px: tab buttons stack icon over label at compact type; wallet/rows compact; no
  horizontal overflow.
- ≤365px: bar fits brand + wallet + Settings without wrapping or clipping.
- All interactive controls: KEEP ≥44px touch targets.

## 7. Frozen boundaries (KEEP, untouched by this feature)

- `src/engine/**`, `src/content/**`, `src/engine/save/**` (schema v21/v22, migrations),
  `src/state/store.ts`, offline summary computation, announcements and reason text,
  combat-word smoke gate, 115/116 scene art contract.
- Shipped code carries no comments (FR-023).