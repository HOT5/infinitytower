# Feature Specification: Combat Skills (Passive Attack Skills)

**Feature Branch**: `006-combat-skills`

**Created**: 2026-06-19

**Status**: Draft

**Input**: User description: "Rethink combat to be scalable. Replace the single 'Punch' button with 'Attack', where Attack deals total damage based on the player's attack. Player attack becomes a sum of multiple factors. Introduce combat skills: each skill passively refines at ~1 level/minute (rate upgradeable in a future feature), is bought with the currency that drops from killing enemies, and adds additively to total attack. Start with 5 attack skills, with prices balanced against the game economy."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Attack reflects total power (Priority: P1)

The single combat action is labeled **Attack** and deals damage based on the player's
**total attack** — the player's base attack plus the sum of every owned skill's bonus. The
player can see their current total attack, and defeating enemies still rewards currency and
XP exactly as before.

**Why this priority**: This is the MVP rename plus the additive-attack foundation that every
later story builds on. Without it, skills have nothing to add to.

**Independent Test**: With no skills owned, total attack equals base attack and pressing
Attack deals the same damage and grants the same rewards as the former Punch.

**Acceptance Scenarios**:

1. **Given** a new player with no skills, **When** they view combat, **Then** the action is labeled "Attack" and shows a total attack equal to their base attack.
2. **Given** the player presses Attack, **When** the enemy has defence, **Then** the damage applied is the game's standard mitigation of total attack against that defence (never below 1).
3. **Given** the enemy is defeated, **Then** currency and XP are awarded exactly as before this feature (no regression).

---

### User Story 2 - Buy a combat skill with currency (Priority: P1)

The player spends currency earned from kills to unlock a combat skill. Once unlocked, the
skill immediately begins contributing to total attack.

**Why this priority**: This is the core new loop — kill, earn, buy power. The MVP needs
buying plus the additive effect.

**Independent Test**: With enough currency, unlocking a skill deducts its cost and raises
total attack; with insufficient currency the purchase is rejected and nothing changes.

**Acceptance Scenarios**:

1. **Given** the player has at least a skill's unlock cost, **When** they buy it, **Then** the cost is deducted and the skill becomes owned.
2. **Given** the player has less than the unlock cost, **When** they attempt to buy, **Then** the purchase is rejected and currency is unchanged.
3. **Given** a skill is already owned, **When** the player views it, **Then** it cannot be bought again.
4. **Given** a skill was just unlocked, **Then** total attack increases by that skill's current bonus.

---

### User Story 3 - Skills passively refine over time (Priority: P2)

Each owned skill passively gains levels over time at a base rate of 1 level per minute, with
no active input required, including while the game is closed. Higher level means a larger
additive attack bonus.

**Why this priority**: This is the idle-growth payoff. Buying plus the additive effect (P1)
is playable on its own, but passive refinement is what makes skills compelling to own.

**Independent Test**: Own a skill, then observe its level — and its contribution to total
attack — increase by ~1 level per elapsed minute, including after reopening the game following
an away period.

**Acceptance Scenarios**:

1. **Given** a skill was unlocked N minutes ago, **Then** its level is N (at the base rate of 1/min) and its bonus is level × the skill's per-level attack value.
2. **Given** the player closes and reopens the game after T minutes, **Then** each owned skill reflects T additional minutes of refinement.
3. **Given** multiple skills are owned, **Then** total attack equals base attack plus the sum of every owned skill's bonus.

---

### Edge Cases

