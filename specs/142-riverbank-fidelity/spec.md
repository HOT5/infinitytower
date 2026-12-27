# Feature Specification: Forest Riverbank Fidelity Follow-up

**Feature Branch**: `HOT5/142-riverbank-fidelity`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Two fidelity gaps vs the Forest riverbank design (feature 141), reported by the owner after playing the game: (1) pressing "Gather flint" produces no animation; (2) the riverbank actions (water/clay/gravel/dirt) exist in-game only as invisible on-canvas hotspot buttons, with no visible buttons "fill up bucket", "dig gravel", "dig clay". Owner clarification (2026-12-27): the scene canvas is display-only per the existing 116 contract — pressing the canvas must do nothing; the design preview demonstrates that animations play only when an action button is pressed. The spec must require: remove the invisible on-canvas hotspot buttons introduced by 141; move the riverbank actions to visible labeled buttons (fill up bucket / dig gravel / dig clay / dig dirt) placed outside the canvas per the layout contract; all animations (flint, riverbank actions) trigger only from button presses; water stays gated behind bronze as in spec 141."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visible labeled riverbank buttons, display-only canvas (Priority: P1)

As a player on the Forest tab, I see four labeled buttons — "Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt" — in the Forest action panel next to "Cut wood" and "Gather flint". Pressing any of them gathers its resource, plays the matching in-scene response, and announces the result. The scene canvas itself stays display-only: pressing it does nothing.

**Why this priority**: The owner reported the riverbank actions as undiscoverable (no visible buttons) and clarified that the canvas must remain display-only per the 116 contract. This is the larger of the two reported gaps and changes how every riverbank action is reached.

**Independent Test**: Open the Forest tab on a fresh profile, press each of the four visible buttons once, and verify each resource gain, the announcement, and the in-scene response; then click the canvas and verify nothing is gathered and no animation starts. Fully testable without the flint-animation story.

**Acceptance Scenarios**:

1. **Given** a fresh profile on the Forest tab, **when** the player presses "Dig dirt", **then** Dirt increases by exactly 1, the announcement area shows the dig result, the in-scene dirt response plays, and no interactive control exists on the canvas.
2. **Given** bronze is not yet alloyed, **when** the player presses "Fill up bucket", **then** no Water is gathered, the announcement explains the bronze prerequisite, and the control visibly shows its locked state with the prerequisite explanation.
3. **Given** bronze is alloyed, **when** the player presses "Fill up bucket", **then** Water increases by exactly 5 through the existing spring command, the bucket scoop/fill/ripple response plays, and the Power tab's "Draw water" row is unaffected.
4. **Given** reduced motion is enabled, **when** the player presses any riverbank button, **then** a static pose is shown (or no motion) and the resource is still granted exactly once with its announcement.
5. **Given** any of the four acceptance viewports (1440, 959, 470, 365), **when** the Forest tab renders, **then** the scene surface stays square, the Forest canvas stays 500×500, and the four buttons sit outside the canvas within the panel.

---

### User Story 2 - Flint pickup feedback (Priority: P1)

As a player, pressing "Gather flint" shows a short in-scene pickup response, matching the feedback parity the "Cut wood" button already provides (a visible scene response per press). The flint gather itself is unchanged.

**Why this priority**: The owner reported the missing flint animation as the first fidelity gap. It is additive (no existing behavior changes) and independently shippable, but both gaps were reported together and both must land for the owner's fidelity report to be closed.

**Independent Test**: Press "Gather flint" on a fresh profile and verify Flint +1, the unchanged announcement, and a visible in-scene response; repeat with reduced motion enabled. Fully testable without the riverbank-button story.

**Acceptance Scenarios**:

1. **Given** the Forest tab, **when** the player presses "Gather flint", **then** Flint increases by exactly 1, the announcement "Gather flint accepted." is unchanged, and a visible in-scene pickup response plays.
2. **Given** reduced motion is enabled, **when** the player presses "Gather flint", **then** a static pose is shown (or no motion) and Flint still increases by exactly 1.
3. **Given** the Forest tab, **when** the player clicks the scene canvas, **then** no flint response plays and no resource changes (display-only canvas).

---

### Edge Cases

