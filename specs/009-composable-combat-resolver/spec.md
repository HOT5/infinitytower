# Feature Specification: Composable Combat Resolver Foundation

**Feature Branch**: `009-composable-combat-resolver`

**Created**: 2026-06-20

**Status**: Draft

**Input**: User description: "Combat foundation — Re-express the existing punch combat through one pure, composable resolver per the Infinity Tower Constitution Principle XI (Composable, Data-Driven Combat). Replace the hardcoded punch-then-counter exchange with a single pure resolver built from an ordered list of pure effect/modifier functions over an immutable combat context. Put the extension SEAMS in place, not new combat mechanics (YAGNI / Principle X). Re-express the current punch/counterattack behavior with IDENTICAL outcomes; existing tests stay green; no balance change."

## Overview *(why this feature exists)*

Today a fight is a hardcoded two-step exchange: the player hits, and a surviving enemy hits back (`resolvePunch` in `src/engine/combat.ts`, orchestrated by `applyPunch` in `actions.ts`). That shape works for one mechanic and caps the game at its first combat design. Constitution Principle XI (Composable, Data-Driven Combat, NON-NEGOTIABLE) requires fights to resolve through **one pure resolver composed of ordered pure effect functions**, so future mechanics arrive as *data plus a small pure effect*, never as a rewrite of the fight loop.

This feature establishes that **seam** and nothing more. It re-expresses the existing punch/counterattack exchange through the new composable resolver with byte-identical outcomes, then proves the seam is real by showing a new mechanic could be added as data + at most one pure effect without editing the resolver. It ships **no new combat mechanics** (YAGNI / Principle X): the value is the foundation, not new gameplay.

Two parties benefit:

- **Players** see *no change at all* — same damage numbers, same rewards, same defeat/respawn behavior, same presentation. This is a zero-risk internal refactor.
- **Future combat features** (abilities, status effects, damage types, resistances, crit) gain an extension point so combat can deepen forever as content (Principle II), staying pure and unit-testable (Principle IV) and keeping the core small (Principle X).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Identical combat, now through the composable resolver (Priority: P1)

As a player, I keep punching enemies in the tower and everything behaves exactly as before — the same damage, counterattacks, rewards, level-ups, and defeat/respawn — except the fight is now resolved by a single composable resolver instead of a hardcoded hit-then-counter sequence. As a maintainer, I now have one pure resolver entry point that runs an ordered pipeline of pure effect stages over an immutable combat context.

**Why this priority**: This is the foundation and the whole point of the feature. It is independently shippable and is a viable MVP on its own: it satisfies Principle XI's "one resolver, composable stages" and "combatants share one open model" seams while guaranteeing players experience no change. Nothing else can be built until the punch exchange runs through the new resolver.

**Independent Test**: Run the existing combat and action test suites unchanged; every case passes. Additionally, assert outcome-for-outcome parity between the re-expressed resolver and the prior `resolvePunch`/`applyPunch` behavior across all current cases (surviving enemy counterattacks once, defeated enemy does not counterattack, player-defeat heal + respawn, HP clamped at 0, reward + advancement on defeat, no-op when there is no active enemy). Zero deltas = pass.

**Acceptance Scenarios**:

1. **Given** a player and a surviving enemy, **When** the player punches, **Then** the enemy takes `max(1, round(attack × k/(k+defence)))` damage, the enemy then counterattacks exactly once using the **same damage formula** (its attack vs the player's defence), both HP values drop by the same amounts as today, and no flags differ from the prior implementation.
2. **Given** a punch that reduces enemy HP to 0 (or below, clamped to 0), **When** the exchange resolves, **Then** the enemy is flagged defeated, takes **no** counterattack, and the player awards level-aware XP + Spirit Stones and advances to the next enemy (clearing/respawning the zone when it was the last) — identical to today.
3. **Given** a low-HP player whose enemy survives and counterattacks lethally, **When** the exchange resolves, **Then** the player is healed to full and respawned at the first enemy of the current zone with no progression loss — identical to today.
4. **Given** there is no active enemy at the current position, **When** a punch is dispatched, **Then** the resolver returns the input state unchanged (identity no-op) — identical to today.
5. **Given** the same state and seed, **When** the same action is resolved twice, **Then** the outcomes are identical (deterministic; no clock or `Math.random` in the path).
6. **Given** player attack is base attack (from attributes) plus owned combat-skill bonuses, **When** the player punches, **Then** the resolver uses that same total attack as today (no change to how attack is composed).

---

### User Story 2 - A new combat mechanic is data + one pure effect, never a resolver edit (Priority: P2)

As a future feature author, I can add a new combat mechanic — for example a status effect (buff/debuff/DoT), a new damage type and its resistance, or a crit/variance rule — by writing a declarative content entry and at most one small pure effect handler, **without editing the resolver or the fight loop**. The new mechanic composes into the existing ordered pipeline; when its data is absent, combat outcomes are identical to User Story 1.

**Why this priority**: This proves the seam from User Story 1 is genuinely extensible rather than a renamed hardcode. It is the proof-of-extensibility acceptance criterion for Principle XI. It is lower priority because it ships **no live mechanic** — it is demonstrated through an example effect and a keyed damage channel exercised in tests, not wired into shipped game content. The game's behavior is unchanged whether or not this story lands.

**Independent Test**: In a test (not in shipped content), add one example declarative mechanic plus one small pure effect handler and confirm it composes into the pipeline and influences the outcome — while the resolver/fight-loop source is unchanged (resolver diff = 0). Separately, add one example offensive/defensive damage channel as an additive key and confirm a generic handler interprets it with no resolver edit and no save-schema rewrite. With no such example data present, every outcome equals User Story 1.

**Acceptance Scenarios**:

1. **Given** the composable resolver from User Story 1, **When** an author adds a new mechanic as a declarative content entry plus at most one small pure effect handler, **Then** the mechanic takes effect through the ordered pipeline with **zero** changes to the resolver entry point or the fight loop.
2. **Given** a combatant whose offensive/defensive stats are a keyed structure with only the existing `attack`/`defence` channel, **When** an author adds a new channel (e.g., a "fire" attack and its "fire" resist) as an additive key, **Then** a generic handler interprets the new channel with no resolver edit and no schema rewrite; the current `attack`/`defence` remain the first channel.
3. **Given** an added example mechanic that introduces variance (e.g., a damage spread or crit), **When** it rolls, **Then** the variance is drawn only from the seeded PRNG threaded through state (deterministic and unit-testable), never from a clock or `Math.random`.
4. **Given** none of the example mechanics/channels are present in content, **When** any combat action resolves, **Then** the outcomes are byte-identical to User Story 1 (the seam adds capability, not behavior).

---

### Edge Cases

- **Enemy HP clamp**: A punch that exceeds remaining enemy HP clamps enemy HP to 0 (never negative) and flags defeat — preserved exactly.
- **Lethal-on-this-hit**: When the punch itself defeats the enemy, the enemy does **not** counterattack — preserved exactly.
- **Player HP clamp**: A counterattack that exceeds player HP clamps player HP to 0 and flags player defeat (then heal + respawn) — preserved exactly.
- **Minimum damage floor**: When defence is very high, damage never drops below 1 (`max(1, …)`) — preserved exactly.
- **No active enemy**: Dispatching a punch with no enemy at the current position is an identity no-op — preserved exactly.
- **Empty pipeline equivalence**: With only the existing punch + conditional-counter stages and no extra mechanics, the pipeline produces exactly today's two-step outcome; an absent future stage must not reorder or alter existing stages.
- **Single-channel combatant**: A combatant with only the `attack`/`defence` channel resolves identically to today (extra keys are additive, never required).
- **Deterministic replay**: Resolving the same action from the same state + seed always yields the same outcome.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Combat actions MUST resolve through a **single pure resolver** that runs an **ordered list of pure effect/modifier stages** over an **immutable combat context**. There MUST be exactly one resolver entry point; per-action, per-ability, or per-enemy forked resolver branches are FORBIDDEN (Principle XI).
- **FR-002**: The re-expressed punch action MUST produce **numerically identical outcomes** to today's `resolvePunch` for every input: damage to enemy, enemy HP after (clamped ≥ 0), enemy-defeated flag, damage to player (0 when the enemy is defeated), player HP after (clamped ≥ 0), and player-defeated flag.
- **FR-003**: Single-hit damage MUST remain `max(1, round(attack × k/(k + defence)))` with `k = mitigationConstant` from tuning — no balance change.
- **FR-004**: A surviving enemy MUST counterattack **exactly once** per exchange; a defeated enemy MUST NOT counterattack.
- **FR-005**: On enemy defeat, the system MUST award **level-aware XP and Spirit Stones** and advance to the next enemy (clearing and respawning the zone when it was the last), identical to today's `applyPunch`.
- **FR-006**: On player defeat, the system MUST **heal the player to full and respawn at the first enemy of the current zone** with no progression loss, identical to today.
- **FR-007**: Player attack used in resolution MUST remain **base attack (from attributes) plus owned combat-skill bonuses** (total attack), composed exactly as today.
- **FR-008**: The resolver and every stage MUST be **pure and deterministic** (Principle IV): no wall-clock reads, no `Math.random`. Any variance MUST draw **only from the seeded PRNG threaded through state**. Today there is no variance; the seam MUST exist so that adding variance later requires no resolver change.
- **FR-009**: All combat gameplay numbers MUST be `Decimal` (Principle III); native `number` is forbidden for gameplay values in the combat path.
- **FR-010**: The player and enemies MUST be resolved through a **single shared "combatant" representation** whose offensive and defensive stats are a **keyed, extensible structure**, with the current `attack`/`defence` as the first channel. Adding a new offensive/defensive channel MUST be an **additive key** interpreted by generic handling — not a schema rewrite or a resolver edit. The shared shape MUST also accommodate future fighters (allies, summons, bosses) without a new resolver.
- **FR-011**: The architecture MUST allow a new combat mechanic (ability, status effect/buff/debuff/DoT, damage type, resistance, crit/variance) to be added as a **declarative content entry plus at most one small pure effect handler**, with **zero edits to the resolver or fight loop**. Mechanics MUST be authored data interpreted by generic handlers, not bespoke per-mechanic resolver branches.
- **FR-012**: This feature MUST NOT ship any **new concrete combat mechanic** beyond what exists today (YAGNI / Principle X). It establishes the seams only; no elements, statuses, crit, or turn order are pre-built before a spec needs them.
- **FR-013**: This feature MUST NOT change combat **presentation or balance**. All player-visible behavior and every numeric outcome MUST be unchanged.
- **FR-014**: This feature SHOULD NOT add new persisted save fields. **If** persisted combat state is strictly required, the save schema `version` MUST be bumped and a forward **migration** MUST ship (Principle V), loading every prior save without loss of progress.
- **FR-015**: All existing tests MUST remain green, and the re-expressed behavior MUST be covered by unit tests asserting **outcome-for-outcome parity** with the prior resolver (including the edge cases above).
- **FR-016**: The active **Punch** action is the only action in scope. The existing inert `tick` auto-attack seam and any cross-exchange combat state (active statuses, cooldowns, resources) are explicitly **out of scope** for this slice.

### Key Entities *(include if feature involves data)*

- **Combat action**: The intent being resolved (today: Punch; later: abilities/skills). The single input the resolver dispatches on.
- **Combatant**: The unified, open shape for any fighter — player, enemy, and future allies/summons/bosses. Carries identity, current HP/resources, and a **keyed offensive/defensive stat structure** (today: `attack`/`defence` as the first channel). Built per exchange from existing state (player attributes/derived stats; generated enemy stats); not a new persisted record in this slice.
- **Combat context**: The **immutable** snapshot a single resolution runs over — the action, the participating combatants, remaining HP, and the seeded RNG state threaded through. Stages read it and produce a new context/outcome; none mutate it.
- **Effect / modifier stage**: One **pure** step in the ordered pipeline (today: deal-damage, then conditional counterattack). New mechanics add stages; the resolver never special-cases them.
- **Outcome**: The result of a resolution — HP changes, defeat flags, damage dealt, and reward/advancement signals — that callers apply to game state (exactly the data `applyPunch` consumes today).
- **Mechanic (declarative content)**: Authored data describing an ability/status/damage-type/resistance/crit, interpreted by a generic handler. A **seam only** in this feature — none shipped.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the existing test suite passes **without edits to accommodate behavior changes** (no test relaxed or rewritten to make the refactor pass).
- **SC-002**: For every combat input across the full parity test set, the re-expressed resolver yields **zero outcome deltas** versus the prior implementation (damage, HP-after, defeat flags, rewards, advancement, respawn all identical).
- **SC-003**: A new combat mechanic can be introduced by adding **one content entry and at most one small pure effect handler**, with **zero lines changed** in the resolver/fight loop — demonstrated by an example in tests (resolver diff = 0).
- **SC-004**: A new offensive/defensive damage channel can be added as a **single additive key** with **zero schema rewrite and zero resolver edits** — demonstrated by an example in tests.
- **SC-005**: **No** balance or presentation change is observable by players: all damage numbers, XP, Spirit Stones, level-ups, and defeat/respawn behavior are identical before and after.
- **SC-006**: The engine adds **zero new persisted save fields**; or, if strictly required, ships a migration and an old-save load test proves every prior save loads with no progress loss.
- **SC-007**: Combat remains fully **deterministic**: replaying any action from the same state + seed yields identical outcomes, with no clock or `Math.random` anywhere in the combat path.
- **SC-008**: `typecheck`, `lint`, and `test` are green; the engine layering is preserved (combat math stays in pure `engine/` functions; UI computes no gameplay).

## Assumptions

- **Internal refactor, not new gameplay**: The primary "users" of the new seam are future combat features and maintainers; players are users only in that they MUST observe no change. The feature's deliverable is architecture, not content.
- **Extensibility is demonstrated, not shipped**: User Story 2's example mechanic, example damage channel, and any example variance are exercised **in tests only** and are **not** wired into live game content. No new mechanic enters play; with no example data present, behavior equals User Story 1.
- **No new persisted state in this slice**: The shared `combatant` shape and keyed stat structure are **derived/transient** constructs built per exchange from existing state (`PlayerState` attributes/derived stats and `GeneratedEnemy` stats in `activeRun`). Therefore no new save fields and no migration are needed now. (FR-014 still governs the conditional case.)
- **Variance seam is threaded but unused**: Combat currently has no stochastic variance. The seeded PRNG already lives in serialized state (`rng`, used by encounters) and is threaded through the combat context so a future variance mechanic needs no resolver change; in this slice the RNG is passed through but draws nothing.
- **Parity baseline**: "Identical outcomes" is defined against the current `resolvePunch` + `applyPunch` behavior at **save version 3** with existing tuning (e.g., `mitigationConstant`, linear stat coefficients). The damage formula, reward formulas, and advancement/respawn rules are unchanged.
- **Cross-exchange combat state is a future feature**: Statuses, cooldowns, and resources that persist between exchanges are explicitly deferred; if/when added, they ship their own spec and a migration (Principle V).
- **Scope is the active Punch**: The inert `tick`-based idle auto-attack seam remains out of scope and unchanged; it can later reuse the same resolver.
- **Ponytail discipline**: Implementation builds the smallest resolver that works today, written as a composable pipeline so the next mechanic is a data entry, not a rewrite (Principle X). Deliberate shortcuts carry a `ponytail:` comment naming the ceiling and upgrade path.