- **No skills owned**: total attack equals base attack; nothing refines.
- **Away / offline**: refinement continues at the base rate based on elapsed real time (no cap in this feature).
- **Currency exactly equal to cost**: the purchase succeeds (cost check is inclusive).
- **Existing in-development save without skill data**: it loads with zero skills owned (no migration — dev-only).
- **Rate upgrades**: out of scope here — the rate is fixed at 1/min, but each skill reserves a base refine rate so a future feature can raise it.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The combat action MUST be presented as "Attack" (replacing "Punch").
- **FR-002**: Attack MUST deal damage based on the player's TOTAL attack, defined as base attack plus the sum of all owned skill bonuses.
- **FR-003**: The system MUST display the player's current total attack.
- **FR-004**: Damage against enemy defence MUST remain the game's existing mitigation behavior (damage never below 1); this feature changes only the attack input, not the mitigation rule.
- **FR-005**: Defeating an enemy MUST continue to award the same currency (Spirit Stones) and XP as before this feature.
- **FR-006**: The game MUST provide exactly 5 attack skills at the launch of this feature, each defined as data (name, per-level attack bonus, unlock cost, base refine rate).
- **FR-007**: Each skill's contribution to total attack MUST be additive: bonus = skill level × the skill's per-level attack value.
- **FR-008**: A player MUST be able to unlock a skill by spending its unlock cost in Spirit Stones when they have enough; the cost is deducted on success.
- **FR-009**: The system MUST reject an unlock when the player has insufficient Spirit Stones, leaving currency and ownership unchanged (validation at the purchase boundary).
- **FR-010**: A skill MUST be unlockable at most once (no repeat purchase).
- **FR-011**: Each owned skill MUST passively gain levels at a base rate of 1 level per minute, requiring no active input.
- **FR-012**: Passive refinement MUST continue across closed/offline periods, based on elapsed real time.
- **FR-013**: Each skill MUST carry a configurable base refine rate (default 1/min) so a future feature can upgrade it; this feature MUST NOT expose any rate-upgrade purchase.
- **FR-014**: All skill values (per-level bonus, unlock cost, refine rate) MUST be authored as balancing data, re-tunable without changing combat logic.
- **FR-015**: Skill ownership and progress MUST persist with the player's save. Dev-only: no save migration is required; saves without skill data load as zero skills owned.
- **FR-016**: The 5 launch skills' unlock costs MUST be balanced so the first skill is affordable within roughly the first minute of play and each subsequent skill is gated behind continued progress (climbing), per the Success Criteria.

### Key Entities *(include if feature involves data)*

- **Combat Skill** (content/data): identity (name), per-level attack bonus, unlock cost (Spirit Stones), base refine rate (levels per minute, default 1).
- **Owned Skill** (player progress): which skills the player has unlocked, plus enough information to determine each skill's current level from elapsed time.
- **Total Attack** (derived): base attack + the sum of every owned skill's bonus; never stored, always computed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With no skills owned, total attack equals base attack and Attack deals identical damage and rewards to the previous Punch (no regression).
- **SC-002**: A new player can afford and unlock the first attack skill within the first ~60 seconds of active play.
- **SC-003**: Each owned skill's displayed level increases by 1 per real minute (±1s), and total attack updates to match within 1 second of the level change.
- **SC-004**: Unlock costs scale so the 5th skill requires meaningfully deeper progress than the 1st — reachable only after advancing several zones/floors, not by idling on the first enemy.
- **SC-005**: Passive attack growth is linear over time while enemy difficulty grows multiplicatively with depth, so a player cannot indefinitely out-scale the tower by idling on a single enemy; continuing to climb remains required to keep defeating enemies efficiently.
- **SC-006**: 100% of unlock attempts made with insufficient currency are rejected with no state change.
- **SC-007**: Adding a new attack skill is a data-only change (no change to combat resolution), demonstrated by introducing a 6th skill via data alone.

## Assumptions

- The currency used to buy skills is the existing Spirit Stones dropped on enemy defeat; no new currency is introduced.
- "1 level per minute" refinement is continuous and uncapped in this feature; level may be a continuous value, displayed rounded.
- Refinement is derived from elapsed real (wall-clock) time, consistent with how the game already tracks time for saves; clock-tampering is out of scope.
- Buying a skill is a one-time unlock; currency does not buy individual levels in this feature — passive refinement is the only leveling source.
- Starting balance is an initial tuning expected to change during playtest: per-level bonuses 1 / 2 / 4 / 8 / 16, unlock costs 50 / 250 / 1,200 / 6,000 / 30,000 Spirit Stones.
- The game remains single-player and offline-capable; no network or account is involved.
