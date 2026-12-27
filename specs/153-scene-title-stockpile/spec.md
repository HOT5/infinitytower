# Feature Specification: Screen Cleanup Bundle — Title Top, Stockpile/Away/Next Panels Removed, Taller Scene

**Feature Branch**: `HOT5/153-scene-title-stockpile`

**Created**: 2026-12-27

**Status**: Draft

**Input**: Owner merge of three items (Orca Item 156): (a) remove the Stockpile summary bar ("Stockpile · N wood · N flint · N Cu ingots") from every screen — it must not exist anywhere; (b) move each screen's title (Forest / Mine / Workshop / …) to the top of the work area — the slot the Stockpile bar occupied; (c) make the scene frames on Forest, Mine and Workshop uniformly taller — ~345px at wide windows, keeping the responsive clamp shape; (d) remove the "While you were away" offline-progress panel and its trigger logic from all screens — owner: "this logic is not needed yet"; (e) remove the "Next at the Workshop" hint panel and its Go to Workshop button from all screens.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Stockpile bar gone from every screen (Priority: P1)

The player opens any screen tab (Forest, Mine, Workshop, Power, Tower, Inventory) and sees no "Stockpile · …" summary bar above the work area. The bar was a redundant second readout of resource counts that the player already asked to remove; today it renders above the work content on Forest and Workshop and crowds the top of the screen.

**Why this priority**: The owner repeated the removal request ("it must not exist"); it is the smallest, most visible correction and unblocks the title slot.

**Independent Test**: Open every tab in a headless browser and search the rendered DOM for the word "Stockpile": zero occurrences on all six tabs.

**Acceptance Scenarios**:

1. **Given** any profile on any screen tab, **When** the screen renders, **Then** no element containing the text "Stockpile" exists in the work area.
2. **Given** the Forest tab, **When** the player switches to Mine, Workshop, Power, Tower or Inventory, **Then** the Stockpile bar is absent on each of those tabs as well.

---

### User Story 2 - Screen title leads the work area (Priority: P1)

The player sees the name of the current screen (Forest / Mine / Workshop / Power / Tower / Inventory) as the first thing in the work area — the top slot the Stockpile bar previously held — instead of a redundant bar above it. The title stays a single heading per tab; no tab shows two titles.

**Why this priority**: The owner pointed at the title (yellow box + arrow on the annotated Forest screenshot) and asked for it to move into the Stockpile slot; together with Story 1 it defines the top of the screen.

**Independent Test**: On each tab, inspect the work column: the first visible text-bearing element is that tab's title; nothing precedes it.

**Acceptance Scenarios**:

1. **Given** the Forest tab, **When** the screen renders, **Then** the first visible element of the work area carries the text "Forest" (the Stockpile bar no longer precedes it).
2. **Given** the Mine tab, **When** the screen renders, **Then** the first visible element of the work area carries the text "Mine", and the equipped-tool readout still appears inside the Mine content below it.
3. **Given** any tab, **When** the player switches tabs repeatedly, **Then** exactly one title element per tab leads the work area on every switch.

---

### User Story 3 - Taller, uniform scene frames (Priority: P2)

The player sees the animated scene on Forest, Mine and Workshop at the same height: ~345px tall in a wide window (the owner measured ~345px in a 1:1 red-box annotation), shrinking proportionally in narrower windows instead of stopping at today's short frames.

**Why this priority**: Purely visual scale correction; valuable but dependent on the top-of-screen rework landing first so the layout reads as one composition.

**Independent Test**: Measure the rendered scene frame height on Forest, Mine and Workshop at a 1280px-wide window and at a narrower window; heights match ~345px wide and scale down together narrow.

**Acceptance Scenarios**:

1. **Given** a 1280px-wide game window, **When** the Forest, Mine or Workshop tab renders, **Then** the scene frame measures ~345px in height (±2px for borders), identical on all three tabs.
2. **Given** an 800px-wide game window, **When** any scene tab renders, **Then** the scene frame height scales with the window (≈304px) rather than pinning to the ceiling.
3. **Given** a very narrow window, **When** a scene tab renders, **Then** the scene frame never collapses below 128px.

---

### User Story 4 - No "While you were away" report (Priority: P1)

The player returns to the game after being away and sees no "While you were away" panel: no "N s simulated, N repeat batches." summary line, no stock-change or machine-blocker list, and no Dismiss / Inspect Tower buttons. The owner decided this reporting logic "is not needed yet". The game itself still catches up on time away — resources and progress earned while the player was gone still appear in the inventory and quest state; only the report is gone.

