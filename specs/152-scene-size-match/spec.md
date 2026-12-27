# Feature Specification: Scene Size Match to Forest Frame

**Feature Branch**: `HOT5/152-scene-size-match`

**Created**: 2026-12-27

**Status**: Implemented (owner decision applied 2026-12-27)

**Owner decision (post-implementation, 2026-12-27)**: Keep the stacked Forest-parity layout as implemented, but make the Mine and Workshop scenes taller than the Forest frame: their height clamp upper bound is 280px instead of 230px (up to +50px at wide viewports; base layout below 660px keeps the same behavior under the new ceiling). Width parity within 2px is still required; the Forest frame itself is unchanged. Height parity is intentionally broken by owner request.

**Input**: User description: "Feature 152 — Scene size match to Forest frame (Orca Item 155): the owner likes the Forest screen and wants the other screens' scenes to look the same way. CRITICAL correction: NO redraw, no new mock, no art changes — just reduce to the same sizes. The Mine VeinField and Workshop outpost map scenes must render at the same visible size as the Forest frame. CSS/sizing task only."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Mine scene at Forest frame size (Priority: P1)

As a player on the Mine tab, I want the vein field scene to occupy the same visible size as the Forest tab's scene frame, so every screen presents its scene at a consistent size. The mine art, cell grid, and mining behavior stay exactly as they are today.

**Why this priority**: The Mine scene is the primary work surface and the most conspicuous size mismatch against the owner-approved Forest frame.

**Independent Test**: Launch the game headlessly (no screenshots, no vision), navigate to the Mine tab, and measure the scene's rendered size via the DOM; measure the Forest frame at the same viewport. The two measurements match within tolerance.

**Acceptance Scenarios**:

1. **Given** the app running headlessly at a wide viewport (>= 660px), **When** the Mine scene's rendered width and height are measured via the DOM, **Then** the width is within 2px of the Forest frame's and the height follows the 280px-ceiling clamp (taller than the Forest frame per the owner decision).
2. **Given** the app running headlessly at a base viewport (< 660px), **When** the same measurement is taken, **Then** the width is within 2px of the Forest frame's and the height follows the same clamp.
3. **Given** the Mine tab after the sizing change, **When** the player mines or identifies a cell, **Then** the ore art, grid geometry, and readouts behave identically to before the change.

---

### User Story 2 — Workshop scene at Forest frame size (Priority: P2)

As a player on the Workshop tab, I want the outpost map scene to occupy the same visible size as the Forest tab's scene frame, so the Workshop screen matches the Forest look the owner approved. The map art and steam animation stay exactly as they are today.

**Why this priority**: The Workshop scene is the second mismatched surface; the owner decision covers both, with the Mine surface higher-traffic.

**Independent Test**: Same headless DOM measurement as Story 1, performed on the Workshop tab.

**Acceptance Scenarios**:

1. **Given** the app running headlessly at a wide viewport (>= 660px), **When** the Workshop scene's rendered width and height are measured via the DOM, **Then** the width is within 2px of the Forest frame's and the height follows the 280px-ceiling clamp (taller than the Forest frame per the owner decision).
2. **Given** the app running headlessly at a base viewport (< 660px), **When** the same measurement is taken, **Then** the width is within 2px and the height follows the same clamp.
3. **Given** the Workshop tab with steam running, **When** the map renders, **Then** buildings and the steam animation behave identically to before the change.

---

### Edge Cases

- The Forest frame height is viewport-clamped (128px floor / 230px ceiling); the match must hold at viewport widths where the clamp sits at either bound.
- Layout switches: compact-worksites padding flips at 659/660px and the sidebar grid flips at 959/960px; the match holds on both sides of each switch.
- A scene is only mounted on its own tab; measurement happens per tab, never cross-tab in one pass.
- `prefers-reduced-motion` does not change sizing; measurement is taken from static layout regardless of animation state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Verification MUST measure rendered sizes programmatically — DOM (`getBoundingClientRect`) in a headless browser run. NO screenshots, no vision, no pixel sampling.
- **FR-002**: The Mine scene (vein field) MUST render at the Forest frame's width within 2px at the same viewport; its height uses the same clamp formula with a 280px ceiling instead of 230px (taller than the Forest frame by up to +50px at wide viewports), per the owner decision above.
- **FR-003**: The Workshop scene (outpost map) MUST satisfy the same width-parity and taller-height treatment as FR-002.
- **FR-004**: The size adjustment MUST be a CSS/sizing-only change: no canvas redraw, no sprite/art/asset changes, no new components, no behavior/logic changes, no redesign.
- **FR-005**: The match MUST hold in both the base layout (< 660px viewport) and the wide layout (>= 660px viewport), because the Forest frame's height is viewport-responsive.
- **FR-006**: The headless verification run MUST complete with zero console errors.
- **FR-007**: No new dependencies; the repo's already-installed headless browser tooling MUST be used for measurement.

