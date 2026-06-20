# Phase 1 Data Model: Composable Combat Resolver Foundation

**Feature**: 009-composable-combat-resolver · **Date**: 2026-06-20

All structures below are **derived / transient** — built per exchange from existing serialized state and discarded after resolution. **No new persisted save field is added; the save schema stays version 3** (FR-014, SC-006). Types live in `engine/model.ts` (the type hub); logic lives in `engine/resolver.ts`. All gameplay numbers are `Decimal` (Principle III).

Sources the transient model is built from (unchanged, already persisted):

- `PlayerState` → `currentHp`, and total attack via `skills.totalAttack(state, content, nowMs)` (base attack + owned skill bonuses), defence via `stats.deriveStats(...)`.
- `ActiveEnemy` (resolved from the persisted `GeneratedEnemy` in `activeRun`) → `attack`, `defence`, plus `state.enemyHp` for remaining HP.
- `RngState` (`state.rng`, already serialized) → threaded through, undrawn this slice.

---

## 1. Channel key

```ts
/** Offensive/defensive damage channel key. Today only "physical" exists (FR-010). */
type CombatChannel = string; // e.g. "physical"; future additive keys: "fire", "frost", …
```

- **Today**: the sole channel is `"physical"`.
- **Extensibility**: a new channel is an additive key on a combatant's `attack`/`defence` maps — no schema rewrite, no resolver edit (SC-004).

---

## 2. Combatant (transient)

```ts
/**
 * The shared, open shape for any fighter (player, enemy, future ally/summon/boss).
 * Built per exchange; never persisted. Offensive/defensive stats are keyed channels.
 */
interface Combatant {
  id: string;                              // "player" | enemy.id (identity/debug only)
  hp: Decimal;                             // remaining HP, clamped ≥ 0 by stages
  attack: Record<CombatChannel, Decimal>;  // today: { physical: totalAttack }
  defence: Record<CombatChannel, Decimal>; // today: { physical: defence }
}
```

| Field | Type | Built from (today) | Notes |
|-------|------|--------------------|-------|
| `id` | `string` | `"player"` / `enemy.id` | Identity only; never drives resolution logic. |
| `hp` | `Decimal` | player `currentHp` / `state.enemyHp` | Stages produce a new combatant with updated, clamped HP. |
| `attack` | `Record<string, Decimal>` | `{ physical: totalAttack(state, content, nowMs) }` | Keyed; additive new channels (FR-010). |
| `defence` | `Record<string, Decimal>` | `{ physical: deriveStats(...).defence }` | Keyed; matched to attacker channels by key. |

**Validation / invariants**: `hp ≥ 0` after any stage. A combatant with only `physical` resolves identically to today (Single-channel-combatant edge case). Extra keys are additive and optional — never required.

**Rule (Principle X)**: future cross-exchange fields (statuses, cooldowns, resources) are **not** added now; if a later spec persists them, they ship a migration (Principle V, FR-014).

---

## 3. Combat context (immutable)

```ts
/** The immutable snapshot one resolution runs over. Stages return a NEW context. */
interface CombatContext {
  action: CombatAction;   // what is being resolved (today: "punch")
  player: Combatant;      // the acting player combatant
  enemy: Combatant;       // the current enemy combatant
  rng: RngState;          // seeded PRNG threaded through; undrawn this slice (FR-008)
  damageToEnemy: Decimal; // accumulated this resolution (starts 0)
  damageToPlayer: Decimal;// accumulated this resolution (starts 0)
}
```

- **Immutable**: no stage mutates the context; each returns a new one (Principle IV). Implemented with shallow spreads, as the rest of the engine does.
- `damageToEnemy` / `damageToPlayer` accumulate so the outcome can report them exactly as `PunchResult` does today (one channel ⇒ a single add per side).
- `rng` rides along and is returned unchanged this slice.

```ts
/** The combat action being resolved. A string id; the resolver maps it to a stage list. */
type CombatAction = "punch"; // extensible to ability ids later, never a forked resolver
```

---

## 4. Effect stage (pure)

```ts
/** One pure step in the ordered pipeline. Reads the context, returns a new context. */
type EffectStage = (ctx: CombatContext, content: GameContent) => CombatContext;
```

