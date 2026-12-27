# Feature Specification: Square Scene Art Fill

**Feature Branch**: `HOT5/137-square-scenes`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "137-square-scenes: Forest and Mine scene art must completely fill the shared square scene surface per the corrected designer mockup (resize-only adaptation), preserving Mine grid geometry and all existing animations/behavior"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Mine scene fills the square panel (Priority: P1)

As a player on the Mine tab, I want the mine scene to fill the square scene panel completely — no empty letterbox bands above or below it — while the rock field looks and behaves exactly as it does today: the same cell grid, the same pre-identification rock and post-identification ore art.

**Why this priority**: The Mine scene is the primary work surface of the game; a banded panel there reads as broken layout on every screen size.

**Independent Test**: Open the game on the Mine tab at a desktop breakpoint and confirm via the page structure that the scene panel is square and the mine scene fills it edge to edge, and that mining a cell still shows the same ore art and identification readout as before.

**Acceptance Scenarios**:

1. **Given** a fresh profile on the Mine tab, **When** the scene panel is inspected at any supported breakpoint, **Then** the mine scene occupies the full square panel with no empty bands and nothing cropped.
2. **Given** the Mine tab, **When** a cell is identified, **Then** the ore art appears in the same 25px cell position and look as before the change, and the identification readout (X of 10) is unchanged.
3. **Given** undiscovered cells, **When** the Mine scene renders, **Then** they still show plain rock with no ore art (119 discoverability rules intact).

---

### User Story 2 — Forest scene fills the square panel (Priority: P2)

As a player on the Forest tab, I want the forest scene to fill the square scene panel completely, with the original forest graphics extended naturally to the extra space, and tree cutting to work exactly as it does today.

**Why this priority**: The Forest tab is the entry view of the game; its panel must match the square surface like every other tab, but the Mine is the higher-traffic surface.

**Independent Test**: Open the Forest tab, confirm the scene fills the square panel with no bands, click a tree, and confirm it falls and the wood gain occurs exactly as before.

**Acceptance Scenarios**:

1. **Given** the Forest tab at any supported breakpoint, **When** the scene panel is inspected, **Then** the forest scene fills the full square with no empty bands and nothing cropped.
   - **Superseded (151 audit note)**: the Forest scene is now CSS-cropped (`object-fit: cover` in a clamped-height `.forest-frame`), owner-approved. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.
2. **Given** the Forest tab, **When** a cuttable tree is struck, **Then** the hit/fall animation, particle effects, and wood yield behave identically to before the change.
3. **Given** the area beyond the original forest artwork, **When** the scene renders, **Then** it shows extended original graphics only (passive decor — no interactive elements appear in the extended region).

---

### User Story 3 — Consistent square surface across all tabs (Priority: P3)

As a player, I want switching between the six screen tabs to keep the scene panel the same size and shape, so the layout never jumps and no scene shows gaps.

**Why this priority**: The 136 square-surface contract already exists; this story verifies the two canvas scenes now honor it like the rest.

**Independent Test**: Switch across all six tabs at a narrow and a wide breakpoint and confirm the scene panel measures square and identical in every tab, and the Forest and Mine canvases have no band gaps.

**Acceptance Scenarios**:

1. **Given** any tab in the six-tab shell, **When** the scene panel is measured, **Then** it is square (equal width and height) and the same size as in every other tab.
2. **Given** the Forest or Mine tab at breakpoints 959, 470, and 365, **When** measured, **Then** the scene fills the panel with no bands at every breakpoint.

> **Superseded (151 audit note)**: the six-tab panel is no longer identically square — Forest renders in a clamped-height CSS-cropped `.forest-frame` (owner-approved) while the other tabs keep the square surface. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

---

### Edge Cases

- Narrow breakpoints (959/470/365): the square panel shrinks; scene art scales proportionally with no cropping and no bands.
- `prefers-reduced-motion`: forest animations remain suppressed exactly as today; the fill change must not re-enable motion.
- Fitting the full square means the foreground (trees, rock grid) takes a smaller part of the panel than before — accepted by the designer on the corrected reference; not a defect.
- Vein-count grid variants other than the 120-cell starter grid: the grid geometry rule (25px cells, authored offsets) must hold for whatever variant renders; no variant may letterbox.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Forest and Mine scene art MUST completely fill the shared square scene surface (500×500 design reference) at every supported breakpoint — no letterbox bands, nothing cropped.

