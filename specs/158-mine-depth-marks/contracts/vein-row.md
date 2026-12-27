# Contract: Prospected-vein row (Mine tab)

The row is the UI contract between game state and the player. Ids and classes are stable
hooks for verification; text strings are the exact player-facing copy.

## Structure (per row, `article.vein-depth-row`, key = cell index)

1. **Identity** — existing mix sprite (`OreSprite`, `spriteCell("mix", mixId)`) +
   "{Mix} vein" name, then the depth scale.
2. **Depth scale** — `div.depth-marks[role=group][aria-label="View layers of {Mix} vein"]`
   containing four `button.depth-mark` (text "1"–"4", in layer order):
   - selected mark: `aria-pressed="true"` + selected styling;
   - active mark: `aria-current="true"` + pointer marker (distinct from selected);
   - locked mark (`equippedTier < layerRequiredLevel`): mini lock indicator,
     `aria-hidden` decoration;
   - depleted mark (`remainders[L] == 0`): muted styling;
   - `aria-label` = "View layer N" + ", current layer" when active + the note text when
     the layer is blocked (so screen readers hear the same reason as the Mine note).
   - Every mark is clickable in every state (preview never blocked).
3. **Contents** — line "Layer {N} · {blocksLeft} blocks left" or "Layer {N} · Depleted",
   then the ore pool: one chip per distinct ore of layer N — atlas sprite
   (`OreSprite`, `spriteCell("material", id)`) + material display name.
4. **Action** — `button.button` "Mine" (id `mine-vein-{cellIndex}`, kept from the old row)
   + note `p` (id `mine-vein-{cellIndex}-note`) below it.

## Mine button states

| State | Button | Note (exact text) | Note style |
|-------|--------|-------------------|------------|
| Ready (shown layer = active, requirement met) | enabled | action result message when present (`.action-result`, green) — e.g. "You mine the {Mix} vein." / "{Mix} vein depleted." | green |
| Depleted layer | `aria-disabled` | "Layer depleted." | muted |
| Requirement (`equippedTier < required`) | `aria-disabled` | "Requires a level-{required} pickaxe." | warning |
| Sequence (shown layer ahead of active, pickaxe-reachable) | `aria-disabled` | "Finish layer {activeLayer+1} first." | muted |

Precedence: depleted → requirement → sequence. A blocked button's click announces the same
note text under the row's existing announce owner (`mine-vein-{cellIndex}`) and mines
nothing; an enabled button dispatches the existing `mineVein` command unchanged.

## Removed from the row (must not reappear)

- "your pickaxe" / "+1 ore" measure line
- row-level "Layer N, X blocks left" detail line
- persistent pickaxe/layer/lock info lines

## Kept unchanged

- `#vein-counter` "Prospected veins: X of 120", `{result("veins")}` beneath it
- `#vein-list` scroll measurement (three-row max-height, scrolls from the fourth vein)
- Prospecting controls, Dig stone action, Mine section heading/tool state
- announce owners and message routing (`mine-vein-{index}`, `veins`)