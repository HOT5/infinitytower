# Implementation Plan: Constitution v1.6.0 Compliance Gates (Retroactive)

**Branch**: `011-constitution-v1-6` | **Date**: 2026-06-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-constitution-v16-gates/spec.md`

## Summary

Retroactive compliance pass that runs the two new v1.6.0 quality gates against the
files shipped by feature `010-skill-token-allocation`, applies the resulting changes,
and updates the Feature Ledger and Obsidian vault to record the evidence:

- **US1 / Gate 7 (Principle X)** — invoke `/ponytail-debt` over the 010 changed files,
  then resolve every `ponytail:` comment introduced by 010 by either (a) applying the
  simplification and deleting the comment or (b) promoting it to a tracked TODO with
  the original ceiling/upgrade-path text preserved.
- **US2 / Gate 8 (Principle XII)** — invoke `/frontend-design` for the three 010 UI
  surfaces (`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, `CharacterPanel.tsx`),
  capture the skill output verbatim in `design-notes.md` as the binding decision,
  then reflect each binding decision in the corresponding component (or annotate
  "already conformant — no change required" against the decision).
- **US3 / Audit trail** — append a gate-7/gate-8 cleared row to
  `.specify/memory/roadmap.md` for feature 010 and the matching note in the
  `kb/click-kb` vault citing `011-…` as the evidence link.

**Approach is process-only.** This feature changes no gameplay, no engine math, no
content data, no Decimal types, no save schema, and bumps no save version. The only
permitted code edits are (i) ponytail-debt-driven simplifications inside files
already touched by 010 and (ii) frontend-design-driven adjustments to the three
named UI components. The feature **IS** the gate run; gate-7 and gate-8 are
satisfied by executing this feature, not by ticking a box.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) — no version change.

**Primary Dependencies**: React 18, Vite 5, break_infinity.js 2 — no new
dependency added or removed. Tooling: ESLint, Vitest.

**Storage**: localStorage versioned saves at `CURRENT_SAVE_VERSION = 4` — unchanged;
no migration in this feature (Principle V is trivially satisfied because no schema
field changes).

**Testing**: Vitest. 174 existing tests must remain green; this feature adds tests
**only if** a ponytail-debt simplification introduces non-trivial logic that needs a
runnable check (per Principle X "non-trivial logic leaves the smallest runnable
check"). Trivial deletions/renames do not require new tests.

**Target Platform**: Web (Vite dev server + production build); no platform change.

**Project Type**: Single-project TS + React + Vite (existing layout).

**Performance Goals**: 60 fps UI maintained; no engine-tick changes contemplated.

**Constraints**:

- **In-scope file set** = the 17 source/test files changed by feature 010 (the
  source `src/**` and `tests/**` files in the diff `76aadfa~2..76aadfa`). Pre-existing
  `ponytail:` comments in feature-009 files (`src/engine/combat.ts`,
  `src/engine/resolver.ts`) are explicitly OUT OF SCOPE — feature 009 owns its own
  debt under its own ledger row (spec Assumptions).
- **No new gameplay**: any player-visible change MUST trace to a binding decision
  in `design-notes.md`.
- **Substantial visual redesigns** suggested by `/frontend-design` are captured as
  a follow-up spec (`012-…`) rather than expanded into this one (spec edge case).
- **Recursive gate**: any `ponytail:` comment introduced by this feature itself
  MUST be resolved before the feature closes (spec edge case).

**Scale/Scope**: ~17 source/test files reviewed; 1 known `ponytail:` comment in
scope (`src/engine/skills.ts:111`, the `settleSkills` clock clamp); 3 UI components
gated. Project is ~9k LOC across ~50 source files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see end).*

This feature is itself the v1.6.0 compliance pass; the table below confirms every
principle including the two new ones is satisfied by the plan itself.

