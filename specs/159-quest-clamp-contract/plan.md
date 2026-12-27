# Implementation Plan: Quest Progress Clamping + Quest Contract Hardening

**Branch**: `169-quest-progress-clamp` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Fix the owner-reported quest-book overflow (objective bar/count unclamped past target) by making one shared renderer own all progress clamping, then harden the quest contract: replace the four scattered quest tables (GoalDef-only goals in `content/steam.ts`, `GOAL_TITLES` in `state/steam-selectors.ts`, `QUEST_COPY` + `QUEST_CHAPTERS` in `content/quest-book.ts`) with a single `QUESTS` registry whose objective labels are bound to their events, add a pure `validateQuestRegistry` following the existing `validateSteamContent` pattern, and migrate all 12 quests with byte-identical strings. Game-wide sweep: the proof-meter count labels on the Tower tab are the only other unclamped display; chapter counts, identification samples, and the manual/processor meters are safe by construction and get documented, not changed.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, Vite 5

**Primary Dependencies**: break_infinity.js (via `src/lib/decimal.ts` wrapper only), Vitest, ESLint

**Storage**: N/A for this feature — no save-format change (goal ids unchanged, so facts/counters in v21/v22 saves keep working)

**Testing**: Vitest (CI-only per owner policy); local gates: `npm run typecheck`, `npm run lint`

**Target Platform**: Desktop browser, fixed 1280×720 viewport with fit-to-window scaling; playtest at 1116 px and 390 px widths

**Project Type**: Web game (plain Canvas 2D + React), four-layer architecture `content/ → engine/ → state/ → ui/`

**Performance Goals**: N/A — render-time clamping only

**Constraints**: No code comments anywhere in the diff (owner rule); all in-game strings English; deterministic pure validators; no new dependencies; dependency direction `content/ → engine/ → state/ → ui/` must hold

**Scale/Scope**: 12 quests, 3 chapters, ~6 progress displays, 4 test files touched

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Spec-Driven**: spec at `specs/159-quest-clamp-contract/spec.md`; this plan + tasks follow the SDD flow. Owner-reported defect + schema widening both covered by spec. PASS
- **II. Data-Driven**: quests become one declarative registry (`QUESTS`) consumed by a generic validator and a generic renderer; adding a quest = one data entry. PASS
- **III. Decimal Everywhere**: quest counters/targets are UI-only integer counts (existing engine shape); proof output comparison already goes through Decimal in the engine. No new native-number gameplay math introduced. PASS
- **IV. Deterministic Engine**: `validateQuestRegistry` is pure, no clock/Random; label-bound objectives derive engine events deterministically (reference-shared proof event). PASS
- **V. Save Compatibility**: goal ids unchanged; no save-version bump, no migration. PASS
- **VI. Incremental Shippable Slices**: clamp fix and schema migration ship together on one branch/PR as the owner directed; each story in the spec is independently testable. PASS
- **VII. Player-Respecting**: no countdowns, no buried goals; completed state is visible and consistent with quest status vocabulary. PASS
- **VIII. (Retired)**: N/A.
- **IX. Model-Tiered Delegation**: no subagents dispatched for this item. PASS
- **X. Ponytail**: no new deps; reuse existing CSS vars and status colors; one small shared component instead of per-consumer math; deletion of three tables offsets the new registry. PASS
- **XI. Composable Extraction**: no combat code; hazards/mechanics untouched; quest rendering is presentation over pure selector output. PASS
- **XII. Frontend-Design Gate**: `/frontend-design` invoked before implementation (2026-12-27, earlier in this session). Design decision: defect fix inside the established quest-book design system — reuse Excalifont, existing panel geometry, `var(--green)` completed token matching the Completed status stamp; no new visual language. PASS
- **XIII. Power Allocation**: N/A — no power-system change. PASS

No violations; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/159-quest-clamp-contract/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── quest-registry.md
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks output
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── quest-book.ts    # MODIFIED: QuestDef/QuestObjective types, QUESTS registry (12 migrated quests),
│   │                    #   derived QUEST_CHAPTERS, questTitle(), validateQuestRegistry();
│   │                    #   QUEST_COPY/QUEST_CHAPTERS/GOAL_TITLES sources deleted; glyph art kept
│   └── steam.ts         # MODIFIED: goals derived from QUESTS (events = bound objective events, deduped by reference)
├── state/
│   └── steam-selectors.ts # MODIFIED: GOAL_TITLES deleted → questTitle(); QuestBookObjective gains label;
│      │                    #   selectQuestBook rows built from registry labels
│      └── (ProgressMeter import lives in ui, not here)
├── ui/
│   ├── components/
│   │   ├── ProgressMeter.tsx  # NEW: ProgressBar (clamped width + "Completed" label) + clampCurrent()
│   │   └── QuestBook.tsx      # MODIFIED: registry lookup for copy, objective.label, ProgressBar; no hand-rolled math
│   ├── screens/
│   │   └── SteamMvpScreen.tsx # MODIFIED: proof-meter labels/values clamped via clampCurrent
│   └── styles.css         # MODIFIED: .progress-count completed-state green token (no comments)
tests/
├── unit/steam/quest-book.test.ts        # MODIFIED: registry contract (bound labels, chapters derived, validation faults)
└── unit/content/steam-content.test.ts   # MODIFIED: validateQuestRegistry(QUESTS) === [] assertion
```

**Structure Decision**: Single-project web game layout unchanged. The registry lives in `content/quest-book.ts` (content layer, bottom of the dependency flow); `content/steam.ts` imports the registry at runtime while `quest-book.ts` imports only `GoalEvent`/`Requirement` **types** from `steam.ts` (`import type`, erased at compile time — no runtime cycle). The shared renderer lives in `ui/components/` so engine/state never import UI.

## Complexity Tracking

No constitution violations to justify.