# Implementation Plan: Cobblestone Item & GTNH Furnace Recipe

**Branch**: `HOT5/237-specify` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

The mine's `mine-stone` source yields a new **cobblestone** item instead of stone (source id,
tab, and pickaxe gate unchanged — quest counters are keyed by source id), the furnace build
cost becomes the GTNH 2.9.3 **3 flint + 6 cobblestone**, and a new declarative furnace
recipe **smelt-cobblestone** (1 cobblestone → 1 stone) keeps the five existing stone
consumers supplied. Everything rides existing seams: `furnaceFiringRecipes()` /
`furnaceSmeltables()` pick the new recipe up automatically (load list, heat/fuel accounting,
output-to-inventory), the content validator and admin catalog derive from the resource list,
and the Mine row / inventory / quest texts are label-level edits. **No engine edit, no save
migration** (`STEAM_SAVE_VERSION` stays 29 — the change is purely additive content). The
bulk of the work is the stale-test sweep (CI-only) and the quest/text rewordings.

Companion artifacts: [research.md](./research.md) (decisions R1–R9), [data-model.md](./data-model.md)
(exact table rows + test-ledger anchors), [contracts/content-schema.md](./contracts/content-schema.md)
(contract deltas), [quickstart.md](./quickstart.md) (validation guide).

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite

**Primary Dependencies**: none new. Reuses the existing content schema (`RecipeDef`,
`SourceDef`), the furnace firing-recipe seam (`src/engine/furnace.ts`), `ResourceIcon` /
`stockPixels` icon fallback, and the `Resource`/`Decimal` helpers already imported by the
touched files.

**Storage**: localStorage steam save — **untouched** (v29, lenient inventory map; missing
`cobblestone` reads 0). No migration ships.

**Testing**: Vitest, **CI-only per owner policy** — the implement step never runs the test
runner. New coverage + stale-assertion sweep enumerated in Implementation notes step 6.

**Target Platform**: web (fixed 1280×720 viewport).

**Project Type**: web game (React + Vite), four-layer content → engine → state → ui flow.

**Performance Goals**: none affected (one more load-list row, one more recipe row).

**Constraints**: no code comments in any shipped code (owner rule); no new engine seam
(Principle II/XI); `/frontend-design` gate before MinePanel edits (Principle XII — no
mockup required, content/text change); local gates typecheck + lint only.

**Scale/Scope**: 5 source files (content ×1, selectors ×1, UI ×2, icon table ×1) + quest
text ×1 file + 6 test files. Zero engine files touched.

## Constitution Check

*GATE: evaluated before Phase 0; re-checked after Phase 1 design below.*

- **I Spec-driven**: implements `specs/229-cobblestone-furnace/spec.md` (specify done); flow
  in order specify → plan → tasks → implement.
- **II Data-driven**: new item = one resource entry + one recipe entry + label/icon rows;
  zero resolver/loop edits — the furnace firing-recipe seam already absorbs it (R1).
- **III Decimal**: all new amounts go through `d()` in `src/content/steam.ts`; no native
  numbers for gameplay values.
- **IV Deterministic engine**: no engine edit; no RNG, no clock reads introduced.
- **V Save compatibility**: no schema change, no migration (v29); old saves load with
  cobblestone = 0 (R6).
- **VI Incremental slice**: US1 (cobblestone drops) is independently playable; US2/US3 ride
  the same data diff; US4/US5 are text/compat guarantees.
- **VII Player-respecting**: truthful objectives (reworded quests), blocker names the exact
  shortfall, no dark patterns.
- **VIII Retired**: no KB capture required.
- **IX Model tiering**: plan at dispatch tier; implement is Sonnet-tier against this plan;
  gate runs are CI/haiku-tier.
- **X Ponytail**: skill MUST be active for the implement task; the whole diff is rung-2
  reuse (existing seams, tables, helpers); `/ponytail-debt` runs after implement (no
  `ponytail:` comments expected).
- **XI Extraction/no-combat**: resolver untouched; no combat vocabulary; combat-regex smoke
  gate stays green.
