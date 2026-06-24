# Feature Specification: Responsive UI Redesign

**Feature Branch**: `017-responsive-ui-redesign`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "I wanna refactor UI, to be more user friendly like UX/UI, perhaps add some icons and make sure that everything fits inside the main screen. Use impeccable skill to come up with a good design. As well add ability to rescale UI to 960 * 540 and 1600 * 900, every element should also be resized."

## Overview

The game today renders inside a single **fixed 1280×720 (16:9) stage** that is scaled down uniformly to fit smaller windows but is never allowed to grow past its native size (feature 008). Players on large displays get a small, fixed-size game; players who want a more compact window have no say in how big the interface is. At the same time, individual screens still risk content overflowing the stage when panels are dense, and the interface leans on text labels where an icon would read faster.

This spec does two things:

1. **Adds a player-chosen UI size.** The player can switch the rendered interface between three 16:9 sizes — **960×540**, **1280×720** (today's default), and **1600×900** — and *every* element (panels, buttons, text, icons, spacing, the sidebar, the top bar) resizes by the same proportion. The composition stays identical; only the scale changes.

2. **Refreshes the UX so everything fits and reads clearly.** Every screen is guaranteed to fit entirely within the visible stage at every size — no clipping, no overflow, no scrolling to reach a control — and navigation and primary actions gain recognizable icons, with a cleaner visual hierarchy, while keeping the established hand-drawn "sketch" identity and all existing functionality.

This is a presentation-and-usability feature: no gameplay rules, numbers, or save data change. The design direction is produced by running the frontend-design skill first (Constitution Principle XII), satisfying the user's request to "use impeccable skill to come up with a good design."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Choose UI Size with Proportional Scaling (Priority: P1)

The player opens Settings and finds a UI-size control offering three options: **Small (960×540)**, **Default (1280×720)**, and **Large (1600×900)**. Selecting an option immediately re-renders the entire interface at that size. Going from Default to Large makes the whole game 1.25× bigger; going to Small makes it 0.75× of Default. Every element scales by the same factor together — nothing stays a fixed size and nothing distorts. The player's choice sticks the next time they open the game.

**Why this priority**: This is the headline new capability the user asked for ("add ability to rescale UI to 960×540 and 1600×900, every element should also be resized"). It is independently demonstrable and delivers immediate value: players can size the game to their display. It is the backbone the other stories build on.

**Independent Test**: Open Settings, switch between the three sizes, and confirm the interface visibly grows/shrinks each time with the layout unchanged in proportion. Reload the page and confirm the last-chosen size is still active.

**Acceptance Scenarios**:

1. **Given** the game is at the default size, **When** the player opens the UI-size control, **Then** three 16:9 options are offered — 960×540, 1280×720, and 1600×900 — with the current size indicated as selected.
2. **Given** the player selects 1600×900, **When** the selection is made, **Then** the entire interface immediately renders larger, with every element (sidebar, top bar, panels, buttons, text, icons, spacing) scaled up by the same proportion and no part stretched or distorted.
3. **Given** the player selects 960×540, **When** the selection is made, **Then** the entire interface immediately renders smaller by the same uniform proportion, with the layout/composition identical to the other sizes.
4. **Given** the player has selected a non-default size, **When** they reload or reopen the game, **Then** the previously selected size is still in effect.
5. **Given** the player switches size mid-session, **When** the change applies, **Then** mining progress, credits, inventory, equipment, and the market countdown are unchanged — only the rendered size differs.

---

### User Story 2 — Everything Fits the Screen at Every Size (Priority: P1)

On every screen (Mine, Inventory, Equipment, Market) and in the Settings overlay, all content is fully contained within the visible stage at each of the three UI sizes. No panel, button, label, or indicator is cut off, pushed below the fold, or requires scrolling to reach. The depleted-vein indicator, the Sell All button, the Buy/upgrade controls, and the full pickaxe list are all visible and operable at 960×540, 1280×720, and 1600×900.

**Why this priority**: "Make sure that everything fits inside the main screen" is an explicit hard requirement, and adding new sizes risks introducing overflow that does not exist at the single current size. A fit failure makes a control unreachable, which is gameplay-breaking — so this is co-critical with US1 and the two together form the minimum releasable state.

**Independent Test**: Visit each of the four screens and open the Settings overlay at each of the three sizes (12 + 3 combinations). Confirm every control and every piece of information is fully visible and reachable without scrolling or clipping.

**Acceptance Scenarios**:

1. **Given** any of the three UI sizes is active, **When** the player views the Mine screen with the vein depleted, **Then** the Depleted indicator and all vein information are fully within the stage bounds and operable.
2. **Given** any of the three UI sizes is active, **When** the player opens the Equipment screen, **Then** the complete list of pickaxe tiers and every Buy/equipped control is fully visible without scrolling or clipping.
3. **Given** any of the three UI sizes is active, **When** the player opens the Market screen, **Then** per-channel prices, the countdown, and the Sell All button are fully visible and the button is reachable.
4. **Given** any of the three UI sizes is active, **When** the player opens the Settings overlay, **Then** every settings action (export, import, reset, close, and the UI-size control) is fully visible within the stage.
5. **Given** the player's window is smaller than the selected size, **When** the stage scales down to fit the window, **Then** all content remains fully visible (just smaller) with no clipping, because the whole stage scales uniformly.

---

### User Story 3 — Friendlier UX with Icons (Priority: P2)

The interface gains a usability and clarity pass: navigation entries and primary actions carry recognizable icons, primary actions are visually emphasized over secondary ones, spacing and grouping are consistent, and text stays legible. The familiar hand-drawn "sketch" look and every existing feature are preserved — this is a refresh, not a re-theme or a feature change.

**Why this priority**: "More user friendly… perhaps add some icons" is valuable polish that raises the quality bar, but the game is fully playable without it, and the user phrased icons tentatively ("perhaps"). It earns P2 — a clear improvement that can ship after the P1 sizing and fit work without blocking them.

**Independent Test**: Inspect the sidebar and the primary action on each screen; confirm each navigation entry and each primary action shows a meaningful icon, icon-only controls expose an accessible label, and the sketch aesthetic and all prior functionality are intact.

**Acceptance Scenarios**:

1. **Given** the redesigned shell, **When** the player views the sidebar, **Then** each navigation entry (Mine, Inventory, Equipment, Market) shows a meaningful icon together with its label.
2. **Given** any screen, **When** the player looks for the primary action (mine/swing, Sell All, Buy/upgrade, Settings), **Then** that action is reinforced with a recognizable icon and is visually emphasized over secondary controls.
3. **Given** an icon-only control, **When** a screen reader or assistive technology inspects it, **Then** the control exposes an accessible name describing its action.
4. **Given** the redesigned UI, **When** the player compares it to the previous version, **Then** every prior screen, control, and piece of information is still present and functional (no feature removed), and the hand-drawn sketch identity is retained.
5. **Given** any of the three UI sizes, **When** the player reads body text and labels, **Then** the text is legible against its background and is neither truncated nor overlapping adjacent elements.

---

### Edge Cases

- **Selected size larger than the window**: When the chosen size (e.g., 1600×900) exceeds the player's actual window, the whole stage scales down uniformly to fit while preserving 16:9; all content stays fully visible, just smaller. This mirrors today's fit-to-window behavior.
- **Very small windows**: When even 960×540 is larger than the window, the entire stage scales down to fit; nothing clips because the whole surface scales as one unit.
- **Switching size mid-action**: Changing size while the market countdown is running or a vein is depleted does not pause, reset, or alter that state — only the rendered size changes.
- **Stored preference no longer offered**: If a persisted size preference references a value that is not one of the three supported sizes, the game falls back to the default (1280×720).
- **Portrait orientation**: The landscape-only experience and the portrait rotation hint (feature 008) are shown as today, independent of the selected size.
- **Dynamic fixed-width tracks**: Panels whose widths are fixed to prevent number-width reflow (e.g., the player/vein panels) scale together with everything else; a size change introduces no reflow or layout jump.

## Requirements *(mandatory)*

### Functional Requirements

**UI size and proportional scaling**

- **FR-001**: The game MUST support three selectable UI sizes, all 16:9: 960×540, 1280×720, and 1600×900.
- **FR-002**: The game MUST provide a player-facing control (in the Settings menu) to switch between the supported UI sizes, with the currently active size indicated.
- **FR-003**: When a UI size is selected, the entire interface MUST render at that size with every visual element — sidebar, top bar, panels, buttons, text, icons, and spacing — scaled by the same single proportion. No element may keep a fixed pixel size while others scale.
- **FR-004**: UI-size changes MUST be uniform and aspect-preserving (16:9) — no horizontal/vertical stretching or distortion.
- **FR-005**: A UI-size change MUST take effect immediately, without requiring a page reload.
- **FR-006**: A UI-size change MUST be presentation-only: it MUST NOT alter, reset, or interrupt gameplay state (mining progress, credits, inventory, equipment, market countdown).
- **FR-007**: When the player's window is smaller than the selected UI size, the whole stage MUST scale down uniformly to fit the window while preserving 16:9 (the selected size sets the design dimensions; the existing fit-to-window behavior still applies).
- **FR-008**: The selected UI size MUST persist across reloads and sessions as a display preference.
- **FR-009**: The default UI size on first run (no stored preference) MUST be 1280×720, so existing players see no change unless they opt in.
- **FR-010**: If a stored UI-size preference is missing or not one of the three supported sizes, the game MUST fall back to the default (1280×720).

**Fit / no overflow**

- **FR-011**: At every supported UI size, on every screen (Mine, Inventory, Equipment, Market) and in the Settings overlay, all content MUST be fully contained within the visible stage bounds — no clipping, no overflow, and no scrolling required to reach any control or information.
- **FR-012**: Every interactive control (mine/swing, Depleted indicator, Sell All, Buy/upgrade, sidebar entries, settings actions, the settings gear, and the UI-size control) MUST be fully visible and operable at every supported UI size.
- **FR-013**: Text MUST remain legible and MUST NOT be truncated, clipped, or overlapping adjacent elements at any supported UI size.

**UX refresh and icons**

- **FR-014**: Each sidebar navigation entry (Mine, Inventory, Equipment, Market) MUST display a meaningful icon together with its label.
- **FR-015**: The primary action on each screen (mine/swing, Sell All, Buy/upgrade) and the Settings control MUST be reinforced with a recognizable icon and visually emphasized relative to secondary controls.
- **FR-016**: Every icon-only control MUST expose an accessible name describing its action (icons MUST NOT remove information available to assistive technology).
- **FR-017**: The redesign MUST improve visual hierarchy and clarity (consistent spacing, grouping, and emphasis) while preserving the established hand-drawn "sketch" visual identity.
- **FR-018**: Body text and interactive labels MUST meet a legible contrast standard against their backgrounds at every supported UI size.
- **FR-019**: The redesign MUST preserve all existing functionality and player-facing information — navigation across the four screens, mining, inventory, equipment purchases, market selling, and save export/import/reset — with no feature removed.

**Preservation**

- **FR-020**: The landscape-only experience and the portrait rotation hint (feature 008) MUST be preserved across all UI sizes.
- **FR-021**: The frontend-design skill gate (Constitution Principle XII) MUST be satisfied — the design skill is invoked and its output is the binding design direction — before any UI implementation begins.

### Key Entities

- **UI Size Preset**: A named, selectable target render resolution for the interface — one of 960×540, 1280×720, or 1600×900 — each 16:9. Defines the design dimensions of the stage and the single proportion by which every element is scaled.
- **Display Preference**: The player's currently selected UI size, persisted as a local display setting separate from the gameplay save (so no save-schema change is required). Defaults to 1280×720 when absent or invalid.
- **Stage**: The fixed-aspect (16:9) design surface that all UI renders within. Its design dimensions are set by the selected UI Size Preset, and it continues to scale uniformly to fit the player's window.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can switch the UI between 960×540, 1280×720, and 1600×900 from a single control, and each change is visible immediately.
- **SC-002**: At each of the three sizes, 100% of on-screen content across all four screens and the Settings overlay is fully visible — zero clipping, zero overflow, and zero required scrolling to reach any control.
- **SC-003**: When switching sizes, every UI element changes size by the same proportion (e.g., 1280→1600 scales everything by 1.25×); no element keeps a fixed size, and the layout/composition is identical at every size.
- **SC-004**: Switching size never distorts the interface — the 16:9 ratio holds and nothing is stretched at any size.
- **SC-005**: Switching size never changes gameplay state — mining progress, credits, inventory, equipment, and the market countdown are identical immediately before and after a size change.
- **SC-006**: The selected UI size persists after a page reload (the player does not have to re-select it).
- **SC-007**: Every sidebar navigation entry and every primary action carries a recognizable icon, and every icon-only control exposes an accessible name.
- **SC-008**: Body text and labels remain legible (meet the contrast standard) at all three sizes, with no truncation or overlap.
- **SC-009**: All gameplay actions — mine a swing, view inventory, buy a pickaxe upgrade, sell all ore, and export/import/reset a save — remain reachable and functional after the redesign, with no regression.
- **SC-010**: The default-size (1280×720) experience for an existing player is unchanged on first load after the update (no forced visual change unless the player opts into a different size).

## Assumptions

- The fixed 16:9 stage model (feature 008) is retained; this feature parameterizes the stage's design dimensions to the selected preset (960×540, 1280×720, or 1600×900) and continues to scale the stage to fit the window exactly as today.
- "Add ability to rescale" is interpreted as **augmenting** the current size with new options, not replacing it: 1280×720 is kept as the default so existing players see no change unless they choose otherwise.
- The three presets are the complete supported set for this feature; arbitrary/custom resolutions, non-16:9 sizes, and free-form zoom are out of scope.
- All three sizes share the same 16:9 aspect ratio (960×540, 1280×720, and 1600×900 are all 16:9), so a single uniform scale factor reproduces the identical layout at each size.
- The UI-size choice is a **local display preference** stored outside the gameplay save (e.g., browser-local), so no save-schema migration (Constitution Principle V) is required and the preference does not need to sync across devices.
- "Fits inside the main screen" is evaluated within the game's own 16:9 stage (the design surface), which is itself centered and scaled to the window as today — not against the full browser chrome.
- The hand-drawn "sketch" aesthetic, the roughen SVG filter, the sidebar + four-screen structure (Mine, Inventory, Equipment, Market), and the top-bar tally chips are preserved; this is a usability refresh, not a re-theme.
- Icons are lightweight inline vector art consistent with the existing inline gear icon; no raster image assets, sprite sheets, or icon-font dependencies are assumed.
- Landscape-only operation with the portrait rotation hint (feature 008) is preserved at every UI size.
- This feature changes only the visual/interactive surface; the engine, content, and gameplay state are untouched, and the simulation/save logic is unaffected.
- The frontend-design skill gate (Constitution Principle XII) is satisfied by invoking the design skill before implementation; the design direction it produces is binding for the build phase and is the source of the specific icon set, spacing scale, and hierarchy decisions.
