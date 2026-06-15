# Feature Specification: Dynamic Enemy System

**Feature Branch**: `005-dynamic-enemy-system`

**Created**: 2026-06-15

**Status**: Draft - ready for planning

**Input**: User description: "I wanna enemy system be more dynamic, enemies should be predefined that could have min and max stat for a given zone, as well as the number of enemies should be min and max quantity per zone and well as reward should be min- max range."

## Overview

Infinity Tower's current tower climb uses authored fixed enemy lists: a zone contains a known sequence of enemies with fixed levels, and reward values are derived as a single deterministic value. This feature changes zones into **dynamic encounter rules** while preserving the player's sense of fair, readable progression.

Enemy types remain **predefined** and reusable. Each zone defines which predefined enemies may appear there, the **minimum and maximum number of enemies** that can appear in a zone run, each eligible enemy's **minimum and maximum combat stats** for that zone, and each eligible enemy's **minimum and maximum rewards**. When a player starts or restarts a zone run, the game creates a concrete roster from those bounds. The player fights the generated roster in order; defeating all generated enemies clears the run and advances/unlocks exactly as the current tower rules expect.

The experience should feel more alive without becoming opaque or unfair: the player can preview the possible enemy count, stat ranges, and reward ranges before choosing a zone; every actual enemy and reward is bounded by the authored ranges; and an active fight cannot be rerolled by switching screens or reloading. Reward rules are also prepared for a future luck factor: higher luck can improve the chance of favorable outcomes, but it must never push rewards outside their declared min-max bounds.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fight a Dynamic Zone Roster (Priority: P1)

As a player, I choose an unlocked zone and face a generated roster whose enemy count is within that zone's declared minimum and maximum. The roster is made only from the zone's predefined eligible enemy types. I fight those enemies in order, see how many remain, and clear the zone run after defeating the generated roster.

**Why this priority**: This is the core behavior change. Without dynamic rosters, the enemy system remains a fixed list and the rest of the range/reward work has no playable surface.

**Independent Test**: Start or restart a zone with a declared enemy quantity range; verify the generated roster count is within the range, every enemy belongs to the zone's eligible predefined enemy pool, defeating each enemy advances through the roster, and the zone run completes only after the generated roster is defeated.

**Acceptance Scenarios**:

1. **Given** an unlocked zone with enemy quantity range 2-5, **When** the player starts a fresh run in that zone, **Then** the active roster contains at least 2 and at most 5 enemies.
2. **Given** a generated roster, **When** each enemy appears, **Then** that enemy is one of the predefined enemy types allowed for the current zone.
3. **Given** the player defeats an enemy before the final roster enemy, **When** the encounter advances, **Then** the next generated enemy appears and the defeated/remaining count updates.
4. **Given** the player defeats the final enemy in the generated roster, **When** the encounter resolves, **Then** the zone run is complete and the same unlock/advance rules used by the current tower progression apply.
5. **Given** a zone whose minimum and maximum enemy quantity are equal, **When** a run starts, **Then** the roster always contains exactly that many enemies.

---

### User Story 2 - See Variable Enemy Stats and Rewards Within Clear Bounds (Priority: P1)

As a player, I understand that enemies in a zone can vary, but every enemy's HP, Attack, Defence, XP reward, and Spirit Stone reward stays inside the zone's displayed min-max ranges. Stronger zones can use wider or higher ranges, while exact min-max values can still reproduce fixed encounters where needed.

**Why this priority**: Dynamic enemies only feel fair if the player can trust the bounds. This story protects readability and balance while enabling variety.

**Independent Test**: Start multiple fresh runs in zones with stat and reward ranges; verify each generated enemy's HP, Attack, Defence, XP reward, and Spirit Stone reward is within its authored zone range, and verify exact ranges behave as fixed values.

**Acceptance Scenarios**:

1. **Given** an eligible enemy type in a zone has HP range 40-60, Attack range 8-12, and Defence range 3-5, **When** an instance of that enemy appears in the zone, **Then** its HP, Attack, and Defence are within those ranges.
2. **Given** a defeated enemy has XP reward range 10-18 and Spirit Stone reward range 4-7, **When** the reward is granted, **Then** the awarded XP and Spirit Stones are within those ranges.
3. **Given** an enemy stat or reward range has the same minimum and maximum, **When** that enemy appears or pays out, **Then** the resulting value is exactly that fixed value.
4. **Given** a player previews a zone before entering, **When** the preview shows enemy stat and reward ranges, **Then** the actual enemies and rewards encountered in that zone stay within the previewed ranges.
5. **Given** a future luck factor affects rewards, **When** luck improves the player's reward odds, **Then** rewards become more favorable only within the declared min-max range and never exceed the maximum.

---

### User Story 3 - Keep Active Encounters Stable and Exploit-Resistant (Priority: P2)

