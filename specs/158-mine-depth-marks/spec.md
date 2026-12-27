# Feature Specification: Mine Vein Depth Marks

**Feature Branch**: `HOT5/hotfix-168-depth-marks`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Item 168 — Mine vein rows: approved 'Depth marks' layer control. Replace the three info lines in Mine-tab vein rows with a depth scale of four clickable layer marks (1–4), selected-layer contents (ore names + existing sprite icons + blocks remaining), and Mine button states per the game's real rules. Design owner-approved from the 'Depth marks' variant of the reference mock."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Preview what each layer holds (Priority: P1)

As a miner, I want to inspect any layer of a prospected vein without mining it, so I can plan which vein to work and what ore each layer yields.

**Why this priority**: The layer contents and the depth scale are the core of the approved design; without them the row shows nothing new.

**Independent Test**: Open the Mine tab with at least one prospected vein; select each of the four marks on a row and confirm the contents pane updates to that layer's ores and blocks remaining.

**Acceptance Scenarios**:

1. **Given** a prospected vein row, **When** the player selects mark N (1–4), **Then** the row shows only layer N's contents: each ore that layer can yield by name and its existing ore-atlas sprite icon, plus the blocks remaining on layer N.
2. **Given** any prospected vein, **When** the row renders, **Then** all four marks are clickable — any layer may be previewed, including locked, depleted, and future layers.
3. **Given** the equipped pickaxe cannot yield any ore from layer N, **Then** mark N shows a lock indicator.
4. **Given** layer N has no blocks remaining, **Then** mark N reads as depleted (muted) and the contents read "Depleted".

---

### User Story 2 - Mine with the full rule visible (Priority: P1)

As a miner, I want the Mine button to tell me exactly when and why I can mine, so I never have to guess whether my pickaxe or the layer sequence is the blocker.

**Why this priority**: The button state is where the player acts; wrong or hidden requirements stall progression or mislead.

**Independent Test**: For a row, drive the equipped pickaxe tier and the selected layer through each state (insufficient tier, future layer, depleted layer, ready) and confirm the button enabled/disabled state and the note under it.

**Acceptance Scenarios**:

