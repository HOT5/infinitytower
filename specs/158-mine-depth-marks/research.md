# Research: Mine Vein Depth Marks

All unknowns resolved before Phase 1. The reference mock
(`mine-vein-depth-controls.html`, variant "2. Depth marks") was read in full; its demo
numbers, pools, and per-layer tiers are illustrative and are NOT copied anywhere.

## R1 — What is a layer's "required pickaxe level"?

**Decision**: `layerRequiredLevel(content, mixId, layerIndex) = max(1, min(material levels
of the layer's draw entries))`.

**Rationale**: The engine's real rule is per-block (`breakBlock`: a drawn ore yields only
when its level ≤ equipped tier; tier 0 yields nothing). A layer is therefore "unmineable"
exactly when the equipped pickaxe cannot yield ANY ore from it — i.e. when every material on
the layer is above the equipped tier, which is `equipped < min(layer levels)`. Flooring at
1 encodes "tier 0 can mine nothing". The spec's phrase "layers the equipped pickaxe cannot
mine yet" maps to this rule.

**Alternatives considered**:
- Max level of the layer's materials (the mock's apparent shape): would lock e.g. the
  Diamond vein's layer 2 forever at "level 4" although the engine lets a tier-2/3 pickaxe
  make progress there (graphite/coal draws) — invents a requirement beyond the game's real
  rules, contradicting the task brief.
- Keep the existing whole-vein max (`veinRequiredLevel`) for every mark: all four marks
  would share one lock state; the depth scale's per-layer lock indicator would be
  meaningless, and the task explicitly asks for per-layer locks.

**Verification against real content** (levels from `src/content/veins.ts` materials;
`max(1, min(...))` per layer): Coal = 1 on all layers; Iron = 1 on all layers (malachite
sporadic); Copper = 1 on all layers (copper sporadic); Diamond = 1 on all layers (coal
sporadic) — the engine already lets any tier ≥ 1 break coal/graphite draws there, so the
UI stops lying; Magnetite = 2 on all layers; Gold = 2; Manganese = 1 on L1/L2, 2 on L3/L4
(no level-≤1 ore on L3/L4 — genuinely unmineable below tier 2, matching the engine);
Cassiterite = 3; Redstone = 1 on all layers (cinnabar sporadic — the engine has always
allowed tier ≥ 1 to break cinnabar draws; today's whole-vein max gate at 4 was stricter
than the engine). The rule equals "the lowest tier at which the layer can yield at
anything", so no layer is locked that the engine would let the player mine, and the tier-0
floor keeps "no pickaxe ⇒ nothing mineable".

## R2 — Visual language

**Decision**: Translate the mock's "ticks" picker onto existing game tokens: four small
button marks over a thin baseline rail, each with a diamond tick; selected = steel-light
highlight (same family as `--steel-tab` / existing button gradients); active = small
triangle pointer; locked = mini padlock in `--warning` family (#e3c19b mock border ≈
`--warning #f1bd9e`); depleted = muted digits (`--muted`); note under Mine in
`--warning` (requirement) or `--muted` (sequence/depleted), reusing the
`.compact-reason`/`small` conventions. Font stays `--excali`; digits keep
`tabular-nums` for fallback fonts.

**Rationale**: FR-013 keeps the existing game style; the mock is the approved structure,
the stylesheet is the game's. No new palette entries, no new typeface, no canvas work
(`pixelorama`/`pixelfx` not needed — sprites are reused from the existing ore atlas).

**Alternatives considered**: the other three mock variants (rail/steps/shaft) — rejected by
the owner's variant choice.

## R3 — Where does the selected-layer (preview) state live?

**Decision**: Inside `VeinDepthRow` as `useState<number | null>`; the shown layer is
`preview ?? cell.layerIndex`. Auto-follow (FR-011): when `cell.layerIndex` changes and the
preview equals the previous active layer, move the preview to the new active layer;
otherwise keep the preview.

**Rationale**: Preview is pure view state, per row, never persisted (spec Assumptions).
Row-local state avoids a screen-level Map keyed by cell index (which would need cleanup on
respawn/reorder). Rows keep stable keys by cell index, so state survives re-renders.

**Alternatives considered**: screen-level `Map<cellIndex, layer>` — more plumbing, same
behavior; URL/store state — persistence is out of scope and would touch the save schema.

## R4 — Disabled Mine button mechanics

**Decision**: Follow the existing game convention (`renderVeinRow`): `aria-disabled` +
guarded `onClick` that calls `announce(...)` with the same note text; the row gets a
blocked data-state for styling. Note element carries the reason and is referenced by
`aria-describedby`.

**Rationale**: Consistency with every other row in the screen (FR-013); the mock's native
`disabled` would silently swallow the click announcement the game already makes
(spec US2 scenario 5 requires the reason to be announced).

**Alternatives considered**: native `disabled` attribute — rejected per above.

## R5 — Layer contents data

**Decision**: Materials = `layerDrawEntries(content, mixId, layerIndex)` values, deduped in
role order; names from `content.materials`; sprites via existing
`spriteCell("material", id)` + `OreSprite` (the ore atlas). Blocks remaining =
`cell.remainders[layer]` (`Decimal.toString()`); future layers legitimately show their full
budget (remainders initialize to budget and only the active layer decrements) — same
semantics as the mock's prefilled `left` arrays.

**Rationale**: Reuses the engine's existing layer-role seam (Principle II/X) and the
existing sprite pipeline; zero new data.

**Alternatives considered**: hand-listing pools in the component — rejected (demo-data
copying risk, violates FR-012).

## R6 — Note precedence

**Decision**: depleted → pickaxe requirement → sequence, mirroring the mock's
`restriction()`. Note precedence also drives the lock indicator (lock shown only when the
requirement note applies, as in the mock).

**Rationale**: The mock is the approved design; its precedence keeps exactly one note under
the button at all times.

## R7 — Scroll list compatibility

**Decision**: Keep the existing `useLayoutEffect` measurement (first three rows →
`max-height` on `#vein-list`) and the discovery-order unshift. Rows remain direct children
of `#vein-list`; only their inner markup changes.

**Rationale**: FR-013 requires the scrolling behavior (scroll only the vein list, from the
fourth vein) to be kept; the measurement is markup-agnostic (it measures rendered row
boxes), so taller depth-mark rows work without changes.

**Alternatives considered**: rewriting the scroll logic — rejected (ponytail rung 2: it
already lives here and still works).