# Feature Specification: Mine Discoverability

**Feature Branch**: `HOT5/119-mine-discoverability`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "Owner feedback on the shipped Mine screen (after 118 merged): (1) undiscovered cells must NOT show ore — the always-on decorative coin grid from 118 fix round 2 is reversed; vein art appears only once a vein is identified. (2) The Mine UI must show identification progress (X/10 blocks) during the discover/mine loop. Plus owner scope additions: all user-facing 'discover' wording becomes 'prospect', and the Prospect action is gated behind crafting the first pickaxe (UI lock + engine denial)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Undiscovered cells show no ore (Priority: P1)

The player opens the Mine tab on a fresh profile. The rock field is plain slate rock — no coin sprites anywhere. The player prospects a vein, breaks its blocks, and only then does that one cell light up with its ore-coin art in its catalog mix tone. Every other cell stays plain rock, so an identified vein is visually obvious at a glance.

**Why this priority**: The owner's primary complaint — "Why does the mine screen have all veins open?" The always-on decorative coin grid (118 fix round 2) made every cell look like it held ore, destroying vein discoverability. This is the binding reversal.

**Independent Test**: Load a fresh profile, open the Mine tab, and verify (text-only playtest checks) that the field renders no ore-coin pixels before any identification, and that exactly one cell shows vein art after the first vein is identified.

**Acceptance Scenarios**:

1. **Given** a fresh profile with zero identified cells, **When** the Mine tab renders, **Then** the vein field shows only the plain slate rock backdrop — no coin/ore sprite is drawn for any of the 120 cells.
2. **Given** the player has identified one vein, **When** the Mine tab renders, **Then** exactly that one cell shows its ore-coin art in its catalog primary-role tone, and all other cells remain plain rock.
3. **Given** an identified vein depletes and its cell respawns as a fresh unknown vein, **When** the Mine tab renders, **Then** the cell's coin art disappears again (the respawned vein is undiscovered).

---

### User Story 2 - Identification progress is visible (Priority: P1)

The player prospects a vein and starts breaking blocks. The Mine UI shows how far the current target cell is from identification — e.g. "Identifying: 6/10 blocks" — so the 10-block identification loop promised by the game has visible feedback instead of silent counting.

**Why this priority**: The owner's second complaint — "It should show you a progress during discovery on UI". Feature 117 recorded the X/10 readout as a residual follow-up; it is now required.

**Independent Test**: Prospect a vein, break a known number of blocks on the target cell, and verify the readout shows the matching X of 10; verify the readout disappears when the 10th block identifies the vein and its row appears.

**Acceptance Scenarios**:

1. **Given** the player holds a pickaxe and stands on an unidentified cell with 6 blocks broken toward identification, **When** the Mine UI renders, **Then** it shows an identification progress readout of 6 out of the 10-block threshold.
2. **Given** the readout is at 9/10, **When** the 10th successful block lands, **Then** the cell becomes identified, the readout is replaced by the vein row and its coin art, and no stale progress text remains.
3. **Given** a tier-1 stalled cell parked at 8/10 (a level-3/4 layer with no minable draw), **When** the player upgrades to tier 2 and resumes mining, **Then** the readout reflects the persisted progress (8/10) rather than resetting.
4. **Given** the player is bare-handed, **When** the Mine UI renders, **Then** the identification readout is hidden (no block can be broken, so no progress exists).

---

### User Story 3 - Prospect wording everywhere (Priority: P2)

The player reads the Mine tab and sees the word "prospect", never "discover": the action button says "Prospect a new vein", the counter, the lock/exhaustion reasons, screen-reader labels, and announcements all use prospect wording. Feature internals may keep the historical vocabulary; nothing the player sees does.

**Why this priority**: Owner scope addition (binding). A rename with no gameplay change, but any user-facing leftover "discover" string is a spec violation.

**Independent Test**: Render every tab of a fresh profile and sweep the visible text plus accessibility labels for the string "discover" (case-insensitive) — zero occurrences.

**Acceptance Scenarios**:

1. **Given** any profile on any tab, **When** the rendered text and accessibility labels are swept, **Then** no user-facing string contains "discover" or "discovered".
2. **Given** the player prospects a vein, **When** the walk announcement fires, **Then** it uses prospect/unknown-cell wording consistent with the rename.
3. **Given** automated checks that asserted the old wording (unit/smoke/golden tests), **When** the rename ships, **Then** those checks are updated in the same change (stale-test sweep) so CI stays green.

