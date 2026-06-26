# Feature Specification: Auto Miner Redesign — Ore Output, Shaft Assignment & Per-Unit Upgrades

**Feature Branch**: `021-look-current-implementation`

**Created**: 2026-06-26

**Status**: Draft

**Input**: User description: "look at the current implementation of automation and see the road map m-014, see what can be added and improved, like automation should give you ores not money directly, and autominer should be also able to only mine particular sharft, once an automation is purchased it should be availabe at equipment screen and have it own upgrades, like mine speed, etc"

## Context

The current auto-miner implementation (shipped as part of the Shop screen, before the M-014 roadmap entry was formally specced) earns **credits per second** and has no shaft targeting. This spec redesigns automation to:

1. Produce **ores** (using the existing keyed-channel yield system), not credits directly.
2. Allow each purchased auto miner to be **assigned to a specific unlocked shaft**.
3. Surface purchased auto miners on the **Equipment screen** as permanent owned equipment.
4. Give each owned auto miner **individual upgrades** (swing speed, yield bonus, etc.) purchasable with credits.

Multiple auto miners from different tiers can be owned simultaneously and run concurrently, each on their own assigned shaft.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Auto Miners Produce Ores, Not Credits (Priority: P1)

The player's Crawler Drone (or any owned auto miner) periodically swings at the vein in its assigned shaft and deposits the resulting ores into the player's inventory — exactly as a manual swing would, but without player input. The auto-mine cycle respects the same hit-progress mechanic (hitExtract stage) and vein regen rules as manual mining.

**Why this priority**: The current credits-per-second model bypasses the entire ore economy (market prices, ore-specific sell buttons, vein depletion). This breaks the progression curve: a player with a strong auto miner never needs to sell ore or care about the market. Fixing this first restores economic coherence.

**Independent Test**: A player with a Crawler Drone assigned to the starter shaft sees their ore inventory grow over time (without clicking the Mine button) and can then sell those ores via the Market screen. Can be tested without shaft-targeting or upgrade features.

**Acceptance Scenarios**:

1. **Given** a player owns a Crawler Drone and it is assigned to a shaft, **When** 30 seconds pass, **Then** ores from that shaft's vein appear in the player's ore inventory.
2. **Given** a player has no auto miner, **When** time passes, **Then** ore inventory does not change (no passive ore income).
3. **Given** the auto miner's assigned shaft is depleted, **When** the next auto-swing fires, **Then** the vein regenerates (same regen logic as manual swings) and ore is extracted on that same tick.
4. **Given** the game is closed and reopened, **When** the player loads their save, **Then** offline ore accumulation from the auto miner is applied (bounded O(1) catch-up, not tick-by-tick replay).
5. **Given** an auto miner fires a swing, **When** the hit count for the current block is not yet met, **Then** the hit is registered but no ore drops until the block breaks (hitExtract stage respected).

---

### User Story 2 — Shaft Assignment for Owned Auto Miners (Priority: P2)

After purchasing an auto miner, the player can assign it to any shaft they have unlocked. Each auto miner runs independently on its assigned shaft. An auto miner that has no shaft assigned does not produce ores.

**Why this priority**: Shaft targeting transforms auto miners from a passive background drip into a strategic decision — "Do I put my Crawler on coal to feed the market, or on the deep iron vein to unlock the next pickaxe?" This meaningful choice is the core gameplay value of automation.

**Independent Test**: A player owns two auto miners (Crawler Drone and Mining Bot). Assigning the Crawler to Shaft A and the Mining Bot to Shaft B results in independent ore production from each shaft simultaneously. Can be tested without the upgrade feature.

**Acceptance Scenarios**:

1. **Given** a player owns a Crawler Drone, **When** they open the Equipment screen, **Then** they see a shaft-assignment control for the Crawler showing all unlocked shafts (and an "Unassigned" option).
2. **Given** an auto miner is assigned to a shaft, **When** the player switches its assignment to a different shaft, **Then** the miner begins extracting from the new shaft on the next swing cycle, and stops extracting from the old shaft.
3. **Given** an auto miner is "Unassigned", **When** time passes, **Then** no ores are produced by that miner.
4. **Given** two miners are assigned to the same shaft, **When** they fire swings, **Then** both draw from the same vein's remaining stock (shared depletion, first-in wins).
5. **Given** a shaft the miner is assigned to is locked out of the player's unlocked set, **When** the save loads, **Then** the miner's assignment is cleared to "Unassigned" (graceful save migration).

---

### User Story 3 — Auto Miners Visible on Equipment Screen (Priority: P3)

