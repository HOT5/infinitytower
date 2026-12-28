# Implementation Plan: Tutorial Chapter Before Stone Age

**Branch**: `HOT5/tutorial-before-stone-age` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Add a **Tutorial** chapter of exactly 7 quests (GTNH "And So, It Begins" main quests, adapted/mocked) as the first chapter of the quest book, and re-point the two Stone Age root quests (`q-t0-sand`, `q-t0-clay`) from empty prerequisites to the tutorial's final quest so tutorial completion gates Stone Age. The entire feature is **content data**: 7 `QuestDef` entries prepended to `QUESTS` (chapter order derives from array order), two new workbench recipes (wooden pickaxe/axe), a wool yield added to the existing `field-scavenge` source, and the `build-furnace` recipe gate relaxed from the coke-oven fact to none. No engine change, no new event kinds, no save migration (`STEAM_SAVE_VERSION` stays 23 — old saves seed the new facts/resources losslessly via `createInitialSteamState` + `seedCatalogResources` merges).

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite — existing stack, no change.

**Primary Dependencies**: none new. Content is declarative data in `src/content/quest-book.ts` + `src/content/steam.ts` consumed by the existing generic engine (`src/engine/steam.ts`) and selectors (`src/state/steam-selectors.ts`).

**Storage**: localStorage save (`STEAM_SAVE_KEY`), schema v23 (`STEAM_SAVE_VERSION`, `src/engine/save/schema.ts:20`). **Stays unchanged** — no migration ships.

**Testing**: Vitest; suite runs in **CI only** (owner rule). Local gates: `npm run typecheck`, `npm run lint`.

**Target Platform**: browser (fixed 1280×720 viewport, Canvas 2D + React).

**Project Type**: single web app (`src/content` → `src/engine` → `src/state` → `src/ui`).

**Performance Goals**: unaffected — content-only diff; quest book renders from the same generic selectors.

**Constraints**:
- Exactly 7 tutorial quests, chapter listed first; linear prerequisite chain (FR-002/FR-003).
- Item counts halved from GTNH where applicable: flint 3→2, cobblestone 64→32, hunt 5→3, wool 6→3 (FR-005).
- Mock quests (leather/wool) use the existing `field-scavenge` source with Cotton-quest placeholder wording; no combat framing anywhere (FR-006/FR-010, Constitution XI).
- No new goal-event kinds; no Tinkers content; no code comments in implementation (owner rule).
- Visual delta (third sidebar chapter + shifted default selection) requires the `/frontend-design` gate and a fidelity check against `designs/quest-book.html` (FR-009, Constitution XII).
- Existing saves must load with zero data loss and no version bump (FR-007/SC-003).

**Scale/Scope**: 3 authored files (`quest-book.ts`, `steam.ts`, `steam-selectors.ts` labels), CI test touch-ups, no engine/UI-component code change expected.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 design (below).*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | Spec 176 exists; this plan follows the SDD flow on the feature branch. |
| II. Data-Driven Content | ✅ | 7 quests + 2 recipes + 1 yield key are pure data entries; zero engine edits. |
| III. Decimal Everywhere | ✅ | Quest targets are integers (event `target: number` per existing `GoalEvent` shape); all item quantities are `Decimal` via `d()` as today. No new native-number gameplay values. |
| IV. Deterministic Engine | ✅ | No engine code touched; no randomness introduced. |
| V. Save Compatibility | ✅ | **No migration, no version bump.** `deserializeSteamState` builds `base = createInitialSteamState(content)` (all goals false, all resources zero) and merges saved facts/inventory over it (`src/engine/save/migrate.ts:271`, `:204`), so new tutorial facts default false and new resources seed to zero in old saves. Saved facts are validated against `content.goals` — adding goals is additive-safe. Verified in research.md R4. |
| VI. Independent Slices | ✅ | US1 (tutorial playable) and US2 (gate re-point) are P1 and independently testable; US3 (sidebar fidelity) P2. |
| VII. Player-Respecting | ✅ | All objectives visible; locked quests name their gate via `requiredTitles` (existing behavior). |
| VIII. (retired) | ✅ | Ledger updated post-implementation per workflow gate 4. |
| IX. Model Tiering | ✅ | Implementation is content-data edits (Sonnet tier suffices); gates run locally by whoever implements. |
| X. Ponytail | ✅ | Reuse-first: existing sources/recipes/stations/glyphs; the whole feature is ~3 file edits. Ponytail skill active for implementation; `/ponytail-debt` after. **No code comments** (owner rule) — any `ponytail:` marker must be resolved pre-merge anyway. |
| XI. Composable Extraction / No Combat | ✅ | Mock quests are gather events on the existing `field-scavenge` source (click-count semantics, same as the Cotton quest precedent). No mob/hunt/combat wording in any title, description, reward or label. |
| XII. Frontend-Design Gate | ✅ (planned) | Sidebar gains a third chapter row and the default selection shifts — a visual/interactive delta even though no component code changes. `/frontend-design` runs **before** implementation; fidelity check vs `designs/quest-book.html` at review. |
| XIII. Power Allocation | ✅ | Unaffected; tutorial objectives are always visible, no timers. |