| # | Principle | Status | Rationale |
|---|-----------|--------|-----------|
| I | Spec-Driven Development | ✅ PASS | Spec frozen (`spec.md` FR-001–FR-008, SC-001–SC-006, three prioritized stories). This plan precedes any code edit. |
| II | Data-Driven, Open-Ended Content | ✅ PASS | No content changes contemplated. If `/ponytail-debt` proposes a simplification in `src/content/skills.ts` or `src/content/tuning.ts`, the declarative shape MUST be preserved (skills remain authored entries; tuning remains shared constants). |
| III | Arbitrary-Precision Numbers Everywhere | ✅ PASS | No new gameplay math. Any ponytail-debt simplification touching `engine/` MUST keep `Decimal` for prices/levels/XP/bonuses; native `number` allowed only for token counts and UI formatting (unchanged from 010 plan). |
| IV | Deterministic, Seedable, Testable Engine | ✅ PASS | No engine logic change planned. The one known in-scope `ponytail:` (`engine/skills.ts:111`, `settleSkills` forward-only clock clamp) MUST keep the engine pure: `nowMs` stays a function argument, no `Date.now()` or `Math.random()` inside engine. Same save + same `nowMs` ⇒ identical state. |
| V | Save Compatibility & Versioned State | ✅ PASS | `CURRENT_SAVE_VERSION` stays at 4. No schema fields added, removed, or renamed. No migration written. |
| VI | Incremental, Independently-Shippable Slices | ✅ PASS | Three prioritized stories (US1 P1 ponytail-debt; US2 P1 frontend-design; US3 P3 ledger/vault). Each is independently testable per spec; US1 and US2 can ship in either order; US3 requires both. |
| VII | Player-Respecting Design | ✅ PASS | FR-006 mandates regression-free behaviour. No dark patterns introduced; no progress lost; the Skills market continues to allocate/remove/level/gate exactly as 010 specified. |
| VIII | Project Knowledge Lives in Obsidian | ✅ PASS | US3 explicitly updates `kb/click-kb` (work note for feature 010 + Key Decisions entry recording v1.6.0 retroactive compliance). `after_implement` hook `speckit.obsidian-mind.log-implement` is enabled and will capture closure. |
| IX | Model-Tiered Agent Delegation | ✅ PASS | This plan and the `/ponytail-debt` / `/frontend-design` skill runs are Opus-tier (judgment/orchestration). Mechanical text edits to roadmap, vault, and comments are Sonnet/Haiku-tier. Test execution and grep verification are Haiku-tier. |
| X | Ponytail — Lazy-by-Default Minimalism (incl. new `/ponytail-debt` rule) | ✅ PASS | The ponytail skill is engaged for every code-touching task (any ponytail-debt simplification, any frontend-design-driven UI tweak). **This feature IS the post-implementation `/ponytail-debt` run for feature 010** — it satisfies the new sub-rule by construction. Any `ponytail:` comment newly introduced by this feature (recursive case) MUST be resolved before close (spec edge case). |
| XI | Composable, Data-Driven Combat | ✅ PASS | No combat changes. Resolver pipeline, channel keying, ability/effect registry — all untouched. Ponytail-debt MUST NOT propose forking the resolver or special-casing a combatant. |
| XII | Frontend-Design Skill Gate (new) | ✅ PASS | **This feature IS the `/frontend-design` invocation for feature 010's UI surface** (US2 / FR-003/FR-004). The skill runs **before** any of the three components is edited; its output becomes the binding decision in `design-notes.md`. No UI code is written before the gate runs — the gate IS the first step of US2. |

