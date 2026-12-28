# Implementation Plan: Tier 0 (Stone Age) Quest Chain

**Branch**: `HOT5/add-stone-age-quests` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the quest book's onboarding content with the GTNH-derived Tier 0 "Stone Age" chapter: 24 new `q-t0-*` quests placed **first** in `QUESTS`, the 8 Handwork/Metallurgy quests and the `craft-stone-pick` recipe deleted (functions replaced per the spec's mapping table), and the 4 Steam Power quests kept after Stone Age with prerequisites re-pointed from `q-bronze` to `q-t0-bronze`. All new gameplay content is **declarative data** in `src/content/` (resources, gather sources, machines, recipes) plus quest registry entries — zero engine changes except the pure steam save migration **v22 → v23** that strips the 8 removed goal ids' facts/counters and preserves everything else losslessly. Simplified single-step pickaxes (flint 3 + wood 2; copper-ingot 3 + wood 2) gate the mine sources via quest facts. UI delta is minimal: hide the Objectives section for zero-objective milestone quests, and the 24-row ledger must scroll inside the existing panel — both under the `/frontend-design` gate with the FR-018 mockup fidelity check.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: No new dependencies. Content uses the existing `Decimal` wrapper (`src/lib/decimal.ts`, break_infinity.js) for every quantity.

**Storage**: localStorage versioned JSON saves. Steam save: `STEAM_SAVE_KEY`, version bumps **22 → 23** (`STEAM_SAVE_VERSION` in `src/engine/save/schema.ts`). Coal save (v21) untouched.

**Testing**: Vitest — CI-only runs per owner policy; local gates are `typecheck` + `lint` only. Existing suites to extend: `tests/unit/content/steam-content.test.ts`, `tests/unit/content/quest-book.test.ts` (under `tests/unit/steam/quest-book.test.ts`), `tests/unit/steam/persistence.test.ts`, smoke test (combat-regex gate).

**Target Platform**: Browser (desktop-first 1280×720 fixed viewport, fit-to-window scaling); responsive widths 1440 / 959 / 470 / 365 per FR-018.

**Project Type**: Single web app — layered `content/ → engine/ → state/ → ui/` (dependencies downward only).

**Performance Goals**: No new runtime cost concerns — 24 extra registry rows render through existing selectors; content validators are load-time and linear.

**Constraints**: Zero code comments in the diff (FR-019 owner rule, supersedes the `ponytail:` marker convention for this feature); no Tinkers' Construct content; no vending/market/coin system; no powered machines beyond existing scope; no engine-event or requirement-kind additions; vein-side (coal-era) content untouched.

**Scale/Scope**: +24 quests, +1 chapter, ~24 new resources, 6 new sources, 4 new machines, ~24 new recipes, 1 save migration, ~6 small UI/validation touch points.

## Constitution Check

*GATE: Passed before Phase 0; re-checked after Phase 1 — no violations, no Complexity Tracking entries.*

