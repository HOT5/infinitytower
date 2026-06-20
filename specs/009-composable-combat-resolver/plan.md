# Implementation Plan: Composable Combat Resolver Foundation

**Branch**: `009-composable-combat-resolver` | **Date**: 2026-06-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-composable-combat-resolver/spec.md`

## Summary

Re-express today's hardcoded punch-then-counter exchange as **one pure resolver built from an ordered list of pure effect stages over an immutable combat context**, per Constitution Principle XI. The deliverable is the *seam*, not new gameplay: the re-expressed resolver MUST reproduce today's `resolvePunch`/`applyPunch` outcomes **byte-identically** (same damage, defeat flags, rewards, advancement, respawn), every existing test stays green untouched, and the save schema is unchanged (version 3).

Technical approach (smallest thing that works — Principle X):

- Introduce a single pure entry point `resolve(action, combat, content, rng) → outcome` in `engine/` that folds an ordered `EffectStage[]` over an immutable `CombatContext`. The Punch action's pipeline is exactly two stages: **strike** (player → enemy) then **counter** (enemy → player, a no-op when the enemy is already defeated). This reproduces today's two-step exchange.
- Model both fighters with one shared, transient **`Combatant`** shape whose offensive/defensive stats are a **keyed structure** (`Record<channel, Decimal>`); today's `attack`/`defence` is the single `physical` channel. The damage handler loops channels generically, so a new channel (e.g. `fire`) is an additive key with **zero** resolver edits (SC-004 — essentially free).
- A new combat mechanic is **declarative content + at most one pure handler** registered in a generic `kind → handler` map the resolver consults; with no mechanic data present the pipeline is just `[strike, counter]` and outcomes are unchanged (SC-003).
- Thread the existing seeded `rng` (already in serialized state) through the context and back out in the outcome. This slice **draws nothing**, so `rng` is returned unchanged — but the seam exists so future variance needs no resolver change (FR-008).
- Keep `resolvePunch`/`applyPunch` signatures intact: `resolvePunch` becomes a thin **adapter** that builds combatants + context, calls `resolve`, and maps the result back to the existing `PunchResult`. This keeps the fight loop (`applyPunch`) and every existing test unedited, making parity trivial to prove.

No new combat mechanics, no elements/statuses/crit/turn-order are built (YAGNI / FR-012); extensibility is demonstrated in **tests only** (US2).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict mode)

**Primary Dependencies**: React 18 + Vite 5 (UI only); `break_infinity.js` `Decimal` for all gameplay math (via the single `src/lib/decimal.ts` wrapper). **No new runtime dependencies** — this is an internal engine refactor (Constitution X rung 4; XI mandates data + small pure functions).

**Storage**: Local-first versioned JSON save (localStorage). Current save **version 3**; this slice adds **no persisted fields** and ships **no migration** (the combatant/context/outcome are derived/transient, built per exchange from existing `PlayerState` + generated-enemy state).

**Testing**: Vitest (`vitest run`). New unit tests assert outcome-for-outcome parity with the prior resolver across the edge-case matrix, plus two test-only seam demonstrations (new channel; new mechanic).

**Target Platform**: Web (evergreen browsers); pure `engine/` is framework-free.

**Project Type**: Single-project web app (idle/incremental game). Combat math lives in pure `engine/` functions.

**Performance Goals**: 60 fps UI; combat resolution is O(stages × channels) per exchange — trivially bounded (2 stages, 1 channel today). No allocation or perf concern.

**Constraints**: Pure & deterministic — no `Date.now()`, no `Math.random()` in the combat path; any randomness draws only from the seeded `rng` threaded through state (Principle IV). All gameplay numbers are `Decimal` (Principle III). Engine layering preserved: UI computes no gameplay.

**Scale/Scope**: One action in scope (**Punch**). The inert `tick` auto-attack seam and any cross-exchange state (statuses, cooldowns, resources) are explicitly out of scope (FR-016). Touch surface: ~1 new `engine/` module + types in `model.ts` + the `resolvePunch` adapter + new tests. `applyPunch` is unchanged.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see end).*

This feature is the **direct implementation of Principle XI**. Gate assessment against Principles I–XI:

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ PASS | Approved `spec.md` for 009 drives this plan; no behavior change beyond the spec. |
| II. Data-Driven, Open-Ended | ✅ PASS | Mechanics are declarative content interpreted by a generic `kind → handler` map; damage channels are additive keys. No bespoke per-mechanic branches. |
| III. Decimal Everywhere | ✅ PASS | Combatant channels, HP, and all damage are `Decimal`; native `number` only for indices/keys. The damage formula stays in `stats.damage` (Decimal). |
| IV. Deterministic, Seedable | ✅ PASS | `resolve` and every stage are pure; no clock/`Math.random`. The seeded `rng` is threaded in and returned; this slice draws nothing, so replay is identical (FR-008, SC-007). |
| V. Save Compatibility | ✅ PASS | No new persisted fields; save stays version 3; no migration. Conditional FR-014 governs only if persisted combat state were ever required (it is not here). |
| VI. Independently-Shippable Slices | ✅ PASS | US1 (P1) is a viable MVP on its own (players see no change, maintainers get the resolver). US2 (P2) is a test-only proof and ships no live mechanic. |
| VII. Player-Respecting | ✅ PASS | Zero player-visible change (SC-005); offline/idle unaffected; no dark patterns. |
| VIII. Knowledge in Obsidian | ✅ PASS | `obsidian-mind.log-plan` hook (surfaced post-plan) records the plan; vault capture is required at implement. |
| IX. Model-Tiered Delegation | ✅ PASS | Planning at orchestrator tier; implementation → Sonnet; `typecheck`/`lint`/`test` verification → Haiku. |
| X. Ponytail Minimalism | ✅ PASS | Smallest resolver that reproduces today; no new deps; the channel seam is a free `Object.entries` loop; `resolvePunch` kept as an adapter to avoid test churn; deferred ordering/phase + per-channel damage semantics carry `ponytail:` comments naming the ceiling. Implementation MUST run with the ponytail skill engaged. |
| XI. Composable, Data-Driven Combat | ✅ PASS | One `resolve(action, combat, content, rng)` of ordered pure stages over an immutable context; shared keyed `Combatant`; seeded rng threaded. This is the principle realized. |

**Gate result: PASS — no violations.** Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/009-composable-combat-resolver/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output — design decisions (Decision/Rationale/Alternatives)
├── data-model.md        # Phase 1 output — combatant/context/stage/outcome/mechanic (all transient)
├── quickstart.md        # Phase 1 output — parity + seam validation/run guide
├── contracts/           # Phase 1 output
│   ├── resolver-api.md  # resolve(action, combat, content, rng) → outcome
│   └── effect-stage.md  # EffectStage + generic damage/mechanic handler contract
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── engine/                 # pure simulation (no React/DOM/clock/Math.random)
│   ├── resolver.ts         # NEW: resolve(), strike/counter stages, dealDamage, mechanic registry
│   ├── combat.ts           # resolvePunch becomes a thin adapter onto resolve(); enemy formulas unchanged
│   ├── model.ts            # + Combatant, CombatContext, CombatAction, Outcome, channel types (transient)
│   ├── stats.ts            # damage() reused unchanged (per-channel)
│   ├── skills.ts           # totalAttack() reused unchanged (player attack composition)
│   ├── actions.ts          # applyPunch UNCHANGED — still calls resolvePunch, applies rewards/advancement
│   ├── encounters.ts       # unchanged
│   └── rng.ts              # nextRng/rollDecimal reused unchanged (threaded, undrawn this slice)
└── state/
    └── store.ts            # unchanged — dispatches the `punch` intent to applyPunch

tests/
└── unit/
    ├── resolver.test.ts    # NEW: outcome-for-outcome parity vs prior resolvePunch (edge-case matrix)
    ├── resolver.seam.test.ts # NEW (US2, test-only): new channel + new mechanic compose, resolver diff = 0
    ├── combat.test.ts      # UNCHANGED — existing resolvePunch assertions stay green
    └── actions.test.ts     # UNCHANGED — existing applyPunch assertions stay green
```

**Structure Decision**: Single web project; combat resolution is added as one new pure `engine/resolver.ts` with shared types in `engine/model.ts`. `combat.ts`'s `resolvePunch` is re-expressed as an adapter that delegates all resolution to `resolve`, so `applyPunch` (the fight loop), `store.ts`, and all existing tests are untouched. New mechanics/channels are added as data + a registry entry, never a resolver edit.

## Complexity Tracking

> No Constitution Check violations — this section is intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| _(none)_  | —          | —                                    |