---

### User Story 4 - Prospect is gated behind the first pickaxe (Priority: P2)

A bare-handed player opens the Mine tab. The Prospect control is visibly locked with a truthful reason ("Craft a pickaxe first" — pointing at the Workshop), and if a prospect command somehow reaches the engine without a pickaxe, the engine denies it with an honest tool-gap reason instead of falsely claiming the field is exhausted.

**Why this priority**: Owner scope addition (binding). Makes the lock real at both the UI and engine level — not cosmetic.

**Independent Test**: On a fresh bare-hands profile, verify the Prospect control is locked with the truthful reason; dispatch a prospect command directly at the engine and verify state is unchanged and the denial reason is the tool-gap (no pickaxe), distinct from field exhaustion.

**Acceptance Scenarios**:

1. **Given** a profile with no pickaxe crafted, **When** the Mine tab renders, **Then** the Prospect control is locked (not actionable) and shows the reason directing the player to craft a pickaxe first.
2. **Given** a bare-handed profile, **When** a prospect command reaches the vein engine, **Then** the engine returns state unchanged with a tool-gap denial reason — never the misleading "field exhausted" reason.
3. **Given** the player crafts the first pickaxe (tier 1 Flint), **When** the Mine tab renders, **Then** the Prospect control unlocks and the exhausted-reason wording (prospect-flavored) is the only remaining disabled state, shown when every walkable cell is identified.

---

### Edge Cases

