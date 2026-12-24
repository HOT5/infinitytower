# Implementation Plan: Direction A Control Room Redesign (072)

**Feature Branch**: `HOT5/070-full-cleanup` (spec artifact written directly into `specs/072-redesign/`; no branch created, no PR — per the dispatch task)
**Spec**: `specs/072-redesign/spec.md` · **Research**: `specs/072-redesign/research.md`, `specs/072-redesign/research-2.md`, prototype `specs/072-redesign/prototypes/a-control-room.html`
**Status**: Plan — no source edits, no tasks, no implementation in this step. The implement step follows the row shape decided later by the coordinator/owner.

## Summary

Presentation-only restructure of the single Mine screen. The vertical stack
(`MineScreen.tsx`: hint → `VillagePanel` → `CoalResearchPanel` → `PowerPanel` →
`SwingButton`) becomes a three-column control room inside the fixed 1280×720
stage: a 296px production column on the left (Generators, Drills, Power split,
Mine button), a centred 640px square 16×16 village grid, and a 296px
consumption/progress column on the right (Labs, research sequence, village
status / era-goal card). The village grows cell-by-cell as milestones light;
workers walk tile-by-tile from settlements to the shaft entrance in Stardew
style — DOM/CSS only, no JS animation loop, no engine change. Charcoal Forge
tokens stay as-is, with only the three token additions the spec allows
(`--line-strong`, `--glow-gold`, promoted `--glow-ember`).

No engine, store, save, content, or balance change is permitted (FR-015).
All data comes from the helpers the panels already read: `villageView`,
`coalResearchViews`, `powerMadePerSec`, `drillsRunning` / `labsRunning`,
and the existing price/stop helpers in `src/engine/power.ts`.

## Technical Context

- **Stack**: React 18 + Vite 5, TypeScript strict, plain CSS in
  `src/ui/styles.css` (3,934 lines). No new dependencies, no Tailwind, no
  canvas, no game engine (research-2 §4 verdict, binding).
- **Stage**: fixed 1280×720 via `src/lib/viewport.ts` (`STAGE_WIDTH` /
  `STAGE_HEIGHT`); the whole layout is pixel-exact px geometry, scaled by
  the existing fit-to-window factor. No responsive breakpoints.
- **Data flow**: `useSyncExternalStore(store.subscribe, store.getState)` in
  every panel; dispatch-only actions (`buyGenerator`, `buyDrill`, `buyLab`,
  `setLabSharePercent`, `buyCoalResearch`, `swing`). The redesign keeps this
  exactly.
- **Numbers**: `Decimal` via `src/lib/decimal.ts`, formatted with
  `formatInt` / `formatPair` from `src/lib/format.ts`. No new quantities.
- **Gates**: `/frontend-design` (Principle XII / FR-014) must be cleared
  before any UI edit at implement time; combat-regex smoke gate;
  `prefers-reduced-motion` collapse; focus-visible gold ring;
  `aria-label`s / `role="status"`. Tests run in CI only (owner policy) —
  local gates are typecheck + lint; verification of the layout is by
  Playwright DOM assertions (see Verification).

## Geometry — resolved decisions

The research-2 budget assumed 12px main padding, but the live shell uses
`.screen-area { padding: 16px 20px 18px }` (`styles.css:143-149`), which
would leave 1240×634 px — too small for a 640px grid plus gaps. This plan
resolves the mismatch instead of re-litigating the square:

1. **Normalize `.screen-area` padding to 12px** in this pass. There is one
   mounted screen; no other screen depends on the old padding. Usable area
   becomes 1256×644 px.
2. **`.control-room` grid**: `grid-template-columns: 296px 640px 296px`,
   `gap: 12px`, height 100%. 296 + 640 + 296 + 24 = 1256 — exact.