1. **Given** the selected layer requires a higher pickaxe level than equipped, **When** the row renders, **Then** the Mine button is disabled and the note under it reads "Requires a level-X pickaxe." (X = the layer's required level).
2. **Given** the selected layer is ahead of the active layer and reachable by the equipped pickaxe, **Then** the Mine button is disabled and the note reads "Finish layer N first." (N = the active layer's 1-based number). Mining sequence cannot be skipped.
3. **Given** the selected layer is depleted, **Then** the Mine button is disabled and the note reads "Layer depleted."
4. **Given** the selected layer is the active layer and the pickaxe requirement is met, **Then** the Mine button is enabled and pressing it mines one block from the active layer, exactly as before.
5. **Given** a blocked Mine button, **When** the player activates it anyway (keyboard/assistive), **Then** the game announces the same reason shown in the note and nothing is mined.

---

### User Story 3 - Track the active depth (Priority: P2)

As a miner, I want the row to always show which layer is currently being mined, and to follow along automatically when it is exhausted.

**Why this priority**: Orientation matters, but the player can already infer the active layer from the notes; the scale marker and auto-switch polish the flow.

**Independent Test**: Mine the active layer down to zero while viewing it and confirm the shown layer switches to the next one; confirm the active-layer marker sits on the new layer.

**Acceptance Scenarios**:

1. **Given** a vein being mined, **Then** the mark of the active layer carries a marker distinct from the selected-layer highlight (both can be shown at once when selected = active).
2. **Given** the player was viewing the active layer, **When** that layer is depleted by mining, **Then** the shown layer switches to the next layer without any extra click.
3. **Given** the player was viewing some other layer, **When** the active layer is depleted, **Then** the shown layer stays where the player put it.

---

### Edge Cases

- Viewing a past layer: its blocks remaining are zero, so it reads depleted and its mark is muted; the note is "Layer depleted." (depletion takes precedence over the sequence note).
- A locked layer that is also ahead of the active layer: the pickaxe note takes precedence (requirement checked before sequence).
- Equipped pickaxe tier 0 (none crafted): every layer of every vein shows locked; notes read "Requires a level-1 pickaxe."
- A vein whose every layer is locked at all existing pickaxe tiers (Redstone vein, level-4 ore): every mark locked; the player is told the exact level needed.
- All four layers depleted: the vein respawns fresh (existing engine rule); the row returns to layer 1 contents.
- More than three prospected veins: the existing measured three-row scroll applies to the new taller rows; only the vein list scrolls.
- Narrow viewport (390 px): the row reflows so contents wrap full-width and the Mine action stays reachable; no horizontal scrolling.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each prospected-vein row MUST show a depth scale of four clickable marks, one per layer (1–4), in the vein row.
- **FR-002**: The mark of the selected (being-viewed) layer MUST be visually distinguished; the mark of the active (being-mined) layer MUST carry a separate marker; the two indications MUST be distinguishable when they coincide.
- **FR-003**: A mark MUST show a lock indicator when the equipped pickaxe cannot yield any ore from that layer.
- **FR-004**: A mark MUST read as depleted when that layer has no blocks remaining.
- **FR-005**: The row MUST show the selected layer's contents: every ore the layer can yield, each by name and its existing ore-atlas sprite icon, plus the blocks remaining on that layer ("Depleted" when zero).
- **FR-006**: A vein row MUST NOT show the lines "your pickaxe → +1 ore", "Layer N, X blocks left" (as a row-level detail), or any pickaxe/layer/lock text info lines; requirements are conveyed by the marks and the Mine-button note only.
- **FR-007**: The Mine button MUST be disabled, with the note "Requires a level-X pickaxe." under it, when the selected layer's required pickaxe level exceeds the equipped tier.
- **FR-008**: The Mine button MUST be disabled, with the note "Finish layer N first." under it, when the selected layer is ahead of the active layer and pickaxe-reachable; skipping the mining sequence MUST NOT be possible.
- **FR-009**: The Mine button MUST be disabled, with the note "Layer depleted." under it, when the selected layer has no blocks remaining.
- **FR-010**: When the selected layer is the active layer and its requirement is met, the Mine button MUST be enabled and MUST mine exactly as the existing mine action.
- **FR-011**: When the active layer is depleted and the player was viewing that layer, the shown layer MUST switch to the next layer automatically; when viewing another layer, the selection MUST be preserved.
- **FR-012**: All layer data (ore pools, required levels, blocks remaining) MUST come from the real vein content and live player state — never from the mock's demo numbers, pools, or requirements.
- **FR-013**: The existing game style and fonts, the Mine section, the separate Dig stone action, the top Prospecting controls, and the scrolling vein list (scrolls from the fourth vein) MUST be kept as they are.
- **FR-014**: All in-game strings introduced by this feature MUST be English.
- **FR-015**: The depth marks MUST be usable by keyboard and screen reader (each mark a labelled button; the selected/active/locked/depleted states exposed to assistive technology).

### Key Entities *(include if feature involves data)*

- **Vein cell**: one prospected vein — its mix, its active layer index, and the blocks remaining on each of its four layers.
- **Layer**: one of a vein's four depth levels; defined by the mix's layer-role table; yields a fixed set of ores; has a blocks-remaining count and a required pickaxe level.
- **Selected layer**: per-row viewing state (which layer's contents the row shows); defaults to the active layer; free to differ for preview.
- **Pickaxe tier**: the equipped tool level that gates which ores a layer can yield.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a playtest at both 1116 px and 390 px widths, the active layer, the selected layer, locked layers, and depleted layers are each identifiable at a glance on every visible row (verified via web-game-playtest scenario checks).
- **SC-002**: For all four Mine-button states (ready, insufficient tier, future layer, depleted), the enabled/disabled state and the note text match the game's real rules in 100% of playtest checks.
- **SC-003**: The ores and blocks-remaining shown for a selected layer match the vein content data for that layer in every probed vein (spot-check at least three different mixes).
- **SC-004**: After depleting the active layer while viewing it, the shown layer switches to the next layer with zero additional clicks; the same check while viewing another layer keeps the selection.
- **SC-005**: No vein row shows the removed info lines ("your pickaxe → +1 ore", row-level "Layer N, X blocks left", pickaxe/layer/lock text lines) at either width.

## Assumptions

- **Approved design**: the owner approved the "Depth marks" variant (variant 2) of the reference interactive mock `mine-vein-depth-controls.html`. Its demo data (numbers, pools, per-layer tiers) is illustrative only and is not copied.
- **Per-layer pickaxe requirement**: a layer's required level = the lowest ore level the layer can yield, floored at level 1 (tier 0 can mine nothing). A layer is locked only when the equipped pickaxe cannot yield any ore from it. This mirrors the engine's real per-block rule (an ore draw is blocked only when its level exceeds the equipped tier) instead of the old whole-vein maximum, and matches "layers the equipped pickaxe cannot mine yet".
- **Note precedence**: depleted → pickaxe requirement → sequence ("Finish layer N first."), mirroring the approved mock.
- **Row caption**: the mock's "Current layer N of 4" caption is not shipped — the task's removed-lines rule forbids layer info lines, and the active-layer marker on the depth scale carries that information.
- **Data source**: ore pools and layer roles from `src/content/veins.ts` (the task brief's "src/game/veins.ts" refers to this file — no `src/game/` directory exists); blocks remaining from the live vein-cell state; pickaxe tier from player state.
- **Skills**: `frontend-design` (mandatory design gate — completed before this spec's implementation planning), `speckit-specify` / `speckit-plan` / `speckit-tasks` / `speckit-implement` (SDD pipeline), `run-game` (dev server for verification), `web-game-playtest` (scenario verification at widths 1116 px and 390 px).
- **Quality gates**: typecheck, lint, test and spec scenarios green; Feature Ledger updated; ponytail-debt cleared; frontend-design gate cleared. Tests run in CI only per owner policy — the suite is not run locally in the worker.
- **Diff hygiene**: no code comments anywhere in the diff (owner rule); all in-game strings English.
- **Scope boundary**: Forest/Workshop rows, the Prospecting controls, Dig stone, and any engine mining behavior are unchanged; this feature only restyles the prospected-vein rows in the Mine tab and adds the per-row viewing state.