- **XII Frontend-design gate**: MANDATORY before touching `MinePanel.tsx` (row label, icon
  swap, hint, button text = interactive surface). Icon art is a stock-style `stockPixels`
  entry (R8) — no `/pixelfx` scene/FX work. No mockup drove this change → no
  mockup-fidelity check.
- **XIII Power allocation**: untouched.

Re-check after Phase 1 design: **pass** — no violations; Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/229-cobblestone-furnace/
├── spec.md              # approved (specify step)
├── checklists/requirements.md
├── plan.md              # this file
├── research.md          # Phase 0 — decisions R1–R9
├── data-model.md        # Phase 1 — exact table rows + ledger anchors
├── quickstart.md        # Phase 1 — validation guide
├── contracts/
│   └── content-schema.md  # Phase 1 — contract deltas (content/save/economy/UI)
└── tasks.md             # /speckit-tasks output (not created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── steam.ts            # resources +cobblestone; mine-stone gain; build-furnace inputs;
│   │                       #   new smelt-cobblestone recipe (after fire-clay-bucket)
│   └── quest-book.ts       # text rewordings: q-tut-stone, q-t0-basic-processing,
│                           #   q-t0-upgrade (label/description/reward), q-tut-fire (description)
├── state/
│   └── steam-selectors.ts  # RESOURCE_NAMES +cobblestone; SOURCE_LABELS "Dig cobblestone";
│                           #   RECIPE_LABELS +smelt-cobblestone
└── ui/
    ├── screens/steam/MinePanel.tsx  # gain lookup, announcement, row icon+name, per-dig hint
    └── components/stockPixels.ts    # +cobblestone 8×8 icon entry

tests/unit/
├── steam/manual.test.ts        # toFurnace, mine-stone assertions, tutorial-flow reorder,
│                               #   new: build-furnace cost/blockers, cobblestone smelt 1:1
├── steam/fixtures.ts           # walkthrough: gravel ×12, craft-flint ×3, adjust-seed stone,
│                               #   WalkthroughAction +adjust member
├── steam/persistence.test.ts   # gather → cobblestone; v23 fixture re-seed; v29 clean load
├── content/steam-content.test.ts  # recipe-id list + smelt-cobblestone shape
├── ui/SteamMvpScreen.test.tsx     # hint/announcement/aria/inventory assertions
└── steam/quest-book.test.ts       # verify-only (titles/ids asserted, not labels)

