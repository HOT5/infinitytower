# Contract: Mine UI Copy, Readout, Lock, and Engine Denial

Binding contract for implement (FR-003–FR-009). Exact copy below is fixed by the spec
Assumptions; `/frontend-design` may refine presentation (placement, weight, color via
existing classes) but not semantics or the strings' meaning. Zero code comments anywhere
in touched files (FR-012).

## 1. User-facing copy (FR-006) — rendered text and aria text only

| Surface | Old | New (fixed) |
|---------|-----|-------------|
| Prospect button label (`#discover-vein` text) | "Discover a new vein" | "Prospect a new vein" |
| Vein counter (`#vein-counter` text) | "discovered veins: X of max (120)" | "prospected veins: X of max (120)" |
| Exhausted reason (`#discover-vein-reason` + click announcement) | "Every cell is already discovered." | "Every cell is already prospected." |
| Forest hint (`Next at the Workshop` small) | "...Then walk the Mine to discover veins." | "...Then walk the Mine to prospect veins." |
| Mine description (`#mine` muted p) | "...Discovered veins can be mined from anywhere." | "...Prospected veins can be mined from anywhere." |
| Vein field aria-label (`VeinField.tsx`) | "Vein field, X of Y cells discovered" | "Vein field, X of Y cells prospected" |
| Walk announcement (click handler) | "You walk toward an unknown cell." | **unchanged** — already prospect/unknown-cell consistent (US3 scenario 2; 117 frozen-text note) |

**Internal identifiers stay** (FR-006 allowance; research R9): DOM ids `discover-vein` /
`discover-vein-reason`, command kind `"discover"`, field `discoveredProgress`, handler and
variable names. Rule: if it is not rendered or read aloud, it does not change.

## 2. Identification readout (FR-003/FR-004/FR-005)

- Element: one text line, `id="identifying-progress"`, placed under `#vein-counter`
  (between the counter and `#mine-controls`), inside the `#mine` panel.
- Format: `Identifying: X/10 blocks` — X is `veinState.cells[veinState.characterCell]
  .discoveredProgress`; the denominator is `veinContent.tuning.identificationThreshold`
  (content-read, never hardcoded).
- Visible iff: a pickaxe is owned (`equippedTier > 0`) **and** the target cell is not
  identified. Hidden bare-handed; hidden once identified (vein row + coin art take over);
  shown at 0/10 right after a walk (truthful, anchors the loop — spec Assumptions);
  stalled cells show their persisted progress; a respawned target resets to 0/10.
- Updates within one render of the last block (store emit → React render; SC-002).
- Styling reuses existing `.muted`/`small` idioms; no new CSS rule expected; 118
  responsive rules (no overflow at 365) hold.

## 3. Prospect lock (FR-008)

- Predicate: `equippedTier > 0` ⟺ `pickaxesOwned` non-empty (tier 1 Flint opens it).
- Locked state: `aria-disabled="true"` on `#discover-vein`; reason small shows
  **"Craft a pickaxe first in the Workshop."** (honest, directs to Workshop); clicking
  announces the same text (existing aria-disabled announce idiom); the control dispatches
  nothing.
- Reason precedence: lock (bare hands) before exhausted — they cannot co-occur in
  practice (identified cells require mining, which requires a pickaxe; `pickaxesOwned`
  never shrinks), but lock is checked first.
- Unlocked: exhausted wording is the only remaining disabled state, shown when every
  walkable cell is identified (US4 scenario 3).

## 4. Engine denial (FR-009)

`applyVeinCommand(state, { kind: "discover" }, content)`:

| Condition | Result |
|-----------|--------|
| `equippedLevel(state) <= 0` | `{ state (same reference), blockReason: "tool-gap" }` — **new guard**, existing reason reused |
| pickaxe owned, no walkable unknown cell | `{ state, blockReason: "exhausted" }` — unchanged |
| pickaxe owned, walkable target | walk (characterCell moves) — unchanged |

The tool-gap denial is distinct from exhausted; state identity means the store persists
nothing (FR-010). No rng consumption on the denial path. No new `BlockReason` member.

## 5. Art contract (FR-001/FR-002)

- Backdrop bake: `buildBackdrop` only — plain slate rock, ridgeline, lamp glow, speckles
  (116/118 geometry and tones frozen). `buildCoinGrid` and `DECOR_TONE` deleted.
- Ore-coin art (`oreCellArt`, catalog primary-role tones) renders iff
  `cell.identified` — already the shipped `drawScene` behavior; unchanged.
- Active-cell overdraw (pickaxe + focus ring on top of identified art) unchanged.
- Respawned cell: art off, progress 0 (engine already resets both).

## 6. Out of scope (FR-011 boundary)

118 chrome/layout (six tabs, 65/35 split, scene column, pixel-forge chrome, responsive
rules), 115/117 engine mechanics (threshold, lattice, always-move scan with
primary-role reachability, min-2 respawn floor, stall parking), save schema, content
tables, selectors, store API.