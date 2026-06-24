# Feature Specification: Skill Token Allocation & Stat Mastery

**Feature Branch**: `010-skill-token-allocation`

**Created**: 2026-06-20

**Status**: Draft

**Input**: User description: "refine the skills, skills should now provide you with stats and this will compound based on the stat, also on the home screen there should be only one attack, now skills are not passively gives you stats, but rather you buy tokens that you can allocate to each skill for instance, skill now has levels and based on the level they provide you stats, you can unlock skill via token currency starting from level 5, come up with a good market model for skills. For example first skill requires you X number of currency and level is zero, once you bough it, you kind of starting to improve it and getting passive xp for the skill that wil lresult into skill level up, you can buy more skill points and allocate them into a skill, skill should have difference base skill token price, and price of allocation the token only increases, you can also remove points form the skill and it will stop level up"

## Overview *(why this feature exists)*

Today a combat skill is a one-time unlock that, once bought, passively accrues attack at a fixed 1 level/minute forever (feature 006). Owning is the only decision; there is no ongoing investment, no trade-off, and skills feed a single derived quantity (attack) in one flat additive line.

This feature turns skills into an **active investment market**. Skills become **stat masteries**: each grants a primary/derived **stat** that scales with the skill's **level** and **compounds** into the player's overall power. Levels are no longer free with time — a skill only levels while the player has **allocated skill tokens** into it. Tokens are **bought with Spirit Stones** on an **escalating price curve**, are **allocated** to chosen skills, and can be **removed** again (which pauses that skill's leveling). Skills unlock as a **progression chain**: the first is available immediately, and each next skill opens once the previous one reaches **level 5**.

The result is a meaningful spend loop — *kill → earn Spirit Stones → buy tokens → allocate into the skills you want → they level → stats compound → climb deeper* — that gives Spirit Stones a real combat sink (today they only accumulate) while keeping the Home screen a single, clean **Attack** action.

Two parties benefit:

- **Players** get agency: which skills to grow, how fast, and the ability to re-allocate (respec) as the climb demands — an idle-respecting growth knob, not a fire-and-forget purchase.
- **The economy** gains its first real Spirit Stones sink and a tunable, data-driven curve that gates power behind continued climbing rather than idle time.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Skills are stats behind one Attack (Priority: P1)

A skill no longer adds a separate attack line. Instead each owned skill grants a **stat** whose size depends on the skill's **level**, and those stat bonuses fold into the player's existing derived power so that the **single Attack action on Home** hits for the combined total. The player sees, per skill, which stat it boosts and the current bonus; the Home screen shows exactly one combat action.

**Why this priority**: This is the reframe everything else builds on — skills must contribute *stats that compound into power* before token-buying, leveling, or unlocking have anything to act on. It is independently demonstrable even with leveling stubbed.

**Independent Test**: Give a skill a known level; verify its stat bonus equals the authored function of that level, that the bonus is reflected in the player's total power, that the single Home **Attack** deals damage from that total, and that no second attack action exists.

**Acceptance Scenarios**:

1. **Given** a skill at level L that boosts a stat, **When** the player views it, **Then** the displayed bonus equals the skill's authored stat-bonus function of L, and the bonus compounds into the player's derived power.
2. **Given** one or more leveled skills, **When** the player presses **Attack** on Home, **Then** the damage uses the player's total power (base attributes plus every skill's stat bonus), and Home exposes exactly one combat action.
3. **Given** no skills are owned, **When** the player views their power, **Then** it equals base power from attributes alone (no regression versus a skill-free character).

---

### User Story 2 - Buy and allocate skill tokens on an escalating market (Priority: P1)

The player spends **Spirit Stones** to put **skill tokens** into a skill. The first skill is available from the start at **level zero**; allocating its first token activates it. Each skill has a **different base token price**, and the cost to allocate the **next** token into a skill **only ever increases**. Allocating is rejected when the player cannot afford the next token.

**Why this priority**: This is the core new loop and the first real Spirit Stones sink. Buying/allocating must exist for skills to grow at all.

**Independent Test**: With enough Spirit Stones, allocate a token into the first skill and confirm the cost is deducted and the skill's allocated-token count rises; confirm the next token costs strictly more; confirm a second skill has a different base price; confirm an unaffordable allocation is rejected with no state change.

**Acceptance Scenarios**:

1. **Given** the player has at least skill S's next-token price, **When** they allocate a token into S, **Then** the price is deducted in Spirit Stones and S's allocated-token count increases by one.
2. **Given** the player allocates successive tokens into S, **When** they check each price, **Then** each next-token price is strictly greater than the previous (monotonically increasing).
3. **Given** two different skills, **When** the player compares their first-token prices, **Then** the base prices differ per the authored data.
4. **Given** the player has fewer Spirit Stones than skill S's next-token price, **When** they attempt to allocate, **Then** the allocation is rejected and Spirit Stones and allocations are unchanged.

---

### User Story 3 - Allocated skills level up passively (Priority: P2)

Once a skill has at least one token allocated, it **passively gains XP over real time** and levels up on its own — including while the game is closed. The **more tokens allocated**, the faster it gains XP. Higher level means a larger stat bonus. A skill with **zero tokens allocated gains no XP** (its leveling is paused).

**Why this priority**: Passive leveling is the payoff that makes allocation worth it. Buying/allocating (P1) is playable on its own, but leveling is what converts investment into growing power.

**Independent Test**: Allocate tokens into a skill, advance time, and confirm its level (and stat bonus) increases; confirm a skill with more tokens levels faster than one with fewer over the same elapsed time; confirm a skill with zero tokens does not change level across any elapsed time.

**Acceptance Scenarios**:

1. **Given** a skill with one or more allocated tokens, **When** real time elapses (including across a closed/offline period), **Then** the skill gains XP and may cross level thresholds, raising its stat bonus.
2. **Given** two skills with different allocated-token counts, **When** the same time elapses, **Then** the skill with more tokens gains more XP / levels faster.
3. **Given** a skill with zero allocated tokens, **When** any amount of time elapses, **Then** its XP and level do not change.

---

### User Story 4 - Skills unlock as a progression chain (Priority: P2)

Skills become available in order. The first skill is allocatable immediately. Each subsequent skill is **locked** until the **previous skill reaches level 5**, at which point it becomes available to allocate tokens into (starting at level zero).

**Why this priority**: Chain gating shapes the whole progression and gives early investment a clear goal (reach level 5 to open the next mastery). It depends on leveling (P2) existing but is a distinct, testable rule.

**Independent Test**: Confirm the second skill cannot be allocated into while the first is below level 5; raise the first skill to level 5; confirm the second skill becomes allocatable.

**Acceptance Scenarios**:

1. **Given** a fresh player, **When** they view skills, **Then** only the first skill is available; the rest are shown locked with their unlock condition (previous skill at level 5).
2. **Given** the previous skill is below level 5, **When** the player attempts to allocate into the next skill, **Then** the allocation is rejected and nothing changes.
3. **Given** the previous skill reaches level 5, **When** the player views the next skill, **Then** it is now available to allocate tokens into, starting at level zero.

---

### User Story 5 - Remove tokens to pause and re-allocate (Priority: P3)

The player can **remove** tokens from a skill. Removing lowers that skill's allocated-token count; when it reaches **zero, the skill stops leveling** (XP paused) while keeping the level it already earned. This lets the player redirect investment toward other skills.

**Why this priority**: Respec is a quality-of-life and strategy layer on top of the core loop. The market is fully playable without it, so it ships last.

**Independent Test**: Allocate tokens, then remove one and confirm the allocated-token count drops; remove all tokens and confirm leveling halts (no XP gained over elapsed time) while the earned level is retained; re-allocate and confirm leveling resumes.

**Acceptance Scenarios**:

1. **Given** a skill with allocated tokens, **When** the player removes one, **Then** the allocated-token count decreases by one and the refund follows the authored removal policy.
2. **Given** a skill whose allocated tokens reach zero, **When** time elapses, **Then** the skill gains no XP and its level is unchanged (leveling paused, level retained).
3. **Given** a paused skill, **When** the player allocates a token again, **Then** it resumes gaining XP from its retained level.

---

### Edge Cases

