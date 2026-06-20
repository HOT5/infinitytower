# Phase 0 Research: Composable Combat Resolver Foundation

**Feature**: 009-composable-combat-resolver · **Date**: 2026-06-20

This is an internal engine refactor against the **existing** stack (TypeScript strict, React, Vite, `break_infinity.js` `Decimal`, Vitest). There are **no new runtime dependencies** and no genuine technical unknowns — the spec is an explicit parity refactor. "Research" here is the set of **design decisions** that make the composable pipeline reproduce today's exchange byte-identically while opening the Principle XI seams. No `NEEDS CLARIFICATION` remain.

Baseline being preserved (the parity target), from the current engine:

- `resolvePunch(player, enemy, enemyHp, content, attackOverride)` in `engine/combat.ts`: strike → if enemy defeated, no counter; else counter. Damage = `stats.damage(atk, def, content) = max(1, round(atk × k/(k+def)))`, `k = mitigationConstant`.
- `applyPunch(state, content, nowMs)` in `engine/actions.ts`: calls `resolvePunch` with `totalAttack(state, content, nowMs)` (base attack + owned skill bonuses), increments `totalPunches`, then on enemy defeat awards XP/Stones + `advanceAfterDefeat`, on player defeat heals + respawns at enemy 0, else applies the new HPs.
- `rng` (`{ seed, counter }`, `engine/rng.ts`) is already serialized (save v3) and used by `encounters`; the combat path currently never touches it.

---

## D1 — One resolver folding ordered pure stages over an immutable context

**Decision**: Add a single pure entry point `resolve(action, combat, content, rng) → outcome` in a new `engine/resolver.ts`. It selects the action's ordered `EffectStage[]` and folds them over an immutable `CombatContext`: `stages.reduce((ctx, stage) => stage(ctx, content), ctx0)`. Each stage returns a **new** context; none mutate. Punch's pipeline is exactly `[strike, counter]`.

**Rationale**: This is the literal shape Principle XI mandates ("one pure resolver composed of ordered pure effect/modifier functions … not a hardcoded hit-then-counter sequence"). A left fold is the smallest construct that is both order-preserving and open to inserted stages. With `[strike, counter]` it reproduces today's two-step exchange exactly (FR-001/002, Empty-pipeline-equivalence edge case).

**Alternatives considered**:
- *Keep the hardcoded if/else in `resolvePunch`* — rejected: violates XI/FR-001; caps combat at its first design.
- *Event-bus / middleware framework* — rejected (Principle X): speculative machinery for one action; a `reduce` over an array is the YAGNI-correct seam.
- *Per-action/per-enemy resolver branches* — FORBIDDEN by FR-001/XI.

---

## D2 — Punch = strike stage + conditional counter stage

**Decision**: Two pure stages parameterised by attacker/defender role:
- `strike`: player → enemy. Compute damage, set enemy HP to `max(0, hp − dmg)`, flag defeat.
- `counter`: enemy → player. **If the enemy is already defeated, return the context unchanged**; otherwise enemy → player damage, clamp player HP ≥ 0, flag player defeat.

The "defeated enemy doesn't counter" rule lives **inside the counter stage** as a guard on context state, not in the resolver.

**Rationale**: Faithfully maps today's early-return-on-defeat to a composable stage that reads the immutable context. The resolver stays generic (it never special-cases defeat); the conditional is a property of the stage. Covers FR-004 and the Lethal-on-this-hit / no-counter edge cases identically.

**Alternatives considered**:
- *Put the "skip counter if defeated" test in the resolver* — rejected: that is a fight-loop special-case, exactly what XI forbids. Guards belong in stages.
- *Always run counter, then zero it out if the enemy died* — rejected: risks drawing rng or producing a non-identical intermediate; a clean guard is simpler and provably identical.

---

## D3 — Shared, transient `Combatant` with keyed offensive/defensive channels

**Decision**: One `Combatant { id, hp, attack: Record<Channel, Decimal>, defence: Record<Channel, Decimal> }` for both fighters, built per exchange from existing state. Today there is exactly one channel — `physical` — carrying the current total attack and the current defence. The damage handler iterates `Object.entries(attacker.attack)`, matching each key to the defender's like-keyed `defence` (missing key ⇒ treat as 0), and **sums** per-channel `stats.damage(...)`.

**Rationale**: FR-010 requires a keyed, additive structure with `attack`/`defence` as the first channel. With a single `physical` channel, the per-channel loop collapses to exactly today's single `damage(attack, defence)` — byte-identical (Single-channel-combatant edge case). Adding a `fire` channel later is a pure data addition the same loop interprets, with **zero** resolver/handler edits (SC-004). The shape also accommodates future allies/summons/bosses without a new resolver. It is **derived/transient** — built from `PlayerState` (via `totalAttack` + `deriveStats`) and `ActiveEnemy`/`GeneratedEnemy` — so **no new save field** (FR-014, SC-006).

**Alternatives considered**:
- *Keep scalar `attack`/`defence`* — rejected: not extensible; FR-010 demands keyed channels.
- *Ship a `physical`/`fire`/… enum now* — rejected (YAGNI / FR-012): only `physical` exists today; extra channels are additive data when a spec needs them.
- *Per-channel vs whole-attack `max(1,…)` floor*: the floor stays **inside `stats.damage`**, i.e. per channel. Documented as the channel-damage seam with a `ponytail:` comment; immaterial this slice (one channel) and deferred until a multi-channel spec fixes the exact summation/floor semantics.

