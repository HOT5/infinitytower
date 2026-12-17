# Feature Specification: Robot Backpack

**Feature Branch**: `HOT5/feat-robot-backpack`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "Robot Backpack (item 13): auto-miner robots get their own ore backpack separate from the player backpack (spec 023), plus a purchasable backpack upgrade per robot. Owner decision: MANUAL COLLECT — a robot fills its own backpack, stops mining when full, and the player empties it into their own backpack with a Collect button (clamped by player backpack headroom; excess stays in the robot backpack)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Robot fills its own backpack and stops when full (Priority: P1)

An owned auto-miner robot digs ore into **its own backpack** instead of the player's. When the robot's backpack reaches capacity, the robot stops mining: it spends no vein ore and produces nothing until the player collects. The player watches the fill level rise on the robot's card.

**Why this priority**: This is the core behavior of the feature — without the per-robot backpack, nothing else (collect, upgrades) has anything to act on. It is independently valuable: robots no longer compete with the player's backpack for space.

**Independent Test**: Assign a robot to a shaft, let it mine until its backpack is full, and verify it stops producing (vein and randomness state untouched) while its fill level reads at capacity.

**Acceptance Scenarios**:

1. **Given** a robot assigned to a shaft with an empty backpack, **When** time passes and the robot swings, **Then** the ore lands in the robot's own backpack and the player's backpack is unchanged.
2. **Given** a robot whose backpack is exactly full, **When** the next mining opportunity occurs (online tick or offline catch-up), **Then** the robot performs no swing: no vein ore is spent, no randomness is consumed, and its "last swing" timestamp does not advance.
3. **Given** a robot blocked by a full backpack, **When** the player collects ore (freeing robot backpack space), **Then** the robot resumes mining automatically on the next opportunity without any manual re-assignment.
4. **Given** a robot offline for a long period with a backpack that cannot hold the whole backlog, **When** the game loads, **Then** the robot's backpack fills up to capacity, the excess is discarded, and the backlog timestamp stays put only while the backpack is completely full.

---

### User Story 2 - Manual Collect into the player backpack (Priority: P1)

The player presses a **Collect** button on a robot's card. The robot's carried ore is transferred into the player's backpack, limited by the player's remaining backpack space. Any ore that does not fit stays in the robot's backpack (it is never destroyed by the transfer).

**Why this priority**: Collect is the only way ore leaves a robot's backpack — the owner explicitly chose manual collection. Without it, robots deadlock at full backpack.

**Independent Test**: Fill a robot's backpack partially, press Collect with ample player space, and verify the robot's backpack empties and the player's backpack gains exactly that ore; repeat with a nearly-full player backpack and verify the excess stays in the robot's backpack.

**Acceptance Scenarios**:

1. **Given** a robot carrying ore and a player backpack with enough free space, **When** the player presses Collect, **Then** all of the robot's ore moves into the player's backpack and the robot's backpack is empty.
2. **Given** a robot carrying more ore than the player's backpack has room for, **When** the player presses Collect, **Then** the player's backpack fills to exactly its capacity, the robot keeps the remainder, and no ore is created or destroyed.
3. **Given** a robot with an empty backpack, or a player backpack with zero free space, **When** Collect is pressed, **Then** nothing changes (no state mutation, no crash).
4. **Given** multiple owned robots each carrying ore, **When** the player collects from one robot, **Then** only that robot's backpack is affected.

---

### User Story 3 - Purchasable backpack upgrades per robot (Priority: P2)

Each robot tier offers a **Backpack upgrade** in its upgrade list, alongside its existing speed/yield/hits upgrades. Buying a level raises that robot's backpack capacity by a fixed authored amount. The cost follows the same geometric pricing as the robot's other upgrades.

**Why this priority**: Upgrades extend the core loop (US1/US2) but the feature is fully playable without them — robots can be collected at base capacity.

**Independent Test**: Buy a backpack level on a robot with sufficient credits and verify capacity rises by the authored amount and credits are deducted; verify purchase is refused at max level or with insufficient credits.

**Acceptance Scenarios**:

1. **Given** a robot with credits above the backpack upgrade cost, **When** the player buys the upgrade, **Then** credits are deducted, the level rises by one, and the robot's effective capacity increases by the authored per-level amount.
2. **Given** a robot at the upgrade's max level, **When** the player attempts to buy, **Then** nothing happens (no credit change).
3. **Given** insufficient credits, **When** the player attempts to buy, **Then** nothing happens.

---

### User Story 4 - Existing saves survive the feature (Priority: P1)

A player with an existing save (any version from v1 through v12) loads the game after this feature ships. The game loads without errors; robots from older saves start with empty backpacks; the player's progress is preserved.

**Why this priority**: Save compatibility is a constitution-level guarantee (Principle V / player progress is sacred). A broken migration is a release blocker.

**Independent Test**: Load saves written at v11 and v12 through the update path and verify the game reaches the current save version with no data loss and no thrown errors.

**Acceptance Scenarios**:

1. **Given** a v12 save with owned robots, **When** loaded after the update, **Then** each robot has an empty backpack, all other saved data is preserved verbatim, and no error is surfaced to the player.
2. **Given** a malformed or unreadable robot backpack entry in a save, **When** loaded, **Then** the game falls back to safe defaults (empty backpack) with a console warning instead of crashing.
3. **Given** a fresh game, **When** the state is created, **Then** each newly purchased robot starts with an empty backpack at its tier's base capacity.