3. **Village header strip**: the 640px grid leaves only 4px of vertical
   slack in a 644px column, so the header (next threshold / fully lit /
   era goal) renders as an **absolute overlay on the grid's top edge**
   (24px tall, panel background, sits above the first cell row without
   consuming layout height). If the visual check rejects the overlay, the
   fallback is a 4px tighter screen padding and a 20px header row above a
   620px grid at 38.75px cells — only if the owner accepts non-40px cells;
   the overlay is the primary plan.
4. **Side columns**: `display: flex; flex-direction: column; gap: 12px;
   overflow-y: auto; min-height: 0` — cards stack top-down with 12px gaps
   (prototype `.plant` rhythm); scroll is a safety valve for short
   viewports at the 0.75× UI-size preset, not an expected interaction.
5. **Hint**: the dismissible first-run hint moves to the top of the left
   column above the Generator card. Dismiss logic (`HINT_FLAG_KEY`,
   localStorage flag, `dismissedSeed`) is unchanged.

## Layout

```
┌ top bar 52px — brand │ Coal │ Science │ Power made/s │ gear ────────┐
├───────────┬──────────────────────────────┬───────────────────────────┤
│ LEFT 296px│        CENTRE 640px          │ RIGHT 296px              │
│ hint      │   ┌ 16×16 grid, 40px cells  │ Labs card                │
│ Generators│   │  houses lit/unlit,      │ Research sequence cards  │
│ Drills    │   │  shaft at cell 255,     │  (prereq order, era-goal │
│ Power     │   │  Manhattan paths,       │   card last, enlarged)   │
│ split     │   │  walking workers        │ Village status /         │
│ Starved   │   └ header overlay on top   │ era-goal card            │
│ banner →  │                              │                          │
│ Mine btn  │                              │                          │
└───────────┴──────────────────────────────┴──────────────────────────┘
```

Left = production (fuel → power → consumers, Mine as hero). Right =
consumption + progress. No bottom research rail exists.

## Component changes

### `src/ui/screens/MineScreen.tsx` — restructure only

- Replace the `.mine-screen__bottom` vertical stack with
  `.control-room > .control-room__col--left | .control-room__centre |
  .control-room__col--right`.
- Keep the float-pop delta computation (`prevInvRef`, `floatRef`, `gained`)
  byte-for-byte; it feeds the same `SwingButton` props.
- Left column: hint (if shown) → `GeneratorCard` → `DrillCard` →
  `PowerSplitCard` → starved banner (only when starved) → `SwingButton`.
- Centre: `VillageGrid`.
- Right column: `LabCard` → `CoalResearchPanel` → `VillageStatusCard`
  (extracted from the old `VillagePanel`).
- No new state, no new dispatch. `MineScreen` still owns the store
  subscription it already has.

### `src/ui/components/PowerPanel.tsx` → four exported cards (same file)

Ponytail: one file, four small components, each subscribing with
`useSyncExternalStore` exactly as `PowerPanel` does today. Each computes
only its own slice from `src/engine/power.ts` helpers — no gameplay math
moves into the UI.

- `GeneratorCard`: header `Generators ×count`, fuel stock / Burn/s /
  Made/s / Used/s / Unused/s KPIs, starved `role="status"` line inside the
  card (the banner above Mine is the hoisted copy), `Buy Generator`
  (disabled while `stock.lt(price)`, affordable at equality — unchanged).
- `DrillCard`: header `Drills ×owned · running running`, Dug/s KPI,
  stopped `role="status"` line with the existing starved/diverted/supply
  copy, `Buy Drill`.
- `LabCard`: header `Labs ×owned · running running`, Science/s + Science
  KPIs, stopped `role="status"` line (starved / no-allocation / short),
  `Buy Lab`.
- `PowerSplitCard`: the lab-share `<input type="range">` with its existing
  `setLabSharePercent` dispatch, `aria-label="Lab power share"`, and the
  `NN%` readout. Semantics untouched (0–100, step 1).
