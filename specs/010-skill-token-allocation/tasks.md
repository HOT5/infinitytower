---
description: "Task list for 010-skill-token-allocation"
---

# Tasks: Skill Token Allocation & Stat Mastery

**Input**: Design documents from `/specs/010-skill-token-allocation/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/skill-market.md](./contracts/skill-market.md), [quickstart.md](./quickstart.md)

**Tests**: INCLUDED. Justified by Constitution IV (deterministic, testable engine), the existing `tests/unit/` suite, and `quickstart.md` (unit validation is the primary acceptance path). Tests are focused unit cases added to the existing files — no new framework, no per-function suites (Constitution X).

**Organization**: Tasks grouped by user story. This is an engine rewrite of an existing system, so the new data model + persistence (Foundational) is a hard compile/persistence prerequisite that blocks all stories; each story then adds its behavior, UI affordance, and a focused test, keeping the suite green at every checkpoint.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US5 maps to the spec's user stories
- All paths are repository-root relative (single project: `src/`, `tests/`)

---

## Phase 1: Setup

**Purpose**: Capture a clean baseline before the rework so any regression is visible.

- [X] T001 Run `npx vitest run` and `npx tsc --noEmit` from repo root; confirm green baseline and note current `tests/unit/skills.test.ts` + `tests/unit/migrate.test.ts` pass (these are rewritten below).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Replace the skill data model, math core, and persistence so the project compiles and saves/loads the new shape. **No user story can begin until this phase completes.**

**⚠️ CRITICAL**: This phase contains the cohesive `engine/skills.ts` rewrite + type/data/save changes. It is intentionally one block because splitting a single ~120-line engine module and its callers across five phases would break compilation at every step (Constitution X — smallest coherent diff).

- [X] T002 Rewrite the skill type surface in `src/engine/model.ts`: replace `CombatSkill` fields with `{ id, name, attribute: AttributeKey, statAmount, statGrowth, basePrice, priceGrowth, xpBase, xpExponent, xpPerTokenPerMin }`; add `interface SkillProgress { tokens: number; level: Decimal; xp: Decimal }`; change `GameState.skills` to `Record<string, SkillProgress>`; add `skillUnlockLevel: number` to `TuningConfig`. (Keep `GameContent.skills?: CombatSkill[]`.)
- [X] T003 [P] Author the new declarative skill data in `src/content/skills.ts` (per `contracts/skill-market.md` §Tuning: distinct `basePrice` per skill, `priceGrowth`, `attribute`, `statAmount`, `statGrowth`, `xpBase`, `xpExponent`, `xpPerTokenPerMin`) and add `skillUnlockLevel: 5` to `src/content/tuning.ts`.
- [X] T004 Rewrite `src/engine/skills.ts` shared read-only primitives and remove the old API (`skillLevel`/`skillBonus`/`skillsAttackBonus`/`buySkill` and the old `totalAttack`): add `tokenPrice(skill, allocated)`, `skillLevelOf(state, skill)`, `skillStatBonus(skill, level)` (geometric sum, 0 at level 0), `skillsAttributeBonus(state, content)`, `effectiveAttributes(state, content)`, `totalAttack(state, content, nowMs)` (= `deriveStats(effectiveAttributes).attack`), and `isSkillUnlocked(state, content, index)`. (Mutations `allocateToken`/`removeToken`/`settleSkills` are added by their stories.)
- [X] T005 Rewire callers to compile against the new API: in `src/engine/actions.ts` remove `applyBuySkill` and keep `applyPunch` using the new `totalAttack`; in `src/state/store.ts` remove the `buySkill` action + type; in `src/ui/screens/SkillsScreen.tsx` and `src/ui/components/SkillsPanel.tsx` drop `onBuySkill` and render each skill read-only (name, level, current stat bonus, next-token price) using the new content fields; in `src/ui/App.tsx` remove the `buySkill` dispatch.
- [X] T006 Update `src/engine/save/schema.ts`: bump `CURRENT_SAVE_VERSION` to `4`; serialize/deserialize `skills` as `Record<string, { tokens: number; level: string; xp: string }>` (Decimals as strings) with a tolerant `deserializeSkills` that drops malformed entries.
- [X] T007 Add `migrateV3toV4` to `src/engine/save/migrate.ts` (register `3: migrateV3toV4` in `MIGRATIONS`): map legacy `skills: Record<string, number>` (`id → epochMs`) to `Record<string, SkillProgress>` with each owned id → `{ tokens: 0, level: "0", xp: "0" }`; update `reconcileWithContent` to drop unknown ids under the new shape and pass `lastTick` through.
- [X] T008 [P] Rewrite `tests/unit/skills.test.ts` to cover the Foundational primitives: `tokenPrice` first token = `basePrice` and strictly increasing; `skillStatBonus` geometric sum with `0` at level 0; `effectiveAttributes`/`totalAttack` = base when no skills (SC-001); `isSkillUnlocked` index-0 true, others gated on prev level ≥ 5. (Story phases append their cases to this file.)
- [X] T009 [P] Add a v3→v4 case to `tests/unit/migrate.test.ts`: a v3 save (`skills: { "iron-body": 1700000000000 }`, plus Spirit Stones / player level / position) migrates to v4 preserving all protected progress and mapping the owned id to a level-0 `SkillProgress` (SC-009).

**Checkpoint**: `npx tsc --noEmit` clean and `npx vitest run` green. The app compiles, persists, and migrates the new model; skills display read-only (no allocation yet).

---

## Phase 3: User Story 1 - Skills are stats behind one Attack (Priority: P1) 🎯 MVP

**Goal**: A skill's stat bonus (from its level) folds into the player's attributes so the single Home **Attack** reflects it; no second combat action.

**Independent Test**: Inject a skill with a known `level` into state; its `skillStatBonus` equals the authored geometric-sum function, the player's Attack reflects the combined total, and Home exposes exactly one Attack action.

- [X] T010 [US1] Fold skill bonuses into the shown power: update `src/ui/components/CompactPlayerStatus.tsx` and `src/ui/components/CharacterPanel.tsx` to derive Attack from `effectiveAttributes(state, content)` (base + skill bonuses) instead of base attributes alone; remove the separate additive "Your Attack" line; confirm `src/ui/components/CombatView.tsx` still renders exactly one **Attack** button (FR-003).
- [X] T011 [P] [US1] Append cases to `tests/unit/skills.test.ts`: `skillStatBonus` non-zero and compounding for level ≥ 1; `totalAttack` with one leveled skill exceeds base and equals `deriveStats(effectiveAttributes).attack`; no-skill state Attack == base (SC-001).

**Checkpoint**: Leveled skills visibly increase the single Attack; a skill-free character is unchanged.

---

## Phase 4: User Story 2 - Buy and allocate skill tokens (Priority: P1)

**Goal**: Spend Spirit Stones to allocate tokens into a skill on a per-skill escalating price curve; reject unaffordable allocations.

**Independent Test**: With enough Spirit Stones, allocate a token → cost deducted, token count rises; next token costs strictly more; a second skill has a different base price; an unaffordable allocation is rejected with no state change.

- [X] T012 [US2] Add `allocateToken(state, content, skillId, nowMs)` to `src/engine/skills.ts` (per contract §6): resolve skill (identity if unknown); price = `tokenPrice(skill, tokens)`; reject (identity) when `spiritStones < price`; else deduct and set `skills[id] = { tokens: tokens+1, level, xp }` (defaulting a fresh entry to `{ tokens:0, level:0, xp:0 }`).
- [X] T013 [US2] Add `applyAllocateToken` to `src/engine/actions.ts`, an `{ type: "allocateToken"; skillId }` action to `src/state/store.ts` (dispatching with `Date.now()`), and wire the dispatch through `src/ui/screens/SkillsScreen.tsx`.
- [X] T014 [US2] Update `src/ui/components/SkillsPanel.tsx`: show each unlocked skill's allocated-token count and next-token price with an **Allocate** button disabled when `spiritStones < price`.
- [X] T015 [P] [US2] Append cases to `tests/unit/skills.test.ts`: first token costs `basePrice`; successive `tokenPrice` strictly increasing; two skills have different base prices; exact-affordability succeeds; insufficient stones → `=== state` (SC-002, SC-003, SC-007).

**Checkpoint**: Tokens can be bought into unlocked skills; prices escalate; unaffordable buys are rejected.

---

## Phase 5: User Story 3 - Allocated skills level up passively (Priority: P2)

**Goal**: A skill with ≥1 token banks XP over elapsed real time (offline-inclusive) and levels up; more tokens → faster; zero tokens → paused.

**Independent Test**: Allocate tokens, advance `nowMs` → level/bonus rise; a higher-token skill levels faster than a lower-token one over equal time; a zero-token skill never changes; replay at the same `nowMs` is identical.

- [X] T016 [US3] Add `skillXpRequired(skill, level)`, `skillXpRate(skill, tokens)`, and `settleSkills(state, content, nowMs)` to `src/engine/skills.ts` (per contract §3–4): bank `xp += rate × (nowMs−lastTick)/60000` for skills with `tokens ≥ 1`, multi-level `while xp ≥ skillXpRequired(level)` loop, then set `lastTick = nowMs`; pure and deterministic in `nowMs`.
- [X] T017 [US3] Wire `settleSkills` into every state-advancing entry point: call it at the start of `applyPunch` in `src/engine/actions.ts` and inside `allocateToken` (before reading `tokens`) in `src/engine/skills.ts`, and on load in `src/engine/save/storage.ts` (settle `loadGame` output against `nowMs`) so an offline span is credited.
- [X] T018 [P] [US3] Append cases to `tests/unit/skills.test.ts`: a 1-token skill gains levels across elapsed `nowMs`; a 2-token skill gains ~2× XP over the same span; a 0-token skill is unchanged; a single long span crosses multiple levels; settling the same state at the same `nowMs` twice is identical (SC-004, SC-010).

**Checkpoint**: Allocation drives leveling at a token-scaled rate, offline-inclusive and deterministic.

---

## Phase 6: User Story 4 - Skills unlock as a progression chain (Priority: P2)

**Goal**: Skill *n+1* is locked until skill *n* reaches level 5; the first skill is always available.

**Independent Test**: The second skill cannot be allocated while the first is below level 5; once the first reaches level 5 (including via a single offline catch-up), the second becomes allocatable.

- [X] T019 [US4] Extend `allocateToken` in `src/engine/skills.ts` to reject (identity) when `!isSkillUnlocked(state, content, index)`, reading the settled level so an offline crossing of level 5 unlocks immediately on the next interaction.
- [X] T020 [US4] Update `src/ui/components/SkillsPanel.tsx` to render locked skills with their unlock hint ("Unlocks at {prev} Lv 5") and no Allocate control until unlocked.
- [X] T021 [P] [US4] Append cases to `tests/unit/skills.test.ts`: allocating into skill 2 while skill 1 < level 5 → `=== state`; after skill 1 reaches level 5 (settle across the threshold) skill 2 allocates successfully (SC-005).

**Checkpoint**: The chain gate blocks/opens the next skill exactly at the previous skill's level 5.

---

## Phase 7: User Story 5 - Remove tokens to pause and re-allocate (Priority: P3)

**Goal**: Remove a token (full LIFO refund), pausing leveling at zero tokens while retaining the earned level; re-allocating resumes.

**Independent Test**: Remove a token → count drops and Spirit Stones refunded; remove to zero → no XP over elapsed time, level retained; re-allocate → leveling resumes.

- [X] T022 [US5] Add `removeToken(state, content, skillId, nowMs)` to `src/engine/skills.ts` (per contract §6): no-op (identity) when `tokens === 0`; else `settleSkills` first, then `tokens−1`, refund `tokenPrice(skill, tokens−1)` to `spiritStones` (LIFO), leaving `level`/`xp` unchanged (FR-014).
- [X] T023 [US5] Add `applyRemoveToken` to `src/engine/actions.ts`, a `{ type: "removeToken"; skillId }` action to `src/state/store.ts`, and a **Remove** button (shown when `tokens ≥ 1`) in `src/ui/components/SkillsPanel.tsx` wired through `src/ui/screens/SkillsScreen.tsx`.
- [X] T024 [P] [US5] Append cases to `tests/unit/skills.test.ts`: remove drops the count and refunds the exact last-token price (allocate→remove returns Spirit Stones to the prior amount); removing to zero pauses leveling (no XP over elapsed `nowMs`) with level retained; re-allocating resumes leveling (SC-006).

**Checkpoint**: All five stories functional; respec is non-destructive and player-respecting.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T025 [P] Prove SC-008 (data-only extensibility) in `tests/unit/skills.test.ts` or `tests/unit/content.test.ts`: add a temporary 6th skill fixture and assert it prices, levels, and chains via the generic engine with no engine edit.
- [X] T026 [P] Update `.specify/memory/roadmap.md`: bump the save-version line to 4 and add the 010 feature ledger entry (implement-time quality gate).
- [X] T027 Run `quickstart.md` validation end-to-end: `npx tsc --noEmit`, `npx vitest run` (all green), then `npm run dev` and manually confirm one Attack on Home, the Skills market (allocate/remove/lock), and that a pre-feature v3 save loads with no visible loss.
- [X] T028 Final regression sweep: run the full `npx vitest run` and fix any fallout in adjacent suites (`tests/unit/actions.test.ts`, `tests/unit/content.test.ts`, `tests/unit/stats.test.ts`) caused by the new skill shape.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001)**: none.
- **Foundational (T002–T009)**: depends on Setup. **Blocks all user stories.** Internal order: T002 → T003 → T004 → T005; T002 → T006 → T007; T004 → T008; T007 → T009.
- **User stories (Phase 3–7)**: all depend on Foundational. US1, US2 (both P1) are independent of each other. US3 depends on US2 (settle is wired into `allocateToken`). US4 depends on US2 (extends `allocateToken`). US5 depends on US2 (allocate→remove flow) and uses US3's `settleSkills`.
- **Polish (T025–T028)**: depends on all targeted stories complete.

### Within each story

- Engine function → action/store wiring → UI → test (test is [P], different file).

### Parallel opportunities

- Foundational: T003, T008, T009 are [P] once their deps are met (different files).
- Each story's test task ([P]) runs alongside that story's UI task (different files).
- If staffed in parallel after Foundational: US1 and US2 can proceed simultaneously; US3/US4/US5 follow US2.

---

## Parallel Example: Foundational

```bash
# After T002 (model) lands, these touch different files:
Task T003: Author new skill data in src/content/skills.ts + tuning.ts
# After T004 (engine) and T007 (migrate) land:
Task T008: Rewrite tests/unit/skills.test.ts for the new primitives
Task T009: Add the v3→v4 case to tests/unit/migrate.test.ts
```

## Parallel Example: User Story 2

```bash
# T014 (SkillsPanel UI) and T015 (tests) touch different files:
Task T014: Allocate button + price/count in src/ui/components/SkillsPanel.tsx
Task T015: Price-curve + rejection cases in tests/unit/skills.test.ts
```

---

## Implementation Strategy

### MVP (smallest shippable)

1. Phase 1 Setup → Phase 2 Foundational (compiles, persists, migrates).
2. Phase 3 US1 → **STOP and VALIDATE**: leveled skills feed the single Attack; no regression for a skill-free character (SC-001).
3. Phase 4 US2 → the first real Spirit Stones sink (allocate on an escalating curve). This is the first genuinely playable market.

### Incremental delivery

US1 (stats fold) → US2 (market) → US3 (leveling) → US4 (chain) → US5 (respec). Each phase keeps `tsc` clean and `vitest` green and is independently testable via its appended `skills.test.ts` cases plus the UI affordance.

### Notes

- `[P]` = different files, no unfinished dependency.
- Every non-trivial engine function lands with at least one runnable assertion (Constitution X/IV); trivial one-liners do not.
- Stories extend `allocateToken` in sequence (US2 affordability → US3 settle-first → US4 unlock-gate); keep each addition a small, ordered diff.
- Commit after each task or logical group; keep the suite green at every checkpoint.
