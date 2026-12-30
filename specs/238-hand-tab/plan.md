# Implementation Plan: Gathering Screen "Hand" Tab — Friendly Animal Units

**Branch**: `HOT5/238-specify` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

The Gathering screen gains a third location tab **Hand** listing the six peaceful animals
(cow, pig, sheep, chicken, slime, bat) from the owner-sanctioned research note. Each animal
is a regular gather source (`hand-<animal>`, `tab: "Hand"`, ungated) whose new optional
`drops` table — `{resource, min, max, chance}` entries authored as content data — resolves
per hit through one small pure branch in the existing `applyGather`, using the repo's
seeded-RNG helpers (`nextRng` chance roll + `rollDecimal` amount roll). Seven new resources
(rawBeef, rawPorkchop, rawMutton, rawChicken, feathers, egg, slimeball) register like every
other resource (inventory, name filter, admin catalog, export all derive from the lists);
leather/wool are reused. Threading `rng: RngState` through `SteamState` **requires** the
steam save bump 29 → 30 — the spec's "reuse persisted state" branch is infeasible because
`counters` deserialize strictly rejects non-quest keys (research R3) — shipped as the
cheapest migration shape in the repo (v29 joins the accepted chain; missing `rng`
defaults). The UI is a Forest-pattern `HandPanel` (title → scene strip → six CompactAction
rows), a third rail plate with index-based wrap-around keyboard nav, 13 new `stockPixels`
icons + one `pixelMasks.hand` rail mask, and the combat-gate panel list extended to Hand.
No combat anywhere; no new quest; the stale-test sweep is part of the diff (CI-only).

Companion artifacts: [research.md](./research.md) (decisions R1–R9), [data-model.md](./data-model.md)
(exact drop tables, save delta, copy table, test-ledger anchors), [contracts/content-schema.md](./contracts/content-schema.md)
(contract deltas across content/engine/save/UI/tests), [quickstart.md](./quickstart.md)
(validation guide).

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite

**Primary Dependencies**: none new. Reuses `src/engine/rng.ts` (`createRng`/`nextRng`/
`rollDecimal` — the house seeded-PRNG helpers), the `SourceDef`/gather seam
(`src/engine/steam.ts`), `CompactAction`/`PixelIcon`/`ResourceIcon`/`stockPixels` UI
primitives, and the `LOCATIONS`/tab plumbing in `src/ui/screens/steam/shared.ts`.

**Storage**: localStorage steam save — **bump 29 → 30** (`STEAM_SAVE_VERSION`), new
`SteamState.rng: RngState` field; forward migration = v29 accepted in `resumeSteamSave`
with `deserializeSteamState` defaulting a missing `rng` (lossless; old saves seed the seven
new resources at 0 via `seedCatalogResources`). Coal v21 / vein v4 untouched.

**Testing**: Vitest, **CI-only per owner policy** — the implement step never runs the test
runner. New coverage (`tests/unit/steam/hand-drops.test.ts`) + stale-assertion sweep
enumerated in Implementation notes step 8 (anchors in data-model.md).

**Target Platform**: web (fixed 1280×720 viewport).

**Project Type**: web game (React + Vite), four-layer content → engine → state → ui flow.

**Performance Goals**: negligible — six extra rows, one static icon strip, one rng field.

**Constraints**: no code comments in any shipped code (owner rule — this overrides the
ponytail `ponytail:` comment marker; any deliberate shortcut is recorded here instead);
npm only (never pnpm); `/frontend-design` gate binding before component code
(Principle XII — consulted at plan time, re-invoke at implement); `/web-game-playtest`
before declaring the build verified; local gates typecheck + lint only.

**Scale/Scope**: 8 source files (content ×1, validator ×1, engine ×2, save ×2, selectors
×1) + 6 UI files (shared, ForestPanel, SteamMvpScreen, new HandPanel, stockPixels,
PixelIcon) + 1 CSS rule + ~7 test files. Artifacts stay uncommitted on `HOT5/238-specify`
(the after-implement hook commits).