---

## D4 — Mechanics as declarative content + one pure handler in a generic registry

**Decision**: A combat mechanic is an authored content entry `{ id, kind, … }` interpreted by a pure handler looked up in a generic `Record<kind, EffectHandler>` map. The resolver composes any content-declared mechanic stages into the ordered pipeline via that map; with **no** mechanic data present the pipeline is just `[strike, counter]`. Adding a mechanic = one content entry + at most one handler registered in the map — **never** a resolver edit.

**Rationale**: Realises FR-011/SC-003 and Principle XI's "an ability is a description the engine runs, not code." The registry is the extension point; appending a handler to a map is not editing `resolve`. US2 proves this in tests by supplying one mechanic + one handler and asserting it influences the outcome with the resolver source unchanged (resolver diff = 0). Ships **no** live mechanic (FR-012): the map is empty in shipped content, so behavior equals US1 (Acceptance US2-4).

**Alternatives considered**:
- *Global mutable `registerHandler()`* — rejected (Principle IV purity): hidden global state breaks determinism/testability. The handler map is passed as data (config/content-adjacent), so resolution stays a pure function of its inputs.
- *A full phase/priority ordering system now* — rejected (YAGNI): this slice needs only "core stages always run; declared mechanics compose in." Exact insertion order/phases are deferred behind a `ponytail:` comment until a real mechanic needs a specific slot.

---

## D5 — Thread the seeded `rng`, draw nothing this slice

**Decision**: `resolve(action, combat, content, rng)` accepts the serialized `rng` state, carries it on the immutable context, and returns it in the outcome. The Punch stages call **no** rng function, so the returned `rng` equals the input. `resolvePunch`/`applyPunch` therefore leave `state.rng` unchanged, exactly as today.

**Rationale**: FR-008 requires the variance seam to exist so a future crit/spread mechanic needs no resolver change — but mandates no variance now. Threading an undrawn rng is the minimal way to satisfy both: deterministic replay holds (SC-007, Deterministic-replay edge case) and a future stage simply calls `nextRng`/`rollDecimal` on the threaded state. Reuses `engine/rng.ts` unchanged (Principle X, IV).

**Alternatives considered**:
- *Omit rng from the signature for now* — rejected: would force a resolver signature change when variance lands, contradicting FR-008 and Principle XI's canonical `resolve(action, combat, content, rng)`.
- *Draw a throwaway value to "exercise" the seam* — rejected: would advance the counter and change `rng`, breaking byte-identical parity.

---

## D6 — Keep `resolvePunch`/`applyPunch` signatures; `resolvePunch` becomes an adapter

**Decision**: Re-express the **body** of `resolvePunch` to build the two combatants + context, call `resolve("punch", combat, content, rng)`, and map the outcome back to the existing `PunchResult`. Its signature and return shape are unchanged. `applyPunch` (the fight loop) and `store.ts` are untouched.

**Rationale**: Principle X — smallest diff. Existing `combat.test.ts` and `actions.test.ts` call these exact signatures; keeping them means **zero test edits** (SC-001) and makes parity self-evident: the fight loop literally does not change, only the internals of one function. `resolve` is the single source of combat truth (FR-001); `resolvePunch` is a thin compatibility adapter (marked with a `ponytail:` comment), not a forked resolver branch. This also gives US2 its "resolver/fight-loop diff = 0" guarantee for free.

**Alternatives considered**:
- *Make `applyPunch` call `resolve` directly and delete `resolvePunch`* — rejected: edits existing tests (violates SC-001) and enlarges the diff for no behavioral gain.
- *Brand-new parallel reducer* — rejected: duplicates the fight loop; more code, more risk, no benefit.

---

## D7 — Outcome shape mirrors today's `PunchResult` (+ threaded rng)

**Decision**: The resolver's `Outcome` carries exactly the data the caller applies today — `damageToEnemy`, `enemyHpAfter` (≥ 0), `enemyDefeated`, `damageToPlayer` (0 when enemy defeated), `playerHpAfter` (≥ 0), `playerDefeated` — plus the threaded `rng`. The `resolvePunch` adapter projects this onto the unchanged `PunchResult` (dropping `rng`, which is unchanged).

**Rationale**: The spec's Outcome entity is "exactly the data `applyPunch` consumes today." Reward/advancement/respawn remain the **caller's** responsibility (`applyPunch`), matching today's split and keeping the resolver a pure combat-math function (FR-002/004/005/006). Minimal surface, maximal parity.

**Alternatives considered**:
- *Fold rewards/advancement into the resolver* — rejected: that is state application, not combat resolution; would entangle the pure resolver with progression and balloon scope.

---

## Resolved unknowns

| Spec marker | Resolution |
|-------------|------------|
| NEEDS CLARIFICATION | None — parity refactor on a known engine; all decisions above are determined by the existing code + Principle XI. |
| New save fields? | No (D3). Save stays version 3; no migration (FR-014 conditional not triggered). |
| RNG behavior this slice | Threaded, undrawn → `rng` unchanged → deterministic, byte-identical (D5). |
| Where mechanics/channels extend | Channels: additive key in the `Combatant` channel maps (D3). Mechanics: content entry + one handler in a generic registry (D4). Neither edits the resolver. |