The Punch pipeline (today's two-step exchange):

| Stage | Role | Behavior | Maps to |
|-------|------|----------|---------|
| `strike` | player → enemy | `dmg = dealDamage(player, enemy, content)`; `enemy.hp = max(0, hp − dmg)`; accumulate `damageToEnemy`. | today's first hit |
| `counter` | enemy → player | **Guard**: if `enemy.hp ≤ 0`, return `ctx` unchanged (no counter). Else `dmg = dealDamage(enemy, player, content)`; `player.hp = max(0, hp − dmg)`; accumulate `damageToPlayer`. | today's conditional counterattack |

**Generic damage handler** (the keyed-channel seam):

```ts
/** Sum per-channel damage; missing defender channel ⇒ 0 defence. One channel today ⇒ identical. */
function dealDamage(attacker: Combatant, defender: Combatant, content: GameContent): Decimal;
//  Σ over attacker.attack keys of stats.damage(atk[k], defender.defence[k] ?? 0, content)
```

- With the single `physical` channel, `dealDamage` ≡ `stats.damage(attack, defence, content)` — byte-identical. The `max(1, …)` floor stays inside `stats.damage` (per channel). `ponytail:` per-channel summation/floor is the deferred multi-channel ceiling.

---

## 5. Mechanic seam (declarative content + one handler)

```ts
/** Authored data describing a mechanic. A SEAM ONLY in this feature — none shipped. */
interface CombatMechanic {
  id: string;
  kind: string;          // dispatch key into the handler registry
  // …mechanic-specific authored fields (declarative, Principle II)
}

/** A pure handler that contributes/owns a stage for a mechanic `kind`. */
type EffectHandler = (mechanic: CombatMechanic) => EffectStage;

/** Generic registry: kind → handler. Empty in shipped content this slice. */
type EffectRegistry = Record<string, EffectHandler>;
```

- The resolver composes any content-declared mechanics into the ordered pipeline by looking each `kind` up in the `EffectRegistry`. **No mechanic data ⇒ pipeline is `[strike, counter]` ⇒ outcomes equal US1** (Acceptance US2-4).
- Adding a mechanic = one `CombatMechanic` entry (content) + at most one `EffectHandler` registered for a genuinely new `kind` — **zero** resolver/fight-loop edits (FR-011, SC-003). Demonstrated in tests only (US2); not wired into live content (FR-012).

---

## 6. Outcome (transient)

```ts
/** The result a caller applies to game state — exactly what applyPunch consumes today (+ rng). */
interface Outcome {
  enemyHpAfter: Decimal;    // clamped ≥ 0
  damageToEnemy: Decimal;
  enemyDefeated: boolean;
  damageToPlayer: Decimal;  // 0 when the enemy was defeated (no counter)
  playerHpAfter: Decimal;   // clamped ≥ 0
  playerDefeated: boolean;
  rng: RngState;            // threaded through; unchanged this slice
}
```

- The existing **`PunchResult`** (in `combat.ts`) is `Outcome` minus `rng`. The `resolvePunch` adapter projects `Outcome → PunchResult`, so existing callers/tests are unchanged (D6/D7, SC-001).
- Rewards/advancement/respawn are **not** in the outcome — they remain the caller's job in `applyPunch` (unchanged), matching today's split.

---

## 7. Entry point (single resolver)

```ts
/** The ONE pure resolver entry point (Principle XI / FR-001). */
function resolve(
  action: CombatAction,
  combat: { player: Combatant; enemy: Combatant; damageToEnemy: Decimal; damageToPlayer: Decimal },
  content: GameContent,
  rng: RngState,
): Outcome;
```

- Builds `ctx0 = { action, ...combat, rng }`, selects the action's ordered `EffectStage[]` (punch ⇒ `[…mechanicStages(content), strike, counter]`; empty mechanics today), folds them, and projects the final context to `Outcome`.
- Pure and deterministic: same `(action, combat, content, rng)` ⇒ same `Outcome` (FR-008, SC-007).

---

## Relationship to persisted state (unchanged)

```text
GameState (save v3, unchanged)
├── player: PlayerState ───────────┐
├── enemyHp: Decimal               │  built per exchange (transient)
├── activeRun → GeneratedEnemy ────┼──▶ Combatant ×2 ──▶ CombatContext ──[stages]──▶ Outcome
├── rng: RngState ─────────────────┘                                         │
└── (rewards/advancement/respawn) ◀──────── applyPunch applies ◀─────────────┘  (rng unchanged)
```

No arrow adds a persisted field. The transient model is constructed on entry to `resolvePunch` and fully consumed before `applyPunch` returns the next `GameState`.