NOT touched: src/engine/** (furnace.ts, steam.ts, veins.ts), src/content/validate.ts,
src/engine/save/** (schema v29, migrate), src/ui/components/FurnaceWorkbench.tsx,
InventoryGrid.tsx, AdminPanel.tsx, WorkshopPanel.tsx, PixelIcon.tsx, shared.ts.
```

**Structure Decision**: content/state/ui layers only — the engine seam absorbs the new
recipe with zero engine edits (research R1), which is the Principle II/XI success case.

## Implementation notes (for /speckit-tasks)

Work order — each step is independently reviewable; steps 1–3 are the data/UI diff, step 4
the test sweep, step 5 the gates, step 6 the closing chores.

1. **Skill gates first**: invoke `/frontend-design` (Principle XII — MinePanel row: icon
   swap to `ResourceIcon`, name, hint, button text; it owns the final visual call on the
   8×8-vs-mask style) and keep `ponytail` active for all code.

2. **Content data** (`src/content/steam.ts`) — exact rows in [data-model.md](./data-model.md):
   - `resources`: insert `"cobblestone"` after `"stone"`.
   - `sources` `mine-stone`: `gain: { cobblestone: d(1) }` (id/tab/requirement untouched).
   - `build-furnace`: inputs `{ flint: d(3), cobblestone: d(6) }`.
   - New recipe after the `fire-clay-bucket` entry:
     `{ id: "smelt-cobblestone", stationId: "furnace", inputs: { cobblestone: d(1) },
     outputs: { stone: d(1) }, durationTicks: 1,
     requirement: { kind: "installed", stationId: "furnace" } }`.

3. **Labels + icon + Mine row**:
   - `src/state/steam-selectors.ts`: `RESOURCE_NAMES` + `cobblestone: "Cobblestone"`;
     `SOURCE_LABELS["mine-stone"]` → `"Dig cobblestone"`; `RECIPE_LABELS` +
     `"smelt-cobblestone": "Smelt cobblestone"`. Leave `sourceVerb` "Collect" as is (R9).
   - `src/ui/components/stockPixels.ts`: add the `cobblestone` 8×8 entry (stone-grey
     palette family, irregular cobbles with dark seams; `gravel`/`dirt` as style reference).
   - `src/ui/screens/steam/MinePanel.tsx`: line 50 `gain["cobblestone"]`; line 52
     "Dug N cobblestone."; line 153 `<ResourceIcon id="cobblestone" /><b>Cobblestone</b>`
     (swap the now-unused `PixelIcon` import); line 156 "+1 Cobblestone per dig". Keep the
     "Loose stone" heading, all DOM ids, and the "Requires Flint pickaxe." gate text.
   - `src/content/quest-book.ts`: the four rewordings tabled in data-model.md — labels,
     descriptions, rewards only; ids, events, targets, titles, prerequisites untouched.

4. **Stale-test sweep** (CI-only; every assertion below was verified against current code):

   - `tests/unit/steam/manual.test.ts`:
     - `toFurnace()` (29–52): add gravel ×9 gather + `craft-flint` ×3 after the workbench;
       `build-furnace` then pays 3 flint + 6 cobblestone (the 12 `mine-stone` digs yield 12
       cobblestone ≥ 6). Keep the force-installed coke oven and the fact assertions.
     - "denies mine-stone without a pickaxe tier…" (94–102): `stock(denied.state, "stone")`
       → `"cobblestone"` = "0"; tiered dig → `stock(tiered.state, "cobblestone")` = "1"
       (stone stays "0" — assert both).
     - Tutorial-flow test (125–179) — honest reorder per research R7: gather wood **×7**
       (was ×5) and gravel **×12** (was ×3); after the workbench (120000) craft flint ×3,
       build the **furnace before the coke oven** (flint "0", cobblestone "6"), fuel it with
       wood (`setAllFurnaceFuel`), `loadFurnaceOre` cobblestone ×4 (cobblestone "2"),
       `startFurnace` (wood −2), advance ~4 ticks → stone "4", then `build-coke-oven`
       (stone "0", brick "46"), then `make-charcoal` (charcoal "2", wood "2"). Ledger
       anchors and the exact current-line deltas are in data-model.md; lines 138–140
       (wood/stone/gravel gathers), 146 (wood after bench), 161–162 (brick/stone after
       coke oven), 165–170 (furnace block moves before the coke oven and asserts
       flint/cobblestone instead of stone), 176 (wood) all shift accordingly.
     - New tests (FR-010): (a) `build-furnace` blocked "missing-input" at 2 flint + 6
       cobblestone and at 3 flint + 5 cobblestone, succeeds at exactly 3 + 6 consuming both
       (SC-002); (b) cobblestone smelt 1:1 — `loadFurnaceOre` cobblestone + `startFurnace`
       + advance → stone grows 1 per tick at the normal fuel cost (mirror the gold/ copper
       Furnace-Workbench tests, 342–390); (c) load-list/`furnaceSmeltables` shape:
       `cobblestone → { outputId: "stone", perUnit: 1, recipeId: "smelt-cobblestone" }`.
   - `tests/unit/steam/fixtures.ts` (minimal-ripple strategy, research R7 — **keep every
     existing timestamp**): gravel gather ×3 → **×12** at t=0; add `recipeBatches`-style
     `craft-flint` ×3 at ~135000–137000 (before `build-furnace` at 140000, which keeps its
     timestamp and now pays 3 flint + 6 cobblestone); extend the `WalkthroughAction` union
     with `{ kind: "adjust"; gain: Record<string, number>; spend: Record<string, number> }`
     (convert with `d()` inside `applyWalkthroughStep`) and add one step: `adjust` +12 stone
     at ~138000 (coke oven −4 at 139000, mortar −8 at 252000 — stone ends 0, flint: 3
     crafted −3 furnace +1 crafted −1 mortar = 0). The existing `craft-flint` ×1 at 251000
     stays (gravel remainder 3). All downstream steps/facts/ledgers byte-identical — that is
     the point: `budget.test.ts` (BASE_MS 637000: coal "9", copper "13", copperIngot "14",
     charcoal "54"), the persistence v23 fixture (140000), and the fixtures.ts setup helpers
     (632000/638000/652000/666000) keep their snapshots.
   - `tests/unit/steam/persistence.test.ts`:
     - 394–397: gather `mine-stone` → `stock(gathered.state, "cobblestone")` = "1" (keep a
       stone = "0" check).
     - v23 fixture (518–548): seed `stone: "8"` → `flint: "3", cobblestone: "6"`; line 531
       `stock(built, "stone")` = "0" → `stock(built, "flint")` = "0" (+ cobblestone "0").
       Timing (140000), migration expectations ([null] at 526, [null, null] at 539), and
       the charcoal-batch assertions are unchanged because the walkthrough keeps its
       timestamps (coke oven still installed at 139000).
     - New (FR-010 #4 / US5): a v29 envelope without a `cobblestone` inventory key loads
       cleanly and `stock(state, "cobblestone")` = "0" with inventory/machines/facts intact.
   - `tests/unit/content/steam-content.test.ts`: recipe-id list (142–173) — insert
     `"smelt-cobblestone"` between `"fire-clay-bucket"` and `"build-lathe"`; source-id list
     (124–141) unchanged (`mine-stone` stays); add a shape assertion for the new recipe
     (inputs/outputs/durationTicks 1/requirement installed-furnace); `runnable.size ===
     recipes.length` (226) and the validator-equality tests (215, 240–241) stay green
     (reachable via build-furnace; generic validation passes).
   - `tests/unit/ui/SteamMvpScreen.test.tsx`: 555–556 announcement "Dug 1 cobblestone.";
     602–612 test name + `aria-label`/`textContent` "Dig cobblestone" + inventory check on
     `cobblestone` (blocked dig grants nothing — "0"); 616–626 test name, hint "+1
     Cobblestone per dig", `inventory["cobblestone"]` "0"→"1"→"2", feedback "Dug 1
     cobblestone."; 566 describe name and 714 test name ("dig stone row" → "dig cobblestone
     row") — cosmetic renames. Line 60 "Loose stone" heading and 655 `gather-mine-stone`
     null-check stay as they are. Grep the file for any remaining `stone`/`Stone` assertion
     and update per the same pattern.
   - `tests/unit/steam/quest-book.test.ts`: verify-only — it asserts quest **ids/titles**
     (e.g. "Fire, Fire, Grandpa!" at 79–80) and event structure, none of which change. Grep
     for objective-label assertions; update only if any encode "Gather stone" (none found
     during planning).
   - `tests/unit/steam/admin-grant.test.ts`: verify-only — the catalog derives from
     `steamContent.resources`; no count assertions found during planning.

5. **Gates**: `npm run typecheck` then `npm run lint` (local authority). Tests are CI-only —
   do **not** invoke the test runner; the implement step reports the sweep as "pending CI".

6. **Closing chores** (after-implement flow): `/ponytail-debt` (no `ponytail:` comments
   expected — pure table/label edits), Feature Ledger update
   (`.specify/memory/roadmap.md`), `/web-game-playtest` on `npm run dev` per
   [quickstart.md](./quickstart.md) (Constitution XII gate list), then commit + push via
   `speckit.git.commit-push` (the after-implement hook owns this — the implement step itself
   does not commit unless the flow says so).

## Validation

Maps to quickstart.md; summary against the spec's Success Criteria:

- **SC-001** (cobblestone everywhere): data-model.md rows + MinePanel edits; playtest step 2.
- **SC-002** (exact furnace cost + blockers): new manual.test.ts cost/blocker tests;
  playtest step 3.
- **SC-003** (smelt 1:1, five consumers intact): new smelt test + unchanged stone-consuming
  recipes (FR-007); playtest step 4; mortar reachable end-to-end in the reordered
  manual.test.ts flow.
- **SC-004** (v29 saves survive): no migration in the diff (inspect), new persistence test,
  playtest step 7 / quickstart §4.
- **SC-005** (CI green): typecheck + lint locally; the swept/added tests are the CI
  authority.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| —         | —          | —                                   |