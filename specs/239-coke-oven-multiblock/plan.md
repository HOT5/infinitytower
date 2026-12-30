# Implementation Plan: 1:1 GT Coke Oven Multiblock

**Branch**: `239-coke-oven-multiblock` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the abstracted coke-oven build (8 generic bricks + 4 stone) with the GTNH 2.9.3
Coke Oven multiblock (id 7, 3×3×3, tier 1) as a data-driven assembly: craft the full
dreamcraft brick chain (paper → blank pattern → wooden brick form → 3 clay + 5 sand → 3
unfired bricks → furnace-fired bricks), craft the three structure parts (controller: 8
bricks + furnace-installed requirement; 24 casings: 4 bricks each; hatch: 6 bricks + hopper
+ chest + bronze fluid pipe), and assemble via the existing `buildRecipe`/`installsStationId`
seam. Every dependency becomes a real in-game item (14 new resources) with dataset-faithful
recipes; hand tools become held-but-not-consumed recipe ingredients via one new generic
`RecipeDef.tools` field. Owner decisions are folded in: D1 (quest order/visibility kept;
`q-t0-copper-sky` re-wired off `q-t0-coke-fuel` to the sand/clay gathering quests), D8
(GTNH 1:1 yields — wood → 1 charcoal + creosote, with `q-t0-coke-fuel` text and fuel-economy
ripple fixes), FR-021 companion quest skipped, and the marked deviations stand (craftable
knife, chest wood ×8, paper stays wood-pulp, unfired brick sand ×5).

Two spec errata were found during research and are handled without re-asking (research
R7/R8): the Key Entities "38 fired bricks" note mis-arithmetic (true assembly cost is
**110** fired bricks — 8 + 24×4 + 6); US1 scenario 1's "knife consumed" wording conflicts
with normative FR-016 (knife is a non-consumed tool, per GTNH `craftingToolKnife` semantics
and US1 scenario 2 itself). The FRs are implemented as written; errata are flagged in the
worker report for a spec-note follow-up.

Save compatibility needs **no version bump and no migration** (research R6): the change is
additive, `seedCatalogResources` covers new resources on old saves, no goals are removed,
and no serialized batch can reference a removed recipe. `STEAM_SAVE_VERSION` stays 30.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Node via npm scripts

**Primary Dependencies**: React 18; break_infinity.js through the sole wrapper
`src/lib/decimal.ts`; Vitest. No new dependencies (ponytail rung 4 — nothing here needs one).

**Storage**: localStorage saves — `STEAM_SAVE_KEY`, envelope v30 (`STEAM_SAVE_VERSION`,
unchanged by this feature; lenient resume path covers v27–v30)

**Testing**: Vitest unit tests under `tests/unit/` (content + steam suites). Tests run in
CI only per owner standing rule; local gates are typecheck + lint.

**Target Platform**: Browser — fixed 1280×720 landscape viewport with fit-to-window scaling;
Steam Age MVP screen (`SteamMvpScreen`) is the routed surface

**Project Type**: Web idle/incremental game; four-layer dependency flow
`content/ → engine/ → state/ → ui/` (dependencies point downward only)

**Performance Goals**: 60 fps UI; engine tick decoupled from render (unchanged — no tick
math is added; the tool check is O(tools) per recipe start)

**Constraints**: Constitution v3.1.1 I–XIII: data-driven content (II), Decimal everywhere
(III), deterministic pure engine (IV), save compatibility (V/IX), no combat anywhere (XI),
skill gates before UI work (XII), ponytail minimalism (X), goals always visible (XIII).
GTNH facts only from the committed gtnh-recipe-browser datasets (data rule).

**Scale/Scope**: +14 resources, 15 new recipe entries, 1 changed recipe (`make-charcoal`),
1 removed recipe (`craft-coke-oven-brick`), 3 quest edits, 1 engine seam field (`tools`) +
possession check, ~10 selector/label/UI touch points, ~6 existing test files updated + new
checks. No new screens, no new machines, no new utilities.

## Constitution Check

*GATE: Evaluated before Phase 0 (research) and re-checked after Phase 1 (design). Result: PASS.*

