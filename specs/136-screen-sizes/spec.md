# Feature Specification: Screen Sizes — Uniform Scene Surface

**Feature Branch**: `HOT5/136-screen-sizes`

**Created**: 2026-12-26

**Status**: Draft

**Input**: Owner feedback: "Why are all screens different sizes?" — Forest and Workshop look equal, Mine differs. Investigation (report-136.md) measured it: the scene column width is identical for all six tabs at every breakpoint, but the Mine scene-surface renders at 62.5% of the column width — the VeinField canvas is 400×250 (frozen art since 115/116) while Forest is 250×250 and the four outpost-map tabs are 192×192 (square). The shared scene-canvas rule (`.steam-screen .scene-surface` block in `styles.css`, introduced by 118: `width:100%; height:auto`) lets each canvas keep its intrinsic aspect, so Mine is 37.5% shorter at every viewport. Verdict: pre-existing aspect inconsistency exposed by the 118 persistent scene column; 119 changed no container sizing. Binding coordinator decision — the minimal fix is ADOPTED: one CSS rule block at the existing shared scene-surface seam giving the surface a shared square box with content containment. No art changes, no palette/JSON edits, no engine changes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - All six tabs render the same scene-surface size (Priority: P1)

The player switches between the Forest, Mine, Workshop, Power, Tower, and Inventory tabs. In every tab the scene surface — the art panel beside the work column in the persistent scene column — occupies the same width and the same height, at desktop width and at every phone width. The 118 Forest-size contract ("the vein field sits at column width, sized to the column like every other scene") finally holds end-to-end: the UI feels consistent, and the Mine tab no longer looks shrunken next to its siblings.

**Why this priority**: This is the owner-reported deviation — the whole reason the feature exists. Mine's scene is 37.5% shorter than the other five at every breakpoint.

**Independent Test**: With a headless DOM measurement (text-only, per owner rule), open each of the six tabs at each breakpoint and compare the scene surface's outer bounding box across tabs — they must be equal.

**Acceptance Scenarios**:

1. **Given** a fresh profile at 1440×900, **When** each of the six tabs renders, **Then** the scene surface bounding box (width and height) is equal across all six tabs within 1px, and the surface is square (width equals height).
2. **Given** a 959-wide viewport (single-column layout), **When** each tab renders, **Then** the scene surface box is identical across all six tabs at that breakpoint.
3. **Given** 470-wide and 365-wide viewports, **When** each tab renders, **Then** the scene surface box is identical across all six tabs at each breakpoint, with no overflow (the 118 responsive rules still hold at 365).
4. **Given** the Mine tab versus the Forest tab at the same viewport, **When** the scene surfaces are measured, **Then** their heights are equal (the previous −37.5% Mine deviation is eliminated).

---

### User Story 2 - The Mine field art is preserved exactly (Priority: P1)

The frozen 400×250 vein field art (115/116, untouched since) keeps its intrinsic aspect inside the shared square surface: it scales to fit the box entirely, letterboxed — bars above and below painted in the scene surface's existing background — and is never cropped, stretched, distorted, or redrawn. The 118 "frozen art exactly" freeze extends to this feature: the art is not re-authored to fit a square.

**Why this priority**: The adopted fix is explicitly "no art changes" — the containment requirement is what keeps the fix minimal and honest. A cropped or stretched mine field would be a worse regression than the original size mismatch.

**Independent Test**: Measure the Mine tab's rendered canvas ratio and compare it to the canvas's intrinsic 400:250 aspect; verify the field's edges are fully visible (no cropping) and the letterbox bands show the existing surface background.

**Acceptance Scenarios**:

1. **Given** the Mine tab, **When** the scene renders, **Then** the vein field canvas fills the scene-surface box (renders at the box height) and its drawn art keeps the 400:250 intrinsic aspect — no distortion.
2. **Given** the Mine tab at any breakpoint, **When** the field renders, **Then** the entire vein field is visible — no edge is cropped.
3. **Given** the letterbox bands above/below the field, **When** they render, **Then** they are painted with the scene surface's existing background — no new colors, no new art.

---

### User Story 3 - Zero visual change anywhere else (Priority: P2)

Forest (250×250), Workshop, Power, Tower, and Inventory (192×192 outpost maps) render pixel-identically before and after the fix: those canvases are already square, so the shared box changes nothing for them. Canvas dimensions, palette JSON, engine, content, save schema, and the 65/35 layout are all untouched.

> **Superseded (151 audit note)**: Forest no longer renders as an identical uncropped square — its scene is CSS-cropped (`object-fit: cover` in a clamped-height `.forest-frame`), owner-approved. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

**Why this priority**: Regression guard — the fix must not disturb the five tabs the owner says look correct, nor any game state.

**Independent Test**: Re-measure the five non-Mine tabs at each breakpoint and confirm the scene-surface dimensions equal the pre-fix measurements; inspect the diff for any change outside the scene-surface CSS block.

**Acceptance Scenarios**:

1. **Given** any non-Mine tab, **When** the scene renders after the fix, **Then** the scene surface's rendered dimensions equal the pre-fix measurements (square, filling the column width) at every breakpoint.
2. **Given** the fix diff, **When** inspected, **Then** no file under the engine, content, palette JSON (`mine-ore-palettes.json`), canvas-art modules, or save schema changed.
3. **Given** the six-tab shell, **When** measured at each breakpoint, **Then** the 65/35 split and the scene column width are unchanged from the investigation's baseline table.

---