- **Rapid repeated presses / key repeat**: each activation grants its resource exactly once; consecutive responses stay independent (the 141 contract); holding Enter on a button does not grant more than one resource per activation.
- **Locked water press**: pressing "Fill up bucket" before bronze never gathers Water and never errors; it announces the prerequisite.
- **Tab switch mid-animation**: switching tabs while a response is playing unmounts the scene cleanly; no error, no stuck state; returning to the Forest tab shows the resting scene.
- **Reload after gathering**: gathered resources persist through the existing save flow; the buttons return to their normal (or locked, if bronze is lost — not possible in practice) state on reload.
- **Narrow viewport (365 px)**: the four buttons stack/wrap with the existing panel layout; the square scene surface and 500×500 canvas are unaffected (136/137 acceptance viewports).
- **Flint response during tree fall**: the flint pickup response and a concurrent tree-fall animation do not interfere; both complete.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Forest scene canvas MUST remain display-only: no interactive control may be positioned over or inside it, and clicking or tapping the canvas MUST NOT gather any resource or start any animation (the 116 contract; the existing "ignores clicks on the display-only scene canvas" check MUST keep passing).
- **FR-002**: The four invisible on-canvas hotspot buttons introduced by feature 141 (aria-labels "Collect water", "Dig clay", "Collect gravel", "Dig dirt") and their dedicated overlay styling MUST be removed.
- **FR-003**: The Forest panel MUST show four visible, labeled riverbank action buttons — "Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt" — placed outside the scene canvas alongside the existing "Cut wood" and "Gather flint" controls, styled consistently with the existing action buttons (visible focus ring, locked/disabled state).
- **FR-004**: Each riverbank button press MUST perform exactly one activation of the existing gather command — +1 Clay, +1 Gravel, +1 Dirt into the Steam inventory; Water +5 through the existing bronze-gated spring command — persist normally through the existing save flow, and announce the result in the announcement area (keeping the current result wording, e.g. "Dug 1 clay.", "Collected 5 water.").
- **FR-005**: Each riverbank button press MUST trigger the matching in-scene response — bucket scoop, fill and ripples (water); shovel cut and clay crumbs (clay); loose-stone lift (gravel); shovel cut and dark clods (dirt) — with the button press as the only trigger, and consecutive rapid presses keeping the responses independent (one grant per activation).
- **FR-006**: Water MUST stay gated behind bronze as in spec 141: before the bronze prerequisite, "Fill up bucket" MUST visibly show its locked state with the prerequisite explanation (the existing bronze-requirement text), and a press MUST announce the prerequisite without gathering Water; after bronze it MUST behave as an unlocked riverbank action. The Power tab's "Draw water" row MUST remain exactly as it is.
- **FR-007**: Pressing "Gather flint" MUST trigger a short in-scene flint-pickup response — button-triggered only, on the display-only canvas, consistent in style and duration with the existing button-driven scene responses (about 0.6 s, like the 141 riverbank responses), reusing the scene's existing art primitives. The flint gather itself (+1 Flint, announcement "Gather flint accepted.") MUST be unchanged. Evidence and the decision to add this animation are recorded in Assumptions.
- **FR-008**: Under reduced motion, every Forest scene response (tree fall, the four riverbank responses, the flint pickup) MUST degrade to a static pose or no motion as it does today, and every action MUST still complete (resource granted, announcement shown).
- **FR-009**: The four riverbank buttons and "Gather flint" MUST be keyboard-focusable with a visible focus ring, activatable with Enter/Space, and usable with rapid touch taps.
- **FR-010**: The merged contracts MUST be preserved unchanged: 118 (six-tab Forest-first UI, 65/35 split, persistent scene column), 136 (square scene-surface rule), 137 (500×500 square canvases, mirrored-tile extension), 138 (multi-direction tree fall and its direction readout), 140 (single downstream water current). The Forest panel's explanatory text, including the bronze water sentence, MUST remain.
- **FR-011**: Owner rules: the diff MUST contain zero code comments; package management is npm only; no new dependencies may be added; the full test suite runs in CI only (targeted local checks — typecheck, lint, build, named test files — are allowed and expected).

### Key Entities *(include if feature involves data)*