**Why this priority**: The owner merged it into this bundle and asked for the panel and its trigger logic to be removed everywhere; it also occupies work-area space that the title now leads.

**Independent Test**: Load the game with a save that has been away long enough to have simulated progress, render every tab, and search the DOM for "While you were away" and "s simulated": zero occurrences; meanwhile the inventory reflects the offline catch-up.

**Acceptance Scenarios**:

1. **Given** a save whose offline catch-up would produce simulated progress (e.g. 30 s away with a repeating processor), **When** the screen loads on any tab, **Then** no away-report panel, summary text, Dismiss or Inspect Tower button exists in the DOM.
2. **Given** the same away save, **When** the screen loads, **Then** the offline catch-up still applies: earned copper ingots (or other outputs) are present in the inventory ledger.
3. **Given** a fresh load with no away time, **When** the screen renders, **Then** nothing changes versus today: no away report appeared before, none appears now.

---

### User Story 5 - No "Next at the Workshop" hint (Priority: P2)

The player on the Forest tab sees no "Next at the Workshop" hint panel: no "A flint pickaxe needs 5 flint and 2 wood. Then walk the Mine to prospect veins." line and no Go to Workshop button. The owner wants guided next-step hints removed from the screens.

**Why this priority**: A smaller removal bundled with the same cleanup; independent of the other stories.

**Independent Test**: Render the Forest tab and search the DOM for "Next at the Workshop" and "Go to Workshop": zero occurrences on every tab.

**Acceptance Scenarios**:

1. **Given** the Forest tab, **When** the screen renders, **Then** no element carries the text "Next at the Workshop" and no Go to Workshop button exists.
2. **Given** any other tab (Mine, Workshop, Power, Tower, Inventory), **When** the screen renders, **Then** the same texts are absent there as well.
3. **Given** the Forest tab, **When** the player gathers or switches tabs, **Then** nothing else on the tab (scene, action groups) changed besides the removed hint row.

### Edge Cases

