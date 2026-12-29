# Implementation Plan: Inventory Search

**Branch**: `HOT5/228-inventory-search` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

Add a live name-search to the Inventory tab stock panel: one local `useState` query in
`InventoryGrid`, filtered through the repository's established `useFilteredPagination` hook
(the same name-filter behaviour the furnace fuel drawer and recipe book use), rendered as an
`<input type="search">` above the slot grid. Match target is `row.name` — the displayed name,
already resolved for vein materials by the stockRows selector — so FR-002/FR-003 need no engine
work. No store, engine, content, or save changes; the query is transient component state and
resets for free because the panel mounts only while the Inventory tab is active.

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite

**Primary Dependencies**: none new. Reuse `src/ui/hooks/useFilteredPagination.ts` (stdlib-only
hook: `text.trim().toLowerCase()` + `name(row).toLowerCase().includes(query)`; `pageSize`
omitted → no pagination, which matches the wrapping icon grid).

**Storage**: N/A — the query is not persisted; save schemas untouched (FR-008, no version bump).

**Testing**: Vitest, CI-only per owner policy. New cases in the existing
`tests/unit/ui/SteamMvpScreen.test.tsx` "inventory composition" describe block, following its
render → click Inventory tab → seed/act pattern.

**Target Platform**: web (fixed 1280×720 viewport, fit-to-window scaling).

**Project Type**: web game (React + Vite).

**Performance Goals**: 60 fps UI; filtering a small owned-resource list is O(n) per keystroke —
trivially within budget, no memoisation needed (ponytail: no ceiling worth naming at current
list sizes).

**Constraints**: no new dependencies or abstractions (FR-009); no code comments in shipped code
(repo rule); local gates are typecheck + lint only (CI runs tests).

**Scale/Scope**: one component file, one CSS file (if the design gate asks for it), one test
file.

## Key surface facts (research, resolved — no open unknowns)

- `InventoryGrid({ rows })` (`src/ui/components/InventoryGrid.tsx`) renders the whole
  `#stock` panel: empty message, `#ledger` grid, hover/focus tooltip. Props and markup stay.
- `SteamStockRow.name` is the displayed name: `selectSteamView` builds it as
  `VEIN_MATERIAL_NAMES.get(resourceId) ?? steamResourceName(resourceId)`
  (`src/state/steam-selectors.ts`, stockRows mapping). Query "limonite" therefore matches the
  slot displayed "Brown Limonite" (material id `brownlimonite`, `src/content/veins.ts`), and the
  id "brown-limonite" does not match unless the displayed name contains it — FR-002/FR-003 and
  the id-vs-name edge case fall out of matching `row.name`.
- Established input pattern: `<input type="search" value={q} placeholder=… aria-label=…
  onChange=…>` — see the furnace fuel search ("Search fuel in inventory" / "Search fuel by
  name", `src/ui/components/FurnaceWorkbench.tsx`) and the recipe-book search (`.search`
  wrapper, `src/ui/production.css`). Styling/placement is the `/frontend-design` gate's call;
  behaviour and the accessible label are fixed by the spec.
- Transient query: `SteamMvpScreen.tsx` renders `{inInventory && <InventoryGrid …>}`, so the
  component unmounts on tab change and the query resets — the spec's transient edge case needs
  zero extra code.
- Empty states: keep `rows.length === 0 → "Inventory is empty."` checked against the **unfiltered**
  rows. **Decision (FR-010): hide the search input when the inventory is empty** (hidden beats
  inert — it can never imply results exist). When the query is non-empty and zero rows match,
  show a "No matching items." message (spec wording; same shape as the furnace drawer's
  "No matching fuel in inventory.").
