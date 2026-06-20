# Feature Specification: Fixed 1280×720 Viewport

**Feature Branch**: `008-fixed-viewport-size`

**Created**: 2026-06-20

**Status**: Draft

**Input**: User description: "I need to have UI size always be 1280 * 720"

## Clarifications

### Session 2026-06-20

- Q: On windows larger than 1280×720, should the stage scale up to fill the space, stay pixel-exact 1:1, or scale up with a cap? → A: Pixel-exact 1:1 — the stage stays at exactly 1280×720, centered, with surrounding app-background margin and no upscaling.
- Q: On windows smaller than 1280×720, scale down to fit, keep 1280×720 with scrollbars, or clip? → A: Scale down to fit (default adopted at planning) — the stage scales down uniformly (16:9), centered, fully visible, no scrollbars and no clipping.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The UI always renders at a fixed 1280×720 design size (Priority: P1)

The player wants the game to look the same every time they open it, regardless of how big their
browser window is. Today the layout is fluid: the app shell flexes with the window, panels rewrap,
and on narrow windows the navigation stacks differently than on wide ones. The player wants a single,
fixed presentation: the whole game is laid out on one **1280×720 stage** (16:9), and every element
sits in the same place at the same size every session. The interface should be designed once for
1280×720 and never internally rearrange because the window changed.

**Why this priority**: This is the entire request and the foundation everything else builds on. A
single fixed design surface removes layout variability, makes every screen predictable, and lets the
team author the UI against one known canvas size. It is independently valuable even if no other
behavior changes.

**Independent Test**: Open the game and confirm the playable surface is a 1280×720 (16:9) stage with
all screens (Home, Tower, Stats, and any other destinations) laid out inside it. Switch between
screens and confirm each is composed within the same fixed canvas, with no panel rewrapping or
navigation restacking that depends on window width.

**Acceptance Scenarios**:

1. **Given** the game is open, **When** the player views any screen, **Then** the entire interface is
   composed within a single fixed 1280×720 (16:9) stage rather than a fluid, window-width-dependent
   layout.
2. **Given** the player switches between Home, Tower, and Stats, **When** each screen is shown, **Then**
   every screen is laid out inside the same fixed 1280×720 stage with consistent element positions and
   sizes.
3. **Given** the previous fluid behavior (panels rewrapping, navigation stacking on narrow widths),
   **When** the fixed stage is in effect, **Then** those window-width-dependent rearrangements no longer
   occur — the internal layout is identical at every window size.

---

### User Story 2 - The fixed stage fits any window without cropping or distortion (Priority: P2)