**Result: PASS** — no violations; Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/011-constitution-v16-gates/
├── plan.md              # This file (/speckit.plan)
├── research.md          # Phase 0 — scope rules, triage policy, gate-execution order
├── data-model.md        # Phase 1 — minimal entity sheet (ponytail comment, design-notes, gate-row)
├── quickstart.md        # Phase 1 — validation steps mapping to SC-001..SC-006
├── design-notes.md      # Phase 2/implement — captured `/frontend-design` output (created by US2)
├── checklists/
│   └── requirements.md  # Spec quality checklist (complete)
└── tasks.md             # Phase 2 (/speckit.tasks — NOT created here)
```

> **No `contracts/` directory.** This feature exposes no new public API, CLI, save
> schema, content schema, or UI prop contract; it is a process/compliance pass. The
> binding "interface" added is `design-notes.md` (consumed by the three named
> components) — that artifact is captured at the feature-doc level above, not as a
> contract file. (Per `/speckit.plan` phase-1 rule: "Skip if project is purely
> internal".)

### Source Code (repository root)

In-scope files (the 010-changed set on which gates 7 and 8 run). All edits to these
files in this feature MUST trace to either a `/ponytail-debt` finding (US1) or a
`design-notes.md` binding decision (US2). Files not listed here are out of scope.

```text
src/
├── content/
│   ├── skills.ts          # 010-changed; in-scope for gate 7 (data shape preserved)
│   └── tuning.ts          # 010-changed; in-scope for gate 7
├── engine/
│   ├── actions.ts         # 010-changed; in-scope for gate 7
│   ├── model.ts           # 010-changed; in-scope for gate 7
│   ├── skills.ts          # 010-changed; in-scope for gate 7 — contains the one known
│   │                      #   `ponytail:` (settleSkills clock-clamp, L111). Resolution
│   │                      #   options analysed in research.md.
│   └── save/
│       ├── migrate.ts     # 010-changed; in-scope for gate 7
│       ├── schema.ts      # 010-changed; in-scope for gate 7 — version stays 4
│       └── storage.ts     # 010-changed; in-scope for gate 7
├── state/
│   └── store.ts           # 010-changed; in-scope for gate 7
└── ui/
    ├── App.tsx                          # 010-changed; in-scope for gate 7
    ├── components/
    │   ├── CharacterPanel.tsx           # 010-changed; in-scope for gates 7 AND 8
    │   ├── CompactPlayerStatus.tsx      # 010-changed; in-scope for gates 7 AND 8
    │   └── SkillsPanel.tsx              # 010-changed; in-scope for gates 7 AND 8
    └── screens/
        └── SkillsScreen.tsx             # 010-changed; in-scope for gate 7

tests/
├── smoke/
│   └── app.test.tsx       # 010-changed; in-scope for gate 7
└── unit/
    ├── migrate.test.ts    # 010-changed; in-scope for gate 7
    └── skills.test.ts     # 010-changed; in-scope for gate 7

# Out of scope (feature-009 debt, owned by that feature's ledger row):
#   src/engine/combat.ts        (1 ponytail: comment, line 151)
#   src/engine/resolver.ts      (2 ponytail: comments, lines 29 + 74)
```

Also updated by this feature (process/metadata only):

```text
.specify/memory/roadmap.md                # US3 — gate-7 + gate-8 row for feature 010
.github/copilot-instructions.md           # Agent context — SPECKIT block plan pointer
kb/click-kb/work/active/010-skill-token-allocation.md  # US3 — vault work note (created
                                                       #       if absent; references 011)
kb/click-kb/brain/Key Decisions.md        # US3 — ADR-lite row for v1.6.0 retroactive pass
```

**Structure Decision**: Existing single-project TS + React + Vite layout, no
directories added or moved. This is a compliance pass: code edits are constrained
to the in-scope set above, and every edit must trace to a recorded gate finding.

## Complexity Tracking

> No Constitution violations — no entries required.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Post-Design Constitution Re-Check

Re-evaluated after Phase 1 (`research.md`, `data-model.md`, `quickstart.md`):
**still PASS**. The design adds no dependency, touches no `Decimal` math, ships no
save migration, and writes no UI code before the `/frontend-design` gate runs. The
two new v1.6.0 sub-rules (gate 7 `/ponytail-debt`, gate 8 `/frontend-design`) are
satisfied by execution of this feature itself. No complexity to justify.
