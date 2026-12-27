# Phase 0 Research: Screen Cleanup Bundle (Feature 153)

**Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

All technical unknowns were resolved by verifying the specify-step pins against the
working tree on `HOT5/153-scene-title-stockpile` (base `10c039d`). Line numbers below
are confirmed against the current files; implement steps must re-anchor on content,
not raw line numbers.

## R1. Stockpile bar removal site

- **Decision**: Delete the `quickStock` JSX (`<details className="worksite-stock">`) and
  its render slot; keep `.worksite-readouts` wrapping only `feedback`.
- **Verified pins**: `quickStock` built at `src/ui/screens/SteamMvpScreen.tsx:1397-1418`
  (summary text at 1400); rendered only on Forest/Workshop at **line 1556**:
  `{compactWorksite ? <div className="worksite-readouts">{quickStock}{feedback}</div> : null}`.
  CSS at `src/ui/styles.css:1479-1483` (`.worksite-stock*`) becomes dead after removal and
  is deleted with it (deletion over addition, Principle X).
- **Ripple analysis**: `veinBalance` (line 1396) has exactly two call sites — both inside
  `quickStock` — so it is deleted too. `STOCK_LABELS` (line 233) has **two remaining
  consumers** outside `quickStock` (lines 994, 1004 — shortfall text) and stays.
  `feedback` (line 1419) has a second render site at line 1703
  (`{!compactWorksite ? feedback : null}`) and stays untouched.
- **Alternatives considered**: CSS `display:none` on the bar — rejected by FR-001
  ("removed entirely, not hidden") and leaves dead markup + dead CSS.

## R2. Title move to the top slot

- **Decision**: No DOM restructuring. Forest and Workshop already render `<h2>` as the
  first child of `.compact-worksite` (lines 1558, 1628); deleting the bar at line 1556
  makes each `<h2>` the first element of `.work` on those tabs. Mine (1582), Power
  (1680) and Tower (1692) already lead their sections with the heading inside `.heading`
  divs, and the `#recovery` notice stays hidden on healthy loads, so those sections are
  already first visible content. Inventory is led by the `#stock` panel's `<summary>Inventory</summary>`
  (line 1428) — recorded in the spec as that tab's title lead; no new heading is added.
- **Why this works**: the tab panels sit in `.work stack` in document order: `#inventory`
  (hidden unless the tab is inventory), `#offline` (removed by (d)), `#recovery`
  (hidden unless corrupt save), `.worksite-readouts` (removed content + feedback), then
  `#forest` / `#mine` / `#workshop` / `#power` / `#tower` sections with `hidden` toggled
  per tab. With the bar gone, exactly one visible tab panel precedes the feedback line on
  every tab, and its heading leads that panel.
- **Risk note**: the hidden `#recovery` section sits *before* the forest/workshop panels;
  SC-002 scans must skip `hidden`/zero-rect elements (the spec's independent test says
  "first **visible** text-bearing element"). No code change is needed for that; it is a
  verification-script detail.
- **Alternatives considered**: moving each `<h2>` into `.worksite-readouts` — rejected:
  duplicates heading ids/landmarks, breaks the one-heading-per-panel ARIA structure, and
  is a larger diff for zero visual difference.

## R3. Scene height uniformity

- **Decision**: Change both ceilings to `345px`:
  - `src/ui/styles.css:1489` — `.steam-screen .forest-frame { height: clamp(128px, 38vw, 230px) }` → `345px`
  - `src/ui/styles.css:1495` — `.steam-screen:has(#mine:not([hidden])) .scene-surface,
    .steam-screen[data-compact-worksite] .summary .scene-surface { height: clamp(128px, 38vw, 280px) }` → `345px`
- **Verified**: base `.scene-surface` keeps `aspect-ratio: 1 / 1` (line 1143) and is
  untouched, so the side-panel scene on Power/Tower/Inventory keeps its square
  presentation (FR-005). Both scene selectors already set `overflow: hidden` and
  `object-fit: cover` (lines 1490, 1496, 1498-1500), so the taller canvas crops rather
  than stretches.
- **Clamp math check** (SC-004): 38vw exceeds 345px at widths ≥ ~908px (1280px window →
  345px ceiling); at 800px → 304px; below ~337px the 128px floor holds. Matches spec edge cases.

## R4. Away-report panel removal — plumbing boundary

- **Decision**: Delete the UI-side report plumbing end to end; keep the engine catch-up
  and the save format untouched.