No violations → Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/176-tutorial-chapter/
├── plan.md              # This file
├── research.md          # Phase 0 findings (GTNH mapping, gather semantics, save-safety proof)
├── data-model.md        # Phase 1: the 7 quest entries + content deltas as data tables
├── quickstart.md        # Phase 1: manual validation scenarios
├── contracts/
│   └── quest-content.md # Quest entry contract: shape, invariants, validator rules
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── quest-book.ts    # MODIFY: prepend 7 Tutorial QuestDefs; re-point q-t0-sand/q-t0-clay prerequisites
│   └── steam.ts         # MODIFY: +wool/wooden-pickaxe/wooden-axe resources; field-scavenge +wool gain;
│                        #        +craft-wood-pick/+craft-wood-axe recipes; build-furnace gate → EMPTY;
│                        #        workbench allowedRecipeIds += the two new recipes
├── state/
│   └── steam-selectors.ts # MODIFY (display only): RESOURCE_NAMES + RECIPE_LABELS for the 3 resources / 2 recipes
├── engine/              # UNCHANGED (verified: gather/install/recipe events + fact seeding cover all 7 quests)
└── ui/
    └── components/QuestBook.tsx  # UNCHANGED expected — sidebar renders QUEST_CHAPTERS generically

tests/unit/
├── content/steam-content.test.ts  # CI: content validators must pass with tutorial included
└── steam/quest-book.test.ts       # CI: registry validation; quest-count/chapter assumptions if any
```

**Structure Decision**: single web app; content-only diff in the existing four-layer flow (`content/ → engine/ → state/ → ui/`). No new modules.

## Key Design Facts (verified against the code, see research.md)

1. **Chapter order is free**: `QUEST_CHAPTERS` (`quest-book.ts:377`) groups `QUESTS` by first appearance, and `QuestBook.tsx:75` defaults selection to `QUEST_CHAPTERS[0].goalIds[0]`. Prepending the Tutorial quests makes it first *and* makes "Where's the Flint?" the default selection with zero component changes.
2. **Gather events count clicks per source, not per item**: `bumpCounters` matches `event.sourceId` only (`engine/steam.ts:373-377`). Adding `wool: d(1)` to `field-scavenge.gain` (already multi-yield for cotton/leather/string) makes "scavenge wool ×3" = 3 scavenge clicks — exactly the Cotton-quest pattern (`q-t0-cotton` has two events on one source). No engine change.
3. **Install events already exist for both stations**: `build-workbench` (wood ×2, gate EMPTY) and `build-furnace` (stone ×8) bump `install` counters (`engine/steam.ts:411`). Quests 2 and 7 use `{kind:"install", stationId:"workbench"|"furnace", target:1}`. Relaxing `build-furnace.requirement` from `{fact q-t0-coke-oven}` to `EMPTY` is the only gate change; downstream furnace recipes keep `{installed furnace}` and quest chains keep their own fact gates, so Stone Age ordering is intact.
4. **Save-safety is structural**: old saves never contain unknown goal ids (they're additive), facts merge over a fully-seeded base, and `seedCatalogResources` zeroes new resources. `STEAM_SAVE_VERSION` stays 23.

## Implementation Phases

1. **Phase A — Content data** (ponytail active, no code comments):
   - `quest-book.ts`: prepend 7 `QuestDef`s (ids `q-tut-flint`, `q-tut-table`, `q-tut-tools`, `q-tut-stone`, `q-tut-leather`, `q-tut-wool`, `q-tut-fire`; chapter `"Tutorial"`; linear fact chain; exact wording in data-model.md) before `q-t0-sand`; re-point `q-t0-sand`/`q-t0-clay` prerequisites to `{kind:"fact", id:"q-tut-fire"}`.
   - `steam.ts`: resources `wool`, `wooden-pickaxe`, `wooden-axe`; `field-scavenge` gain `wool: d(1)`; recipes `craft-wood-pick` / `craft-wood-axe` (workbench, `wood: d(3)` input each, `durationTicks: 1`, requirement EMPTY); `build-furnace` requirement → EMPTY; workbench `allowedRecipeIds` += both new ids.
   - `steam-selectors.ts`: display labels only.
2. **Phase B — `/frontend-design` gate** before any UI-affecting verification: confirm the third sidebar row + shifted default selection against `designs/quest-book.html`; expected outcome is "no component change, generic rendering suffices" or a justified minimal delta.
3. **Phase C — Local gates + CI checks**: `npm run typecheck`, `npm run lint`; validators (`validateQuestRegistry`, `validateSteamContent`) pass with tutorial included; test-suite touch-ups (if CI tests assert quest counts/order) land in CI. No local test runs.
4. **Phase D — Wrap-up**: `/ponytail-debt`, Feature Ledger row, commit (no push — coordinator handles PR flow).

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Quest 5/6 counters pre-accumulate (field-scavenge clicks count toward all matching events even before the quest is Available) | Accepted, matches existing Cotton/gloves behavior and the spec's edge case "early installs/gathers still count when Available"; wording uses "Scavenge the field" targets, tolerant of pre-counting. |
| Relaxing `build-furnace` lets players build a furnace before the coke-oven quest | Intended (spec edge case); Stone Age order is quest-gated, and `make-charcoal`/smelts remain `installed:furnace`-gated as today. |
| CI tests hard-code QUESTS length/order or chapter lists | Phase C updates those assertions in the same PR; validators are the counting authority. |
| Sidebar with 4 rows breaks the approved mock layout | Phase B gate + fidelity check vs `designs/quest-book.html`; rows render from the same generic list, expected delta is only an extra row. |
| Old-save regression (unknown-goal throw) | Impossible by construction: goals are additive, and deserialize merges over a seeded base (research R4); persistence test assertion added in CI. |

## Complexity Tracking

No constitution violations — table intentionally empty.