- **First-skill bootstrap**: With zero skills touched, the first skill shows level 0, zero tokens, and its base first-token price; all other skills show locked.
- **Exact affordability**: When Spirit Stones exactly equal the next-token price, the allocation succeeds (inclusive check).
- **Allocate into a locked skill**: Always rejected with no state change (cannot bypass the level-5 chain gate).
- **Remove from an empty skill**: Removing when zero tokens are allocated is a no-op (nothing to remove, no refund).
- **Zero-token leveling**: A skill at any level with zero allocated tokens never advances; only its retained level contributes stats.
- **Offline span**: Passive XP accrues for the full elapsed real time based on allocated tokens; only skills with ≥1 token advance.
- **Multi-level XP**: A single elapsed span (e.g., long offline) may cross several level thresholds at once.
- **Level-5 unlock timing**: The next skill becomes available the moment the previous crosses level 5, including when several thresholds are crossed in one offline catch-up.
- **Old save load**: A pre-feature save (skills as one-time unlocks) loads without losing progress (see FR-018).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each combat skill MUST grant a **primary attribute** bonus (STR, AGI, or INT) determined by the skill's current **level**, where the per-level bonus **compounds geometrically** (its magnitude grows as `amount × growth^level`, not flat `level × amount`), replacing the previous flat per-level attack contribution. The granted attribute and coefficients are authored per skill (FR-015).
- **FR-002**: A skill's stat bonus MUST **compound into the player's overall power** through the existing derived-stat pipeline, so growing a skill increases the player's effective combat power.
- **FR-003**: The Home screen MUST present **exactly one combat action ("Attack")**, whose damage derives from the player's **total power** (base attributes plus every owned skill's stat bonus). Skills MUST NOT introduce additional attack actions or per-skill active abilities in this feature.
- **FR-004**: Skills MUST NOT gain levels merely by being owned or by the passage of time alone; a skill levels **only while it has at least one allocated skill token** (no purely-passive ownership growth).
- **FR-005**: A player MUST be able to **allocate a skill token** into a skill by spending **Spirit Stones**. Allocation increases the skill's allocated-token count by one and deducts the token's price.
- **FR-006**: Each skill MUST have a **distinct authored base token price**, and the price to allocate the **next** token into a skill MUST be **monotonically increasing** with the number of tokens already allocated to that skill (the allocation price only ever goes up).
- **FR-007**: The system MUST **reject** an allocation when the player has fewer Spirit Stones than the next-token price, leaving Spirit Stones and all allocations unchanged (validation at the purchase boundary).
- **FR-008**: The **first** skill MUST be available to allocate into from a fresh start, beginning at **level zero** with zero allocated tokens.
- **FR-009**: Skills MUST form a **sequential chain**: each **subsequent** skill remains **locked** (not allocatable) until the **previous skill in the chain reaches level 5**, after which it becomes available starting at level zero.
- **FR-010**: A skill with **one or more allocated tokens** MUST gain **passive XP over elapsed real time** and level up when XP crosses its threshold, including across closed/offline periods.
- **FR-011**: The **rate** at which a skill gains XP MUST increase with the **number of tokens allocated** to it (more tokens → faster leveling), so allocation visibly "improves" the skill.
- **FR-012**: A skill with **zero allocated tokens** MUST gain **no XP** and MUST retain its current level (leveling paused, not reset).
- **FR-013**: A player MUST be able to **remove an allocated token** from a skill, decreasing its allocated-token count; reducing a skill to zero tokens MUST pause its leveling per FR-012. The market is a **per-skill direct purchase** (no shared pool), and removing a token **refunds in full** the Spirit Stones paid for the **most-recently allocated** token (LIFO), so after a removal the next-token price returns to exactly that token's price.
- **FR-014**: Removing a token MUST NOT reduce the skill's earned **level**; only future leveling is affected.
- **FR-015**: All skill definitions MUST be **declarative data** (base token price, price growth, granted stat and per-level magnitude, XP curve, token→XP-rate scaling, chain position). Adding or retuning a skill MUST be a data-only change with no combat-resolution code change.
- **FR-016**: All skill gameplay quantities (token prices, allocated counts where they scale unbounded math, levels, XP, stat bonuses, total power) MUST use the project's arbitrary-precision `Decimal` type; native numbers are limited to UI-only display formatting.
- **FR-017**: Skill leveling MUST be **deterministic** given the elapsed-time input — replaying from the same saved state and the same "now" MUST yield the same levels, XP, and bonuses (no hidden clock reads inside the engine; time is an input).
- **FR-018**: Skill allocation and leveling state MUST **persist** with the save. The save schema MUST carry a bumped version and a forward **migration** so existing saves load **without losing progress** (prior currency, level, climb, and any previously-owned skills are preserved).
- **FR-019**: Skill prices and growth MUST be balanced so the **first token of the first skill is affordable within roughly the first minutes of play**, while later tokens and later skills are gated behind continued climbing (where Spirit Stone income is higher).
- **FR-020**: Passive stat growth from skills MUST NOT let a player **indefinitely out-scale the tower by idling**: skill-driven power growth over time MUST stay bounded against the tower's depth-based difficulty growth, so continuing to climb remains necessary.

### Key Entities *(include if feature involves data)*