As a player, once a dynamic zone run has started, its generated roster, current enemy stats, and pending reward outcomes remain stable until the run is resolved or I deliberately start a different zone run. I cannot reroll enemies or rewards simply by switching screens, refreshing, exporting/importing, or reloading.

**Why this priority**: Dynamic encounters need randomness, but progression must remain player-respecting and testable. Stable active encounters prevent accidental loss and reroll exploits.

**Independent Test**: Start a zone run, record its roster and current enemy values, switch screens and reload the game, then verify the same active roster/current enemy remains. Defeat the current enemy after reload and verify the payout is still the originally determined bounded reward.

**Acceptance Scenarios**:

1. **Given** a generated roster is active, **When** the player switches between Home, Tower, and Stats, **Then** the active roster, current enemy, enemy HP, and remaining count are unchanged.
2. **Given** a generated roster is active, **When** the player reloads the game, **Then** the same active roster, current enemy values, enemy HP, and remaining count are restored.
3. **Given** a generated enemy has a bounded reward outcome, **When** the player reloads before defeating it, **Then** defeating it after reload grants the same outcome rather than rerolling.
4. **Given** the player deliberately selects a different unlocked zone, **When** that zone run begins, **Then** the previous active run is abandoned and the selected zone gets its own generated roster.
5. **Given** a completed zone run respawns for grinding, **When** the player starts another run in that same zone, **Then** a new roster may be generated while still respecting the zone's bounds.

---

### User Story 4 - Author Reusable Enemy Pools Per Zone (Priority: P2)

As a content author, I can define an enemy type once and reuse it across multiple zones with different zone-specific stat, quantity, and reward ranges. This lets early zones contain weaker variants and later zones contain stronger variants without inventing new one-off enemy definitions.

**Why this priority**: The project is meant to grow forever. Dynamic enemies should make future content easier to author and balance, not harder.

**Independent Test**: Define a reusable enemy type in two zones with different ranges; verify the same enemy identity can appear in both zones while each zone's generated stats and rewards follow only that zone's ranges.

**Acceptance Scenarios**:

1. **Given** a predefined enemy type appears in two zones, **When** it is generated in the earlier zone, **Then** it uses the earlier zone's stat and reward ranges.
2. **Given** the same predefined enemy type appears in a later zone, **When** it is generated there, **Then** it uses the later zone's stat and reward ranges.
3. **Given** a zone declares multiple eligible enemy types, **When** fresh runs are generated over repeated attempts, **Then** the roster can include any of the eligible types while excluding enemies not listed for the zone.
4. **Given** a fixed legacy-style zone is desired for balance, **When** its quantity, stats, and rewards are expressed with equal min-max values, **Then** the zone behaves predictably like a fixed encounter.

### Edge Cases

- **Invalid quantity range**: A zone whose minimum enemy quantity is greater than its maximum must be rejected during content validation and must not create a broken run.
- **Empty enemy pool**: A zone with no eligible enemy types must be rejected during content validation and must not leave the player in an empty fight.
- **Invalid stat or reward range**: Any enemy entry whose minimum is greater than its maximum must be rejected during content validation.
- **Zero or negative gameplay values**: Combat stats and rewards must use valid non-negative or positive bounds appropriate to the value; invalid authored values must be rejected before play.
- **Single-enemy zones**: A zone with quantity 1-1 must still clear, unlock, and respawn correctly.
- **Large enemy counts**: A wide quantity range must not make progress text, defeated/remaining counts, or zone previews overflow or become unreadable.
- **Reload during a partial roster**: The current enemy, remaining roster, enemy HP, and pending reward outcome must remain stable after reload.
- **Locked zone preview**: Locked zones may show their possible ranges for planning, but they remain non-selectable until unlocked.
- **Exact ranges for migration**: Existing fixed encounters must be representable as exact ranges so prior balance can be preserved during the transition.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support predefined reusable enemy types with stable identity, display name, and role/classification.
- **FR-002**: Each zone MUST define an eligible enemy pool made from predefined enemy types.
- **FR-003**: Each zone MUST define an inclusive minimum and maximum enemy quantity for a generated zone run.
- **FR-004**: When a fresh zone run begins, system MUST generate a roster whose enemy count is within the zone's declared quantity range.
- **FR-005**: Every enemy in a generated roster MUST be selected only from that zone's eligible enemy pool.
- **FR-006**: For each eligible enemy type in a zone, system MUST support zone-specific inclusive min-max ranges for HP, Attack, and Defence.
- **FR-007**: Every generated enemy instance MUST have HP, Attack, and Defence values within its zone-specific ranges.
- **FR-008**: For each eligible enemy type in a zone, system MUST support inclusive min-max reward ranges for XP and Spirit Stones.
- **FR-009**: Defeating a generated enemy MUST grant XP and Spirit Stones within that enemy's zone-specific reward ranges.
- **FR-010**: If a stat, reward, or quantity range has equal minimum and maximum values, system MUST treat it as an exact fixed value.
- **FR-011**: A generated zone run MUST remain stable across screen changes, refreshes, exports/imports, and reloads until the run is completed or the player deliberately starts another zone run.
- **FR-012**: Reloading an active run MUST NOT reroll the active roster, current enemy stats, current enemy HP, or pending reward outcome.
- **FR-013**: Zone completion MUST be based on defeating every enemy in the generated roster, after which existing zone/floor unlock and player-confirmed advancement rules continue to apply.
- **FR-014**: Replaying or grinding a completed zone MUST be able to generate a fresh roster while respecting the same authored ranges.
- **FR-015**: Tower and zone preview information MUST communicate the possible enemy quantity range, enemy stat ranges, and reward ranges before the player chooses a zone.
- **FR-016**: Locked zones MAY show previewed ranges for planning, but MUST remain non-selectable until unlocked.
- **FR-017**: Content validation MUST reject zones with empty enemy pools, invalid quantity ranges, invalid stat ranges, or invalid reward ranges before those zones can be played.
- **FR-018**: Existing fixed encounters MUST be representable using exact min-max ranges so current balance can be preserved during migration to the dynamic system.
- **FR-019**: Existing player progress MUST remain intact when the dynamic enemy system is introduced: level, XP, Spirit Stones, current floor/zone, cleared zones, and lifetime counters are preserved.
- **FR-020**: If an existing active enemy cannot be mapped exactly into the new dynamic system, system MUST place the player into a valid encounter in the same floor/zone without losing progress.
- **FR-021**: Reward rules MUST define how a luck factor affects bounded rewards: neutral luck produces the base behavior, higher luck may improve the odds of favorable rewards, and no luck value may produce rewards outside the declared min-max range.
- **FR-022**: The dynamic enemy system MUST support future reward/drop types using the same bounded range model without requiring one-off behavior per enemy.

