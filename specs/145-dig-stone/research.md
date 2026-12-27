# Phase 0 Research: Mine — Always-Available Dig Stone

All unknowns resolved from live source on `HOT5/145-dig-stone` (base 8f63a6e) and the spec's frozen inventory. No NEEDS CLARIFICATION remains. The feature is a single additive UI row; research confirms reuse-only and records the two plan-step decisions the spec deferred (row markup identity, layout class).

## D1 — Reuse the existing `mine-stone` gather source and `renderVeinRow`; no new content, engine, or state code

**Decision**: the dig grants through the already-authored `mine-stone` source (`src/content/steam.ts:119` — tab "Mine", `requirement: EMPTY`, gain `{ stone: d(1) }`) via the existing Steam command path (`allTabAction("gather-mine-stone")` → `onActionClick` → `store.dispatchSteam`), and the row is rendered through the existing `renderVeinRow` pattern with a `VeinRow` literal in `SteamMvpScreen.tsx` beside `forestVeinRows`/`riverbankVeinRows`. Zero edits to `src/content/`, `src/engine/`, `src/state/`, and zero new seams.

**Rationale**:

- Ponytail rung 2 — everything the row needs already lives in the codebase: the source data, the dispatch path, the row renderer, the announcement mechanism. The spec binds this (FR-002 "existing source", FR-003 Steam inventory, FR-007 no rebalance) and the Forest riverbank (141/142) is the established precedent for exactly this shape: a `VeinRow` literal whose `onClick` dispatches a Steam gather.
- The requirement is `EMPTY`, so `applyGather` (`src/engine/steam.ts:365-379`) can never block it (`requirementMet` passes trivially) and `onActionClick`'s blocker branch never fires — the "always enabled" contract (FR-001, SC-001) falls out of the existing data, no gating code needed.
- `bumpCounters`/`settleFacts` already track the `q-stone` goal (`gather mine-stone ×2`, `src/content/steam.ts:304-306`) and set `facts["q-stone"]` — the quest becomes literally true with no quest-code change (FR-008/144 contract).
- The spec leaves "whether the plan lifts the row into content data" open; it stays a screen-component literal because every sibling row (forest wood/flint, riverbank, smelt) is one — lifting only this row would create the first exception, i.e. new architecture for one row (rung 1 refuses).

**Alternatives considered**: dispatching `store.dispatchSteam` directly from the handler (skips `onActionClick`'s blocker path, `lastActionRef` tracking, and duplicates the dispatch idiom); adding a content entry for a "mine-dig-stone" view row (duplicate data for one row); rendering the selector-produced `gather-mine-stone` row via `renderRow` inside `#mine-actions` (would drag the Inventory-lane row semantics — `hideHeld`, jump buttons, `awaiting-stage` — onto the Mine tab, and the id would collide with the Inventory row's). All rejected.

## D2 — Press handler mirrors `onRiverbankPress` minus the scene pulse

**Decision**: a small `onMineStonePress` handler: read `store.getSteam().state?.inventory["stone"]` before, call `onActionClick(action)`, compute the Decimal diff, and if the gain is positive overwrite the announcement with the riverbank wording `"Dug 1 stone."` (`setAnnouncement`). No `ForestScene.pulse` call — `VeinField` has no pulse API and its render is frozen by 116; the text announcement is the whole response (FR-004, US2).

**Rationale**: this is verbatim the riverbank idiom (`SteamMvpScreen.tsx:840-850`) minus the one line that touches the forest scene, so Mine feedback stays pattern-identical to the owner's standard. The diff-around-dispatch guard (announce only on real gain) inherits for free. `onActionClick` first writes its own "Collect loose stone accepted." announcement which the diff line then overwrites — exactly the riverbank sequence — so `#feedback` ends on the dig wording.

**Alternatives considered**: reusing `onActionClick`'s "…accepted." wording without the diff (spec assumption names "Dug 1 stone." as the proposal and binds the verb+amount pattern); adding a canvas pulse to VeinField (violates 116 display-only + render freeze). Rejected.

## D3 — Placement and identity: `#mine-actions` above `#mine-controls`; row id `mine-stone`

**Decision**: a new `<div id="mine-actions">` inside `section#mine`, placed after the intro copy/`#vein-counter` block and **above** `#mine-controls`, rendering `{tab === "mine" ? mineStoneVeinRows.map(renderVeinRow) : null}` (guard mirrors `#forest-actions`/`#vein-list`). The row's DOM id is `mine-stone`.

**Rationale**:

- Placement follows the spec (FR-005, assumptions: "mirroring `#forest-actions`", above the vein controls) — the stone row is the always-available affordance, so it reads before the pickaxe-gated controls.
- Row id `mine-stone` follows the established riverbank precedent where the row id equals the gather-source id (`forest-clay`, `forest-gravel`, `forest-dirt` rows ↔ same-id sources). Grep-verified: no DOM id `mine-stone` exists today (the Inventory row is `gather-mine-stone`; content source ids are not DOM ids), so the smoke-test global-id-uniqueness invariant (`tests/smoke/steam-mvp.test.tsx:109-110`) keeps passing.
- `aria-describedby="mine-stone-reason"` and the `<small id="mine-stone-reason" className="reason">` slot come from `renderVeinRow` unchanged; with `reason` unset/empty the slot stays empty and `aria-disabled` is never set — the "never gated" contract with zero extra code.

**Alternatives considered**: `mine-dig-stone` or `dig-stone` ids (no precedent tie to the source id; `mine-stone` is the consistent choice). Rejected.

## D4 — Row layout: standard `.action-row` (no `primary`), stone icon via one added `veinRowIconName` line

**Decision**: the row literal omits `primary` (standard three-column `.action-row` layout: icon+name | inputs/outputs | button), and `veinRowIconName` gains one line — `if (id === "mine-stone") return "stone";` — so the row shows the existing `stone` PixelIcon mask (`PixelIcon.tsx:23`). The button's tool-stamp falls through to `pick` exactly like the riverbank rows. **No `styles.css` change**: `.action-row` styling (grid, 44px button min-height, responsive rules at 1121/1152/1172) already covers a plain container, and nothing in the CSS is scoped to `#forest-actions`.

**Rationale / spec deviation note**: FR-005 proposes "primary styling" — but in `renderVeinRow`, `primary === true` exists solely to add the `forest-gather` class (`SteamMvpScreen.tsx:782,799`), and `.forest-gather` is the compact riverbank layout that **hides the row's icon+name column and the inputs line** (`styles.css:1137-1141`). That contradicts the same FR-005 clause's visible stone PixelIcon and the noun/detail/inputs/outputs row contract, and would make the Mine row the only iconless row on the tab next to icon-bearing vein rows (`mine-vein-*`, also standard layout). The standard layout satisfies every FR-005 field and matches the Mine tab's own visual language; the spec explicitly delegates exact markup to the plan step. If the owner wants the big-button look after the MVP, flipping `primary: true` is a one-word change (the ceiling is noted here, not as a code comment — owner rule: zero comments).

**Alternatives considered**: `primary: true` with a CSS rename/split of `.forest-gather` (CSS churn to serve one row); adding an `icon` field to `VeinRow` (new abstraction for one row — the id-keyed helper already exists and forest/flint/smelt are keyed the same way). Rejected.

## D5 — Test strategy: additive only; the frozen sweep sites need no edits

**Decision**: no existing test changes. New coverage is one additive `describe` in `tests/unit/ui/SteamMvpScreen.test.tsx` (following the file's existing idiom: `render` + `fireEvent.click(document.getElementById(...))` + `store.getSteam()` reads). Expected tests: (1) fresh profile — Mine tab shows `#mine-stone` with no `aria-disabled`, empty `#mine-stone-reason`; (2) press ×2 — `inventory["stone"]` reads 1 then 2, `#feedback` contains "Dug 1 stone.", vein stock unchanged; (3) `q-stone` settles — `store.getSteam().state?.facts["q-stone"] === true` after the second press (counter `q-stone#0` reaches target 2); (4) scene immutability — `canvas.vein-field` attribute snapshot identical before/after a press, zero interactive elements in the scene surface; (5) neighbor invariance — Forest `#forest-actions` still six buttons, Inventory `#gather-mine-stone` still present. Reduced-motion behavior needs no test (the response is text; the existing reduced-motion clamping test covers the CSS).

**Rationale**: re-verified against the spec's frozen sweep list — every Mine-tab assertion addresses elements by id (`SteamMvpScreen.test.tsx:42-53, 219-228, 335-369`; `steam-mvp.test.tsx:55-79`); no test counts Mine buttons/rows. The smoke invariants that could interact all hold: global id uniqueness (D3), six-Forest-buttons label list (`test.tsx:264-270` — untouched), scene-swap-per-tab (`:219-228` — `canvas.vein-field` still the Mine scene), and the combat-regex gate (new copy "Dig stone"/"Dug 1 stone." contains no banned words). Tests run in CI only per owner policy; local gates are typecheck/lint/build.

**Alternatives considered**: extending the smoke test (its Mine flow asserts the vein pipeline; the dig is unit-DOM-level, and touching the smoke file risks the id-uniqueness and walkthrough assertions for zero added signal). Rejected.