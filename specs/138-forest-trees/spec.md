# Feature Specification: Forest Trees — Multi-Direction Fall & Density

**Feature Branch**: `HOT5/138-forest-trees`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "138-forest-trees: trees must animate falling in DIFFERENT directions, not only to the right (the withdrawn 137 mockup demoed three fall directions; the owner now wants that behavior in the game), and more trees on the Forest screen — the owner says there are too few trees visible; increase density visibly. Everything else in the Forest scene stays exactly as it is."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Trees fall in varied directions (Priority: P1)

As a player gathering wood on the Forest tab, when I strike trees one after another, I want them to fall in different directions — left, right, and diagonal — the way the fall-direction demo in the withdrawn 137 mockup showed, instead of every tree toppling to the right like today.

**Why this priority**: This is the owner's primary request; a forest where every tree falls the same way reads as a broken or canned animation, and the owner explicitly asked for the mockup's multi-direction behavior in the game.

**Independent Test**: On the Forest tab, trigger several wood harvests in a row and record the fall direction of each struck tree as text; at least two distinct directions appear across the harvests, and each tree's direction is stable when it is struck again after regrowing.

**Acceptance Scenarios**:

1. **Given** the Forest tab with standing trees, **When** a tree is struck, **Then** it falls in exactly one direction from the three-direction set (right, left, down-left diagonal), and the creak → land → bounce → rest → regrow cycle, sounds, particles, and wood yield behave exactly as before.
2. **Given** six or more consecutive wood harvests, **When** the fall direction of each struck tree is recorded, **Then** at least two distinct directions are observed — the harvests are not all rightward.
3. **Given** a tree that fell and regrew, **When** it is struck again later, **Then** it falls in the same direction as its first fall (direction is a stable per-tree trait, not re-rolled per event).
4. **Given** `prefers-reduced-motion` is on, **When** wood is gathered, **Then** the fall animation stays suppressed exactly as it is today (no direction behavior is introduced for reduced motion).

---

### User Story 2 — A visibly fuller forest (Priority: P2)

As a player opening the Forest tab, I want to see a noticeably denser forest — roughly twice as many trees on screen — because the owner says the current scene has too few trees; the art style, the square fill, and everything else stay exactly as they are.

**Why this priority**: The owner's second binding request; density is what makes the fall-direction variety visible across the scene, but the direction behavior (US1) is the stronger complaint and ships first in priority.

**Independent Test**: Open the Forest tab on a fresh scene and read out the standing tree roster as text: the count is at least 24 (the current baseline is 12), at least 8 of them stand inside the harvestable band, and a wood harvest still works end to end.

**Acceptance Scenarios**:

1. **Given** the Forest tab at scene start, **When** the standing tree roster is read out, **Then** at least 24 trees stand (up from the 12-tree baseline), spread across the depth bands of the scene tile.
2. **Given** the denser roster, **When** several wood harvests run back to back, **Then** the harvestable band keeps offering standing trees so consecutive harvests do not exhaust it (at least 8 standing trees inside the band at start).
3. **Given** the denser forest, **When** the scene renders, **Then** every new tree uses the existing cedar art style and palette, stands on land (never in the river corridor), and does not overlap another tree's trunk or crown.
4. **Given** the 137 square fill, **When** the scene renders, **Then** the extended (tiled) region stays passive decor — no trees appear outside the authored tile — and the square surface, passive border seam, and 136 surface contract are unchanged.

---

### User Story 3 — Everything else in the Forest scene stays as it is (Priority: P3)

As a player, I want the Forest scene to feel exactly like it does today apart from the new fall directions and the added trees: the same tree art, the same hit mechanics and timings, the same sounds and particles, the same rewards, and no engine or save changes.

**Why this priority**: The owner's binding constraint — this story is the regression slice that proves the two changes above did not disturb anything else.

**Independent Test**: Run the existing Forest scene test suite and the harvest flow: the fall cycle timings, audio cues, particle bursts, shake, wood gain, and reduced-motion behavior are unchanged, and no save or engine file is touched.

**Acceptance Scenarios**:

1. **Given** the change, **When** the existing Forest scene and steam-screen tests run, **Then** they pass with no behavior regressions other than the intended direction/density changes.
2. **Given** the change, **When** the diff is inspected, **Then** no engine, save-schema, resolver, content-schema, or gameplay file is modified, and no save version is bumped.

---

### Edge Cases