- `StarvedBanner`: rendered by `MineScreen` directly above `SwingButton`,
  only while `isGeneratorStarved(state, content)`; copy and `role="status"`
  as today ("Starved — tap Mine to get {fuelName}."). The starved modifier
  class moves from the old strip to the banner.
- The old `PowerPanel` section (`.power-strip`) is removed; its
  `power-strip*` CSS is replaced by the `.machine-card` family (see CSS).

### New: `src/ui/components/VillageGrid.tsx`

Replaces `VillagePanel.tsx` (deleted). Two exports:

- `VillageGrid`: the 16×16 grid, header overlay, paths, and workers.
  Presentational only. Pure helpers live in this file (UI layer — no
  engine edits):
  - `settlementCells(village: VillageView): CellState[]` — flatten
    milestones in authored order into a 256-entry row-major array:
    first `milestone.houses` cells per milestone, `lit` from the
    milestone; cells beyond the total house count are `empty`; cell 255
    is overridden to `shaft` (settlements cap at 255; FR-002/edge case).
  - `manhattanPath(from, to): string` — cell-centre coordinates
    (`col * 40 + 20`, `row * 40 + 20`) in px, horizontal leg then
    vertical leg, as an SVG `path` string for `offset-path: path('…')`.
  - `workerOrigins(count, cells)` — walker *i* starts at settlement
    cell *i* (row-major list), falling back to cell 0 when there are no
    settlements yet.
- `VillageStatusCard`: the era-goal row, achieved preview / teaser, and
  fully-lit line extracted from the old `VillagePanel` body. Still driven
  by `coalResearchViews` + `content.eraEndPreview`; `aria-label="Village"`.
- `WorkerSprite` (internal): the DOM sprite (see Animation).

`villageView` and `coalResearchViews` are read as-is; lit state derives
only from milestone data — never from animation (edge case: starved +
zero running keeps houses lit).

### `src/ui/components/CoalResearchPanel.tsx` — restyle only

- Same `coalResearchViews(state, content)` mapping, same statuses
  (`researched` / `locked` / `available`), same `buyCoalResearch`
  dispatch, same disabled rules, same `aria-label`s. Array order is the
  authored prereq order — no sort is added.
- Markup becomes sequence cards: each item is a card; a vertical
  connector line (CSS `::before` on a wrapper, `border-left` + node dot)
  encodes the chain; the era-goal (`effect.kind === "eraGoal"`) card is
  the final, enlarged, gold-washed card. Done items keep the gold border
  and "Researched" / "Coal era complete" `role="status"` treatments.
- `aria-label="Coal research"` stays on the section.

### `src/ui/components/SwingButton.tsx` — unchanged API

No prop or dispatch change. The button keeps `forge-breathe`,
`mine-swing-anim`, float pops (`float-pop`), and the `Mine` `aria-label`.
With one ore type in the tap yield the single float sits at `left: 50%`,
so the 296px column needs no float rework; `.mine-swing-wrap` stays
`position: relative`. The halo `rgba(232, 135, 58, …)` literals in
`.mine-swing` / `forge-breathe` are promoted to `--glow-ember` in the
same pass.

### `src/ui/App.tsx` — top bar Power chip only

- Add a third wallet chip: label "Power made/s", value
  `formatInt(powerMadePerSec(state, content))`, imported from
  `../../engine/power` (already imported in `PowerPanel`). Guard as the
  existing Science chip does (`state.mine.power.science`).
- Settings overlay, gear, dialogs, tick loop: untouched.

## CSS structure (`src/ui/styles.css`)

1. **Tokens** (`:root`, lines 9–65): add only
   `--line-strong: rgba(255, 255, 255, 0.14)`,
   `--glow-gold: rgba(242, 177, 53, 0.35)`,
   `--glow-ember: rgba(232, 135, 58, 0.5)`. All base tokens, fonts,
   radii, and motion tokens stay as-is. Existing ember halo literals are
   replaced with `var(--glow-ember)`.
