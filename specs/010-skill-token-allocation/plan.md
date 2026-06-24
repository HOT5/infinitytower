# Implementation Plan: Skill Token Allocation & Stat Mastery

**Branch**: `010-skill-token-allocation` | **Date**: 2026-06-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-skill-token-allocation/spec.md`

## Summary

Rework combat skills from one-time, time-only attack unlocks (feature 006) into an **active token-allocation stat market**. Each skill becomes a **stat mastery** that grants a primary attribute (STR/AGI/INT) scaling with the skill's **level**, where the bonus **compounds geometrically** and folds through the existing attribute → derived-stat pipeline so the single Home **Attack** reflects all of it. A skill levels **only while it holds ≥1 allocated token**; tokens are bought with **Spirit Stones** on a per-skill escalating price curve (`base × growth^allocated`), level-gate **unlock chain** (skill *n+1* opens when skill *n* hits level 5), and **full LIFO refund** on removal (removing to 0 tokens pauses leveling but retains the earned level).

Technical approach: replace the wall-clock-derived skill level with **stored per-skill progress** (`tokens`, `level`, `xp`) that is **settled deterministically** against the already-persisted global `lastTick` whenever state advances (offline-inclusive, `nowMs` is an input — Constitution IV). All numbers stay `Decimal` (III). Skill definitions stay declarative content (II/XI). The save bumps **v3 → v4** with a forward migration that maps legacy `{skillId: epochMs}` entries to the new shape with no loss of protected progress (V). Engine-only change to the math; UI surfaces a market panel and keeps Home's single Attack action.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict)

**Primary Dependencies**: break_infinity.js (Decimal, via `src/lib/decimal.ts` only); React 18 + Vite 5 (UI shell only — no engine dependency)

**Storage**: Browser `localStorage`, single JSON save envelope; versioned schema with ordered migrations (bump `CURRENT_SAVE_VERSION` 3 → 4, add `migrateV3toV4`)

**Testing**: Vitest (`tests/unit/*`), pure-function unit tests; no DOM needed for engine math

**Target Platform**: Web (evergreen browsers), offline-capable single-player

**Project Type**: Single project (engine + content + state + UI under `src/`)

**Performance Goals**: Settle is O(#skills) per action and on load; no per-frame game loop. Offline catch-up is a single closed-form XP accrual + bounded level-up loop — instant for human-scale absences.

**Constraints**: Pure deterministic engine (no `Date.now()` / `Math.random()` inside `src/engine`; time is the `nowMs` input). No new runtime dependencies. Decimal for all gameplay math; native `number` only for UI display and content/position indices.

**Scale/Scope**: 5 launch skills (data-only to add more, SC-008). Touches `src/engine/{skills,model,stats,actions}.ts`, `src/engine/save/{schema,migrate}.ts`, `src/content/{skills,tuning}.ts`, `src/state/store.ts`, `src/ui/components/SkillsPanel.tsx` (+ status display), and `tests/unit/*`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see end).*

| # | Principle | Status | Rationale |
|---|-----------|--------|-----------|
| I | Spec-Driven Development | ✅ PASS | Spec frozen (FR-001–FR-020, SC-001–SC-010, A/A/A clarifications resolved); this plan precedes code. |
| II | Data-Driven, Open-Ended Content | ✅ PASS | Skill identity, base price, price growth, granted attribute, stat magnitude/growth, XP curve, token→rate scaling, and chain position are authored in `content/skills.ts`; shared curve constants in `content/tuning.ts`. Adding/retuning a skill is data-only (SC-008). |
| III | Arbitrary-Precision Numbers Everywhere | ✅ PASS | Prices, levels, XP, stat bonuses, total power are `Decimal` via `src/lib/decimal.ts`; native `number` only for token counts (indices), chain position, and UI formatting (FR-016). |
| IV | Deterministic, Seedable, Testable Engine | ✅ PASS | Level/XP are stored and settled from `(nowMs − lastTick)`; `nowMs` is a function argument — engine reads no clock, no RNG. Same save + same `now` ⇒ identical levels (FR-017, SC-010). |
| V | Save Compatibility & Versioned State | ✅ PASS | `CURRENT_SAVE_VERSION` 3 → 4 with `migrateV3toV4`; forward migration preserves Spirit Stones, character level, climb position, and previously-owned skills (FR-018, SC-009). |
| VI | Incremental, Independently-Shippable Slices | ✅ PASS | Five prioritized user stories (P1 stats-behind-one-Attack + buy/allocate, P2 leveling + chain, P3 respec); each independently testable and shippable. |
| VII | Player-Respecting Design | ✅ PASS | Full LIFO refund on token removal; removing tokens never lowers earned level; offline progress credited; no dark patterns or forced loss (FR-012/013/014). |
| VIII | Project Knowledge Lives in Obsidian | ✅ PASS | `after_plan` optional hook (`obsidian-mind.log-plan`) is surfaced post-plan; spec/plan decisions are the source for the vault entry at implement time. |
| IX | Model-Tiered Agent Delegation | ✅ PASS | Planning authored directly; implementation can delegate mechanical edits (content/tests) to cheaper tiers, reserving review for engine math. No constitutional impact. |
| X | Ponytail — Lazy-by-Default Minimalism | ✅ PASS | Reuses existing `deriveStats` pipeline, the persisted `lastTick` settle seam, the `xpRequired`-style curve, and the existing single Attack action. No new deps; smallest diff that satisfies the spec; shortcuts marked `ponytail:`. |
| XI | Composable, Data-Driven Combat | ✅ PASS | Skills feed the player's attributes/derived stats (one resolution path); no second attack action or per-skill ability. Skill stat bonus is a declarative content function consumed by the existing combat resolver (FR-003). |

**Result: PASS** — no violations; Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/010-skill-token-allocation/
├── plan.md              # This file (/speckit.plan)
├── research.md          # Phase 0 — formulas, determinism, migration decisions
├── data-model.md        # Phase 1 — content fields + per-skill progress entity
├── quickstart.md        # Phase 1 — validation scenarios mapped to SC-001..SC-010
├── contracts/
│   └── skill-market.md  # Phase 1 — pure function + formula surface (authoritative math)
├── checklists/
│   └── requirements.md  # Spec quality checklist (complete)
└── tasks.md             # Phase 2 (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── skills.ts          # CHANGED: new declarative fields (basePrice, priceGrowth, attribute,
│   │                      #          statAmount, statGrowth, xpBase, xpExponent, xpPerTokenPerMin)
│   └── tuning.ts          # CHANGED: shared skill defaults (e.g. unlockLevel = 5) if any
├── engine/
│   ├── model.ts           # CHANGED: rewrite CombatSkill interface; SkillProgress type;
│   │                      #          GameState.skills: Record<string, SkillProgress>
│   ├── skills.ts          # CHANGED (core): tokenPrice, allocateToken, removeToken, settleSkills,
│   │                      #          skillStatBonus, skillsAttributeBonus, effectiveAttributes,
│   │                      #          isSkillUnlocked; remove totalAttack/skillsAttackBonus additive line
│   ├── stats.ts           # UNCHANGED shape: deriveStats now fed effective (base+skill) attributes
│   ├── actions.ts         # CHANGED: settle on punch; applyAllocateToken / applyRemoveToken;
│   │                      #          replace applyBuySkill; total attack via effectiveAttributes
│   └── save/
│       ├── schema.ts      # CHANGED: CURRENT_SAVE_VERSION 4; serialize/deserialize SkillProgress
│       └── migrate.ts     # CHANGED: add migrateV3toV4; reconcile new skills shape
├── state/
│   └── store.ts           # CHANGED: actions allocateToken/removeToken (replace buySkill)
└── ui/
    ├── components/
    │   ├── SkillsPanel.tsx        # CHANGED: market UI (price, tokens, level, allocate/remove, lock)
    │   └── CompactPlayerStatus.tsx# CHANGED: Attack reads effective derived stats (skills folded in)
    └── screens/HomeScreen.tsx     # UNCHANGED: already exactly one Attack action (FR-003)

tests/
└── unit/
    ├── skills.test.ts     # REWRITTEN: price curve, allocate/remove+refund, settle/leveling,
    │                      #            token-scaled rate, chain unlock, stat-bonus compounding
    └── migrate.test.ts    # CHANGED/ADDED: v3→v4 mapping preserves protected progress (SC-009)
```

**Structure Decision**: Single-project layout (existing). The change is engine-centric: skill *math and state* move from a wall-clock derivation to stored-and-settled progress, while skill *definitions* stay declarative content and the UI gains a market panel. The single Attack action already exists; US1 only folds skill bonuses into attributes so the one derived Attack reflects them.

## Complexity Tracking

> No Constitution violations — no entries required.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Post-Design Constitution Re-Check

Re-evaluated after Phase 1 (data-model, contract, quickstart): **still PASS**. The design adds no new dependency, keeps the engine pure and Decimal-typed, stores only what determinism needs (`tokens`, `level`, `xp` settled against `lastTick`), keeps skills declarative (a new skill is one data entry), and ships a v3→v4 migration with no loss of protected progress. No new complexity to justify.