- **Trees near the tile edges**: a tree's assigned direction must leave room for the fallen trunk inside the 500×500 square surface — edge trees get a direction with enough room instead of clipping off the square edge.
- **Rapid repeated harvests**: when no standing tree remains in the harvestable band, a strike does nothing (existing guard, unchanged); the denser band makes exhaustion much less likely.
- **Falls over terrain features**: a fallen trunk may overlap river, path, or rock pixels — trees fall onto whatever terrain is beneath them; the only constraint is staying inside the square surface.
- **Reduced motion**: fall animation stays fully suppressed; direction variety is simply not observable in that mode (accepted, matches today).
- **Regrowth**: a regrown tree stands upright in its original authored pose again; its direction trait persists for the next fall.
- **Narrow breakpoints (959/470/365)**: the denser scene scales proportionally inside the square surface like today — no bands, no cropping, no layout change.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The tree fall animation MUST support three fall directions — right (today's behavior), left, and down-left diagonal — matching the direction set demoed by the withdrawn 137 mockup's fall-direction control (right `[1, 0]`, left `[-1, 0]`, diagonal `[-0.72, 0.694]` scene vectors). Each struck tree falls in exactly one direction from this set.
- **FR-002**: Each tree's fall direction MUST be assigned deterministically per tree from its authored placement (seeded, stable across sessions and regrowths) — never re-rolled per fall event, and never from unseeded randomness. All three directions MUST be represented among the trees inside the harvestable band (scene-tile x range 68–318).
- **FR-003**: A standing tree's appearance MUST NOT change: same cedar painter, palette, pose, and depth sorting as today. The direction affects only the falling and fallen poses.
- **FR-004**: The fall mechanics MUST NOT change: the strike → creak (×3) → land → bounce → rest (0.8s) → regrow (1.1s) → reset cycle and its timing constants, the audio cues, particle bursts, screen shake, and wood yield all behave exactly as before; only the fall direction varies.
- **FR-005**: The Forest tree roster MUST grow from 12 trees (1 hero + 11 backdrop) to at least 24 trees, with at least 8 standing trees inside the harvestable band (x 68–318) at scene start. New placement MUST be authored deterministic data (the existing declarative roster pattern), distributed across the depth bands, on land only (river corridor excluded, per the existing on-land rule), non-overlapping with existing trunks/crowns, and with crown margins inside the scene tile.
- **FR-006**: A tree's assigned direction MUST keep the fallen trunk inside the 500×500 square scene surface — no tree may fall off the edge of the square and clip.
- **FR-007**: The 137 square fill and the 136 square-surface CSS contract MUST stay in force: the scene keeps filling the square panel edge to edge, the extended (tiled) region stays passive decor with no trees, and the passive border seam is unchanged. This feature changes scene content only, not the stylesheet contract.
- **FR-008**: No engine, save, resolver, content-schema, or gameplay changes: no save version bump, no state-shape changes, no mining-loop changes; this is a rendering/UI feature.
- **FR-009**: The shipped diff MUST contain no code comments (owner rule).
- **FR-010**: `prefers-reduced-motion` MUST keep suppressing the fall animation exactly as today; the density change applies in all motion modes (standing trees are not motion).

### Key Entities

- **Forest tree roster entry**: an authored scene-tile tree with position, size, depth, standing pose, and — new in this feature — a fall direction drawn deterministically from the three-direction set. The roster is declarative scene data; no persisted player data is added or changed.

### Implementation Gates & Skills *(process requirements)*

- The `frontend-design` skill is a MANDATORY gate (Constitution XII) before implementation begins — this feature touches the visual/interactive surface.
- The `pixelorama` / `pixelfx` skills are named for the implement step: the work is code-drawn canvas scene content (tree roster placement + fall-direction poses).
- Reference sources: (1) the corrected designer reference `infiniti-square-scenes-resize-only.html` (designer workspace `tripodfish/designs/`) for tree placement/style reference ONLY — it stays read-only and the withdrawn mockup remains withdrawn as a visual reference; (2) the owner's direction-set request traces to the withdrawn 137 mockup's fall-direction control demo (left / right / down-left diagonal), which is behavior reference only.
- Density increase is owner-requested BEYOND the mockup: the reference scene holds 12 trees; this feature deliberately exceeds that count.
- Verification is text-only (no screenshots): Playwright DOM/text and in-page readouts; any visual check is delegated to a subagent returning a text-only verdict.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across six or more consecutive scripted wood harvests in the running app, the recorded fall directions of struck trees include at least two distinct directions from the three-direction set, and a tree struck again after regrowing records the same direction as its first fall — recorded as text via an in-page readout established in the implement step, without screenshots.
- **SC-002**: At scene start the Forest scene shows at least 24 standing trees (baseline: 12 — a +100% density increase), with at least 8 inside the harvestable band — verifiable via an in-app text readout of the roster, without screenshots.
- **SC-003**: The Forest scene keeps the 137 square fill: at breakpoints 1440, 959, 470, and 365 the scene panel measures square, the canvas keeps its 500×500 attributes inside the square surface, and the passive border seam is unchanged — verifiable via DOM bounding boxes and canvas attributes.
- **SC-004**: The harvest loop is unchanged in outcome: a scripted strike on a standing tree still triggers the fall cycle and increases the wood count exactly as before, and the tree regrows to standing — verifiable via scripted clicks and DOM/state readouts.
- **SC-005**: The full quality gate stays green after the change: typecheck, lint, and the test suite (CI-run per owner policy) pass with no new failures, and the diff contains zero code comments.

## Assumptions

- The three-direction set is the proposal from the withdrawn mockup demo (right / left / down-left diagonal, with its vectors); the coordinator may adopt or adjust the set — the requirement is "varied, deterministic, at least two distinct directions observable", not these exact vectors.
- Per-tree deterministic direction assignment is proposed over per-strike cycling: it keeps direction a stable tree identity (testable, no new randomness). If the owner later wants every consecutive harvest to differ regardless of which tree is struck, the coordinator can switch the assignment rule without changing anything else.
- The density target (≥24 total, ≥8 in the harvestable band) is a concrete proposal — roughly double the baseline; exact placement entries are authored in the plan step against the tile geometry (400×250 tile, river corridor, hero crown area).
- The scene is presentational: it renders identically for every profile that reaches the Forest tab; no save, engine, or content-schema data is involved.
- Tests run in CI only per owner policy; verification of the acceptance scenarios happens in the implement step's Playwright pass (text-only). npm only; no pnpm.
- Out of scope: art style redesign, new mechanics beyond fall direction, engine/save changes, the Mine or other tabs' scenes, and any stylesheet-contract refactor.