# Phase 0 Research: 035 — Market BARS Tab: Bar Icons

No NEEDS CLARIFICATION items — the spec was written against verified code
facts. This file records the verification (2026-12-19) behind the plan's
binding decisions.

## R1. Where do the BARS rows live, and what is the sibling treatment?

- **Decision**: extend the Bars branch of `src/ui/screens/MarketScreen.tsx`
  (~80–103); mirror `MarketPanel.tsx:104-109`.
- **Rationale**: the Ores rows render `<OreIcon oreId={ore.id} size={40} />`
  as the first child of `.mkt-row__who` (flex, `align-items:center`,
  `gap:11px` — styles.css:2322-2327). The Bars rows already reuse that exact
  cell class but omit the icon child. Adding the same-shaped child produces
  identical slot/gap/alignment with zero CSS.
- **Alternatives considered**: a new row layout or icon wrapper — rejected;
  the sibling idiom IS the spec's "same slot, same size" requirement
  (FR-001/FR-002), and any new wrapper would be a CSS diff for nothing.

## R2. Does a ready-made ingot icon component exist?

- **Decision**: reuse `IngotIcon` (`src/ui/components/IngotIcon.tsx`, 033)
  as-is.
- **Rationale**: it already implements everything FR-001/FR-003/FR-006 need:
  strips the `-bars` suffix from `barId` (matches `content.bars` ids exactly,
  e.g. `copper-bars`), tints from the 027 `ORE_COLORS` palette, renders
  `null` for unknown ids (graceful text-only degradation), and sets
  `aria-hidden="true"`. `FurnaceScreen.tsx:216` already consumes it at
  `size={40}` with the `.ingot-icon` drop-shadow treatment
  (styles.css:2762-2766) — same shadow idiom as `.ore-icon` (2311-2314).
- **Alternatives considered**: extending `OreIcon` with a bar mode —
  rejected per 033's documented seam (bars are not ore; the two id
  namespaces stay in separate components).

## R3. Palette coverage — can the FR-003 fallback trigger on shipped content?

- **Decision**: no — verified all 9 `content.bars` ores (`copper`, `iron`,
  `magnetite`, `cassiterite`, `cinnabar`, `sulfur`, `ruby`, `gold`,
  `redstone`) have both `ORE_COLORS` entries (oreColors.ts) and
  `SMELTABLE_BAR_ORES` membership. The fallback path is dead code on shipped
  content and stays as a seam for future content (spec Assumptions).
- **Rationale**: spec Edge Cases already verified this 2026-12-19; re-verified
  against `oreColors.ts` and `mining.ts:1131+` during planning.

## R4. Test coverage gap for the BARS tab

- **Decision**: add one small `tests/unit/ui/MarketScreen.test.tsx`; do not
  extend the smoke.
- **Rationale**: no test today renders the Bars tab (smoke stops at the Ores
  tab; `MarketPanel.test.tsx` isolates the Ores panel timing contract). The
  plan's check asserts icon-per-row + disabled sells at zero held — the
  mechanical floor of SC-001/SC-003. The smoke stays untouched (SC-004: the
  combat-regex gate must keep passing without edits; the icon renders no
  text).
- **Alternatives considered**: extending `app.test.tsx` — rejected; the
  smoke is navigation-level, and a dedicated small file matches the 034
  precedent (`EquipmentScreen.test.tsx`) and keeps the smoke diff at zero.

## R5. Out-of-scope surfaces (confirmed untouched)

- Inventory held-bars strip: text chips per 031 §2 "NO OreIcon" clause —
  extending it would be a separate follow-up (spec Assumptions).
- Furnace recipe rows: already carry ingot icons since 033.
- Row grid: the 4-column bars variant keeps its `--mkt-cols` override; the
  icon lives inside the existing first cell, so columns are unaffected
  (FR-004, Edge Cases).