The player's browser window will rarely be exactly 1280×720 — it may be smaller (a laptop, a split
screen) or larger (a maximized desktop). The player wants the fixed stage to behave predictably: kept at
its exact 1280×720 size when the window is larger (centered, with the surplus shown as app-background
margin and no upscaling), fit to the window when smaller, always keeping its 16:9 shape, always fully
visible, and never stretched out of proportion. Empty space around the stage (when the window's shape
doesn't match 16:9) should be filled by the app background, not by distorting the content.

**Why this priority**: Without graceful fitting, a fixed 1280×720 surface would either overflow with
scrollbars on small windows or look lost on large ones. Uniform scale-to-fit makes the fixed design
usable on real screens. It depends on US1 (there must be a fixed stage to scale) but is independently
testable.

**Independent Test**: Resize the browser window to several sizes — smaller than 1280×720, larger than
1280×720, and non-16:9 shapes (very wide, very tall). Confirm the whole stage is always fully visible,
keeps a 16:9 aspect ratio, scales uniformly (no horizontal/vertical stretch), is centered, and that
leftover space shows the app background (letterbox/pillarbox) rather than cropped or stretched content.

**Acceptance Scenarios**:

1. **Given** a browser window smaller than 1280×720, **When** the game is shown, **Then** the entire
   stage scales down uniformly to fit within the window with all content still visible and undistorted.
2. **Given** a browser window larger than 1280×720, **When** the game is shown, **Then** the stage stays
   at exactly 1280×720 (no upscaling) and is centered, with the surrounding space filled by the app
   background.
3. **Given** a window whose shape is not 16:9 (e.g. very wide or very tall), **When** the game is shown,
   **Then** the stage scales by the limiting dimension, stays centered, and the leftover margin is filled
   with the app background — content is neither cropped nor stretched.

---

### User Story 3 - The stage stays stable during resize and play (Priority: P3)

The player sometimes resizes the window, snaps it to half the screen, or rotates a tablet while a fight
is in progress. The player wants the stage to rescale smoothly to the new window size without disrupting
the active fight, losing progress, or rearranging the internal layout — only the overall size on screen
should change.

**Why this priority**: Live resize robustness is a polish guarantee on top of the fixed stage (US1) and
the fit behavior (US2). The game is fully playable without it, so it ranks last, but it protects the
moment-to-moment experience from layout surprises.

**Independent Test**: Start a fight, then resize the browser window between several sizes. Confirm the
stage rescales to fit each new size, the internal layout never rearranges (only overall scale changes),
and the in-progress fight and all game state continue uninterrupted.

**Acceptance Scenarios**:

1. **Given** an in-progress fight, **When** the player resizes the browser window, **Then** the stage
   rescales to fit the new window size while the fight and all game state continue unaffected.
2. **Given** any window resize, **When** the stage rescales, **Then** the internal arrangement of panels,
   navigation, and readouts does not change — only the overall on-screen scale changes.
3. **Given** the window is resized rapidly through many sizes, **When** each size settles, **Then** the
   stage remains centered, undistorted, and fully visible at every step.

### Edge Cases

- **Non-16:9 windows**: When the window is wider or taller than 16:9, the stage scales by the limiting
  dimension and the surplus space becomes background-filled margin (letterbox top/bottom or pillarbox
  left/right). Content is never cropped or stretched to fill the surplus.
- **Very small windows**: On windows much smaller than 1280×720, the stage continues to scale down
  uniformly so everything stays visible and proportioned; there is no separate mobile/stacked layout.
  Text legibility at extreme downscale is acknowledged as a known trade-off of a single fixed design.
- **Very large / high-DPI displays**: On large monitors the stage stays at its exact 1280×720 size,
  centered, with app-background margin around it; it is never upscaled to fill the screen and never
  stretches to fill a non-16:9 desktop. It MUST remain crisp on high-DPI screens.
- **Live resize mid-fight**: Resizing during an active fight MUST NOT interrupt the fight, drop input,
  reset timers, or rearrange the layout; only the overall scale changes.
- **Browser zoom**: Built-in browser zoom composes with the fit behavior; the stage still scales to fit
  the (zoom-adjusted) viewport, stays 16:9, and stays fully visible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The application MUST present all screens within a single fixed logical stage measuring
  exactly 1280×720 (16:9); the layout coordinate space MUST NOT change with the browser window size.
- **FR-002**: The stage MUST maintain a 16:9 aspect ratio at all times; content MUST NEVER be stretched
  or distorted to fill a differently shaped window.
- **FR-003**: On windows that are at least 1280×720 in both dimensions, the stage MUST remain at exactly
  1280×720 pixels with **no upscaling**, centered within the viewport. On windows smaller than 1280×720,
  any scaling MUST be **uniform** (the same factor on both axes), preserving the 16:9 aspect ratio.
- **FR-004**: The stage MUST be centered within the viewport, and any leftover space (letterbox or
  pillarbox) MUST be filled with the app background rather than with stretched or cropped content.
- **FR-005**: No part of the 1280×720 layout MUST be cropped or hidden as a result of window size; the
  full stage MUST remain visible (scaled) at any supported window size.
- **FR-006**: Internal element sizes and positions MUST be defined relative to the fixed 1280×720 stage
  so that changing the window size NEVER reflows or rearranges the internal layout — only the overall
  scale changes.
- **FR-007**: The fixed-stage behavior MUST apply uniformly across all screens (Home, Tower, Stats, and
  any future destinations) and across **in-app** overlays (the settings menu and any custom in-app
  modals). Native browser dialogs (`window.alert`/`confirm`/`prompt`, used today for save
  export/import/reset) are OS-level, render outside the stage, and are therefore exempt — they are not
  required to scale with it.
- **FR-008**: Existing window-width-dependent responsive behaviors (panel rewrapping, navigation
  stacking on narrow viewports) that conflict with the fixed stage MUST be removed or superseded so the
  internal layout is consistent at every window size.
- **FR-009**: Window resizing — including live resize during an active fight — MUST rescale the stage
  without interrupting gameplay, losing progress, or rearranging the internal layout.
- **FR-010**: The change MUST be presentation-only: it MUST add no new persisted save data and MUST NOT
  change engine, gameplay math, or game state.
- **FR-011**: Scaled text and outlines MUST remain legible and crisp across the supported window-size
  range, and the stage MUST meet the project's accessibility baseline (meaning not conveyed by size
  alone; interactive elements remain operable when scaled).