## Constitution Check

*GATE: evaluated before Phase 0; re-checked after Phase 1 design below.*

- **I Spec-driven**: implements `specs/238-hand-tab/spec.md` (specify done); flow in order
  specify → plan → tasks → implement.
- **II Data-driven**: the six animals are six `sources` rows + drop entries; adding a
  future animal or changing a chance is a data edit, never a resolver edit (FR-004).
- **III Decimal**: drop min/max are authored `Decimal`s; gained amounts are whole
  `Decimal`s via `rollDecimal` + `addOutputs`; chances are bounded ratio constants (like
  `paidTicks`), not unbounded quantities.
- **IV Deterministic engine**: one seeded `RngState` threaded through `SteamState`
  (Constitution XI's "seeded PRNG threaded through state"); rolls are pure functions of
  `(state.rng, source.drops)`; no `Math.random()`, no clock read under `src/engine/`
  (FR-005, SC-002).
- **V Save compatibility**: version bumps 29 → 30 with a lossless forward migration
  (v29 accepted, missing `rng` defaults, malformed → slot-protected recovery); `loadGame`
  never throws to the UI; coal/vein saves untouched (FR-012, SC-003).
- **VI Incremental slice**: US1 (tab + hits + drops) is independently playable; US2 is
  the determinism/bounds contract; US3/US4 are the resource-registration and
  compat/keyboard guarantees riding the same diff.
- **VII Player-respecting**: zero-drop hits announce a clear nothing-result (never a dead
  button); the bat row reads as valid, not broken; ungated baseline units.
- **VIII Retired**: no KB capture required.
- **IX Model-tiered delegation**: plan at dispatch tier; implement against this plan;
  gates run CI/haiku-tier.
- **X Ponytail**: skill MUST be active for the implement task; the diff climbs the ladder
  (rng helpers, CompactAction, stockPixels, LOCATIONS plumbing all reused — research
  R1-R7); `/ponytail-debt` runs after implement. No `ponytail:` comments (owner rule
  forbids code comments); the one ceiling — static icon strip vs animated scene — is
  recorded in research R6 with its upgrade path.
- **XI Extraction/no-combat**: `applyGather` gains one pure probabilistic branch — no
  resolver fork, no combat vocabulary anywhere; the smoke combat-regex gate is extended
  to the Hand panel (FR-010, SC-005).
- **XII Frontend-design gate**: MANDATORY. Consulted at plan time (scene approach R6,
  icon approach R7, copy table in data-model.md); the binding re-invocation happens at
  implement **before any component code** — the gate owns final pixel strings, strip
  styling, and copy polish. No `/pixelfx` or `/pixelorama` work (no code-drawn animated
  scene this item).
- **XIII Power allocation**: untouched.

Re-check after Phase 1 design: **pass** — no violations; Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/238-hand-tab/
├── spec.md              # approved (specify step)
├── checklists/requirements.md
├── plan.md              # this file
├── research.md          # Phase 0 — decisions R1–R9
├── data-model.md        # Phase 1 — exact tables + copy + test ledger
├── quickstart.md        # Phase 1 — validation guide
├── contracts/
│   └── content-schema.md  # Phase 1 — contract deltas (content/engine/save/UI/tests)
└── tasks.md             # /speckit-tasks output (not created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── steam.ts           # + DropEntry type; SourceDef += drops?/toughness?; resources += 7;
│   │                      #   sources += hand-cow…hand-bat (data-model.md rows)
│   └── validate.ts        # source-loop drops checks (known resource, bounds, chance range,
│                          #   gain/drops exclusivity, toughness integer)
├── engine/
│   ├── model.ts           # SteamState += rng: RngState
│   ├── steam.ts           # createInitialSteamState seeds rng; applyGather drops branch
│   │                      #   (nextRng chance + rollDecimal amount — pure, seeded)
│   └── save/
│       ├── schema.ts      # STEAM_SAVE_VERSION 30; SerializedSteamState += rng; serializeSteam
│       └── migrate.ts     # resumeSteamSave accepts 29; deserializeSteamState parse-or-default rng
├── state/
│   └── steam-selectors.ts # SteamTabId/STEAM_TAB_LABELS += hand; RESOURCE_NAMES += 7;
│                          #   SOURCE_LABELS += 6
└── ui/
    ├── screens/steam/
    │   ├── shared.ts      # LOCATIONS += { id: "hand", label: "Hand" }
    │   ├── ForestPanel.tsx# rail keydown → index-based wrap-around nav over LOCATIONS
    │   ├── HandPanel.tsx  # NEW — Forest-order panel; six CompactAction rows from content;
    │   │                  #   direct dispatch; announcement from transition.gain
    │   └── (SteamMvpScreen.tsx — one level up: SOURCE_TABS += "hand"; setTab membership
    │       test; render HandPanel in ForestPanel's children slot)
    └── components/
        ├── stockPixels.ts # + 13 icon entries (six animals, seven resources)
        ├── PixelIcon.tsx  # + pixelMasks.hand (12-row rail icon)
        └── (production.css/styles.css — one .scene-surface hand-strip rule)

tests/
├── unit/steam/hand-drops.test.ts      # NEW — bounds/determinism/bat/egg/round-trip
├── unit/content/steam-content.test.ts # source-id list += 6; drops-shape assertions
├── unit/steam/persistence.test.ts     # version literal 30; v29-no-rng load; v30 rng round-trip
├── unit/ui/SteamMvpScreen.test.tsx    # rail keyboard (3 locations + wrap); Hand rows
├── unit/steam/resource-names.test.ts  # extend: every resource resolves a display name
└── smoke/app.test.tsx                 # VEIN_PANEL_IDS += "hand"

NOT touched: src/engine/{furnace,utility,legacy,vein,power,rng,inventory}.ts,
src/content/quest-book.ts, src/content/{mining,veins}.ts, src/engine/save/storage.ts,
InventoryGrid.tsx, ResourceIcon.tsx, CompactAction.tsx, AdminPanel.tsx, WorkshopPanel.tsx,
PowerPanel.tsx, TowerPanel.tsx, ForestScene.tsx, VeinField.tsx, coal engine/state/UI.
```

**Structure Decision**: content + engine-seam + UI, one new panel file. The gather-source
seam and the seeded-RNG helpers absorb the mechanic (research R1/R2) — the only engine
edits are the `rng` field, its seeding, and one pure branch in `applyGather`; the only
save edits are the version bump and the parse-or-default read.

## Implementation notes (for /speckit-tasks)

Work order — each step is independently reviewable; steps 2–6 are the data/engine/save
diff, step 7 the UI diff, step 8 the test sweep, step 9 the gates, step 10 the chores.

1. **Skill gates first**: re-invoke `/frontend-design` (Principle XII — binding before any
   component code; plan-time consultation is recorded in research R4–R8 and the
   data-model.md copy table, but the gate owns the final pixel strings, strip styling, and
   copy) and keep `ponytail` active for all code. No `/pixelfx`, `/pixelorama`, or
   `/game-sfx` work in this item (no animated scene, no new sound design asked for).

2. **Content data** (`src/content/steam.ts`) — exact rows in data-model.md:
   - `DropEntry` interface (`resource`, `min: Decimal`, `max: Decimal`, `chance: number`).
   - `SourceDef` += optional `drops?: readonly DropEntry[]` and `toughness?: number`.
   - `resources`: append the seven ids after `"wool"`.
   - `sources`: append the six `hand-*` rows after `"spring-water"` — `tab: "Hand"`,
     `gain: {}`, `requirement: EMPTY`, drops per the table (chicken rawChicken 0–1 @0.75
     stays flagged as the note's range-less approximation), toughness per the note.

3. **Validator** (`src/content/validate.ts`): in the source loop, when `drops` is present —
   gain map must be empty; each entry's resource ∈ `resources`; `min`/`max` finite ≥ 0 with
   `min.lte(max)`; `chance` finite in `(0, 1]`; `toughness` (when present) integer ≥ 1.
   `validateSteamContent(steamContent)` must stay `[]`.

4. **Engine** (`src/engine/model.ts`, `src/engine/steam.ts`):
   - `SteamState` += `rng: RngState`; `createInitialSteamState` += `rng: createRng(\`steam-${nowMs}\`)`.
   - `applyGather`: when `source.drops !== undefined`, roll one pure helper (in `steam.ts`,
     reusing `nextRng` + `rollDecimal` from `./rng`): per entry a chance roll
     (`value < chance`), then the amount roll; accumulate one `AmountMap`; write the
     advanced rng back; gains land via the existing `addOutputs`. The fixed-gain path,
     `bumpCounters` (gather events by source id), and `settleFacts` are unchanged.
   - No `Math.random()`, no clock reads; the helper is pure and total.

5. **Save** (`src/engine/save/schema.ts`, `src/engine/save/migrate.ts`):
   - `STEAM_SAVE_VERSION` = 30; `SerializedSteamState` += `rng: SerializedRngState`;
     `serializeSteam` += `rng: { ...state.rng }`.
   - `resumeSteamSave`: accepted chain becomes `STEAM_SAVE_VERSION || 29 || 28 || 27`.
   - `deserializeSteamState`: `rng` absent → keep the base default (`"steam-0"`); present →
     `parseRng` strict (throws route to the existing slot-protected recovery). Everything
     else byte-identical — the migration is the defaulting read (research R3).

6. **Selectors** (`src/state/steam-selectors.ts`): `SteamTabId` += `"hand"`;
   `STEAM_TAB_LABELS` += `hand: "Hand"`; `RESOURCE_NAMES` += the seven display names;
   `SOURCE_LABELS` += the six "Hit the …" labels. No other selector change (`sourceVerb`,
   `controlTab`, `sourceTab`, `steamInputJumpTarget` adapt or stay inert by construction).

7. **UI**:
   - `steam/shared.ts`: `LOCATIONS` += `{ id: "hand", label: "Hand" }` (after Mine).
   - `ForestPanel.tsx`: rail `onKeyDown` becomes index-based over `LOCATIONS` with
     wrap-around (Home → first, End → last, arrows cycle — matches the top rail); the
     `LOCATIONS.map` render needs no change.
   - `SteamMvpScreen.tsx`: `SOURCE_TABS` += `"hand"`; `setTab`'s location branch becomes a
     `LOCATIONS` membership test; import + render `<HandPanel tab announce result message />`
     in ForestPanel's children slot (next to `MinePanel`).
   - **new** `steam/HandPanel.tsx` (research R5/R6): `section#hand` (tabpanel,
     `aria-labelledby="tab-hand"`, `hidden={tab !== "hand"}`, `data-requirements="M01 M02"`)
     → `h2.screen-title` "Hand" → active-only `div.scene-surface` icon strip (six
     `PixelIcon pixels={stockPixels[animalId]}`) → `div#hand-actions.panel.compact-actions`
     with group "Friendly animals": six `CompactAction` rows built from
     `steamContent.sources.filter((s) => s.tab === "Hand")` — row/button id
     `gather-${source.id}`, animal noun derived from the id ("Cow"), icon
     `PixelIcon name={animalId} pixels={stockPixels[animalId]}`, measure = drop ranges
     joined " · " (bat: "No drops"), button text "Hit" + `aria-label` =
     `steamSourceLabel(source.id)`; click → `store.dispatchSteam({ kind: "gather",
     sourceId })` → announcement from `transition.gain` (gains " · "-joined, or the
     nothing-line from the data-model.md copy table); `detail` renders
     `result(row.id)` like ForestPanel.
   - `stockPixels.ts`: + 13 entries (gate-owned strings, existing palette characters).
   - `PixelIcon.tsx`: + `pixelMasks.hand` (12-row rail icon; gate-owned).
   - CSS: one small rule for the hand strip inside `.scene-surface` (flex, centered, icon
     size, `image-rendering: pixelated`) in `production.css` next to the other scene rules.

8. **Stale-test sweep + new tests** (CI-only; every anchor verified in data-model.md
   §Test ledger):
   - `steam-content.test.ts`: source-id list (124-141) += the six `hand-*` ids; add
     drops-shape assertions (`hand-cow` entries, `hand-bat` empty); validator-equality
     and goals-length tests stay green untouched.
   - `persistence.test.ts`: line 315 `toBe(29)` → `toBe(30)`; rework the ~552 v29 test
     into the true FR-012 case (explicit `version: 29`, no `rng` → defaults, progress
     preserved); add v30 rng round-trip (serialize → deserialize keeps seed/counter).
   - `SteamMvpScreen.test.tsx`: rail keyboard test (45-62) — `End` now lands on `tab-hand`;
     extend with Mine→Hand, wrap-around, and Hand-row coverage (six Hit buttons; hit →
     announcement + inventory gain; nothing-line on a zero-drop hit; inventory name
     filter finds "Raw beef").
   - `smoke/app.test.tsx`: `VEIN_PANEL_IDS` += `"hand"`; Hand copy stays combat-clean.
   - `resource-names.test.ts`: extend to every `steamContent.resources` id.
   - New `tests/unit/steam/hand-drops.test.ts`: bounds (≥1000 hits per animal, per-hit
     deltas within summed ranges), determinism (same `nowMs` fresh state + same hit
     sequence → identical inventory and rng), bat zero-gain, egg chance bounded,
     fixed-gain sources unaffected, export/import round-trip.
   - Grep sweep: full-`SteamState` literal-equality assertions (new `rng` field), any
     remaining two-location rail assumptions. Expected-adapt files verified during
     planning: `admin-grant.test.ts`, `fixtures.ts`, `budget.test.ts`, `manual.test.ts`,
     `production.test.ts`, `quest-book.test.ts`, `legacy.test.ts`,
     `export-import-roundtrip.test.tsx`, `smoke/steam-mvp.test.tsx`.

9. **Gates**: `npm run typecheck` then `npm run lint` (local authority; `npm run build`
   runs typecheck too). Tests are CI-only — do **not** invoke the test runner; report the
   sweep as "pending CI". npm only.

10. **Closing chores** (after-implement flow): `/ponytail-debt` (no `ponytail:` comments
    expected — owner rule forbids code comments), Feature Ledger update
    (`.specify/memory/roadmap.md`), `/web-game-playtest` on `npm run dev` per
    [quickstart.md](./quickstart.md) §3 (Constitution XII gate list), then commit + push
    via `speckit.git.commit-push` (the after-implement hook owns this).

## Validation

Maps to quickstart.md; summary against the spec's Success Criteria:

- **SC-001** (6 animals, hits within bounds): data-model.md drop tables +
  `hand-drops.test.ts` bounds run; playtest step 2.
- **SC-002** (determinism): threaded seeded rng (research R2) + the replay test; no clock
  input in the roll path (implementation-note step 4).
- **SC-003** (v29 saves survive): migration = accepted-version chain + defaulted rng
  (step 5); the reworked persistence test; playtest step 6 (export v30 → strip to v29 →
  import).
- **SC-004** (7 items legible): RESOURCE_NAMES + stockPixels + automatic inventory/admin/
  export wiring (steps 6-7); playtest step 4.
- **SC-005** (keyboard + combat gate): index-based rail nav (step 7) + `VEIN_PANEL_IDS`
  extension (step 8); playtest step 5.
- **SC-006** (CI green): typecheck + lint locally; the swept/added tests are the CI
  authority.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty. The save bump is required
> by Principle V (new persisted state), not a violation; the spec's no-bump alternative is
> documented as infeasible in research R3.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| —         | —          | —                                   |