- **Riverbank action** (four): water ("Fill up bucket", +5 Water, bronze-gated spring command), clay ("Dig clay", +1 Clay by hand), gravel ("Dig gravel", +1 Gravel by hand), dirt ("Dig dirt", +1 Dirt by hand). Each has an in-scene response pose and a result announcement.
- **Flint gather**: +1 Flint by hand from "Loose stones along the path"; gains a new in-scene pickup response; no completion state, no depletion.
- **Button label set**: the owner's enumeration ("Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt") is the spec's default; the design preview's hotspot aria-labels differ for water and gravel (see Assumptions).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a fresh profile, pressing each of the four riverbank buttons once raises its resource by exactly the expected amount (+1 Clay, +1 Gravel, +1 Dirt; +5 Water after bronze) and the announcement area shows the result for each press.
- **SC-002**: Zero resource changes and zero animation starts result from any canvas click or tap (verified by DOM check: no interactive element over the canvas; the existing display-only canvas check passes).
- **SC-003**: Before bronze, a "Fill up bucket" press gathers 0 Water and announces the bronze prerequisite; after bronze, one press adds exactly 5 Water.
- **SC-004**: Every "Gather flint" press shows a visible in-scene response and raises Flint by exactly 1; with reduced motion enabled, a static pose is shown and Flint still rises by exactly 1.
- **SC-005**: All six tabs render the scene surface at identical square dimensions at 1440/959/470/365 (136 regression check), and the Forest canvas keeps its 500×500 attributes (137).
- **SC-006**: Typecheck, lint, and build are green in CI; targeted DOM checks (Vitest and/or Playwright against the running game) pass for the four visible buttons, the display-only canvas, the water gate, and the flint trigger.
- **SC-007**: The owner, replaying the game, confirms both reported gaps are fixed: the flint press animates, and the four riverbank actions are visible labeled buttons outside the canvas.

## Assumptions

- **Gap 1 evidence and decision (flint animation)**: The design library specifies no flint animation — the riverbank design (`designs/forest-riverbank.pxo`, 37 frames / 12 layers, and its offline preview) covers only the four riverbank actions (README: "select the bucket, the bank shovel, the right-bank stones, or the dry-ground shovel at far left"; the Dirt layers cover frames 29–37), and the square-scenes resize reference embeds pre-141 code with no flint animation. Git history confirms the animation never existed and did not regress in 141: the word "flint" never appears in any Forest scene file (`git log -S "flint"` over ForestScene/forestSceneArt/forestRiverbankArt returns zero commits); the flint row dates from feature 115 (dispatch + announcement only); feature 116 made the canvas display-only and wired only "Cut wood" to the felling animation; feature 141 added the riverbank responses without touching flint. Decision per the brief: add a minimal pickup animation consistent with the Cut-wood button-driven style (FR-007). The exact art and placement (the flint spot is "loose stones along the path") are decided in the plan/design step under the frontend-design gate (Constitution XII), reusing existing scene art primitives — no new dependencies.
- **Gap 2 evidence and label default**: The design preview's riverbank controls are invisible on-canvas hotspots (transparent buttons with no visible text) carrying aria-labels "Collect water", "Dig clay", "Collect gravel", "Dig dirt"; the design shows no visible text buttons, and no flint or wood controls. The owner's clarification enumerates the visible labels as "fill up bucket / dig gravel / dig clay / dig dirt", which differs from the design's aria-labels for water ("Collect water" → "Fill up bucket") and gravel ("Collect gravel" → "Dig gravel"). This spec adopts the owner's enumeration as the button labels; if the owner prefers the design wording, only the label strings change. The discrepancy was reported to the coordinator for owner confirmation.
- **Scope boundary**: This feature is UI/interaction only — no engine, content-table, save-schema, or migration change (no save-version bump); gathering commands, inventory, and persistence are reused exactly as in 141. No other screens, mechanics, or art are touched.
- **Design preview**: `designs/forest-riverbank.html` is not a target of this feature; it demonstrates the scene art and responses. If implementation changes a shared art module, the preview is regenerated per the `designs/README.md` convention; the preview's own control pattern is out of scope.
- **Testing**: Tests run in CI only per owner policy; targeted local checks on the named test files are allowed. Playwright DOM checks against the running game are acceptable verification for the acceptance criteria.