Once a player purchases an auto miner tier, that miner appears as a persistent owned item in the Equipment screen alongside their pickaxe. Each miner card shows its current shaft assignment, current swing rate, and available upgrades.

**Why this priority**: Discoverability — a player who bought a Crawler Drone should be able to find it, adjust it, and understand what it's doing from one screen rather than hunting across Shop tabs. Equipment is where you manage what you own; the Shop is where you buy new things.

**Independent Test**: A player with a Crawler Drone navigates to Equipment and sees their Crawler card with shaft selector and upgrade slot(s). Can be tested without upgrade purchase working (cards can be displayed with disabled upgrade buttons).

**Acceptance Scenarios**:

1. **Given** a player has purchased a Crawler Drone, **When** they open the Equipment screen, **Then** an "Automation" section appears below the Pickaxe section containing a card for the Crawler Drone.
2. **Given** a player has purchased both Crawler Drone and Mining Bot, **When** they view Equipment, **Then** both appear as separate cards in the Automation section.
3. **Given** a player has not purchased any auto miner, **When** they view Equipment, **Then** no Automation section is shown (or a placeholder "No automation purchased" message).
4. **Given** a player views the Equipment screen, **When** they look at a miner card, **Then** the card shows: miner name, current shaft assignment, current effective swing interval, and a list of available upgrades with their costs and current levels.

---

### User Story 4 — Per-Miner Upgrades (Priority: P4)

Each owned auto miner has a set of purchasable upgrades that improve its performance independently. Upgrades are purchased with credits and persist per miner instance. Initial upgrades include swing speed (reduces time between swings) and yield bonus (multiplies ore per completed block break).

**Why this priority**: Per-miner upgrades create a long-term investment loop for automation — players spend ore-earned credits to make their miners more efficient, reinforcing the "ores → credits → upgrades" cycle. However this can ship after P1–P3, which already deliver the core automation value.

**Independent Test**: A player with a Crawler Drone purchases the "Faster Drill" upgrade (level 1). The miner's displayed swing interval decreases and the effective ore-per-hour rate on the card updates. Can be tested without any other story having changed.

**Acceptance Scenarios**:

1. **Given** a player views a miner card with sufficient credits, **When** they click "Upgrade" on the Swing Speed upgrade (level 0→1), **Then** the miner's swing interval decreases by the authored percentage, credits are deducted, and the upgrade shows Level 1.
2. **Given** a player purchases Swing Speed level 3 on a Crawler, **When** they view the Mining Bot's upgrade panel, **Then** the Mining Bot's Swing Speed remains at level 0 (upgrades are per-instance, not global).
3. **Given** an upgrade has a max level, **When** the player reaches that level, **Then** the upgrade button is disabled and shows "Max".
4. **Given** a player upgrades a miner, **When** they reload the game, **Then** the upgrade levels are preserved in the save.
5. **Given** an upgrade cost scales geometrically per level, **When** a player looks at the cost of level 2, **Then** it is greater than level 1 by the authored cost-growth factor.

---

### Edge Cases

