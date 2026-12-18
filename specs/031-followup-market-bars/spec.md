# Feature Specification: 031 Follow-up — Bars Display Scope + Market Full Width

**Feature Branch**: `031-followup-market-bars`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Owner feedback on feature 031 (HOT-15, PR #43): (1) bars are displayed in more than one place — the Inventory tab and the Furnace view; the bars display should exist only in the Inventory tab (scope to be confirmed); (2) the Market screen must stretch to the full screen width — too much empty space on the left and right after the PR #42 layout polish."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Bars shown only where the player expects (Priority: P1)

As a player, after smelting ore into bars, I want the bars balance to be visible in one consistent place — the Inventory tab — so I do not see the same information duplicated across screens and do not have to guess which view is authoritative.

**Why this priority**: Direct owner feedback on the shipped 031 feature: the bars display currently appears in three places (Inventory tab strip, a passive Bars section in the Furnace view, and the Market Bars tab). The owner asked for bars to appear only in the Inventory tab.

**Independent Test**: Open the Inventory tab, the Furnace view, and the Market view in sequence and check where a bars balance is shown. Deliverable on its own: the duplicate display is gone without touching market selling or inventory contents.

**Acceptance Scenarios**:

1. **Given** the player holds bars, **When** they open the Furnace view, **Then** no passive bars section is shown there.
2. **Given** the player holds bars, **When** they open the Inventory tab, **Then** the held-bars strip is still shown there, unchanged.
3. **Given** the player holds bars, **When** they open the Market view, **Then** the Bars tab remains available as the place to see held bars and sell them.

---

### User Story 2 - Market stretches to the full screen width (Priority: P1)

As a player, when I open the Market (either the Ores tab or the Bars tab), I want the market content to fill the whole screen width, so the screen does not look broken with wide empty bands on the left and right.

**Why this priority**: Direct owner feedback: the PR #42 layout polish centered the market content in a narrow column, which looks bad on the game's wide stage. The owner explicitly asked for the Market to be stretched.

**Independent Test**: Open the Market in both tabs at the normal game window and verify the content spans the full available width with only the standard screen padding at the edges. Deliverable on its own: no change to any other screen.

**Acceptance Scenarios**:

1. **Given** the player opens the Market on the Ores tab, **When** the screen renders, **Then** the tab strip, column header, and ore rows span the full available width of the screen area (edge padding matches the standard screen padding used by other screens).
2. **Given** the player opens the Market on the Bars tab, **When** the screen renders, **Then** the same full-width stretching applies to the bars rows and the tab strip.
3. **Given** the market is stretched, **When** the player sells ore or bars, **Then** selling works exactly as before (no functional regression from the layout change).

---

### Edge Cases

- What happens when the player holds no bars? The Inventory strip and the Market Bars tab must handle the empty state as they do today; the Furnace view simply no longer shows a bars section at all.
- Very long bar/ore display names at full width: names must remain readable and the sell action must remain reachable and clickable.
- Does the width change affect other screens? No — Mine, Inventory, Furnace, Equipment, Shop, Research layouts must be visually unchanged.
- The game stage has a fixed size; "full width" means the full width of the screen area inside the stage, not of an arbitrary browser window.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Furnace view MUST NOT display a passive bars-balance section (owner-confirmed removal, 2026-12-18).
- **FR-002**: The Inventory tab MUST keep its held-bars display, unchanged by this feature.
- **FR-003**: The Market Bars tab MUST remain as the place to view held bars and sell them (owner-confirmed, 2026-12-18); the player MUST still be able to sell bars after this change.
- **FR-004**: The Market screen content (tab strip, column header, rows) MUST stretch to fill the full available width of the screen area, on both the Ores tab and the Bars tab.
- **FR-005**: The Market stretching MUST NOT change any market behavior: prices, countdown, sell-all, per-row selling, and trends work exactly as before.
- **FR-006**: No other screen's layout MUST change as a side effect of this feature.
- **FR-007**: The change MUST be verifiable on the dev server by the owner without any code-level inspection.

### Key Entities *(include if feature involves data)*

- **Bars balance**: the amount of each smelted bar type the player holds; displayed (not mutated) by this feature; already exists from 029/031.
- **Market view state**: which tab (Ores/Bars) is active; unchanged by this feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the change, a player inspecting the Inventory tab, the Furnace view, and the Market view sees the bars balance in exactly two places: the Inventory tab strip and the Market Bars tab (the selling UI); the Furnace view shows none.
- **SC-002**: On the Market screen, the horizontal empty space left of the content and right of the content equals the standard screen padding used by other screens (no wide empty bands).
- **SC-003**: Selling all bars and selling a single bar type each complete in the same number of interactions as before the change.
- **SC-004**: The owner confirms on the dev server that no other screen looks different than before.

## Assumptions

- This work stacks on the open 031 branch (`031-furnace-market-bars`, PR #43 not merged at specify time); if PR #43 merges first, the branch is rebased onto main before implementation.
- "Full width" is relative to the fixed-size game stage and its screen area, consistent with how other screens fill it.
- The narrow centered column was a deliberate choice from the PR #42 layout polish; the owner now overrides it for the Market screen only.
- Verification is visual/dev-server based by the owner; automated tests in CI cover regressions per repo policy (tests run in CI only, never locally).
- Selling mechanics, prices, and content data are out of scope — this feature changes display placement and width only.
- Owner decision (2026-12-18, item 37): delete the Furnace passive Bars section; keep the Inventory held-bars strip and the Market Bars selling tab. "Bars only in the Inventory tab" refers to passive displays, not the selling UI.