### Non-Goals *(explicit, per owner decision)*

- No canvas redraw, no new mock, no art or asset changes.
- No new components.
- No behavior/gameplay/logic changes.
- No redesign — "just reduce to the same sizes", nothing else.
- No designer involvement.

### Key Entities

- **Forest frame**: the Forest tab's scene frame — the reference target size.
- **Mine vein-field scene**: the Mine tab's scene surface (vein field canvas).
- **Workshop outpost-map scene**: the Workshop tab's scene surface (outpost map canvas).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At a wide viewport (>= 660px), the DOM-measured rendered width of the Mine scene matches the Forest frame's within 2px, and its height follows `clamp(128px, 38vw, 280px)` (up to +50px taller than the Forest frame's 230px ceiling) per the owner decision.
- **SC-002**: At a base viewport (< 660px), the width comparison matches within 2px; the height follows the same clamp with the 280px ceiling (identical to the Forest frame where `38vw` is below both ceilings).
- **SC-003**: The Workshop scene satisfies SC-001 and SC-002.
- **SC-004**: The headless verification run logs zero console errors.
- **SC-005**: The diff touches styling/sizing concerns only: no canvas drawing code, art assets, engine modules, or gameplay logic change.
- **SC-006**: No new dependencies; the dependency manifest is unchanged.

## Assumptions

- **Pinned sizing facts** (investigated on this branch; reference for the plan step):
  - Forest frame size source: `.steam-screen .forest-frame` in `src/ui/styles.css` — `aspect-ratio: auto; height: clamp(128px, 38vw, 230px); overflow: hidden`, with its canvas `object-fit: cover; object-position: 50% 56%`. Width is container-derived (work column inside `main`, which in compact-worksites mode is `max-width: 980px` with 16px inline padding, 10px below 660px). Height is viewport-responsive — not a fixed constant.
  - Mine scene sizing lives in CSS, not the component: the `VeinField` canvas internal buffer is 500×500 (`SQUARE` from `forestSceneArt.ts`); the visible size comes from `.steam-screen .scene-surface { aspect-ratio: 1/1 }` plus `.scene-surface canvas { width/height: 100%; object-fit: contain }`, rendered inside the `aside.summary` sidebar whose width is container-derived (35fr grid column at >= 960px windows, single column below).
  - Workshop scene: the `OutpostMap` canvas internal buffer is 192×192 (`MAP_W`/`MAP_H` from `outpostMapArt.ts`), with no class of its own; it uses the same `.scene-surface` wrapper inside `aside.summary`. The Workshop tab sets `data-compact-worksite`, which caps the sidebar at `width: min(100%, 420px)`.
  - All visible sizes are derived (container/viewport-driven); the fixed constants (500, 500, 192) are internal canvas buffers only, not rendered sizes.
- The Forest frame spans the wide work column while the Mine/Workshop scenes currently sit in the narrower sidebar, so exact dimension parity may require sizing-rule and container treatment beyond the scene's own CSS — the plan step must resolve this inside FR-004's non-goals.
- The steam screen is a full-window responsive layout (media queries and `vw`/`dvh` act on the real browser window; the legacy 1280×720 fit-scale stage in `src/lib/viewport.ts` is not applied to it).
- Headless measurement uses the repo's already-installed Playwright. If a dev server is needed it runs detached on a non-5173 temp port, logging to `%TEMP%\it-dev-155.log`, and is killed afterwards (owner rule).
- Tolerance: ±2px absorbs sub-pixel layout rounding at default zoom.
- The 660px regime split is owner-specified; the compact-worksites inline padding flips there, so both regimes are in scope.