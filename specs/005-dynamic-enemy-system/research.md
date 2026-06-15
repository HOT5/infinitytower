# Research: Dynamic Enemy System

## Decision: Persist a concrete active run in save v3

**Decision**: Add an `activeRun` state object containing the current zone id, generated roster, resolved enemy stats, resolved pending rewards, and current roster index. Bump the save schema from v2 to v3 and serialize `activeRun` alongside the existing player/progression state.

**Rationale**: The spec requires an active encounter to remain stable across screen changes, refreshes, export/import, and reload. Persisting the concrete run is the simplest, most auditable way to guarantee that enemies and pending rewards do not reroll. It also makes debugging and tests straightforward: serialize -> deserialize must preserve the roster exactly.

**Alternatives considered**:

- Regenerate from a zone/run seed on load. This keeps saves smaller but is fragile: any future content reordering or generator algorithm change could alter an active fight after reload.
- Keep rosters transient only. This violates US3/FR-011/FR-012 because reload would create a new encounter.

## Decision: Add a small pure seeded RNG module, no dependency

**Decision**: Implement `src/engine/rng.ts` with a simple deterministic PRNG state and helpers for inclusive integer/range rolls. Store the RNG state in `GameState` and advance it only through pure engine reducers.

**Rationale**: Constitution IV now allows randomness only when it is explicit, seeded, and testable. A tiny local PRNG avoids new runtime dependencies and makes exact outcomes easy to assert in Vitest. The engine receives seed/state as data; the store may choose an initial seed from caller-supplied time at state creation, but engine functions never read time or hidden entropy.

**Alternatives considered**:

- Use `Math.random()`. Rejected by Constitution IV and impossible to replay exactly.
- Add a random library. Unnecessary for bounded encounter rolls and adds dependency surface without clear value.
- Derive all rolls from content ids only. Too predictable and prevents genuinely fresh same-zone reruns.

## Decision: Dynamic zones use declarative encounter rules

**Decision**: Replace fixed zone enemy arrays with zone encounter rules: inclusive enemy quantity range plus eligible predefined enemy entries. Each entry references a reusable enemy type and declares zone-specific min-max HP, Attack, Defence, XP reward, and Spirit Stone reward ranges. Optional weights may bias selection while remaining declarative.

**Rationale**: This directly satisfies predefined enemies, per-zone min-max stats, per-zone min-max quantity, and per-zone min-max rewards. Exact ranges (`min === max`) can reproduce fixed encounters during migration and balancing. The engine is generic over any number of floors, zones, and enemy rules.

**Alternatives considered**:

- Keep authored fixed enemies and derive ranges from min/max level. This preserves the old model but does not let authors directly tune HP/Attack/Defence and reward ranges per zone.
- Store ranges globally on enemy types only. Rejected because the same enemy should be weaker in early zones and stronger in later zones.

## Decision: Reusable enemy identity is separate from zone-specific ranges

**Decision**: Add or formalize reusable `EnemyType` content for stable id, display name, and role/archetype. Zone rules reference these ids and provide local ranges.

**Rationale**: It lets a Dust Wisp or Stone Brute remain the same recognizable enemy while gaining different stat/reward bounds in different zones. This preserves content scalability under Constitution II.

**Alternatives considered**:

- Continue using each zone placement as the identity. Rejected because it duplicates names/roles and makes reuse harder.
- Make archetypes the only predefined enemy concept. Rejected because archetypes are stat templates/roles, while the player-facing enemy identity should be named and reusable.

## Decision: Rewards are rolled when a roster is generated

**Decision**: Resolve each generated enemy's pending XP and Spirit Stone reward at roster-generation time and persist those values in the active run.

**Rationale**: This prevents reward rerolls if the player reloads before defeating an enemy. It also makes reward boundaries explicit and testable. Future luck can bias these rolls when the run is generated, still within min-max bounds.

**Alternatives considered**:

- Roll rewards at defeat time. This is valid if RNG state is persisted, but it is easier to accidentally change outcomes through action ordering and harder to inspect in the save.
- Store only min/max and roll after reload. Rejected because a reload before defeat would not preserve the originally pending outcome.

## Decision: Luck is modeled now as neutral, bounded reward favorability

**Decision**: Include a `luck`/favorability input in reward rolling contracts with a neutral value for this feature. The implementation may initially keep luck at neutral, but the function contract must state that higher luck may bias rewards or drop chance only within authored bounds.

**Rationale**: The constitution was amended specifically to keep future luck-driven drops bounded and testable. Capturing the contract now prevents a later feature from introducing unbounded one-off loot math.

**Alternatives considered**:

- Defer luck entirely. Rejected because the spec FR-021 explicitly requires reward rules to define how luck affects bounded rewards.
- Let luck raise maximum rewards. Rejected by Constitution IV's min-max bound rule.

## Decision: Preview shows possible ranges, active combat shows resolved values

**Decision**: Update preview selectors to return zone enemy quantity range, per-enemy stat ranges, per-enemy reward ranges, and any estimated average/expected drop as advisory. The active combat view shows the concrete generated enemy stats/rewards for the current run.

**Rationale**: Previews need to help the player make an informed choice without implying exact outcomes before generation. Once a run starts, the player should see the actual enemy they are fighting.

**Alternatives considered**:

- Preview a random sample. Rejected because preview should not consume or depend on RNG.
- Continue showing only average drop. Insufficient for the new min-max requirement.

## Decision: v2 -> v3 migration creates a valid same-zone run

**Decision**: Migrate existing saves to v3 by preserving player/progression fields, adding seeded RNG state, and generating a valid active run for the saved floor/zone. If the old `enemyIndex` can map into the generated roster bounds, clamp it safely; otherwise start at a valid enemy in the same zone. Clear zone ids remain unchanged.

**Rationale**: Existing saves do not contain generated rosters, so exact active enemy preservation is impossible. The spec allows placing the player into a valid encounter in the same floor/zone without losing progress. This keeps migration safe and avoids save wipes.

**Alternatives considered**:

- Attempt to reconstruct old fixed enemy exactly. This is possible for some content but brittle once the content schema changes.
- Reset the player to floor 0. Rejected because it loses progress and violates FR-019.

## Decision: Validation fails authoring errors early

**Decision**: Extend `validateTower()` to reject empty enemy pools, unknown enemy type/archetype references, inverted quantity/stat/reward ranges, non-integer counts, invalid weights, and non-positive combat stats/rewards where appropriate.

**Rationale**: Dynamic ranges expand authoring freedom and therefore error surface. Startup validation is already the repo pattern for content mistakes; this feature should deepen that guardrail.

**Alternatives considered**:

- Clamp invalid content at runtime. Rejected because it hides balance mistakes and can make previews contradict combat.
- Validate only in tests. Rejected because dev startup should catch broken content immediately.

## Decision: Keep UI changes minimal and selector-driven

**Decision**: Update Tower/ZonePreview/Combat surfaces only as needed to display range and active-run information. All calculations live in engine selectors/helpers.

**Rationale**: The UI layer should render state and dispatch intents. Feature 004 already introduced `engine/preview.ts` for read-only derivations; this feature extends that pattern instead of moving math into React.

**Alternatives considered**:

- Compute preview min/max in components. Rejected by the layering rules and would duplicate engine math.