### Key Entities

- **Enemy Type**: A reusable predefined enemy identity, such as a grunt, brute, or skirmisher. It provides the stable name and role used across zones.
- **Zone Enemy Rule**: The zone-specific rule for one eligible enemy type, including that enemy's stat ranges and reward ranges in the zone.
- **Zone Encounter Rule**: The complete dynamic rule for a zone: eligible enemy pool, minimum and maximum enemy quantity, and any selection weighting or ordering expectations.
- **Generated Enemy Instance**: One concrete enemy in an active roster, with resolved stats and reward outcomes that stay stable until defeated or abandoned.
- **Zone Run / Active Roster**: The generated list of enemy instances the player is currently fighting in a zone.
- **Reward Range**: The inclusive minimum and maximum XP/Spirit Stone payout for a generated enemy, with future drop types expected to follow the same pattern.
- **Luck Factor**: A player-influenced value reserved for bounded reward favorability. It starts neutral for this feature and can be increased by future mechanics.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance validation across all authored zones, 100% of generated rosters have enemy counts within their zone's declared min-max quantity range.
- **SC-002**: In acceptance validation across all authored zones, 100% of generated enemy stats and rewards remain within their declared min-max ranges.
- **SC-003**: Zones with exact min-max quantity, stat, and reward values reproduce fixed encounter behavior with 100% consistency.
- **SC-004**: In 100% of reload and screen-switch checks, an active generated run resumes with the same roster, current enemy, current enemy HP, remaining count, and pending reward outcome.
- **SC-005**: Players can preview a zone's possible enemy count, enemy stat ranges, and reward ranges before selecting it for 100% of playable zones.
- **SC-006**: Existing players retain level, XP, Spirit Stones, current floor/zone, cleared zones, and lifetime counters after adopting the dynamic enemy system in 100% of migration checks.
- **SC-007**: Content validation rejects 100% of authored zones with empty enemy pools, inverted ranges, or invalid non-positive combat values before the player can encounter them.
- **SC-008**: A content author can model both a fixed legacy-style zone and a variable dynamic zone using the same range-based authoring pattern without adding a new enemy-specific rule.
- **SC-009**: In player-facing checks, no displayed stat, quantity, or reward range contradicts the actual values generated during play.

## Assumptions

- "Reward" means both XP and Spirit Stones for this feature; future loot/drop types will use the same min-max range pattern.
- Bounds are inclusive. If minimum equals maximum, the value is fixed.
- Luck starts neutral in this feature. Ways to increase luck are out of scope and will be specified later.
- Only one active zone run is tracked at a time. Choosing another unlocked zone deliberately abandons the current active run and starts a run for the selected zone.
- Duplicate enemy types may appear in a generated roster unless a later feature specifies uniqueness or ordering constraints.
- The current tower unlock model remains unchanged: zones and floors unlock sequentially based on cleared progress.
- Zone previews show possible ranges, while the active combat view shows the resolved values for the current generated enemy.