- **Verified removal list** (all in-memory display plumbing):
  - `src/ui/screens/SteamMvpScreen.tsx`: `offlineSummaryText` fn (166-181);
    `offlineDismissed` state (273); `view.offlineSummary` spread entry (304);
    `summary`/`offlineHidden` (561-562); `handleOfflineDismiss` (640-643);
    `#offline` section (1496-1537, incl. Dismiss button 1525-1527 and Inspect Tower
    button 1528-1535 — the only consumer of the tower jump here, and `jumpTo` has five
    other consumers so `jumpTo` itself stays); `REASON_TEXT` const (91-103, whose only
    consumer is the blocker list at 1518); `type SteamOfflineSummaryView` import (27).
  - `src/state/store.ts`: `buildOfflineSummary` fn (92-120); `offlineSummary` field on
    `SteamRuntime` (88) and every assignment (134, 145, 155, 242, 257, 264);
    `ReplaySummary` type import cleanup at line 14 if no longer used.
  - `src/state/steam-selectors.ts`: `SteamOfflineSummaryView` interface (118-127) and the
    `offlineSummary: SteamOfflineSummaryView | null` field on `SteamViewModel` (144) plus
    its `offlineSummary: null` literal (894).
- **What stays**: `advanceSteam` still returns its `ReplaySummary` (`src/engine/steam.ts`)
  and `loadSteamGame`/`importSteamSave` still run the catch-up replay — the store simply
  stops building a display summary from it. No `ReplaySummary` type change, no save schema
  change, no migration (FR-007, SC-008).
- **Test ripples found** (implement step must update):
  - `tests/unit/ui/SteamMvpScreen.test.tsx:195-204` — "summarizes the offline replay on
    return" asserts the removed panel and the Dismiss button. Rewrite to assert the
    inverted contract: after `reinitSteam` with 30 s of away progress, no `#offline`
    element exists **and** `store.getSteam().state.inventory["copper-ingot"]` is 14 (the
    spec's away-save fixture, FR-006 + SC-005).
  - `tests/unit/steam/budget.test.ts:120-124` — asserts `store.getSteam().offlineSummary`
    fields. The replay-emission assertion (line 119) and the inventory stock assertions
    (127-130, which prove the catch-up simulation itself) stay; only the summary-object
    assertions go.
- **Alternatives considered**: hide the panel with `hidden` permanently — rejected by
  FR-006 ("trigger logic MUST be removed with it"); leaves dead state, dead CSS and a
  dead store field.

## R5. Next-at-the-Workshop hint removal

- **Decision**: Delete the `.forest-route` block (`SteamMvpScreen.tsx:1566-1578` —
  heading text, hint `<small>`, Go to Workshop button), the `flintPick`/`flintPickText`
  derivation (1114-1115, used only at 1569), and the dead CSS
  `.steam-screen .forest-route*` (`styles.css:1153-1155`).
- **Test ripples found**: `tests/smoke/steam-mvp.test.tsx` has **two** consumers of the
  Go to Workshop button — line 48 (Workshop-shortcut scenario: "routes the Forest
  shortcut back to Crafting") and lines 169-178 ("routes keyboard-activated Forest
  navigation onto the flint pickaxe row"). Both must be reworked to navigate via the
  tab rail (`getByRole("tab", { name: "Workshop" })`), preserving each scenario's real
  intent (Crafting tab selected; `craft-pickaxe-1` reachable) minus the deleted button.
- **Alternatives considered**: keeping the hint behind a flag — rejected by FR-008 and
  owner instruction ("not needed yet"); YAGNI.

## R6. Verification strategy

- **Decision**: DOM/programmatic verification per the spec's SC-001…SC-008, run as a
  `/web-game-playtest` pass against a detached dev server on a non-5173 temp port
  (owner rule: no vision — DOM scans and `getBoundingClientRect` measurements only,
  console-error capture, action-button clicks). Headless scans iterate all six tabs and
  assert zero occurrences of "Stockpile", "While you were away", "s simulated",
  "Next at the Workshop", "Go to Workshop"; the first *visible* text-bearing element of
  `.work` per tab equals the tab title; scene frames measure 345±2px at 1280, ≈304 at
  800, 128 at 320.
- **Local gates** (owner rule): `npm run typecheck` + `npm run lint` only; the full test
  suite is CI-only. Save round-trip (SC-008) is verified via the store's export/import
  in the playtest script — no schema touched.