---

### Edge Cases

- Robot backpack full AND player backpack full: Collect is a no-op; the robot stays blocked until the player sells ore.
- Robot capacity upgrade purchased while the backpack is already full: capacity rises immediately; the robot resumes on the next opportunity.
- Ore channels: the robot backpack tracks per-ore-type amounts; Collect preserves per-channel amounts in the player's backpack.
- Multiple robots on the same shaft: each has an independent backpack; one robot being full does not block the others.
- Robot unassigned from its shaft while carrying ore: the carried ore stays in the backpack and remains Collectable.
- Offline catch-up with partial backpack space: deposit clamps to remaining space; the backlog timestamp advances for the work actually credited (excess discarded, matching the player-backpack semantics of spec 023).
- Collect on a robot whose tier definition is missing/unknown: no-op, no crash.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each owned robot MUST have its own backpack: a per-ore-type carried-amount store, separate from the player's backpack.
- **FR-002**: Each robot tier MUST author a base backpack capacity; a robot's effective capacity MUST equal its tier's base capacity plus the sum of its purchased backpack-upgrade levels' per-level capacity gains.
- **FR-003**: All capacity and carried-amount values MUST use arbitrary-precision numbers (never native floating point for gameplay quantities).
- **FR-004**: When a robot mines (online tick or offline catch-up), the yield MUST be deposited into the robot's backpack, clamped to its remaining free space; excess beyond the free space is discarded.
- **FR-005**: A robot whose backpack free space is zero MUST be blocked: no swing resolves, no vein ore is spent, no randomness is consumed, and its last-swing timestamp advances only by swings actually taken (online) or stays put (offline catch-up).
- **FR-006**: Robot mining MUST NOT deposit into, or be blocked by, the player's backpack — the player backpack only matters for manual swinging (spec 023) and for Collect.
- **FR-007**: The player MUST be able to Collect from a specific robot: the robot's carried ore transfers into the player's backpack clamped by the player's remaining backpack free space; the untransferable remainder stays in the robot's backpack; the total ore across both backpacks is conserved (no duplication, no destruction).
- **FR-008**: Collect MUST be a no-op (state unchanged) when the robot's backpack is empty, the player's free space is zero, or the robot is unknown.
- **FR-009**: Each robot tier MUST offer an optional purchasable backpack upgrade following the existing per-robot upgrade pattern (level, geometric cost, max level); buying it MUST deduct credits, raise the level, and raise effective capacity; purchases at max level or without credits MUST be refused.
- **FR-010**: The robot's card MUST display its backpack fill level (carried vs capacity) and a Collect button; the Collect button MUST be visibly disabled when Collect would be a no-op.
- **FR-011**: Backpack upgrades MUST appear in the robot's existing upgrade list with name, level, and cost like the robot's other upgrades.
- **FR-012**: The save format MUST gain a per-robot backpack field; saves from earlier versions MUST migrate forward losslessly — missing/invalid robot backpack data defaults to an empty backpack, the load never throws to the player, and arbitrary-precision values serialize losslessly.
- **FR-013**: A newly purchased robot MUST start with an empty backpack.
- **FR-014**: All new logic MUST be deterministic: identical inputs produce identical outputs; randomness flows only through the existing seeded engine randomness.

### Key Entities

- **Robot backpack**: per-robot carried ore, keyed by ore type; capacity derived from tier base + upgrade levels; fills while the robot mines, empties on Collect.
- **Backpack upgrade (per robot)**: purchasable level track per robot tier; raises that robot's effective backpack capacity; priced with the existing geometric cost pattern.
- **Collect transfer**: one-shot movement of ore from a robot backpack into the player backpack, clamped by the player's free space.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A robot with an empty backpack mines continuously until its backpack reaches capacity, at which point production stops completely (0 ore gained, 0 vein consumed per blocked opportunity) — verified by deterministic replay.
- **SC-002**: After Collect with sufficient player space, 100% of the robot's carried ore is transferred and the robot's backpack reads empty; with insufficient player space, the sum of (player gain + robot remainder) equals the robot's pre-Collect load exactly.
- **SC-003**: Buying every backpack upgrade level on every robot tier increases effective capacity by exactly the authored per-level amount × levels, and refuses purchase at max level and on insufficient credits.
- **SC-004**: 100% of existing saves (v1–v12) load after the update without player-visible errors; v12 saves with robots land on empty robot backpacks with all other data preserved.
- **SC-005**: All quality gates pass in CI: typecheck, lint, full test suite (including new tests for fill/block/collect/upgrade/migration), and the no-combat UI gate.

## Assumptions

- The owner's MANUAL COLLECT decision is final; no auto-collect, no sell-from-robot, and no robot→player auto-transfer is in scope.
- Robot backpacks are per robot instance (one per owned tier, matching the existing owned-miner model); shared/global robot backpacks are out of scope.
- Excess ore discarded when a robot's backpack fills mid-backlog (offline catch-up) follows the same cut-excess semantics as spec 023's player backpack; no overflow preservation.
- Base capacities and upgrade pricing are authored content choices for this spec (sized so a starter-tier robot fills in a reasonable session); exact numbers are tuning data, not spec-level decisions.
- The Collect button and fill readout live on the existing robot card UI; no new screen is added.
- Spec 023's player-backpack behavior for MANUAL swinging is unchanged.