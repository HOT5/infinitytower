# UI Contract: Mine — Always-Available Dig Stone

The module seams this feature touches, the DOM contract of the new row, and the frozen contracts it must preserve. DOM-only verification throughout (FR-010): every guarantee below is checkable via DOM queries and state reads — no screenshots, no image reads.

## Seams touched

### `src/ui/screens/SteamMvpScreen.tsx` (the only source file changed)

- `veinRowIconName`: one added branch mapping `mine-stone` → `"stone"` (existing `PixelIcon` mask; zero invented art, 143 contract).
- New `onMineStonePress` handler + `mineStoneVeinRows: VeinRow[]` literal beside `forestVeinRows`/`riverbankVeinRows` (research D1/D2/D4).
- New `#mine-actions` container inside `section#mine`, above `#mine-controls`.
- Untouched: `renderVeinRow`, `renderRow`, `onActionClick`, `onRiverbankPress`, `VeinField`, all engine/content/state modules, `styles.css` (class-based `.action-row` styling already covers the new container — research D4).

## DOM contract — the new row

| Requirement | Contract |
|---|---|
| Container | `div#mine-actions` inside `section#mine`, before `#mine-controls`; contains exactly one row |
| Row | `.row.action-row` (standard layout — **no** `forest-gather` class, research D4), `data-state="ready"` |
| Button | `button#mine-stone`, class `button`, accessible name "Dig stone" (from `verb` via `aria-label`), tool-stamp `pick` icon inside |
| Never gated | no `aria-disabled` attribute ever set (never `"true"`); `#mine-stone-reason` (`.reason`) always empty; holds on every profile state — bare hands, pickaxe equipped, field exhausted, Steam Age complete |
| Row copy | name "Stone" / detail "Loose stone at the pit face"; inputs "by hand"; outputs "+1 Stone"; leading `PixelIcon` name `stone` |
| Press effect | `+1 stone` in `store.getSteam().state.inventory`; `#feedback` (`role="status"`, `aria-live="polite"`) text contains "Dug 1 stone."; button stays immediately pressable (no cooldown, no debounce) |
| Quest effect | second press within a fresh profile settles `q-stone` (`facts["q-stone"] === true`); quest book entry (144 overlay) shows the quest Completed |
| Id uniqueness | `mine-stone` is globally unique in the document (smoke invariant `steam-mvp.test.tsx:109-110`); distinct from the Inventory row `gather-mine-stone` |
| a11y/keyboard | standard labeled `<button>`: Enter/Space activation, focus ring, ≥44px touch target via existing `.action-row .button` CSS (styles.css:1152); no horizontal overflow at 365px (existing `.action-row` responsive rules) |

> **Superseded by 148**: rows outside the Inventory ledger now render as compact action rows (`.compact-row`) — the `.row.action-row` layout and the tool-stamp inside the button no longer apply to this row (tool stamps render on Inventory rows only). Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

## DOM contract — scene immutability

- `canvas.vein-field` attributes, child count, and the scene surface's zero-interactive-elements invariant are identical before and after any number of presses (116 display-only, 136/137 square-canvas contracts).
- No new canvas animation, no `data-*` animation hooks, no inline motion styles (reduced-motion smoke test stays green).
- No interactive element is added anywhere inside the scene surface; the row lives in the work column's `section#mine`.

## Frozen contracts preserved (FR-008)

- **142**: Forest `#forest-actions` still contains exactly `["Cut wood", "Gather flint", "Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt"]` with unchanged announcements — this feature adds no Forest row and touches no Forest code path.
- **118/136/137**: six-tab rail order, 65/35 split, persistent scene column, square scene surfaces, responsive bar rules — no layout/CSS change.
- **138/140**: forest trees and river flow untouched (no Forest scene edits).
- **143**: existing `stone` icon mask reused; zero new art files.
- **144**: quest book overlay untouched; `q-stone` copy already reads "Pick up loose stone in the Mine" — this feature makes it true without editing it.
- **116**: vein prospect/mine flow (`#discover-vein`, `#mine-block`, `#vein-counter`, `#identifying-progress`, `mine-vein-*` rows) gating, reason texts, and dispatches unchanged — the new row is additive above `#mine-controls`.
- **FR-006**: Inventory gather lane `#gather-mine-stone` ("Collect loose stone") unchanged — duplication precedent (Forest wood has both a Forest row and an Inventory-lane row today).
- **FR-007**: no recipe/cost/yield/quest-target/vein changes; no save-schema change; no combat words in any new string (smoke combat-regex gate).

> **Superseded by 148**: the 142 quote above is historical — the Forest panel is now a grouped compact panel ("Forest edge" / "Riverbank") and the water button reads `Fill bucket`, not `Fill up bucket`. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.