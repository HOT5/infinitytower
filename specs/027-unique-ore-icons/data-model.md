# Phase 1 Data Model — 027 Unique Ore Icons

Pure presentation feature: no engine state, no save data, no state
transitions. The "data" is the two keyed structures inside the UI layer.

## Entities

### 1. OreId

- `string` — one of the **49** ids of `miningContent.oreTypes`
  (`src/content/mining.ts`, feature 026). This feature adds and removes no
  ids.
- Legacy dead keys (`iron-ore`, `tin`, `silver`, `platinum`, `obsidian`,
  `titanium`, `uranium`, `palladium`, `iridium`, `osmium`, `mythril`,
  `adamantite`, `voidstone`) share the same key space but are not produced by
  current content; they stay resolvable (FR-006).

### 2. OrePaletteEntry

- Shape: `ORE_COLORS: Record<string, [m0, m1, m2]>` in
  `src/ui/components/oreColors.ts` — three mineral hex colours
  (light / mid / deep), consumed by the motif as `(m0, m1, m2)`.
- Validation rules (FR-002):
  - present for **all 49** current ids (41 additions + coal update; the 7
    already-curated entries that match the preview stay as-is);
  - never deep-equal to `FALLBACK_COLORS` for any current id;
  - coal: near-black `["#9ca3af", "#4b5563", "#1f2937"]` (preview v2).

### 3. Motif

- Per-id React fragment (SVG elements) drawn on the shared charcoal rock
  chunk (`ROCK_BODY` / `ROCK_LIGHT` / `ROCK_SHADE`), viewBox `0 0 24 24`.
- Source of truth: `specs/027-unique-ore-icons/preview-v2.html` (FR-004 —
  copied, not re-derived).
- Validation rules (FR-001/FR-003):
  - present for **all 49** current ids — no current id may reach the
    `default` single-vein fallback;
  - pairwise distinct markup across the 49 (no shared shape family).

### 4. Treatment tag (documentation only)

- From preview v2, per ore: `keep` (2 — copper, gold), `reuse` (1 — iron),
  `new` (24), `redrawn` (22). Guides the diff review, not runtime behaviour.

### 5. Generic fallback (retained)

- `default` motif (single grey vein stroke) + `FALLBACK_COLORS` — kept for
  ids **outside** the current 49 (future content degrades gracefully).

## Relationships

- `OreId` → exactly one `OrePaletteEntry` and one `Motif` (1:1 for the 49).
- Dark-rock variant (`ROCK_DARK`) is keyed only to the legacy `obsidian` /
  `voidstone` ids — unchanged by this feature; all 49 current ores use the
  standard `ROCK` tones (per preview v2).