| Principle | Status | How this plan complies |
|---|---|---|
| I. Spec-Driven Development | PASS | Spec 239 committed (0d9bf5d); this plan follows `constitution → spec → plan → tasks → implement`. No implementation code in the plan step. |
| II. Data-Driven Content | PASS | All items/recipes/quests are declarative entries in `src/content/steam.ts` + `quest-book.ts`. The only engine touch is one generic optional `RecipeDef.tools` field + a possession check in the shared `applyStartRecipe` path — no per-recipe branches, no resolver fork. |
| III. Decimal Everywhere | PASS | Every amount authored via `d()`; no native `number` for gameplay quantities. Quest targets are counts (existing convention: `target: number` in `GoalEvent`). |
| IV. Deterministic Engine | PASS | Tool check is pure and clock-free; no RNG, no `Math.random`/`Date.now` added; state shape unchanged. |
| V. Save Compatibility | PASS | No breaking state change → no bump (research R6 justifies: additive resources seeded on load, no goal removal, no batch referencing removed recipes). `loadGame()` never throws (existing invariant kept). |
| VI. Incremental Slices | PASS | Story order P1 (brick chain → multiblock build) is a viable increment before P2 (oven yields + quest re-wiring); each story independently testable per spec. |
| VII. Player-Respecting Design | PASS | No dark patterns; honest Have/Need rows; objectives always visible (D1 keeps quest visible early; materials are the only gate). |
| VIII. (RETIRED) | N/A | Knowledge captured in Feature Ledger + this feature's spec/plan/tasks. |
| IX. Model-Tiered Delegation | PASS | Implementation units (content data, engine seam, selectors/UI, tests) route to Sonnet tier; orchestration/review stays Opus per the default matrix. |
| X. Ponytail Minimalism | PASS | Ponytail skill active for all implementation tasks; reuse of `toolRecipe`/`buildRecipe` helpers, existing tool-row UI, existing blocker rendering; no new dependency; `/ponytail-debt` run after implementation resolves every `ponytail:` comment. |
| XI. Composable Extraction / No Combat | PASS | Extraction pipeline untouched; zero combat code — new UI strings (labels, blocker notes) stay clear of the combat-regex gate words. |
| XII. Skill Gates | PASS (gates scheduled) | UI-surface changes (labels, tool rows, icons) → `/frontend-design` before any component/CSS work; code-drawn sprite pixels → `/pixelfx` or `/pixelorama` if bespoke icons are added; playable-build verification → `/web-game-playtest`; no sound changes planned (`/game-sfx` not needed). |
| XIII. Power Allocated, Not Authored Countdowns | PASS | Coke oven stays a manual station (no utility demand); no timers/deadlines; goal visibility unchanged. |

Gate failures: none. Complexity Tracking: not required (no violations).

## Project Structure

### Documentation (this feature)

```text
specs/239-coke-oven-multiblock/
├── spec.md                  # committed 0d9bf5d (input)
├── checklists/requirements.md
├── plan.md                  # This file (/speckit-plan output)
├── research.md              # Phase 0 output (R1–R14 decisions)
├── data-model.md            # Phase 1 output (entities, recipe table, ledger)
├── contracts/steam-content.md  # Phase 1 output (C1–C5 contracts)
├── quickstart.md            # Phase 1 output (validation scenarios V1–V6)
└── tasks.md                 # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── steam.ts             # +14 resources; +15 recipes; make-charcoal 1:1 (D8);
│   │                        #   build-coke-oven assembly (id reused); remove
│   │                        #   craft-coke-oven-brick; RecipeDef.tools field
│   ├── quest-book.ts        # q-t0-coke-oven objectives/text; q-t0-coke-fuel text (D8);
│   │                        #   q-t0-copper-sky prerequisite re-wiring (D1)
│   └── validate.ts          # tools: known-resource check
├── engine/
│   └── steam.ts             # applyStartRecipe: tool possession check → missing-input
├── state/
│   └── steam-selectors.ts   # RESOURCE_NAMES +14; RECIPE_LABELS refresh; recipeAction
│                            #   tool blocker; steamRecipeVerb alloy- rule
└── ui/
    ├── components/Production.tsx        # tool rows (via /frontend-design gate)
    ├── components/PixelIcon.tsx / stockPixels.ts  # icon aliases/pixels (via pixel gate)
    └── screens/steam/WorkshopPanel.tsx  # pass recipe tools into ProductionRow
tests/
└── unit/
    ├── content/steam-content.test.ts    # recipe-id list, facts row, SC-002 fidelity, tools
    └── steam/
        ├── fixtures.ts                  # walkthrough re-order (new chain before oven)
        ├── manual.test.ts               # coke-oven opening schedule; charcoal ×2 → ×1
        ├── budget.test.ts               # charcoal stock expectation
        ├── quest-book.test.ts           # facts row for q-t0-coke-oven objective 0
        ├── persistence.test.ts          # old-envelope load; oven keeps working
        └── (new checks)                 # tool persistence; assembly rejection; re-wiring
```

**Structure Decision**: Single web project (existing layout). The feature touches all four
layers but adds no directories: content entries (II), one generic engine seam (R1), selector
labels/blockers, and gated UI polish. Dormant dirs (`dormant/`, `designs/`) untouched.

## Implementation Notes (for /speckit-tasks)

1. **Order**: content data first (resources/recipes/quests), then engine seam, then
   selectors/labels, then gated UI, then tests — each story independently testable (VI).
2. **Gates before code**: `/frontend-design` before any UI-surface edit (XII); ponytail
   active while writing code (X); `/ponytail-debt` + Feature Ledger update after implement.
3. **Tests are CI-run** (owner rule): workers verify locally with typecheck + lint only;
   fixture/test updates are written but executed by CI.
4. **Errata handling**: implement FRs as written; do not "fix" the 38-brick prose in code —
   the ledger in data-model.md §4 (110 bricks / 37 crafts) is authoritative for quest
   targets and fixtures. Spec-note correction is a follow-up decision for the owner.
5. **Data rule**: any recipe/quest fact re-verification during tasks uses the committed
   gtnh-recipe-browser datasets; if the REST API is used (`npm run api`), stop the server
   and confirm port 8787 is clear before finishing.
6. **Naming**: recipe ids follow existing patterns (`craft-*`, `fire-*`, `alloy-*`,
   `build-*`); `build-coke-oven` id is reused deliberately (install-jump and label plumbing
   stay intact — research R9).

## Complexity Tracking

> No Constitution Check violations — this section is intentionally empty.