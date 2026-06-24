# Feature Specification: Deeper Shafts Expansion

**Feature Branch**: `015-deeper-shafts`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "Run speckit.specify for roadmap feature m11 (deeper shafts) now that the feature branch is created. Ensure spec artifacts are current and aligned to this feature."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Progress into deeper shafts (Priority: P1)

As a player, I can unlock and enter deeper shafts after reaching clear progression milestones, so I can continue advancing instead of repeating only the starter shaft.

**Why this priority**: This is the core value of M-011. Without access to deeper shafts, there is no new progression content.

**Independent Test**: From a fresh save, reach the first unlock condition, enter a deeper shaft, and verify the active mining location changes from the starter shaft to the newly unlocked shaft.

**Acceptance Scenarios**:

1. **Given** I am in the starter shaft and have not met unlock conditions, **When** I view shaft options, **Then** deeper shafts are visible as locked.
2. **Given** I meet the unlock condition for a deeper shaft, **When** I open shaft options, **Then** that shaft is shown as unlocked and selectable.
3. **Given** a deeper shaft is unlocked, **When** I select it, **Then** mining actions apply to that shaft's nodes and progress state.

---

### User Story 2 - Mine richer veins with new node types (Priority: P1)

As a player, I can mine deeper-shaft nodes that have richer vein profiles than the starter shaft, so each successful unlock feels materially better and worth pursuing.

**Why this priority**: New node types and richer veins are the actual gameplay payload of M-011, not just navigation between areas.

**Independent Test**: Mine in the starter shaft and in an unlocked deeper shaft under the same equipped tool tier; verify deeper-shaft veins consistently produce higher-value ore output across repeated sessions.

**Acceptance Scenarios**:

1. **Given** I mine a node in a deeper shaft, **When** extraction resolves, **Then** yields come from that node's richer vein profile.
2. **Given** multiple node types exist in deeper shafts, **When** I move between nodes, **Then** each node uses its own declared vein composition and depletion state.
3. **Given** a deeper-shaft vein is depleted, **When** I continue play, **Then** depletion/regen behavior remains consistent with existing vein rules.

---

### User Story 3 - Compare shaft value and choose strategy (Priority: P2)

As a player, I can see enough shaft-level information to choose where to mine, so decisions feel intentional rather than random guessing.

**Why this priority**: Strategic choice improves engagement, but mining progression still works without advanced optimization tooling.

**Independent Test**: Unlock at least two shafts, review their displayed summary information, and choose one based on expected value; confirm the selected shaft reflects the expected ore mix and returns.

**Acceptance Scenarios**:

1. **Given** more than one shaft is unlocked, **When** I view shaft options, **Then** each option includes a concise value-oriented summary (for example richness tier and dominant ore channels).
2. **Given** I switch from one shaft to another, **When** I begin mining, **Then** the visible node/vein context updates immediately to the selected shaft.

---

### Edge Cases

- What happens if a player unlocks a deeper shaft while currently mining another shaft? The unlock appears immediately, but active mining location does not switch automatically.
- What happens if a player enters a shaft where all currently visible veins are depleted? The player can still act; existing depletion/regen rules handle recovery without deadlock.
- What happens if multiple unlock conditions are satisfied at once? All qualifying shafts unlock in that session, preserving deterministic ordering in the unlock list.
- What happens when a player loads an older compatible save after M-011 ships? Any previously unlocked shafts remain unlocked; players who do not meet deeper criteria stay in starter content until they do.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST define at least two new deeper shafts beyond the starter shaft.
- **FR-002**: Each deeper shaft MUST include one or more node types with explicit vein profiles.
- **FR-003**: Each deeper shaft MUST have an explicit unlock condition based on in-game progression milestones.
- **FR-004**: Players MUST be able to view locked vs unlocked shaft states.
- **FR-005**: Players MUST be able to switch active mining location among unlocked shafts at any time outside blocked states.
- **FR-006**: Mining in a selected shaft MUST operate on that shaft's nodes and depletion state only.
- **FR-007**: Deeper-shaft vein profiles MUST be richer than starter-shaft baseline in expected value.
- **FR-008**: Richness differences MUST come from authored content values, not hidden random multipliers.
- **FR-009**: Existing extraction determinism and seeded replay behavior MUST remain intact.
- **FR-010**: Existing depletion and regeneration mechanics MUST apply consistently across all new shaft/node content.
- **FR-011**: The player-facing interface MUST provide enough shaft summary information to support informed shaft selection.
- **FR-012**: Save compatibility MUST preserve unlocked-shaft progression across load/save cycles.

### Key Entities *(include if feature involves data)*

- **Shaft**: A mining location tier with unlock criteria, node catalog, and comparative richness level.
- **Shaft Unlock State**: Player progression record indicating which shafts are locked or unlocked.
- **Node Type**: A mineable target within a shaft, with its own vein composition and depletion lifecycle.
- **Vein Profile**: Authored per-node ore-channel composition and richness bounds that determine expected extraction value.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of new players can unlock the first deeper shaft within normal early progression (no manual intervention) during playtesting.
- **SC-002**: In 20-seed validation runs with equivalent tool tier, the first deeper shaft delivers at least 25% higher average ore sale value per 50 swings than the starter shaft.
- **SC-003**: In usability playtests, at least 90% of participants correctly identify which unlocked shaft is richer before mining, using only in-game shaft summaries.
- **SC-004**: 100% of tested save/load cycles preserve unlocked-shaft status and active shaft validity without data loss.
- **SC-005**: No regression is observed in deterministic replay checks for extraction outcomes across identical seeds and actions.

## Assumptions

- Deeper shafts are introduced as a content expansion within the existing mining loop, not as a new game mode.
- Unlock milestones are based on existing progression signals (credits earned, upgrades owned, and/or extraction milestones), with exact thresholds tuned during planning.
- Shaft switching is intentionally manual; auto-routing to a newly unlocked shaft is out of scope for this feature.
- Existing ore channels remain valid; richer veins are achieved through revised composition and value weighting, not by requiring brand-new core mechanics.
- Analytics/telemetry beyond current local testing is out of scope for this feature.