- **Skill (content/data)**: Identity (name), **base token price**, **token price growth** factor, the **granted primary attribute** (STR/AGI/INT) and its per-level magnitude/growth, **XP curve**, **token→XP-rate** scaling, and **chain position** (which skill must reach level 5 to unlock it). Authored data; adding one is a data entry.
- **Allocated Skill (player progress)**: Per skill, the number of **allocated tokens**, the current **level** and banked **XP** (or the equivalent information to derive them from elapsed time deterministically). Persisted in the save.
- **Skill Token**: The allocatable unit bought with Spirit Stones. Carries the **escalating price** rule (per-skill base × growth^allocated). Tokens are a **per-skill direct purchase** (no shared pool); removing a token refunds the most-recent token's price (LIFO).
- **Total Power (derived)**: Base power from attributes plus the sum of every owned skill's stat bonus; never stored, always computed; drives the single Attack.
- **Skill Chain**: The ordered unlock relationship — skill *n+1* opens when skill *n* reaches level 5.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With no skills owned, total power equals base power from attributes, and **Attack** deals identical damage/rewards to a skill-free character (no regression); Home shows exactly one combat action.
- **SC-002**: A new player can afford and allocate the **first token of the first skill within the first ~2 minutes** of active play.
- **SC-003**: Allocating successive tokens into a skill shows a **strictly increasing** Spirit Stone price every time, and at least two skills have **different** base token prices.
- **SC-004**: A skill with allocated tokens **gains levels over time** and its stat bonus rises with level; a skill with **zero tokens shows no level change** over the same period; a higher-token skill levels **measurably faster** than a lower-token one.
- **SC-005**: The **second skill cannot be allocated** into until the first reaches level 5, and becomes allocatable immediately once it does (verified including a single offline catch-up that crosses level 5).
- **SC-006**: Removing tokens reduces the allocated count and **pauses leveling at zero tokens** while **retaining the earned level**; re-allocating **resumes** leveling.
- **SC-007**: 100% of allocation attempts made with insufficient Spirit Stones, or into a locked skill, are **rejected with no state change**.
- **SC-008**: Adding a new skill (with its own base price, stat, curve, and chain position) is a **data-only change** demonstrated by introducing one extra skill without editing combat/leveling logic.
- **SC-009**: An existing pre-feature save **loads with no loss of progress** (Spirit Stones, character level, climb position, and previously-owned skills preserved) under the new schema version.
- **SC-010**: Skill leveling is **deterministic**: loading the same save at the same "now" twice yields identical skill levels, XP, and bonuses.

## Assumptions

- **Currency**: The market spends the existing **Spirit Stones** dropped by enemies; no brand-new hard currency is introduced. "Skill tokens" are the allocatable unit purchased with Spirit Stones.
- **Market model (confirmed, FR-013)**: A **per-skill direct purchase** — allocating the *p*-th token into skill *S* costs `round(baseTokenPrice_S × growth^p)` in Spirit Stones, with a distinct `baseTokenPrice_S` per skill and `growth > 1`. This single curve satisfies "different base price" and "price only increases" without a separate pooled currency. **Removal refunds in full (LIFO)**: removing a token returns the Spirit Stones paid for the most-recent token, making allocation a respec-friendly, player-respecting knob.
- **Unlock chain (confirmed, FR-009)**: Skills form a linear chain; skill *n+1* unlocks when skill *n* reaches **level 5**. The first skill is always available.
- **Stat model (confirmed, FR-001)**: Each skill grants one **primary attribute** (STR/AGI/INT); the per-level bonus **compounds** geometrically (`amount × growth^level`) so investment accelerates, and the bonus feeds the existing attribute→derived-stat math so a single **Attack** reflects all of it. Concrete attribute-per-skill assignments and exact coefficients are starting tuning, expected to change in playtest.
- **Passive leveling source**: Like the prior skill refinement, skill XP is derived from **elapsed real (wall-clock) time** as an engine input (offline-inclusive); clock-tampering is out of scope.
- **Level retention on respec**: Removing tokens pauses leveling but never lowers the earned level; re-allocating resumes from the retained level (player-respecting).
- **Save migration**: The save version bumps and a forward migration preserves all current progress. Previously-owned skills load as **unlocked** in the new model (precise level/token mapping is starting tuning, not progress-affecting beyond "no loss").
- **Single Attack**: Home keeps exactly one **Attack** action; this feature does not add active skill abilities, combos, or multiple attack buttons (it deepens skills as passive stat sources only).
- **Tuning is data**: All starting numbers (base prices, growth, stat magnitudes, XP curve, token→rate scaling, level-5 gate) are authored balancing data expected to be re-tuned during playtest, with no engine change.
- **Single-player/offline**: The game remains single-player and offline-capable; no account or network is involved.