### Edge Cases

- **Sub-pixel layout**: cross-tab equality is judged with a 1px tolerance; layout rounding must not defeat the contract.
- **Narrow viewports (≤365px)**: the square box and the containment rule hold; no horizontal or vertical overflow (118 responsive rules unchanged).
- **Breakpoint transitions**: equality holds independently at each breakpoint — the shared rule must not be per-breakpoint or per-tab.
- **Page height**: making the Mine surface taller may change the Mine tab's total page height; per-tab page-height variance driven by left-column content remains content-driven and out of scope.
- **Existing profiles/saves**: purely presentational change — no state shape change, no migration, no reset; every existing profile sees the fix immediately.
- **Fit-to-window scaling**: the app's viewport scaling is untouched; the rule operates on layout boxes only.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The scene surface MUST render at the same outer dimensions (width and height) for all six tabs at every supported breakpoint (desktop 1440; phone 959, 470, 365), square (width equals height), filling the scene column width per the 118 contract.
- **FR-002**: Scene content MUST be contained in the shared box: each canvas scales to fit entirely inside the box, preserving its intrinsic aspect ratio — never cropped, never stretched or distorted.

> **Superseded (151 audit note)**: FR-001's "all six tabs identical squares" and FR-002's "never cropped" no longer hold for Forest — the Forest scene is CSS-cropped (owner-approved); the other tabs keep the shared square/contain treatment. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.
- **FR-003**: The Mine vein field (intrinsic 400×250, frozen since 115/116) MUST render letterboxed inside the shared square surface; the letterbox bands MUST show the scene surface's existing background. The canvas dimensions and the art are NOT re-authored.
- **FR-004**: The fix MUST live in the existing shared scene-surface seam — the `.steam-screen .scene-surface` canvas block in `styles.css` introduced by 118 — as one shared rule set; NO per-tab selectors.
- **FR-005**: NO changes to: canvas art or dimensions (Forest 250×250, OutpostMap 192×192, VeinField 400×250), `mine-ore-palettes.json`, `src/engine/`, `src/content/`, the save schema or migrations. Forest/Workshop/Power/Tower/Inventory visuals are unchanged.
- **FR-006**: The 118 chrome is untouched: six tabs, the 65/35 split, the persistent scene column, pixel-forge chrome, and the responsive rules (including no-overflow at 365).
- **FR-007**: Zero code comments (owner rule) in any file this feature touches.
- **FR-008**: The `/frontend-design` gate (Constitution XII) MUST be cleared before the CSS edit begins. Verification is text-only — Playwright DOM measurements plus `web-game-playtest` checks — no screenshots (owner rule; screenshots last resort).
- **FR-009**: Tests are CI-only per owner policy; npm only, never pnpm.

### Key Entities

- **Scene surface**: the shared art box inside the persistent scene column — one per tab; the sizing contract target of this feature.
- **Scene canvases**: the three art surfaces placed in it — ForestScene (250×250), VeinField (400×250), OutpostMap (192×192) — each with a frozen intrinsic aspect.
- **Breakpoints**: 1440 (desktop), 959 (single-column), 470, 365 (phone) — the widths at which the contract must hold.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Playwright DOM measurement at each of 1440×900, 959, 470, and 365 shows the scene-surface bounding box equal across all six tabs within 1px, with width equal to height (square).
- **SC-002**: On the Mine tab, the vein field canvas renders inside the surface box with its 400:250 intrinsic aspect preserved (rendered ratio matches intrinsic within 1%), fully visible (no cropping), with letterbox bands showing the existing background.
- **SC-003**: The five non-Mine tabs' scene-surface dimensions are unchanged from the investigation baseline (e.g. 440.3×440.3 at 1440; 911×911 at 959; 446×446 at 470; 341×341 at 365).
- **SC-004**: The fix diff touches only the scene-surface CSS block (plus any test updates needed to keep CI green): zero changes under `src/engine/`, `src/content/`, the palette JSON, canvas-art modules, or the save schema; typecheck and lint green.
- **SC-005**: The owner-reported deviation is gone: the Mine scene surface's height equals the Forest tab's at every tested viewport (was 62.5% of column width; now 100%), and the text-only playtest reports zero console errors.

## Assumptions

- **Adopted fix is binding** (coordinator decision): a shared square box with content containment at the single existing seam. The rejected alternative — a per-element aspect patch on the vein field only — is out of spec; it fixes the symptom per element and leaves the shared-box seam unwritten.
- **1px tolerance** covers sub-pixel layout rounding in cross-tab equality checks.
- **Letterbox bands use the existing scene-surface background**; introducing new colors or art is not permitted (the 118 frozen-art freeze extends to the bands).
- **Per-tab page height may change** (the Mine surface grows taller); overall page-height variance across tabs stays content-driven and out of scope — it does not match the owner hint and was ruled out by the investigation.
- **Verification is text-only** DOM measurement per the owner rule; screenshots are a last resort, not part of acceptance.
- **No new dependencies**: plain CSS covers this with native platform features (aspect-ratio box, contained scaling) — ponytail ladder rungs 3–4; the fix is one rule block, not a layout rework.
- **The investigation is DONE and not re-run**: report-136.md's measurements and code locations (scene-surface block in `styles.css`, per-tab scene choices in `SteamMvpScreen.tsx`, canvas dimensions in `ForestScene.tsx`/`OutpostMap.tsx`/`VeinField.tsx`) are the spec's grounding; the plan step re-verifies only if it touches those files.