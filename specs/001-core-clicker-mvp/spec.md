# Feature Specification: Core Clicker MVP

**Feature Branch**: `001-core-clicker-mvp`

**Created**: 2026-06-14

**Status**: Draft

**Input**: User description: "Idle clicker game about infinity tower scaling. Click to
earn currency, then get skills to passively earn currency, and much more — complex and
almost infinitely scalable. Initial MVP with room to grow."

## Overview

Infinity Tower is an idle/incremental game. The player ascends an endless tower by
generating **Essence**. They begin by **clicking** (active income), reinvest Essence
into **Tower Floors** that produce Essence automatically (passive income), and unlock
**Skills** that grant permanent multipliers. The architecture anticipates layered
**prestige** systems (out of scope for this MVP) so numbers can scale toward infinity.

This spec defines the **MVP**: a playable, savable loop of click → buy floors → unlock
skills. Each user story is an independently shippable slice.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Click to Earn Essence (Priority: P1) 🎯 MVP

The player opens the game and sees the Tower and an Essence counter. Clicking the Tower
(or a "Channel Essence" button) increases their Essence by the current click value. The
counter updates immediately with readable formatting, even for very large numbers.

**Why this priority**: This is the irreducible core of a clicker game. With only this
slice the game is already playable and demonstrates the central loop and the
big-number/formatting foundation everything else builds on.

**Independent Test**: Launch the game with zero state; click N times; verify Essence
equals N × clickValue and that the displayed number is correctly formatted. No
generators or skills required.

**Acceptance Scenarios**:

1. **Given** a new game with 0 Essence and click value 1, **When** the player clicks the
   Tower once, **Then** Essence becomes 1 and the counter shows "1".
2. **Given** Essence is 999, **When** the player clicks (click value 1), **Then** Essence
   shows "1,000" (or configured notation).
3. **Given** Essence is a very large value (e.g., 1.00e12), **When** displayed, **Then**
   it renders in a compact, human-readable notation (e.g., "1.00T" or "1.00e12"), never
   as a broken or `Infinity`/`NaN` value.
4. **Given** the player has earned Essence, **When** they reload the page, **Then** their
   Essence is restored from the local save.

---

### User Story 2 - Buy Tower Floors for Passive Income (Priority: P2)

The player spends Essence to build **Tower Floors**. Each Floor produces Essence per
second automatically. Buying more copies of a Floor increases its production; each
purchase raises that Floor's next cost along a defined growth curve. Production continues
while the player is on the page (idle income).

**Why this priority**: This introduces the "idle" half of "idle clicker" — passive
income and exponential cost/production scaling. It depends on the currency + engine from
P1 but is independently demonstrable.

**Independent Test**: With enough Essence granted, buy a Floor; verify Essence decreases
by its cost, the Floor count increments, the next cost rises per the curve, and Essence
increases over time at the expected per-second rate without clicking.

**Acceptance Scenarios**:

1. **Given** the player has Essence ≥ a Floor's current cost, **When** they buy it,
   **Then** Essence decreases by exactly that cost and the owned count increases by 1.
2. **Given** the player has Essence < a Floor's cost, **When** they try to buy it,
   **Then** the purchase is rejected and Essence is unchanged.
3. **Given** the player owns Floors producing R Essence/sec, **When** T seconds pass with
   no clicks, **Then** Essence increases by approximately R × T (within tick tolerance).
4. **Given** a Floor with base cost C and growth g, **When** the player owns k copies,
   **Then** the next copy costs `C × g^k` (per the cost curve).
5. **Given** purchased Floors, **When** the player reloads, **Then** owned counts and the
   resulting production rate are restored.

---

### User Story 3 - Unlock Skills for Permanent Multipliers (Priority: P3)

The player spends Essence to unlock **Skills** from a small skill list. Each Skill applies
a permanent, stacking modifier — e.g., "+100% click value", "+50% all Floor production",
or "unlock Floor type X". Unlocked skills persist and visibly change the relevant numbers.

**Why this priority**: Skills deliver the "get a skill to passively earn more" request and
introduce the modifier system that later upgrades/prestige reuse. It builds on P1/P2 but
is independently testable.

**Independent Test**: Grant enough Essence; unlock a "+100% click value" skill; verify
click value doubles and the skill is marked unlocked and persists across reload. Unlock a
"+50% Floor production" skill; verify passive rate increases accordingly.

**Acceptance Scenarios**:

1. **Given** the player can afford a locked skill, **When** they unlock it, **Then**
   Essence decreases by its cost and the skill becomes unlocked.
2. **Given** an unlocked "+X% click value" skill, **When** the player clicks, **Then** the
   click value reflects the multiplier.
3. **Given** an unlocked "+X% Floor production" skill, **When** Floors produce, **Then**
   the per-second rate reflects the multiplier.
4. **Given** a skill is already unlocked, **When** the player views it, **Then** it cannot
   be purchased again and shows as unlocked.
5. **Given** unlocked skills, **When** the player reloads, **Then** unlocked skills and
   their effects are restored.

---

### Edge Cases

- **Offline time / clock skew**: On reload after time away, the MVP does **not** award
  offline earnings (deferred to F-011). Loading must not crash on large or negative time
  deltas; negative/zero deltas produce no production. (Offline progress is backlog.)