- Narrow windows: the clamp keeps its three-point shape (128px floor, 38vw middle, 345px ceiling); below ~908px of width the middle term dominates and the scene stops shrinking only under ~337px where the floor holds.
- The Forest scene lives in the work column; the Mine and Workshop scenes live in the side column above the goals — all three must reach ~345px wide, but the side-column scene on Power, Tower and Inventory tabs must keep its current square presentation.
- The status/feedback line that shared the worksite readout slot with the Stockpile bar must keep rendering on Forest and Workshop after the bar is removed.
- The Mine tab's equipped-tool readout ("… · equipped" / "Bare hands") is content, not the title: it stays inside the Mine section and is never treated as the work-area title.
- Removing the Stockpile bar must not disturb the resource lists, action buttons or the quest book below the scene.
- The "Save recovery" panel (corrupt-save notice with Export original data / Start a new profile) is a different feature and stays untouched; only the away-report panel is removed.
- Offline catch-up simulation keeps running on load — removing the report must not turn away time into lost time; the inventory, counters and goal facts updated by the catch-up must still be visible after load.
- Removing the away trigger logic must not change the save format: the away summary is an in-memory readout only, never persisted; a save written before or after this change loads identically.
- Inventory tab: its panel is led by the "Inventory" summary label, which serves as that tab's title lead; no extra heading is added.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Stockpile summary bar ("Stockpile · N wood · N flint · N Cu ingots", including its expandable count details) MUST NOT render on any screen tab; it is removed entirely, not hidden.
- **FR-002**: On every tab, the screen title (the tab's label as a heading) MUST be the first visible content of the work area, occupying the top slot the Stockpile bar held on Forest and Workshop. On Forest and Workshop the title takes that slot once the bar is gone; on Mine, Power, Tower and Inventory the existing heading must remain the first element of its section and therefore of the work area.
- **FR-003**: All status and feedback readouts (the aria-live feedback line on Forest/Workshop, the equipped-tool readout on Mine) MUST keep rendering in their current positions after the Stockpile bar is removed.
- **FR-004**: The scene frame height on Forest, Mine and Workshop MUST be uniform and responsive: 345px at window widths where 38% of the width exceeds it (including the 1280px test width), 38% of the window width in between, and a 128px floor on narrow windows.
- **FR-005**: The side-panel scene on Power, Tower and Inventory tabs MUST keep its current square presentation; this feature does not restyle it.
- **FR-006**: The "While you were away" panel — heading, summary line, stock-change/blocker list, Dismiss and Inspect Tower buttons — MUST NOT exist on any tab, and its trigger logic (the summary derivation and dismiss state that decides when the panel shows) MUST be removed with it.
- **FR-007**: The offline catch-up simulation on load MUST keep behaving exactly as before: away time is still simulated into inventory, counters and goal facts. Only the report of it is removed. The save format MUST NOT change; no migration is added.
- **FR-008**: The "Next at the Workshop" hint row — hint text and Go to Workshop button — MUST NOT exist on any tab, and the hint text derivation feeding it MUST be removed with it.
- **FR-009**: No game behavior changes beyond the removed panels/logic above: canvas art, action buttons, resource lists, tab switching, save handling and the quest book behave exactly as before, and no console errors are introduced.

### Non-Goals

- No art or asset changes; no canvas redraw or new sprite work.
- No new components, no new dependencies; `designs/` stays read-only.
- No changes to offline simulation semantics, save schema, or any other panel (including "Save recovery").
- No redesign of the Mine/Workshop/Power/Tower/Inventory layouts beyond the title lead and the two panel removals.

### Key Entities *(include if feature involves data)*

Not applicable — layout/UI-removal change; no game data entities are added or changed. The offline away summary is an in-memory readout view, not a persisted entity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On all six screen tabs, a headless DOM scan reports zero occurrences of the text "Stockpile".
- **SC-002**: On all six tabs, the first visible text-bearing element of the work column matches that tab's title ("Forest", "Mine", "Workshop", "Power", "Tower", "Inventory").
- **SC-003**: At a 1280px-wide viewport, the scene frame on Forest, on Mine and on Workshop each measures 345px ± 2px in height.
- **SC-004**: At an 800px-wide viewport, all three scene frames measure ≈304px (38vw), and at a 320px-wide viewport they measure 128px — proving the clamp scales rather than pinning.
- **SC-005**: After loading a save with ≥30 s of simulated away progress, a headless DOM scan on every tab reports zero occurrences of "While you were away" and "s simulated", while the inventory ledger shows the ingots earned during the catch-up. (The machine label "Repeat batches" on Power/Tower tabs is unrelated content and is not scanned.)
- **SC-006**: On all six tabs, a headless DOM scan reports zero occurrences of "Next at the Workshop" and "Go to Workshop".
- **SC-007**: A headless session visiting all six tabs produces zero console errors, and every action button on Forest, Mine and Workshop still triggers its action.
- **SC-008**: A save exported before the change and a save exported after it round-trip through load without warning or data loss (save format unchanged).

## Assumptions

- The 345px target comes from the owner's 1:1 annotation (red box on the Forest screenshot); "wide window" means widths where 38vw exceeds 345px. The game runs in a fixed 1280×720 viewport scaled to the window.
- "Every screen tab" means the six tabs of the Steam Age screen: Forest, Mine, Workshop, Power, Tower, Inventory. The dormant coal `MineScreen` is unrouted and out of scope.
- Current-state reference for the plan step: Stockpile bar is a `<details className="worksite-stock">` built in `src/ui/screens/SteamMvpScreen.tsx` (~line 1397, summary text ~line 1400), rendered only on Forest/Workshop at ~line 1556 inside `.worksite-readouts`; tab headings are `<h2>` at ~1558 (Forest), ~1582 (Mine, inside a `.heading` div with `#tool-state`), ~1628 (Workshop), ~1680 (Power), ~1692 (Tower), with Inventory led by the stock panel summary (~1428); scene heights live in `src/ui/styles.css` — `.forest-frame` clamp(128px, 38vw, 230px) (~1489) and the Mine/Workshop selectors clamp(128px, 38vw, 280px) (~1495), over a base square `.scene-surface` (~1143).
- Away-report reference: panel markup `#offline` at ~1496–1537 (heading ~1498, summary ~1500, Dismiss ~1525, Inspect Tower ~1528–1535); trigger logic = `offlineDismissed` state (~273), `summary`/`offlineHidden` (~561–562), `handleOfflineDismiss` (~640), `offlineSummaryText` (~166–181), `view.offlineSummary` wiring (~304), fed by `buildOfflineSummary` in `src/state/store.ts` (~92–120) from the `ReplaySummary` that `advanceSteam` (`src/engine/steam.ts`) returns during load-time catch-up (`loadSteamGame` / migration replay). The catch-up simulation itself stays; only the report plumbing goes. The existing unit test "summarizes the offline replay on return" asserts the removed panel and must be updated/removed in the implement step.
- Next-at-the-Workshop reference: `.forest-route` block at ~1566–1578 inside the Forest section; hint text `flintPickText` derived at ~1115 and used only there.