- What happens when the player unlocks a new shaft while a miner is already running? → The new shaft becomes available in the assignment dropdown immediately; existing assignments are unchanged.
- What happens when an auto miner fires a swing on a depleted shaft with no regen authored? → Same behavior as a manual swing: regen fires first (using the ensureRegen stage), then extract. No special-case needed.
- What if two miners fire simultaneously on the same shaft? → Each is resolved sequentially in authored order; the second miner may hit a just-regenerated vein or a partially depleted one — no locking or batching needed for MVP.
- What if the player sells all ore from a channel and the auto miner fills it again? → Normal inventory behavior — ores are just added; no cap.
- What if a save from before this spec loads? → `autoMinerTierId` (old field) is migrated to the new `ownedMiners` collection: if a miner was owned, it becomes an owned instance with level-0 upgrades and no shaft assignment.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Auto miners MUST produce keyed ore yields using the same extraction pipeline (hitExtract + ensureRegen stages) as manual swings, not credits.
- **FR-002**: Each owned auto miner MUST operate on a configurable swing interval (authored per tier), firing independently of manual player input.
- **FR-003**: Each owned auto miner MUST have a shaft-assignment property; miners with no assignment MUST NOT produce ores.
- **FR-004**: The player MUST be able to assign or reassign any owned auto miner to any of their unlocked shafts from the Equipment screen.
- **FR-005**: Auto miners MUST be purchasable from the Shop (Automation tab) as today; purchasing a tier MUST add it to the player's owned equipment, visible on the Equipment screen.
- **FR-006**: Multiple miner tiers MUST be ownable simultaneously (e.g., Crawler + Mining Bot at the same time); each is a separate owned instance.
- **FR-007**: Each owned auto miner MUST have independently tracked upgrade levels.
- **FR-008**: Swing-Speed upgrade MUST reduce the swing interval by an authored percentage per level, up to an authored maximum level.
- **FR-009**: Yield-Bonus upgrade MUST multiply the final ore yield per block break by an authored factor per level, up to an authored maximum level.
- **FR-010**: Upgrade costs MUST scale geometrically per level (cost-growth factor authored per upgrade type); costs are paid in credits.
- **FR-011**: The Equipment screen MUST show an "Automation" section listing all owned miners, each with: miner name, shaft-assignment control, current effective swing interval, and per-upgrade level/cost/buy button.
- **FR-012**: Offline catch-up MUST compute the number of completed block-breaks per owned miner over the elapsed time (O(1) per miner, not tick-by-tick replay) and deposit the resulting ores into inventory.
- **FR-013**: The save schema MUST be bumped when this feature ships; a forward migration MUST convert `autoMinerTierId: string | null` to the new `ownedMiners` collection without losing the miner that was owned (if any), with level-0 upgrades and no shaft assignment.
- **FR-014**: All ore quantities produced by auto miners MUST use the project's arbitrary-precision number type throughout the pipeline.
- **FR-015**: Auto-miner swing randomness (yield spread, rare-find rolls) MUST use the seeded PRNG threaded through game state — no hidden entropy.

### Key Entities

- **OwnedAutoMiner**: A player-owned instance of an auto miner tier. Attributes: `tierId` (references an AutoMinerTier in content), `assignedShaftId` (the shaft it targets, or null), `upgradeLevel` (a map from upgrade id to current level). One instance per tier purchased.
- **AutoMinerTier**: Authored content entry (already exists). Extended to include: `swingIntervalMs` (base time between swings), and a list of available upgrades (each with id, display name, base cost, cost-growth factor, max level, and effect definition).
- **AutoMinerUpgrade**: An authored upgrade definition on a tier. Attributes: `id`, `displayName`, `upgradeType` (swing-speed | yield-bonus), `effectPerLevel` (percentage or multiplier per level), `baseCost`, `costGrowth`, `maxLevel`.
- **AutoMinerState** (save schema extension): A per-instance state record for each owned miner. Persisted: `tierId`, `assignedShaftId | null`, `upgradeLevels: Record<upgradeId, number>`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player with one owned auto miner assigned to a shaft accumulates measurable ore in their inventory within 60 seconds without any manual interaction.
- **SC-002**: Offline catch-up for a player away for 8 hours completes in under 1 second on load — no tick-by-tick replay.
- **SC-003**: A player can purchase Swing Speed level 1 on a Crawler and observe the displayed swing interval decrease before and after the upgrade.
- **SC-004**: All 4 auto-miner tiers remain purchasable and independently operable in the same save without state conflict.
- **SC-005**: A save created before this feature (with `autoMinerTierId` set) loads without error and the previously owned miner appears in Equipment with level-0 upgrades and no shaft assignment.
- **SC-006**: Two miners assigned to two different shafts both show measurable ore output over 2 minutes, confirming concurrent independent operation.

---

## Assumptions

- The existing `AutoMinerTier` content structure (Crawler / Mining Bot / Industrial Rig / Quantum Array) is retained; `creditsPerSecond` field is removed and replaced by `swingIntervalMs` and upgrade definitions.
- The Shop's Automation tab continues to be the purchase point for new miner tiers; the Equipment screen is the management point post-purchase.
- The player can own at most one instance per tier (re-purchasing the same tier is not meaningful; the Buy button becomes "Owned" once a tier is purchased — same as today's model but with multiple tiers ownable simultaneously).
- Upgrades are scoped to swing-speed and yield-bonus for the initial implementation; additional upgrade types (e.g., range, auto-sell) are out of scope and deferred.
- The `hitExtract` stage already exists and will be reused by auto miners with no changes to the resolver; the auto-miner tick feeds swing actions through the same `resolve()` pipeline.
- Offline catch-up uses a simplified model: `completedBreaks = floor(elapsedMs / effectiveSwingIntervalMs / hitsRequired)` per miner per shaft, which may slightly undercount at boundaries but is deterministic and O(1).
- The current save schema version is v9 (as of 020-mine-screen-hit-mining); this spec ships as v10.