### Key Entities

*Not applicable — this is a presentation-only layout change that introduces no new data or game state.*

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At every tested window size, the internal layout (relative position and size of every
  panel, the navigation, and every readout) is identical to the 1280×720 design — 0 instances of
  internal rearrangement caused by window size.
- **SC-002**: The rendered stage maintains a 16:9 aspect ratio (within rounding tolerance) at 100% of
  tested window sizes and shapes.
- **SC-003**: 100% of the 1280×720 content remains visible at all supported window sizes — nothing is
  cropped, clipped behind edges, or pushed off-screen.
- **SC-004**: The horizontal and vertical scale factors are always equal at every tested size (no
  stretch/squash); content distortion is never observed.
- **SC-005**: Resizing the browser window across a sweep from small to large never changes which
  elements are visible or how they are arranged — only the overall on-screen scale changes.
- **SC-006**: A player can resize the window during an active fight and the fight continues without
  interruption, lost input, or progress loss in 100% of checks.

## Assumptions

- **Single fixed design size**: "UI size always be 1280×720" means the interface is authored against one
  fixed 1280×720 (16:9) coordinate space; "always be that size" is satisfied by keeping that logical
  design fixed and presenting it consistently, not by forbidding the browser window from differing.
- **Fixed pixel size, no upscaling** (clarified 2026-06-20): On windows at least 1280×720, the stage
  stays at exactly 1280×720 and is centered, with the surplus shown as app-background margin; it is never
  upscaled to fill large monitors. Behavior on windows smaller than 1280×720 is covered separately and
  always preserves the 16:9 aspect ratio.
- **Letterbox/pillarbox over distortion**: For windows that are not 16:9, preserving aspect ratio (with
  background-filled margins) is preferred over stretching content to fill the window.
- **Landscape/desktop-tablet target**: Consistent with the existing landscape tablet shell, the target is
  desktop and landscape-tablet windows. A dedicated portrait-phone or mobile-stacked layout is out of
  scope; small windows simply scale down uniformly.
- **Presentation-only**: This is a layout/presentation change. No new save fields, no version bump, no
  migration, and no change to engine math, RNG, combat, or game state (consistent with the project's "UI
  renders state" architecture and versioned-save principle).
- **Active screen/tab stays ephemeral**: Which screen is shown remains ephemeral UI state, unchanged by
  this feature; only the surface the screens render into becomes fixed-size.
- **Supersedes prior fluid shell**: The existing fluid app-shell sizing and narrow-viewport media queries
  are replaced by the fixed stage; this is an intentional change to how the app sizes itself, not a
  regression.
- **Native browser dialogs are exempt** (clarified during analysis): `window.alert`/`confirm`/`prompt`
  are OS-level surfaces rendered outside the stage; FR-007's overlay requirement covers only in-app
  overlays (the settings menu and any custom modals), not these native dialogs.