> **Superseded (151 audit note)**: FR-001 no longer holds for Forest — the Forest scene is CSS-cropped (`object-fit: cover`, clamped-height frame), owner-approved; Mine keeps the square uncropped fill. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.
- **FR-002**: The Forest and Mine scene canvases MUST be square (equal width and height) so the 136 `object-fit: contain` surface rule yields an exact fill with no residual bands.
- **FR-003**: The Mine scene MUST preserve the 120-cell / 25px grid geometry (authored cell offsets and spacing) and the original pre-/post-identification vein look; cell art positions relative to the grid MUST be unchanged.
- **FR-004**: The extended area of the Mine scene beyond the original artwork MUST be passive decor only — the original rock/stone graphics extended to the square edges; no cells, hits, or gameplay interaction in the extended field.
- **FR-005**: The Forest scene MUST be extended beyond its original artwork region using the original graphics (mirrored tiling per the corrected designer reference), including the water backdrop treatment shown in the reference.
- **FR-006**: Animations, art style, and behavior MUST NOT change: tree hit/fall code is preserved as-is (redraw/resize existing art to the new canvas dimensions only); mine marker movement, shake, particles, and glints behave identically.
- **FR-007**: The 119 Mine discoverability rules MUST be preserved: undiscovered cells show plain rock (no ore art), identified cells show ore, the X/10 identification readout is unchanged, and the prospect/pickaxe gate is unchanged.
- **FR-008**: The 136 square-surface CSS contract (square box + `object-fit: contain` scene surface) MUST stay in force; this feature changes scene art only, not the stylesheet contract.
- **FR-009**: Breakpoint behaviors at 959, 470, and 365 MUST hold for the filled scenes (scale proportionally, no bands, no cropping).
- **FR-010**: No engine, save, or gameplay changes: no save version bump, no resolver changes, no state-shape changes; this is a rendering-only feature.

### Key Entities

None — rendering-only feature; no data entities are added or changed.

### Implementation Gates & Skills *(process requirements)*

- The `frontend-design` skill is a MANDATORY gate (Constitution XII) before implementation begins — this feature touches the visual/interactive surface.
- The `pixelorama` / `pixelfx` skills are named for the implement step: the work is a canvas art redraw/resize of existing code-drawn scenes.
- Reference source (ONLY): `infiniti-square-scenes-resize-only.html` in the designer workspace (`tripodfish/designs/`). The earlier `infiniti-square-scenes.html` is withdrawn and MUST NOT be used as reference.
- Designer-verified properties of the corrected reference (regression targets): square without bands at 1440/390/320; added background inert; tree collection works; pixel-perfect match of the original Mine region in both identification states.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At breakpoints 1440, 390, and 320, the scene panel on the Forest and Mine tabs measures square (width equals height within 1px) and identical in size across all six tabs — verifiable via DOM bounding boxes.
- **SC-002**: The Mine and Forest scene canvases render at 1:1 aspect (canvas attribute width equals height) inside the square surface, so no band gaps remain at any breakpoint — verifiable via DOM canvas attributes and panel geometry, without screenshots.
- **SC-003**: The Mine scene's original artwork region matches the pre-change rendering pixel-for-pixel in both identification states (undiscovered rock look and identified ore look) — verifiable by comparing in-page canvas pixel data of the original grid region against the established baseline, without screenshots.
- **SC-004**: Tree collection in the Forest scene works exactly as before: clicking a cuttable tree triggers the fall and increases wood count — verifiable via scripted clicks and DOM/state readout.
- **SC-005**: The full quality gate stays green after the change: typecheck, lint, and the test suite (CI-run per owner policy) pass with no new failures.

## Assumptions

- The 500×500 design reference and the placement offsets in the corrected mockup (Forest artwork offset; Mine grid offset in cell units) are guidance for the plan step; exact values are decided during planning against the existing art modules.
- The extended-region tiling technique (mirrored repetition of the original artwork) is what the designer verified offline; implementers follow the corrected reference rather than inventing new fill art.
- Tests run in CI only per owner policy; verification of the acceptance scenarios happens in the implement step's Playwright pass.
- The foreground-shrinks-inside-the-square caveat from the designer is accepted behavior, not a defect to fix.
- Out of scope: new animation behavior, art style changes, engine/save changes, stylesheet refactor of the scene surface, and the withdrawn mockup.