2. **Shell**: `.screen-area` padding 16/20/18 → 12px (see Geometry).
   Replace the vestigial `.mine-screen` 3-column grid
   (`232px / 1fr / 268px`, line 889) with `.control-room` geometry:
   `296px 640px 296px`, `gap: 12px`, height 100%.
3. **New sections** (inserted in place of the old panel blocks, roughly
   lines 885–1494 — the live `.power-strip`, `.coal-research`,
   `.village-panel` blocks are replaced, not extended):
   - `.control-room`, `.control-room__col`, `.control-room__centre`.
   - `.machine-card` family: header, KPI row (`.machine-card__kpi` with
     `tabular-nums` via `--num-features`), buy CTA (gold→ember gradient,
     same hover/disabled idiom as `.power-strip__buy`), stopped/starved
     `role="status"` variants, `.power-split__range` (slider + focus).
   - `.starved-banner` (above Mine, danger border pulse 2s while shown).
   - `.village-grid`: `display: grid; grid-template-columns: repeat(16, 40px);
     grid-template-rows: repeat(16, 40px);` 640×640, `--line-strong`
     hairlines, cell states empty / house / lit (gold fill +
     `var(--glow-gold)` halo + slow `village-flicker` 3s) / unlit /
     shaft (ember mark). Header overlay `.village-grid__header`.
   - `.research-sequence`: card + vertical connector + era-goal enlarged
     gold-washed variant.
   - Walker keyframes (below).
4. **Keyframes**: keep `forge-breathe`, `mine-swing-anim`, `float-pop`.
   Add `walker-travel` (offset-distance out-and-back with a hold at the
   shaft), `walker-bob` (±2px), `walker-frame` (2-frame steps swap),
   `walker-dig` (shaft pause bob), `village-flicker`. All live beside
   the existing keyframes; all collapse under the existing global
   `prefers-reduced-motion` block — walkers render statically at the
   shaft (`.walker` positioned at cell 255 under reduced motion).
5. **Dead-CSS cut — segment, don't truncate.** The dead tail spans
   ~1495–3934, but the live SwingButton block (`.mine-swing*`,
   `.float-pop*`, keyframes — lines 1857–1991) sits *inside* that range.
   The implement step deletes dead blocks in segments, auditing each
   selector against live components first (`.mine-level`, `.shaft-*`,
   `.mine-vein`, inventory/equipment/shop/market/furnace blocks, …).
   A blanket `head -1494` cut would delete the Mine button — forbidden.
   Verification: grep live class names before and after the cut; build
   + Playwright smoke must show the Mine button with float pops.
6. **Accessibility**: `:where(button, a, [tabindex]):focus-visible` gold
   ring (lines 90–93) untouched; panels keep `aria-label`s; walkers are
   `aria-hidden="true"` (pure decoration, state is readable from KPIs);
   no focusable elements are added inside the grid.

## Animation — Stardew-style walkers (CSS/DOM, no loop)

- **What moves**: `min(drillsRunning + labsRunning, 6)` worker sprites
  (drills first, then labs). Drill walkers carry the pickaxe silhouette
  (the existing brand-mark path, hand-drawn in the Charcoal Forge
  palette); lab walkers carry a flask/gear silhouette. Count derives
  from the running counts the cards already read — walkers appear and
  disappear with the counts, never with game state.
- **Position**: absolutely-positioned `.walker` inside the grid wrapper.
  Movement uses CSS Motion Path: inline `offset-path: path('…')` from
  the pure `manhattanPath` helper (horizontal leg, then vertical leg,
  cell centres in px), animated `offset-distance` with keyframes:
  `0% → 0%`, `40% → 100%` (arrival), `55% → 100%` (shaft hold —
  digging bob), `100% → 0%` (return). Per-keyframe
  `animation-timing-function: steps(var(--tiles))` on the travel
  segments gives discrete tile-stepping with a short hold per tile;
  duration is `tiles × 0.35s + pause`, set inline per walker.
  Stagger: `animation-delay: index × 1.2s` so walkers do not march in
  lockstep.
