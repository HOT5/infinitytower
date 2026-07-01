# Feature Specification: Player Base Stats & Upgrade Bonuses

**Feature Branch**: `022-player-mining-stats`

**Created**: 2026-07-01

**Status**: Draft

**Input**: User description: "I wanna rebuild the mining system, so like player will have base stats, like base hit etc, and pickaxe or any other updates will increase the stat and like luck etc, so player will have the base and any other bonuses will be applied"

## Overview

Today the equipped pickaxe **is** the player's mining ability: the tier you hold
wholly defines how hard you hit, how much ore you pull, and which ores you can
break. Swapping tools *replaces* your numbers wholesale.

This feature inverts that model. The **player** owns a set of **base stats**
(the "broke miner" baseline — you can still mine with nothing but your hands and
a rusty edge). Pickaxes — and **any other upgrade** — become **bonus sources**
that stack on top of the base. A player's effective ability is always
**base + all active bonuses**, and a new **Luck** stat lets upgrades bias ore
yields toward the high end of their range.

This is a re-architecture of *how mining ability is composed*, not a change to
the mining loop itself (still swing → break blocks → collect ore → sell).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mine from a base baseline with no upgrades (Priority: P1)

A brand-new player with zero purchased upgrades can still swing, break ore
blocks, and collect ore. Their ability comes entirely from their **base stats**.

**Why this priority**: The base-stat baseline is the foundation of the whole
system. If the player can't mine from base alone, nothing else in the feature
has a floor to build on. This is the minimal viable slice.

**Independent Test**: Start a fresh game, take no upgrades, swing repeatedly.
The player breaks blocks and accumulates ore using only base stats; effective
stats equal base stats exactly.

**Acceptance Scenarios**:

1. **Given** a fresh player with no upgrades owned, **When** they swing, **Then** they make progress toward breaking a block and eventually collect ore.
2. **Given** a fresh player with no upgrades, **When** they view their stats, **Then** every effective stat equals its base value and the bonus contribution is zero.
3. **Given** base yield bounds of `[min, max]`, **When** a block breaks with no bonuses, **Then** the collected amount falls within `[min, max]`.

---

### User Story 2 - Pickaxes add bonuses on top of the base (Priority: P1)

Buying and equipping a pickaxe **increases** the player's stats as a bonus
layered onto the base, rather than overwriting them. The player sees their
effective stat rise by the pickaxe's contribution.

**Why this priority**: Pickaxes are the existing, primary upgrade path. Proving
that they now *add to* the base (instead of replacing it) is the core of the
re-architecture and the most visible player-facing behavior.

**Independent Test**: With base stats known, equip a pickaxe whose contribution
is known. Verify effective stats equal base combined with the pickaxe bonus,
and that unequipping returns effective stats to base.

**Acceptance Scenarios**:

1. **Given** known base stats and an equipped pickaxe with known bonuses, **When** the player mines, **Then** hits-to-break and yield use the **effective** (base + bonus) stats, not the pickaxe's numbers alone.
2. **Given** an equipped pickaxe, **When** the player equips a higher tier, **Then** effective stats reflect the new source's bonus and the previous source no longer contributes.
3. **Given** an equipped pickaxe, **When** the player unequips it (or equips the starter), **Then** effective stats fall back toward base.
4. **Given** a purchasable pickaxe, **When** the player views it before buying, **Then** they can see the stat bonus it will contribute.

---

### User Story 3 - Luck biases ore yield within bounds (Priority: P2)

A **Luck** stat, raised by upgrades, biases the ore-yield roll toward the top of
its range. Higher luck means more ore on average per broken block, but a roll
**never** exceeds the authored maximum yield.

**Why this priority**: Luck is the headline "new stat" the player asked for and
demonstrates that the stat system supports stats beyond the existing ones. It
depends on the base + bonus machinery from P1/P2, so it comes after them.

**Independent Test**: Compare average yield-per-block across many breaks at low
luck vs high luck with identical seeds/state; higher luck yields a higher
average, and no individual roll exceeds the authored max.

**Acceptance Scenarios**:

1. **Given** two players identical except for luck, **When** each breaks the same block under the same conditions, **Then** the higher-luck player's expected yield is greater than or equal to the lower-luck player's.
2. **Given** any luck value up to its maximum, **When** a block breaks, **Then** the collected amount never exceeds the authored yield maximum for that ore/source.
3. **Given** neutral (zero) luck, **When** a block breaks, **Then** yields are distributed across the full authored range with no upward bias.

---

### User Story 4 - Non-pickaxe upgrades also add bonuses (Priority: P3)

The player can acquire at least one **non-pickaxe** upgrade (e.g. a
credit-bought stat upgrade) that contributes stat bonuses — proving that "any
other update" stacks the same way pickaxes do. Multiple sources contributing to
the same stat combine correctly.

**Why this priority**: The player explicitly asked for "pickaxe **or any other
updates**." A single source type would not demonstrate the generic system. This
slice proves multiple, heterogeneous sources stack — but the mining loop already
works without it, so it is lower priority than the base and pickaxe slices.

**Independent Test**: Own a pickaxe and a non-pickaxe upgrade that both raise the
same stat. Verify the effective stat equals base combined with **both**
contributions, and that removing one leaves the other's contribution intact.

**Acceptance Scenarios**:

1. **Given** a pickaxe and a non-pickaxe upgrade both contributing to hit power, **When** the player mines, **Then** effective hit power reflects base plus **both** bonuses.
2. **Given** two active sources on one stat, **When** the player removes/loses one, **Then** the effective stat drops to base plus the remaining source only.
3. **Given** a non-pickaxe upgrade contributing luck, **When** the player mines, **Then** yields are biased by that luck exactly as if it came from a pickaxe.

---

### Edge Cases

- **Zero upgrades**: effective stats equal base stats exactly; no bonus rounding artifacts.
- **Only percentage bonuses, tiny base**: a stat like hit power stays usable (never drops below its floor, e.g. at least 1 hit per swing).
- **Stacked sources on one stat**: all active sources are counted exactly once; equipping then re-equipping does not double-count.
- **Capability at the boundary**: if no active source grants access to a given ore, that ore cannot be broken; acquiring a source that grants access makes it breakable immediately.
- **Max luck**: repeated rolls never exceed the authored yield maximum.
- **Old saves**: a player mid-progression on the previous system loads without error, keeps credits/inventory/owned tools/unlocked shafts, and has effective stats recomputed under the new model.
- **Downgrade/unequip**: reverting to a weaker source recomputes effective stats correctly (no residual bonus from the stronger source).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The player MUST have an authored set of **base stats** covering, at minimum, hit power (progress per swing toward breaking a block), ore yield (a minimum–maximum amount collected when a block breaks), and luck. Base values MUST allow a player with no upgrades to mine and collect ore.
- **FR-002**: Every upgrade (pickaxes and any other upgrade type) MUST contribute **stat modifiers** (zero or more) rather than wholly defining a stat. An upgrade's effect on the player is expressed only as modifiers to base stats.
- **FR-003**: For each stat, the player's **effective value** MUST be derived by combining the base value with all currently-active modifiers using a single, consistent rule (see Assumptions for the default rule).
- **FR-004**: Ore extraction (how many hits break a block, how much ore a break yields) MUST be computed from the player's **effective stats**, never from a single source's raw numbers.
- **FR-005**: The **Luck** stat MUST bias the ore-yield roll toward the upper end of its authored range. A roll MUST NEVER produce a yield outside the authored minimum–maximum bounds (deterministic, seed-bounded randomness — no outcome exceeds authored ranges).
- **FR-006**: Ore-access capability (which ores the player can break) MUST be determined by the **best capability available across the base and all active sources**, so acquiring a stronger source unlocks the ores it enables.
- **FR-007**: Acquiring, equipping, unequipping, or losing a stat source MUST deterministically recompute the player's effective stats, with each active source counted exactly once.
- **FR-008**: The player MUST be able to see, for each stat, the **base value, the total bonus, and the effective value**, and MUST be able to see the stat contribution of a purchasable upgrade **before** buying it.
- **FR-009**: Adding a new stat, a new stat source, or a new modifier MUST be achievable as a **data-only change** — no change to the core mining/extraction logic (data-driven content principle).
- **FR-010**: Existing player saves MUST load without error and **preserve all prior progress** (credits, ore inventory, owned/unlocked tools and shafts). Effective stats MUST be recomputed under the new model; no progress is lost.
- **FR-011**: Given the same random seed and the same effective stats, extraction outcomes MUST be identical every time (deterministic engine).
- **FR-012**: This feature MUST ship at least one **non-pickaxe** stat source (e.g. a credit-bought upgrade) that contributes modifiers through the same mechanism as pickaxes, demonstrating that multiple heterogeneous sources stack on the base. Its stat contributions MUST be previewable before purchase (per FR-008) and MUST combine with pickaxe contributions per FR-003.