- **Corrupt or missing save**: Loading invalid JSON or an unknown save version must fall
  back to a fresh game (or a successful migration) without crashing or wiping a valid
  save silently.
- **Numbers beyond 1e308**: All gameplay values must remain valid `Decimal`s; the UI must
  never display `Infinity`, `NaN`, or `undefined`.
- **Rapid clicking**: High-frequency clicks must all register without dropping inputs or
  desyncing the displayed total.
- **Buying with exactly enough Essence**: Cost equal to balance is affordable; balance
  becomes exactly 0.
- **Backgrounded tab**: When the tab is hidden, the game autosaves; on return it does not
  award missed time in the MVP (consistent with the offline-progress decision).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display the player's current Essence using compact, readable
  number formatting that remains correct for values exceeding `1e308`.
- **FR-002**: Players MUST be able to earn Essence by clicking, gaining the current
  effective **click value** per click.
- **FR-003**: System MUST compute click value from a base value times all applicable
  multipliers (skills, later upgrades/prestige).
- **FR-004**: Players MUST be able to purchase Tower Floors when they can afford the
  current cost; the purchase MUST deduct exact cost and increment owned count.
- **FR-005**: System MUST reject purchases the player cannot afford, leaving state
  unchanged.
- **FR-006**: System MUST scale a Floor's cost with owned count along a configurable
  growth curve (`nextCost = baseCost × growth^owned`).
- **FR-007**: System MUST generate Essence passively each tick equal to the summed
  effective production of all owned Floors (base × count × multipliers).
- **FR-008**: Players MUST be able to unlock Skills by paying their Essence cost; unlocked
  skills MUST apply their modifiers to the relevant computed values.
- **FR-009**: System MUST prevent re-purchasing an already-unlocked skill.
- **FR-010**: System MUST advance the simulation via a deterministic tick that takes the
  elapsed time as input (no hidden wall-clock dependency in economy math).
- **FR-011**: System MUST persist game state locally and restore it on load, including
  Essence, owned Floors, and unlocked Skills.
- **FR-012**: System MUST autosave periodically and on tab-hide/visibility change.
- **FR-013**: Saves MUST include a schema `version`; loading MUST validate and, on
  unknown/invalid data, fall back gracefully without crashing.
- **FR-014**: All game content (Floors, Skills, curves) MUST be defined as declarative
  data consumed by a generic engine, so new content is added without core-loop changes.
- **FR-015**: System MUST expose a manual "save", "export save", and "reset game" action
  for player control. *(Export/import string MAY be deferred; reset is required.)*

*Deferred (documented as backlog, not implemented in MVP):*

- **FR-D01**: Offline/idle progress on return (F-011).
- **FR-D02**: Prestige / ascension reset layers (F-012, F-014).
- **FR-D03**: Automation / auto-buyers (F-013).

### Key Entities

- **GameState**: The complete serializable player progress — Essence balance, owned Floor
  counts, set of unlocked Skill ids, save version, and timestamps. The single object the
  engine reads/writes and that persistence stores.
- **Generator (Tower Floor)**: A content definition — id, name, base cost, cost growth
  factor, base production per second, unlock condition. Owned as a count in GameState.
- **Skill**: A content definition — id, name, cost, and one or more modifiers (target +
  operation + magnitude, e.g., multiply click value by 2). Owned as "unlocked" in
  GameState.
- **Modifier**: A typed effect (target: click | floor-production | global; op: add |
  multiply; value: Decimal) aggregated when computing effective values.
- **SaveEnvelope**: The persisted wrapper — `version` plus serialized GameState — enabling
  migrations.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new player can earn their first Essence within 1 click and under 2 seconds
  of the game loading.
- **SC-002**: The displayed Essence value is correct and readable across the full range
  from 0 to at least `1e1000` (no `NaN`/`Infinity`/overflow artifacts).
- **SC-003**: After buying at least one Floor, Essence increases passively with zero
  clicks, observable within 5 seconds.
- **SC-004**: Unlocking a "+100% click value" skill at least doubles the per-click gain,
  verifiable immediately.
- **SC-005**: Closing and reopening the game restores Essence, Floors, and Skills with no
  loss of progress in 100% of normal reloads.
- **SC-006**: The core loop (click → buy floor → unlock skill) is completable by a first-
  time player without instructions in under 2 minutes.
- **SC-007**: Adding a new Floor or Skill requires only a new data entry (+ optional pure
  function) and no change to the tick/economy core — demonstrated by the content schema.

## Assumptions

- Single-player, offline-capable web game; no account, server, or network required.
- Local persistence (browser localStorage) is sufficient for the MVP; one save slot.
- Offline earnings are **out of scope** for the MVP (explicitly backlog F-011).
- Prestige layers, automation, achievements, and challenges are **out of scope** for the
  MVP but the data-driven engine and versioned saves are designed to accommodate them.
- Numbers use break_infinity.js `Decimal`; display notation defaults to a compact format
  (standard/scientific) and may be made configurable later.
- A small starter content set (≈3 Floors, ≈3 Skills) is enough to prove the loop; exact
  balancing values are tuned during implementation and recorded in content data.