- **Walk cycle**: inner sprite runs `walker-bob` (translateY ±2px) and
  `walker-frame` (2-frame swap via `steps(1)` opacity toggling between
  two SVG `<g>` frame groups) at ~7 fps (0.28s cycle). At the shaft
  hold, `walker-dig` (small rotate/bob in place) replaces the walk bob.
- **Facing**: origins are always NW of the shaft (row-major fill from
  the top-left, shaft at 255), so travel is rightward + downward. The
  sprite uses the side frame when `|dx| > |dy|` and the front frame
  otherwise; a `.walker--flip` (`scaleX(-1)`) class is kept for
  completeness if an authored layout ever places an origin east of the
  shaft. No per-segment facing state machine (that is the canvas
  option, deferred).
- **Reduced motion**: the global collapse kills all keyframes; walkers
  render statically at the shaft cell.
- **Ceiling (ponytail)**: if a future feature makes workers *do*
  things (carry coal, queue at doors), promote `VillageGrid` to a
  canvas state machine (research-2 Option B). This pass is CSS only.

## Risks

- **Header overlay vs. 40px cells**: the overlay is the only way to keep
  both the 640px square and a header in a 644px column. Risk: header
  covers the first cell row. Mitigation: header is 24px over a 40px
  first row — cells remain visible below it; visual check in Playwright
  confirms legibility. Fallback documented in Geometry.
- **offset-path browser support**: `offset-path` / `offset-distance`
  are supported in Chromium and Firefox; Safari support is recent.
  Risk: walkers freeze at origin in old Safari. Mitigation: walkers are
  decoration — the grid, KPIs, and all game state stay readable without
  them; no JS fallback is added in this row.
- **Side-column overflow**: research sequence + status in 296px × 644px
  is tight. Mitigation: compact card sizing (12px padding, 12px gaps)
  and `overflow-y: auto` as a safety valve; Playwright measures scroll
  height vs. viewport height for the right column at fresh state.
- **Dead-CSS cut scope**: the live SwingButton block is interleaved in
  the dead range. Risk: an over-eager cut breaks the hero action.
  Mitigation: segment-by-segment deletion with a live-class audit, then
  build + Playwright smoke before the cut is considered done.
- **Test re-pointing**: existing UI tests assert on `.power-strip` /
  `.village-panel` and `PowerPanel` / `VillagePanel` names. They must
  be re-pointed at the new components in the implement step (CI only).
  Risk: a stale test reads as a regression. Mitigation: tasks list the
  re-pointing explicitly; no behaviour change is hidden behind it.
- **Combat-regex gate**: new copy (village, houses, shaft, workers)
  must pass the whole-word smoke gate. Keep the existing forbidden-word
  list in mind while writing labels; no combat vocabulary anywhere.

## Verification

Tests run in CI only (owner policy). No local test runs in this row;
local gates at implement time are `npm run typecheck` and
`npm run lint` only. Verification is by Playwright DOM assertions
against the dev build (Playwright 1.61 is already a devDependency),
plus the CI suite:

- **Layout (US1)**: at the 1280×720 stage, assert `.control-room` has
  three columns measuring 296 / 640 / 296 px; `.village-grid` renders
  exactly 256 cells in a 640×640 box; helper cards present in both side
  columns in the specified order; header overlay inside the centre
  column; no bottom rail element exists.
- **Village truthfulness (US1)**: seed a state with N lit houses;
  assert exactly N `.village-grid__cell--lit` cells, settlements filled
  row-major from the top-left, shaft marked at cell 255; buy generators
  to cross a milestone and assert a new lit cell appears on re-render
  with no reload.
