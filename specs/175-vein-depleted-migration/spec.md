# Feature Specification: Vein Depleted Migration (Mine Bug Fix)

**Feature Branch**: `175-mine-bugs`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "175 mine bugs: vein-spawns-depleted save migration + mine-row feedback cleanup"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Old saves load with playable veins (Priority: P1)

A player who has been playing since before the vein block-budget increase loads their
existing save. Every discovered vein shows a full, mineable block budget on its active
layer and all deeper layers — no vein "spawns already depleted" with only a handful of
blocks left.

**Why this priority**: This is the owner-reported bug ("a vein can spawn already
depleted"). Saves created under the older, smaller budget loaded their stored vein
remainders unchanged, so veins that once held a dozen-or-so blocks per layer now read as
nearly empty against the current much-larger budget — making them unmineable and
confusing. This is the core defect of item 175.

**Independent Test**: Load a save written under the previous budget scale and verify that
every vein's active and deeper layers are refilled to the current per-layer budget while
depth, identification, and stock are preserved. Testable with no UI change involved.

**Acceptance Scenarios**:

1. **Given** a save containing a vein whose stored remainders are below the current
   budget, **When** the game loads it, **Then** that vein's active layer and all deeper
   layers are refilled to the current per-layer block budget.
2. **Given** a save with the player's depth (current layer), identification progress,
   stock, and owned pickaxes, **When** the game loads it, **Then** all of those are
   preserved unchanged (no data loss).
3. **Given** a save already at the current vein save version, **When** the game loads it,
   **Then** vein remainders are left exactly as stored (refill happens once, on
   migration, never on every load).

---

### User Story 2 - Blocked mining shows honest feedback (Priority: P1)

A player clicks Mine on a discovered vein. If the ore drawn from that layer is harder
than the equipped pickaxe can handle, the player sees an honest "too hard" message and
the vein's blocks do not move — instead of a false "You mine the X vein." success message
while nothing happens.

**Why this priority**: The engine blocks a mining strike when the drawn ore's level
exceeds the equipped pickaxe (a tool gap), but the Mine row ignored that block and
announced success. The owner experienced unexplained stalls (repeated clicks that
reported success while the block counter never moved). Surfacing the block reason is part
of the same bug fix.

**Independent Test**: Equip a pickaxe weaker than a vein's ore, click Mine, and verify
the block feedback appears and the vein's remainders/depth do not change. Testable
without the migration.

**Acceptance Scenarios**:

1. **Given** an equipped pickaxe weaker than the ore drawn from a vein's active layer,
   **When** the player clicks Mine, **Then** the UI shows a block reason (the ore is too
   hard for the pickaxe) instead of a success message.
2. **Given** a tool-gap-blocked strike, **When** the player clicks Mine, **Then** the
   vein's remainders, depth, and stock are unchanged.

---

### User Story 3 - Mine UI text cleanup (Priority: P2)

A player browsing the Mine screen sees clean, non-redundant text: no "Layer depleted."
note, no "· equipped" suffix on the equipped-tool label, and no "You mine the Coal vein."
message after mining.

**Why this priority**: The owner finds these verbose strings silly/redundant and wants a
clean layout. This is cosmetic polish bundled into the same bug-fix PR, not a defect.

**Independent Test**: Open the Mine screen, confirm the three strings are absent, and
confirm the row layout stays clean (no clipped text, no layout jump) at both desktop and
phone widths.

**Acceptance Scenarios**:

1. **Given** a vein layer with zero remaining blocks, **When** viewed, **Then** the row
   no longer shows a "Layer depleted." note (depletion is still conveyed by the existing
   "Depleted" block count and the depth-mark depleted state).
2. **Given** an equipped pickaxe, **When** the tool state is displayed, **Then** it shows
   the pickaxe name without the "· equipped" suffix.
3. **Given** a successful mining strike, **When** it completes, **Then** no "You mine the
   X vein." message is announced or shown.

---

### Edge Cases

- A save at an unknown/unsupported future version still starts a fresh game with a console
  warning (never crashes the UI).
- A malformed or corrupt vein save still falls back to a fresh starter field with a single
  console warning.
- Refill must not resurrect passed-through (already-finished) layers — only the active
  layer and deeper layers receive budget.
- A tool-gap block on a vein that is simultaneously the last mineable layer must not
  trigger depletion/respawn (the strike is blocked before any block is removed).
- Removing the success message must not leave stale block-reason text lingering on a
  different vein row.
- At narrow (phone) widths the cleaned-up row layout must not clip or overlap.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST migrate vein saves written under the previous block-budget
  scale so that every vein's active layer and all deeper layers are refilled to the
  current per-layer block budget on load.
- **FR-002**: The migration MUST preserve, unchanged: each vein's current depth (active
  layer index), identification status and progress, stock/resources, owned pickaxes, and
  the deterministic RNG state.
