# Phase 0 Research: 033 — Furnace Pure-A Recipe Rows + Copper Bar Icon

All Technical Context unknowns were resolved by reading the repo (no
NEEDS CLARIFICATION remained — the spec is owner-approved with no
clarification markers). Decisions recorded here.

## R1. Layout: Pure A is settled — do not re-litigate

- **Decision**: implement the owner-approved pure-A row (icon flow main line,
  conversion demoted to a sub-line, no title block).
- **Rationale**: the spec records the owner's choice; the hybrid variant was
  rejected; the approved mockup (v5) bullets are authoritative.
- **Alternatives considered**: hybrid row (title + flow) — rejected by owner.

## R2. How the copper row opts into the flow layout

- **Decision**: an optional `iconFlow?: boolean` field on `SmeltRecipeDef`
  (content data), set on `smelt-copper` only; `FurnaceScreen` branches on
  `recipe.iconFlow`.
- **Rationale**: Principle II/XI — the row variant is authored content, so the
  planned iron cycle (spec assumption: iron gets the treatment later) is a
  one-line content edit plus icon art, not a UI code change. The field is
  optional, display-only, unvalidated, and never saved (recipe `id` is the
  saved reference).
- **Alternatives considered**: (a) `recipe.id === "smelt-copper"` in the UI —
  per-recipe special-casing in a component; next cycle edits UI code; (b) a
  `Set` of flow recipe ids inside `FurnaceScreen` — same problem, hidden one
  line deeper; (c) full layout discriminator enum — over-modeling one boolean
  today (YAGNI).

## R3. Where the ingot icon lives

- **Decision**: new `src/ui/components/IngotIcon.tsx` — `{ barId, size? }`,
  square 24-viewBox like `OreIcon`, copper case now, empty default, iron case
  added by a later cycle.
- **Rationale**: mirrors the 027 unique-icon system (art keyed by id, one
  file per icon family) but keeps bars separate from ore: `OreIcon` renders a
  rock chunk base that does not apply to ingots, and mixing bar art into it
  would conflate two id namespaces in one switch.
- **Alternatives considered**: (a) extend `OreIcon` with bar cases — rejected,
  wrong namespace/base art; (b) inline the SVG in `FurnaceScreen` — rejected,
  the iron cycle would then have to extract it; a 30-line component is the
  cheaper seam.

## R4. The arrow

- **Decision**: text glyph "→" in a `.furn-flow__arrow` span, `aria-hidden`,
  styled big/bold/copper by CSS (mockup v5 uses exactly this).
- **Rationale**: rung 3 of the ladder — CSS over an SVG asset; the glyph is
  already the repo's conversion separator idiom (queue rows, detail lines).
- **Alternatives considered**: inline SVG arrow — more markup, no benefit at
  this size.

## R5. Rename scope and staleness

- **Decision**: change the 9 recipe `displayName` values only; ids, engine,
  saves untouched. Additionally de-stale the two research-node descriptions
  that quote the old recipe names ("Unlock the Smelt Gold furnace recipe…").
- **Rationale**: FR-005 names display names; `displayName` is never persisted
  (verified: saves store `recipeId`; no test asserts a `displayName` string
  except the two UI test files). The descriptions would otherwise advertise
  names that no longer exist on the Research screen — one-word edits, no test
  asserts them (verified by grep).
- **Alternatives considered**: strip "Smelt " in the UI at render time —
  rejected: leaves stale authored data and adds runtime string surgery.

## R6. Test surface (TDD, CI-only)

- **Decision**: update the two UI test files' name locators, add flow-row
  assertions to `FurnaceScreen.test.tsx`, add a one-line "no Smelt prefix"
  guard to the `mining-content.test.ts` recipe loop.
- **Rationale**: `FurnaceScreen.test.tsx` (lines 71, 95, 101) and
  `research-gating.test.tsx` (lines 64–77) assert the old names and will fail
  in CI otherwise. Engine tests key on ids (verified `furnace.test.ts`,
  `sell-bars.test.ts`, `mining-content.test.ts` validator loops) — unaffected.
  The guard makes SC-002 mechanically checked.
- **Alternatives considered**: snapshot-style visual test — none exists in the
  repo; DOM assertions follow the established testing-library idioms.

## R7. Sizes: mockup pixels are illustrative

- **Decision**: keep the real screen's 40px `OreIcon` size; the ingot renders
  in the same 40px box (square viewBox, art centered) so "same size as the
  ore icon" holds literally; exact arrow/sub-line values come from the
  `/frontend-design` gate (Principle XII) against the mockup.
- **Rationale**: the mockup's own caption asks "arrow size, icon sizes,
  sub-line — what to adjust?" — its 38px values were never binding; the
  owner bullets are.
- **Alternatives considered**: copying mockup 38px geometry — would shrink
  the ore icon below the size every other row uses.