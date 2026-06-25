# Research — Equipment UI Polish (019)

No NEEDS CLARIFICATION markers; this is the minimum record of design pivots.

## Decision 1 — Label vocabulary for hardness/density tiers

**Decision**: Author two `Record<number, string>` maps in `src/content/mining.ts` covering tiers 1–8.
- Hardness: Soft, Firm, Hard, Stony, Rocky, Dense, Compact, Adamant.
- Density: Loose, Packed, Heavy, Solid, Cored, Massive, Leaden, Plumb.

**Rationale**: One authored source (FR-007). Eight slots cover the current max (7) plus one slot of headroom so the next pickaxe tier added does not require a content edit on this feature's path. Domain-flavoured words (mining/geology register) match the established sketch/whiteboard theme without needing icon work.

**Alternatives considered**:
- *Compute label from tier number programmatically* — rejected: no genuine pattern (`tier+'-hard'` is uglier than authored words), and the words carry useful flavour.
- *Per-pickaxe authored label string* — rejected: 7 pickaxes × 2 codes = 14 strings to keep in sync vs 16 in a shared map; the per-pickaxe approach also smudges the data model (label is a property of the *tier number*, not the pickaxe).
- *Localisation framework* — YAGNI; one-locale game today.

## Decision 2 — Cost progress visualisation

**Decision**: CSS `::after` pseudo-element on the disabled Buy button, with `transform: scaleX(var(--progress))`. React sets `--progress` inline on the button only when disabled.

**Rationale**: Zero new DOM, zero JS animation, zero dep. The button already exists for both states; the progress bar is decorative emphasis on top of the always-visible cost text. Sketch theme tolerates a 2px ink rule (already used elsewhere in the UI).

**Alternatives considered**:
- *Native `<progress>` element* — rejected: forces a separate node + label and brings its own UA styling we'd have to override; the progressbar role is informational duplication of the already-visible cost text.
- *Recharts / d3 micro-bar* — rejected (rung 4): a new dep for two-pixel ink.
- *Replace the button with a "Saving… 60%" text* — rejected: regresses the affordance and removes the disabled-button hint to assistive tech.

## Decision 3 — Tier rank indicator visual

**Decision**: Numeric badge holding `tier.tier` (integer, already authored).

**Rationale**: Unambiguous, scales to any future tier count, needs no legend, costs one circular span. Matches the existing sketch BEM block (border + monospace numeral).

**Alternatives considered**:
- *Star count (★★★★☆)* — rejected: caps visually around 5 and adds a "max stars" decision the spec doesn't ask for.
- *Colour ramp on the row* — rejected: collides with the equipped-row green and the locked-row dashed treatment; would force a third axis of meaning.