- Order (FR-007): `Array.filter` preserves order; the panel has no sort/grouping/pagination.
- **Base drift note**: this branch is cut from `bee8c72`; `origin/main` has since merged
  `b3034bf` (PR #152, item 227 — `steamResourceName` vein fallback + shared `ResourceIcon`
  refactor of InventoryGrid's icon rendering). The search diff touches different lines of the
  component and does not functionally depend on 227 (stockRows resolves vein names locally on
  either base), but the implementer should merge/rebase `origin/main` into the branch **before**
  implementing so the work lands on current main.
- **Alternative surface (not blocking)**: the owner's wording could instead mean the Furnace
  screen's "Load from inventory" ore list. That surface is per-furnace-unit and scrollable, and
  its sibling fuel drawer already ships a name search — so a redirect would reuse the identical
  hook on `view.oreRows` with different empty-state copy. The Inventory tab reading stays
  adopted per the coordinator's resolution of spec Q1.

## Constitution Check

*GATE: passed before Phase 0 research; re-checked after design below.*

- **I Spec-driven**: implements `specs/228-inventory-search/spec.md`; flow running in order.
- **II Data-driven**: no content or engine change; the filter is view-layer over existing
  stockRows data.
- **III Decimal**: untouched — counts/rates keep rendering through the existing `count()` path.
- **IV Deterministic engine**: no engine edit; query is transient UI state, never simulation
  state, never RNG.
- **V Save compatibility**: no save schema change, no migration (FR-008).
- **VI Incremental slice**: US1 (live filter) is the shippable MVP; US2 (empty/no-match states)
  is a small additive piece of the same diff.
- **VII Player-respecting**: honest "No matching items." / "Inventory is empty." feedback; no
  dark patterns.
- **VIII Retired**: no KB capture required.
- **IX Model tiering**: planning at dispatch tier; implementation is a Sonnet-tier task against
  a clear spec; verification chores are CI/haiku-tier.
- **X Ponytail**: rung 2 holds — the hook, input pattern, and empty-state copy already exist in
  the codebase; no new dependency, no new abstraction. Ponytail skill MUST be active for the
  implementation task and `/ponytail-debt` MUST run after (no `ponytail:` shortcuts are expected
  in a diff this small).
- **XI Extraction/no-combat**: resolver untouched; no combat vocabulary introduced (the UI
  combat-regex smoke gate stays green).
- **XII Frontend-design gate**: MANDATORY before implementation — the gate decides the input's
  placement, width, and styling inside the stock panel (bare input vs `.search` wrapper); this
  plan fixes behaviour and accessibility, not pixels.
- **XIII Power allocation**: untouched.

Re-check after Phase 1 design: **pass** — no violations; Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/228-inventory-search/
├── spec.md              # approved (specify step)
├── checklists/requirements.md
├── plan.md              # this file
└── tasks.md             # /speckit-tasks output (not created here)
```

Repo convention for small UI features (184, 185, 196) is plan-only: no research.md /
data-model.md / contracts/ / quickstart.md — research decisions are folded into this plan
(above) and validation into the Validation section below. No new entities exist (the query is
transient UI state; the stock row is pre-existing), so there is nothing for a data model to say.

### Source Code (repository root)

```text
src/ui/
├── components/InventoryGrid.tsx   # query state, filtered list, search input, no-match message
└── production.css                # input styling inside #stock (only if the design gate asks)

tests/unit/ui/
└── SteamMvpScreen.test.tsx       # acceptance scenarios (inventory composition describe block)
```

**Structure Decision**: single-component change in the existing UI layer; no engine, state, or
content files touched.

## Implementation notes (for /speckit-tasks)

1. Merge/rebase `origin/main` (contains item 227, `b3034bf`) into the branch first.
2. Run `/frontend-design` (Principle XII) — placement/styling of the search input in the stock
   panel; behaviour, label, and empty-state contract are already fixed by the spec.
3. `InventoryGrid`: `const [query, setQuery] = useState("")`;
   `useFilteredPagination(rows, { text: query, name: row => row.name })`; render `visible` in
   the existing `#ledger` list; input above the grid, hidden when `rows.length === 0`;
   "No matching items." when `rows.length > 0 && visible.length === 0`. Keep the empty-inventory
   check on unfiltered `rows`.
4. No code comments anywhere in the diff (repo rule).
5. Tests (CI-only): map every acceptance scenario — US1 (filter live, case-insensitive,
   substring, clear restores), US2 (no-match message, empty inventory unchanged, edit restores),
   plus edges: whitespace-only query, display-name-not-id matching, order preserved, transient
   reset on tab change. Reuse the walkthrough-seeding helpers already in the test file.
6. Post-implementation: `/ponytail-debt`, Feature Ledger update, `/web-game-playtest` for the
   playable-build check (Constitution XII gate list), then commit + push via
   `speckit.git.commit-push`.

## Validation

- **Local gates**: `npm run typecheck`, `npm run lint` (tests are CI-only per owner policy).
- **CI**: the new unit tests in `SteamMvpScreen.test.tsx` must pass; the combat-regex smoke gate
  stays green.
- **Manual playtest** (`/web-game-playtest` on `npm run dev`): a profile owning several
  resources → Inventory tab → type "limon" → only the Brown Limonite slot remains; type "zzz" →
  "No matching items."; clear → full grid returns; fresh profile (empty inventory) →
  "Inventory is empty." with no search field; leave the tab and return → query is empty;
  console clean.
- **Save check (SC-005)**: filtering and clearing leave counts/reservations/rates and the save
  untouched — the diff writes no state, so this is verified by inspection plus the existing
  persistence tests staying green.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| —         | —          | —                                   |