- **Identified cell art vs. active-cell overdraw**: the active cell's pickaxe + focus ring still draw on top of the identified cell's coin art (116/118 behavior kept); only the always-on backdrop grid is removed.
- **Progress persistence**: per-cell progress survives saves (already persisted in the vein save) — the readout reads saved state, no migration, no reset.
- **All cells identified**: counter reads max; Prospect shows the exhausted reason in prospect wording; the readout is hidden (no unidentified target).
- **Stalled cells**: a cell parked mid-identification (tier-1 stall parking, 117 behavior) keeps showing its persisted X/10 until a better pickaxe completes it; the scan skips it (117 reachability rule untouched).
- **Respawn over a depleting vein**: a fresh unknown cell resets its art to plain rock and its progress to 0 — the readout follows the current target cell, whatever it is.
- **Narrow viewports (≤365px)**: the readout adds one text line near the counter; the 118 responsive rules (no overflow at 365) must still hold.
- **Existing mid-identification profiles**: saves load unchanged (no state-shape change); the readout appears immediately with the saved progress.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Undiscovered cells MUST NOT render any ore/coin art. The always-on decorative coin grid baked into the Mine backdrop (118 fix round 2, `buildCoinGrid` in `veinFieldArt.ts`) is removed; the backdrop stays the plain slate rock from `buildBackdrop`. Ore-coin art (`oreCellArt`, catalog primary-role tones) renders only for cells whose identified flag is true.
- **FR-002**: FR-001 SUPERSEDES the 118 fix-round-2 "always-on decor coin grid" decision (roadmap decision-log row 2026-12-26, fix round 2). Conflict resolution: the designer mockup shows a full repeating coin grid on the Mine plate, but the owner's discoverability rule wins — the mockup's chrome, layout, palette, and per-cell coin art stay; the uniform decorative grid fill is dropped.
- **FR-003**: While the character's current target cell is unidentified and at least one pickaxe is owned, the Mine UI MUST show an identification progress readout: X of the identification threshold, where X is the target cell's persisted per-cell progress and the threshold is the content tuning value (10). Proposed format: "Identifying: X/10 blocks" (recorded in Assumptions).
- **FR-004**: The readout MUST read the engine's real per-cell progress state — it is derived from the vein state's stored progress and content tuning, never an invented or UI-local counter.
- **FR-005**: The readout MUST be hidden when the target cell is identified (the vein row and coin art take over) and when the player is bare-handed.
- **FR-006**: All user-facing wording MUST use "prospect" instead of "discover": the Mine action button label, the vein counter, the locked/exhausted reason texts, announcements, and accessibility labels (including the vein field's screen-reader label). Engine-internal vocabulary (the command kind, the stored progress field name, save-schema field names) MAY remain unchanged.
- **FR-007**: Automated checks that assert the old user-facing wording (unit, smoke, and golden tests, plus any contracts/docs quoting the strings) MUST be updated in the same change — stale-test sweep, CI stays green.
- **FR-008**: The Prospect action MUST be locked in the UI when the player owns no pickaxe: the control is not actionable, shows an honest reason ("Craft a pickaxe first" pointing at the Workshop), and the gate opens once ANY pickaxe is owned (predicate: owned-pickaxe list non-empty; tier 1 Flint is the ladder's first tier — recorded in Assumptions).
- **FR-009**: The vein engine MUST deny the prospect command when the equipped pickaxe level is 0: state unchanged, and the denial reason MUST be the existing tool-gap reason — distinct from the exhausted reason, which stays reserved for a field with no walkable unknown cell. The gate is real at the engine level, not only cosmetic.
- **FR-010**: No save version bump and no state-shape change: the feature reads existing persisted state only; the engine denial path persists nothing.
- **FR-011**: 118 chrome/layout is untouched (six tabs, 65/35 split, persistent scene column, pixel-forge chrome, responsive rules) and 115/117 engine mechanics are untouched (10-block threshold, 120-cell lattice, always-move discover scan with primary-role reachability, min-2 respawn floor, stall parking). Scope is rendering/UI-state plus the owner-mandated engine denial gate.
- **FR-012**: Zero code comments (owner rule) in any file this feature touches.
- **FR-013**: The `/frontend-design` gate (Constitution XII) MUST be cleared before implementation begins — this feature changes the visual/interactive surface. Verification uses `web-game-playtest` text-only checks (owner rule; screenshots last resort).

### Key Entities

- **Vein cell**: mix id, layer index, per-layer remainders, persisted identification progress (0–10), identified flag — the render input (art on/off) and the readout source.
- **Character target cell**: the cell index the miner stands on; the readout tracks this cell only.
- **Owned pickaxes**: the list of crafted pickaxe tiers; its emptiness is the Prospect gate predicate.
- **Content tuning**: identification threshold (10) and grid cells (120) — data-driven bounds the readout and counter read from.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a fresh profile, a text-only playtest sweep of the Mine field shows zero ore-coin pixels before any identification; after the first identification, vein art is present on exactly one cell.
- **SC-002**: After k successful blocks on the target cell (1 ≤ k ≤ 9), the readout shows k of 10 within one render after the last block; after the 10th block, the readout is gone and the vein row appears.
- **SC-003**: A full text sweep across every tab of a fresh profile returns zero occurrences of "discover" (case-insensitive) in rendered text and accessibility labels.
- **SC-004**: On a bare-hands profile the Prospect control is locked with the truthful reason, and a direct engine-level prospect dispatch leaves state unchanged with a tool-gap denial (verified by a targeted engine check).
- **SC-005**: No regression: 118 chrome (six tabs, 65/35, scene column) and the 115/117 loop outcomes are unchanged; typecheck, lint, and targeted checks green; playtest reports zero console errors.

## Assumptions

- **Readout format (proposed, recorded per the owner no-questions rule)**: "Identifying: X/10 blocks" as one small line under the vein counter in the Mine tab, visible when the target cell is unidentified and a pickaxe is owned; the "10" comes from content tuning, never hardcoded. Hidden at 0 progress is NOT specified — showing 0/10 right after a walk is truthful and anchors the loop; implementation may keep it always-on while the target is unidentified.
- **Pickaxe gate predicate**: "once any pickaxe is owned" = the owned-pickaxe list is non-empty (equivalently, equipped level > 0). Tier 1 Flint is the MVP ladder's first tier, so crafting Flint opens the gate; no cleaner predicate exists in the state, and this matches the existing bare-hands check used by the Mine-block control.
- **Wording choices**: button "Prospect a new vein"; counter "prospected veins: X of max (120)"; exhausted reason "Every cell is already prospected."; vein field label "Vein field, X of Y cells prospected". "Prospected" is the past participle of the owner's verb; "identified" wording was considered but the owner asked for prospect wording specifically.
- **Engine-internal names stay**: the command kind "discover", the stored progress field, and save-schema fields keep their historical names to avoid churn and save migration; only user-facing strings change (owner allowance).
- **Engine denial reason**: the existing tool-gap reason in the denial-reason vocabulary is reused for the bare-hands prospect denial rather than adding a new variant — smallest honest change.
- **Mockup conflict**: the designer mockup's full coin grid is visually dropped per the owner's discoverability rule; all other mockup-derived chrome stays. Recorded as the FR-002 supersession.
- **Tests**: CI-only per owner policy — this spec lists the stale-wording sweep as an implementation task; no local suite runs.