- **Walkers (US2)**: seed 2 drills + 1 lab running; assert exactly 3
  `.walker` elements, pickaxe vs. flask/gear classes correct, staggered
  `animation-delay` values distinct, `offset-path` present; seed 8+
  running and assert ≤ 6 walkers; seed zero running and assert no
  walkers. Reduced-motion emulation: walkers render statically at the
  shaft, no running keyframes.
- **Hero + flow (US3)**: Mine button in the left column below the
  Power split card; click → float pop appears; starved state → banner
  directly above the button, gone when fuel returns; buy buttons
  disabled below price exactly as before.
- **Research + top bar (US4)**: research cards in prereq order in the
  right column below Labs, Steelworks card enlarged/gold-washed,
  statuses match `coalResearchViews()`; top bar shows Coal, Science,
  and a live Power made/s chip.
- **Zero behaviour diff (SC-006)**: no `src/engine/`, `src/content/`,
  save-schema, or store-action changes in the diff; a save exported
  before the redesign loads identically after it (CI save round-trip
  tests, unmodified). Typecheck, lint, and CI tests green on the
  implement commit.
- **Gates (SC-007)**: `/frontend-design` cleared before UI edits;
  combat-regex smoke gate passes; focus-visible ring, `aria-label`s,
  `role="status"`, reduced-motion collapse preserved; dead CSS tail
  removed in segments with live SwingButton styles intact.

## Constitution Check (v3.1.0)

Checked against `.specify/memory/constitution.md` (v3.1.0, Principles
I–XIII). No exceptions; no Complexity Tracking table needed.

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This plan follows `specs/072-redesign/spec.md` (research → specify → plan → tasks → implement). |
| II. Data-Driven Content | ✅ | No content changes; the grid, cells, and walkers present existing authored data (`villageView`, `coalResearchViews`, running counts). |
| III. Decimal Everywhere | ✅ | No new quantities; KPIs display existing Decimal-derived values through the existing formatting paths. |
| IV. Deterministic Engine | ✅ | No `src/engine/` edits; cell fill and walker paths are pure deterministic functions of existing state; no `Math.random()` / `Date.now()` introduced. |
| V. Save Versioning | ✅ | Zero new persisted state; no schema bump, no migration; saves load identically before and after (FR-015). |
| VI. Incremental, Independently-Shippable Slices | ✅ | US1 (layout), US2 (walkers), US3 (plant + Mine button), US4 (research + top bar) are independently testable surfaces. |
| VII. Player-Respecting Design | ✅ | Starved/stopped states stay visible with reasons; no numbers change; no silent behaviour change. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired. |
| IX. Model-Tiered Delegation | ✅ | Process principle — no plan impact. |
| X. Ponytail Minimalism | ✅ | Presentation only: reuses existing panels, helpers, keyframes, and tokens; CSS keyframes instead of a runtime loop; no new dependencies; dead CSS deleted rather than extended. Ponytail skill stays active for the implement step; `/ponytail-debt` runs after it. |
| XI. Composable Extraction Resolver | ✅ | Resolver untouched; no engine edits at all; no combat code anywhere (standing smoke gate). |
| XII. Frontend-Design Gate | ✅ | FR-014 — `/frontend-design` MUST be cleared before any UI edit at implement time. |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | The era goal (Steelworks) stays visible as the final research card and in the village header/status card; the power split stays the player's allocation instrument; no countdowns or buried goals. |

## Out of scope / non-goals

- No engine, store, save-schema, content, or balance changes.
- No workers that do things (no carrying, queueing, path state
  machines) — CSS/DOM keyframes only; canvas state machine deferred.
- No authored per-milestone village layouts — row-major fill only.
- No new dependencies, Tailwind, canvas, or game engine.
- No palette change — Charcoal Forge as-is.
- No bottom research rail — research lives in the right column.
- No new screens or navigation.
- No tasks / implement in this step; the Feature Ledger is updated
  after the implement commit, not here.
