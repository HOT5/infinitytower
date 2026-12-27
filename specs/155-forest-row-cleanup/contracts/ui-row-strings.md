# Contract: Rendered Resource-Row Strings

The player-visible contract for resource/gathering rows after this feature. Applies to every screen and tab (FR-001/FR-003 are UI-wide).

## Yield (measure) line

- Hand-gathering rows: exactly `"<amount> <Resource>"` — e.g. `1 Wood`, `1 Flint`, `1 Dirt`, `1 Clay`, `1 Gravel`, `1 Water`, `1 Stone`.
  - MUST NOT contain any `By hand` / `by hand` prefix or a leading arrow.
- Genuine input→output rows (smelting, processing): keep `"<input> → <output>"` — e.g. `1 Copper → 1 Copper ingot`. Unchanged by this feature.

## Status line

- A ready-but-unblocked row: **empty** (no `Ready` placeholder anywhere).
- Blocked row: the requirement/reason hint (unchanged precedence — hint wins over any status).
- Completed row: `Complete` (unchanged).

## Water row (Riverbank, `forest-water`)

- Locked (before fact `q-bronze`): hint line reads exactly `Requires a bucket.`; button `aria-disabled="true"`; clicking gathers nothing. The click announcement keeps its existing blocker text (out of scope).
- Unlocked: yield line reads `1 Water`; one gather increases water by exactly 1; feedback reads `Collected 1 water.`

## Preserved invariants

- Pixel-art style, icons, layout, row order, verbs (`Cut wood`, `Fill bucket`, …), and interactions are byte-identical to before (FR-007).
- Compact action rows (Overview/Power tabs) keep their derived text; the gather row's `+N per action` measure now reads `+1 per action` automatically from content.