### Key Entities

- **Base Stat Set**: The player's intrinsic starting values for every stat (hit power, ore yield range, luck, and ore-access capability). Authored, non-zero where mining requires it.
- **Stat**: A named, quantifiable mining attribute (hit power, ore yield, luck, ore-access capability). Has a base value and a combination behavior.
- **Stat Modifier**: A contribution to one stat from one source — either a flat addition or a proportional (percentage) change. Belongs to a stat source.
- **Stat Source**: Anything that contributes modifiers — a pickaxe tier or a non-pickaxe upgrade. A source may modify several stats at once.
- **Effective Stat**: The final computed value of a stat = base combined with all active modifiers; what the mining engine actually uses.
- **Luck**: The stat that biases yield rolls toward the top of their bounds without ever exceeding the authored maximum.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player with zero upgrades can break blocks and collect ore using base stats alone (mining is functional at baseline).
- **SC-002**: After equipping the first pickaxe, the player's effective hit power and/or yield increases by exactly the pickaxe's contribution over base (base + bonus is observable and correct).
- **SC-003**: When two sources contribute to the same stat, the effective value equals the defined combination of base and both contributions in 100% of checked cases.
- **SC-004**: Across at least 1,000 block-breaks at maximum luck, no single yield exceeds the authored maximum, and the average yield is measurably higher than at zero luck.
- **SC-005**: A new stat source can be introduced as a single data entry and take effect in-game with no change to mining/extraction logic (author-verifiable).
- **SC-006**: 100% of saves from the previous system load without error and retain all prior progress.
- **SC-007**: Repeating an extraction with the same seed and same effective stats produces identical outcomes every time.
- **SC-008**: A player can read the base value, total bonus, and effective value of every stat directly from the mining interface, and can preview an upgrade's stat contribution before purchase.

## Assumptions

- **Stats in scope**: hit power, ore yield (minimum–maximum), luck, and ore-access capability. Other conceivable stats (swing speed, auto-miner stats, refining) are out of scope for this feature and can be added later as data.
- **Combination rule (default)**: for additive-style stats, `effective = (base + Σ flat bonuses) × (1 + Σ percentage bonuses)`; for capability-style stats (ore access), the effective value is the **best (highest)** among base and all active sources. Hit power is clamped to a sensible floor (at least 1). This default may be refined during `/speckit-clarify` or `/speckit-plan`.
- **Luck definition**: luck is a bounded value where neutral (zero) yields a uniform roll across the authored range and the maximum yields a strong upward bias; luck never produces a result outside the authored minimum–maximum (per the deterministic-engine principle).
- **Pickaxes remain the primary ore-access gate**: a pickaxe tier contributes the ore-access capability that lets the player break harder/denser ore; the capability now flows through the unified stat system.
- **Save compatibility**: this change bumps the save version and ships a forward migration; `loadGame` never crashes on an older save (malformed/unknown saves fall back to a fresh start with a warning).
- **No combat**: consistent with the project's no-combat rule, all stats are mining/extraction attributes; none are attack/defence/HP.
- **Presentation depth**: showing base/bonus/effective per stat is required, but the exact visual treatment is a design decision to be made during planning (frontend-design gate).