- **FR-003**: Vein remainders MUST be refilled exactly once (during the version
  migration); loading an already-current vein save MUST NOT alter remainders.
- **FR-004**: When a mining strike is blocked by the engine because the drawn ore exceeds
  the equipped tool's level, the Mine UI MUST surface a block reason and MUST NOT announce
  or show a success message.
- **FR-005**: A blocked (tool-gap) strike MUST NOT change the vein's remainders, depth,
  identification, or stock.
- **FR-006**: The Mine UI MUST NOT show the string "Layer depleted." as a row note.
- **FR-007**: The Mine UI tool state MUST NOT append "· equipped" to the equipped
  pickaxe name.
- **FR-008**: The Mine UI MUST NOT announce or show "You mine the &lt;Mix&gt; vein." as
  action feedback on a successful strike.
- **FR-009**: After the text removals, the Mine row layout MUST remain clean at both
  desktop (1116px) and phone (390px) widths — no clipped text, no overlapping controls,
  and no layout jump between row states.
- **FR-010**: Loading a malformed, unknown-version, or corrupt vein save MUST start a
  fresh game with a single console warning and MUST NOT throw to the UI.
- **FR-011**: Targeted automated tests MUST cover (a) the migration (old save → refilled
  veins, no data loss) and (b) the block-reason feedback (tool-gap strike shows the block
  reason, remainders unchanged).

### Key Entities *(include if feature involves data)*

- **Vein save envelope**: the persisted vein game state and its version marker; drives
  whether a migration or a direct load applies.
- **Vein cell**: a discovered vein with a mix, depth (active layer), per-layer remainders,
  and identification progress/status.
- **Block budget**: the current per-layer block count a vein layer holds (derived from the
  mix's size and density); the refill target.
- **Block reason**: the engine's explanation for why a command was blocked (e.g. tool
  gap); surfaced to the player instead of a false success.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of veins in a migrated old save have a full current budget on their
  active layer and all deeper layers after load (0 veins load below budget on a reachable
  layer).
- **SC-002**: 0 player-owned data points (depth, identification, stock, pickaxes, RNG)
  are lost across the migration.
- **SC-003**: 100% of tool-gap-blocked strikes show a block reason and 0% show a success
  message; the block counter is unchanged across 100% of blocked strikes.
- **SC-004**: The three target strings ("Layer depleted.", "· equipped", "You mine the …
  vein.") appear 0 times in the Mine UI at both 1116px and 390px widths.
- **SC-005**: A player with an old save can mine their first vein strike after load
  without hitting an unexpectedly depleted vein (the reported symptom is resolved).

## Assumptions

- The coordinator's assigned item number (175) governs the spec directory number, even
  though the highest existing `specs/` directory is 159 (items 160–174 are tracked
  elsewhere in the coordinator's queue).
- Refill applies to every save at the previous vein save version (both pre- and
  post-budget-increase), because the migration cannot distinguish them; a post-increase
  save receives a one-time, harmless re-grant of already-mined blocks on reachable
  layers. The owner explicitly directed refilling old remainders to the current budget.
- Removing the success message is intended (the owner "just wants it gone"); feedback on
  success comes from the existing block counter and stock updates, not a text
  announcement.
- The "fold into an existing action-feedback pattern" option is available, but the
  default is removal; the block-reason message (FR-004) replaces the false success.
- This is a bug-fix + cleanup item; no new gameplay systems, content, or engine seams are
  introduced.
- Tests run in CI only per owner policy; locally only targeted vitest runs for the new
  checks (migration + block reason), not the full suite.
- npm (not pnpm) is the package manager; the dependency-install hook's pnpm assumption
  does not apply on this machine.