| Principle | Compliance |
|---|---|
| I. Spec-Driven | Spec 034 revision 1 approved on this branch; plan → tasks → implement follows. |
| II. Data-Driven | Every addition is a data entry (quest, resource, source, machine, recipe) consumed by the existing generic engine/validators. No resolver or mining-loop edits. The only engine-file change is a pure save migration function. |
| III. Decimal Everywhere | All new inputs/outputs/gains via `d()` from `src/lib/decimal.ts`. No native `number` for gameplay quantities (goal targets are batch counts — integers by existing `GoalEvent` contract, not gameplay quantities). |
| IV. Deterministic Engine | No engine math changes; migration is a pure lossless transform; no RNG usage added. |
| V. Save Compatibility | Breaking change (8 goal ids removed) ships forward migration v22 → v23; `loadGame`/`loadSteamGame` never throw to the UI; corrupt-save behavior unchanged. |
| VI. Incremental Slices | P1 registry+UI, P2 full chain, P3 pickaxe gates + migration — each independently testable (spec stories). |
| VII. Player-Respecting | No dark patterns; all objectives visible from frame one; honest progress via existing `ProgressBar`. |
| VIII. (RETIRED) | Feature Ledger updated post-implementation per workflow. |
| IX. Model-Tiered Delegation | Implementation routing: Sonnet tier for content/registry/migration code; Haiku tier for gate commands (typecheck/lint); Opus tier for review. |
| X. Ponytail | Implementation runs with ponytail active. **Documented owner override (FR-019)**: zero code comments for this diff — no `ponytail:` markers are written, so `/ponytail-debt` after implementation is a verified no-op. Reuse-first: existing `build-workbench`/`build-furnace` install patterns, existing `any[fact, legacy]` gate shape, existing quest/goal derivation — no new abstractions. |
| XI. Composable Extraction | No combat vocabulary; new gather sources ride the existing steam gather pipeline; no resolver changes. |
| XII. Skill Gates | `/frontend-design` invoked **before** any UI code (FR-017); `/web-game-playtest` before declaring the build verified; `/game-sfx` not applicable (no audio changes). |
| XIII. Power Allocation | Unchanged — no power consumers added; Tier 0 machines are hand/batch stations; goals always visible, no countdowns. |

## Project Structure

### Documentation (this feature)

```text
specs/034-stone-age-quests/
├── spec.md              # approved (revision 1)
├── plan.md              # this file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── quest-registry.md
│   ├── steam-content.md
│   └── save-migration-v22-v23.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── quest-book.ts        # MODIFY: +24 Stone Age quests first, -8 cleared quests,
│   │                        #   Steam Power prereqs re-pointed to q-t0-bronze
│   └── steam.ts             # MODIFY: +resources, +sources (incl. field-scavenge mock),
│                            #   +4 machines, +~24 recipes, gate map rewired,
│                            #   craft-stone-pick deleted, allowedRecipeIds updated
├── engine/
│   └── save/
│       ├── schema.ts        # MODIFY: STEAM_SAVE_VERSION 22 -> 23
│       └── migrate.ts       # MODIFY: resumeSteamSave v22 branch (strip removed goal
│                            #   facts/counters), carriedStockFromLegacy accepts v22
├── ui/
│   └── components/
│       └── QuestBook.tsx    # MODIFY: hide Objectives section for zero-objective quests;
│                            #   verify 24-row ledger scroll (frontend-design gate)
tests/
├── unit/content/steam-content.test.ts   # extend: validators [] for new content
├── unit/steam/quest-book.test.ts        # extend: registry order/counts, milestones
├── unit/steam/persistence.test.ts       # extend: v22 -> v23 migration losslessness
└── smoke/                               # combat-regex gate stays green
```

Untouched (verified invariants): `src/engine/steam.ts`, `src/content/veins.ts`, `src/state/*` selectors (no shape change), `designs/` (read-only reference).

**Structure Decision**: Single web app, existing layering. Content is data-only; the sole engine change is the pure migration; UI delta is two small edits inside `QuestBook.tsx`.

## Implementation sequencing (phases, for /speckit-tasks)

1. **P1 — Registry & content data** (FR-001..FR-014, FR-016): quest registry rewrite + steam content additions + gate map + `craft-stone-pick` deletion; validators must return `[]`. Data-only, no UI code before the gate.
2. **P2 — Save migration** (FR-015, US4): `STEAM_SAVE_VERSION` 23, `resumeSteamSave` v22 branch, carry-over version relaxation; persistence tests.
3. **P3 — UI delta** (FR-005 objectives hiding, FR-017/FR-018): `/frontend-design` gate first, then `QuestBook.tsx` edits + scroll verification at reference widths.
4. **P4 — Verification**: gates (typecheck, lint), CI test suite, `/web-game-playtest` fresh-profile chain walk + v22 save load, `/ponytail-debt` (no-op under FR-019), Feature Ledger update.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.