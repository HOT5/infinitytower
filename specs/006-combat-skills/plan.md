# Implementation Plan: Combat Skills (Passive Attack Skills)

**Branch**: `006-combat-skills` | **Date**: 2026-06-19 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the single Punch action with **Attack**, where damage is driven by the player's
**total attack** = base attack (STR×2) + the sum of owned combat-skill bonuses. Five attack
skills are authored as data; each is a one-time unlock bought with Spirit Stones, then
**passively refines at 1 level/min** with the bonus added additively. Refinement is derived
from elapsed wall-clock time (no game loop, offline-correct, O(1)); a per-skill
`refineRatePerMin` is reserved for a future rate-upgrade feature. No save migration
(pre-release / in development).

## Technical Context

**Language/Version**: TypeScript (strict), React + Vite (existing).
**Numbers**: `Decimal` via `src/lib/decimal.ts` for all attack math (Constitution III).
**Storage**: localStorage JSON save; `skills` added as a tolerant, defaulted field (no version bump).
**Testing**: Vitest. One focused unit test for skill level/bonus/total-attack + buy affordability.
**Project Type**: single web app (existing layered engine).

## Constitution Check

*GATE: must pass before and after design.*

- **I. Spec-Driven**: spec approved (`spec.md`, checklist all ✅) before code. ✅
- **II. Data-Driven Content**: the 5 skills are declarative `CombatSkill[]` data; adding a 6th is data-only (SC-007). No per-skill logic. ✅
- **III. Decimal Everywhere**: total attack, bonuses, and cost checks use `Decimal`; elapsed minutes (bounded by playtime) is the only native number, lifted to Decimal for the bonus. ✅
- **IV. Deterministic Pure Engine**: skill level is a pure function of `(nowMs − unlockedAtMs)`; `nowMs` is an input (no clock read in engine). No RNG involved. ✅
- **V. Save Compatibility**: `skills` defaults to `{}` for saves lacking it; `reconcileWithContent` drops unknown skill ids. Dev-only: no migration step (FR-015). ✅
- **VI. Incremental Slices**: US1 (Attack/additive) and US2 (buy) are an MVP; US3 (passive refine) layers on. ✅
- **VII. Player-Respecting**: no dark patterns; offline refine benefits the player. ✅
- **VIII. Obsidian Vault**: update `kb/click-kb` work note + decisions on completion. ⏳ (post-implementation gate)
- **IX. Model-Tiered Delegation**: orchestrated directly; no sub-agent escalation needed for a contained change. ✅
- **X. Ponytail (NON-NEGOTIABLE)**: skill loaded (`full`). Laziest scalable design: pure time-derivation (no game loop, no accrual, no migration), additive sum, smallest diff to `resolvePunch` (one attack param). One runnable self-check left behind. `ponytail:` notes on the wall-clock ceiling and cosmetic refresh. ✅

No violations → Complexity Tracking empty.

## Project Structure

```text
src/
├── content/skills.ts        # NEW: 5 CombatSkill entries (data)
├── content/index.ts         # wire skills into content
├── engine/model.ts          # CombatSkill type; GameContent.skills; GameState.skills
├── engine/skills.ts         # NEW: skillLevel/skillBonus/totalAttack/buySkill (pure)
├── engine/combat.ts         # resolvePunch takes total attack
├── engine/actions.ts        # applyPunch(nowMs) uses totalAttack; applyBuySkill
├── engine/state.ts          # seed skills: {}
├── engine/save/{schema,migrate}.ts  # (de)serialize + reconcile skills (no migration)
├── state/store.ts           # buySkill action + 1s cosmetic refresh
└── ui/...                   # Attack label, total-attack display, SkillsPanel

tests/unit/skills.test.ts     # NEW: level/bonus/total + buy affordability
```

**Structure Decision**: extend the existing layered engine; no new layers.

## Phases

1. Engine/data: model, content, `engine/skills.ts`, combat threading, state seed.
2. State/save: store action + refresh, schema (de)serialize + reconcile.
3. UI: Attack button + total-attack display + SkillsPanel.
4. Verify: `npm run typecheck && npm run lint && npm test`.

## Complexity Tracking

None — no constitution violations.
