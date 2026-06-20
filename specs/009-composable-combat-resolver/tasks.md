---
description: "Task list for Composable Combat Resolver Foundation"
---

# Tasks: Composable Combat Resolver Foundation

**Input**: Design documents from `/specs/009-composable-combat-resolver/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅ (contracts inline in data-model §4–7; no quickstart.md)

**Tests**: REQUIRED for this feature — the spec mandates them (FR-015; SC-001/002/003/004). Parity and seam tests are written **first** and must fail before the resolver exists.

**Organization**: Tasks are grouped by user story. This is an internal **parity refactor** (Constitution Principle XI): re-express today's punch exchange through one composable resolver with byte-identical outcomes, no balance/presentation change, save stays version 3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different file, no dependency on incomplete work)
- **[Story]**: US1 / US2 (Setup, Foundational, Polish carry no story label)

## Path Conventions

Single web project: pure engine in `src/engine/`, tests in `tests/unit/` (existing convention).

---

## Phase 1: Setup (Baseline)

**Purpose**: Lock the parity target before changing anything.

- [X] T001 Establish the parity baseline from repo root: run `npm run typecheck`, `npm run lint`, and `npm test`; confirm all green (currently 119+ tests). This green suite IS the "identical outcomes" target (SC-001/002). No code change.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The shared transient combat types both stories build on.

**⚠️ CRITICAL**: No user story work can begin until this is complete.

- [X] T002 Add the transient combat types to `src/engine/model.ts` (data-model.md §1–6, logic-free): `CombatChannel` (string), `CombatAction` (`"punch"`), `Combatant` (`{ id, hp: Decimal, attack: Record<CombatChannel, Decimal>, defence: Record<CombatChannel, Decimal> }`), `CombatContext` (immutable: `action`, `player`, `enemy`, `rng: RngState`, `damageToEnemy`, `damageToPlayer`), `EffectStage` (`(ctx, content) => CombatContext`), `Outcome` (PunchResult fields + `rng: RngState`), and the mechanic-seam types `CombatMechanic` (`{ id, kind, … }`), `EffectHandler` (`(mechanic) => EffectStage`), `EffectRegistry` (`Record<string, EffectHandler>`). All gameplay numbers `Decimal` (Principle III).

**Checkpoint**: Types compile (`npm run typecheck`); user stories can begin.

---

## Phase 3: User Story 1 - Identical combat, now through the composable resolver (Priority: P1) 🎯 MVP

**Goal**: One pure `resolve(action, combat, content, rng) → Outcome` that folds an ordered pure-stage pipeline `[…mechanicStages, strike, counter]` over an immutable context and reproduces today's punch/counter byte-identically. `resolvePunch` becomes a thin adapter; `applyPunch` and all existing tests are untouched.

**Independent Test**: Existing `combat.test.ts` + `actions.test.ts` pass unedited, and new parity tests show zero outcome deltas vs the prior `resolvePunch` across the edge-case matrix.

### Tests for User Story 1 (write FIRST — must FAIL before T005/T006) ⚠️

- [X] T003 [P] [US1] Write outcome-for-outcome parity tests in `tests/unit/resolver.test.ts` covering the spec's edge-case matrix against the current formulas: surviving enemy counterattacks exactly once; lethal-on-this-hit ⇒ no counter; player-defeat clamps player HP to 0; enemy HP clamps to 0 (never negative); `max(1, …)` minimum-damage floor at high defence; no-active-enemy ⇒ identity no-op (via the adapter); deterministic replay (same state+seed ⇒ same Outcome, `rng` unchanged). Tests fail initially (no resolver yet).

### Implementation for User Story 1

- [X] T004 [US1] In `src/engine/resolver.ts`, implement the generic `dealDamage(attacker, defender, content)` (sum per attacker channel of `stats.damage(atk[k], defender.defence[k] ?? 0, content)`; one `physical` channel today ⇒ identical to `stats.damage`) and the two pure stages `strike` (player→enemy, set `enemy.hp = max(0, hp − dmg)`, accumulate `damageToEnemy`) and `counter` (guard: if `enemy.hp ≤ 0` return ctx unchanged, else enemy→player, clamp player HP ≥ 0, accumulate `damageToPlayer`). Reuse `stats.damage` unchanged; add a `ponytail:` comment on the per-channel sum/floor ceiling (depends on T002).
- [X] T005 [US1] In `src/engine/resolver.ts`, implement the single `resolve(action, combat, content, rng)` entry point: build `ctx0`, select the action's ordered `EffectStage[]` (`punch ⇒ [...mechanicStages(content), strike, counter]`, registry empty today), fold with `stages.reduce((ctx, stage) => stage(ctx, content), ctx0)`, and project the final context to `Outcome` (incl. threaded, undrawn `rng`). Pure/deterministic — no clock, no `Math.random` (FR-001/008) (depends on T004).
- [X] T006 [US1] Re-express the body of `resolvePunch` in `src/engine/combat.ts` as a thin adapter: build the two `Combatant`s (player attack from `skills.totalAttack`, defence from `stats.deriveStats`; enemy from `ActiveEnemy`), call `resolve("punch", combat, content, state.rng)`, and map `Outcome → PunchResult` (drop the unchanged `rng`). Keep the signature/return shape unchanged; mark it a compatibility adapter with a `ponytail:` comment (depends on T005).

### Verification for User Story 1

- [X] T007 [US1] Run `npm test`: new `tests/unit/resolver.test.ts` passes AND existing `tests/unit/combat.test.ts` + `tests/unit/actions.test.ts` stay green **unedited** (SC-001/002). If any prior test needs editing to pass, the refactor is not parity — fix the resolver, not the test.

**Checkpoint**: US1 is a shippable MVP — players see no change; the fight loop now runs through the composable resolver.

---

## Phase 4: User Story 2 - A new mechanic is data + one pure effect, never a resolver edit (Priority: P2)

**Goal**: Prove the seam is real — a new damage channel and a new mechanic compose into the pipeline **in tests only**, with the resolver/fight-loop source unchanged (diff = 0). Ships no live mechanic (FR-012).

**Independent Test**: Test-only example channel + example mechanic influence outcomes while `resolver.ts`/`combat.ts` are unchanged; with no example data present, every outcome equals US1.

- [X] T008 [P] [US2] Additive-channel seam test in `tests/unit/resolver.seam.test.ts`: give combatants a second channel (e.g. `fire` attack + `fire` resist) and assert the generic `dealDamage` interprets it (summed per channel) with **zero** edits to `src/engine/resolver.ts` (SC-004); a combatant with only `physical` resolves identically to US1.
- [X] T009 [US2] Mechanic-registry + determinism seam test in `tests/unit/resolver.seam.test.ts`: register one declarative `CombatMechanic` + one `EffectHandler` via the `EffectRegistry`, assert it composes into the pipeline and changes the Outcome with resolver/fight-loop diff = 0 (SC-003/FR-011); a variance handler draws **only** from the threaded seeded `rng` (deterministic replay, FR-008); with no mechanic data, outcomes are byte-identical to US1 (Acceptance US2-4). (same file as T008 → sequential.)

**Checkpoint**: Principle XI extensibility is demonstrated and guaranteed by tests.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T010 [P] Full quality gate from repo root: `npm run typecheck`, `npm run lint`, `npm test` all green (SC-008); confirm the save schema is still **version 3** with no new persisted fields (SC-006).
- [X] T011 Update `.specify/memory/roadmap.md`: add the composable resolver to the Feature Ledger (e.g. `F-041`, spec 009) + a Decision Log entry, and refresh the Current State snapshot (engine description: combat now resolves through one composable pipeline; updated test count). Constitution quality gate (Development Workflow).

---

## Dependencies & Execution Order

- **Setup (T001)** → no deps; do first to lock the baseline.
- **Foundational (T002)** → depends on T001; **blocks US1 and US2**.
- **US1 (T003–T007)** → depends on T002. T003 (tests) first; T004→T005→T006 are sequential (T004/T005 same file `resolver.ts`; T006 depends on `resolve`); T007 verifies.
- **US2 (T008–T009)** → depends on the resolver + registry fold from US1 (T005). T008 then T009 (same test file).
- **Polish (T010–T011)** → after all desired stories complete.

### Within-file constraints (no [P] across these)

- T004, T005 edit the same `src/engine/resolver.ts` → sequential.
- T008, T009 edit the same `tests/unit/resolver.seam.test.ts` → sequential.

### Parallel Opportunities

- T003 (`resolver.test.ts`) is [P]: a different file from the foundational types, written before/while the resolver lands (TDD).
- T008 (`resolver.seam.test.ts`) is [P] relative to other files.
- T010 (verification) is [P] with T011 (docs) — different surfaces.

---

## Implementation Strategy

### MVP (User Story 1 only)

1. T001 baseline → T002 types → T003 failing parity tests → T004–T006 resolver + adapter → T007 green (existing tests unedited).
2. **STOP and VALIDATE**: players see no change; fight loop runs through `resolve`. This is shippable on its own.

### Incremental

3. US2 (T008–T009): prove extensibility in tests (no live mechanic).
4. Polish (T010–T011): full gate + ledger update.

---

## Notes

- This is a parity refactor: the strongest signal of success is **existing tests passing unedited** (SC-001).
- Keep `applyPunch`, `store.ts`, `stats.ts`, `skills.ts`, `encounters.ts`, and `rng.ts` **unchanged** (plan Structure Decision).
- No new runtime dependencies; no new save fields; save stays version 3 (Principles V, X).
- Build with the ponytail skill engaged (Principle X): smallest resolver that reproduces today, composable so the next mechanic is data; deliberate shortcuts carry `ponytail:` comments.
- The seeded `rng` is threaded but **draws nothing** this slice — drawing would advance the counter and break byte-identical parity.
