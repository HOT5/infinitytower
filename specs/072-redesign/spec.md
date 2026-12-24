# Feature Specification: Direction A Control Room Redesign (072)

**Feature Branch**: `HOT5/070-full-cleanup` — spec artifact written directly into the existing `specs/072-redesign/` directory (no branch created, no PR, per the dispatch task). The implement step follows the row shape decided later by the coordinator/owner.

**Created**: 2026-12-24

**Status**: Draft

**Input**: Owner-directed UI redesign, Item **072** (Direction A "Control Room"), based on `specs/072-redesign/research.md`, `specs/072-redesign/research-2.md`, and the prototype `specs/072-redesign/prototypes/a-control-room.html`. Superseding owner constraints from research-2: the village grid moves to the **centre**, helper panels go on **both sides**, and workers animate in **Stardew Valley style**. Research-2 §4 verdict is binding: **no game engine, no Tailwind, no canvas, no new dependencies** — React 18 + Vite + plain CSS with the existing Charcoal Forge tokens.

## Background

After the 070 full cleanup, the Mine screen is a single vertical stack (`MineScreen.tsx`: hint → `VillagePanel` → `CoalResearchPanel` → `PowerPanel` → `SwingButton`) inside a fixed **1280×720** stage (`src/lib/viewport.ts`). The 3-column grid is vestigial; every panel is a flat `grid-column: 1 / -1` panel. The village is a decorative CSS skyline strip, power is one flat stat dump, and research is a vertical list with no sequence encoding. All data wiring is sound — deterministic, read-only panels over engine helpers, dispatch-only actions — and must be preserved: this row is a **presentation restructure only**. No engine, store-action, save, or balance change is in scope.

Direction A (research.md §3) gives every panel a spatial home: a left plant column, a centre action, a right village grid, and a bottom research rail. Research-2 supersedes the geometry: a square 16×16 village grid needs full height, so the bottom research rail is **dropped** and research moves into the side columns. The prototype (`a-control-room.html`) is the visual reference for tokens, card shape, and the KPI idiom; its 300px / 1fr / 360px split and bottom rail are superseded by research-2 §1.

### Branch state (verified from research inputs)

- Top bar: 52px — brand + "Infinity Miner", Coal and Science wallet chips, gear/settings overlay. No nav (single screen after 070).
- Tokens (`styles.css:9-65`): Charcoal Forge — surfaces `#0b0d12` / `#12151d` / `#181c25` / `#1e232e`, edge `#2a3040`, text `#e9e4d6`, muted `#8b93a4` / `#848c9e`; accents gold `#f2b135`, ember `#e8873a`, green `#5ec98d`, lime `#a8e05f`, research blue `#6ea8fe`, danger `#f27d72`. Type: **Excalifont** (handwritten display, self-hosted) + **Space Grotesk** (body). Radii 8–12px, 1px borders, `tabular-nums`. A `prefers-reduced-motion` block exists and must be preserved.
- `PowerPanel` renders four flat rows (generators, drills, labs, lab-share slider) over `src/engine/power.ts` helpers — no gameplay math in the UI. `CoalResearchPanel` is a vertical row list driven by `coalResearchViews()`. `VillagePanel` is a CSS-only house skyline over `villageView()` + `coalResearchViews()`.
- `styles.css` is ~3,934 lines; dead CSS for removed screens remains (~lines 1495–3934) and is deleted in this row, not extended.
- Existing keyframes to preserve: `forge-breathe` (Mine button), `mine-swing-anim`, `float-pop`. Standing gates: combat-regex smoke test, focus-visible gold ring, `aria-label`s on panels, `role="status"` on starved/stopped states.

## Scope decisions (resolved — the most coherent option adopted for each; flagged for owner redirect)

These resolve research-2 §5 in full. Each is recorded here rather than left as a clarification marker; a redirect amends the spec before the plan step.

1. **Mine button home — left column, below Drills.** The village owns the centre, so the Mine button (with its float pops) becomes a card in the left column directly below the Drills card. A slim bar under the top bar was rejected (it crowds the wallet chips and reads as a second top bar); a floating action on the shaft cell was rejected (it couples the hero action to the grid's anchor cell and breaks the left-column fuel → power → consumers reading). The **starved banner sits directly above the Mine button** wherever it lands (research-2 §5 Q7: confirmed).
2. **Walker identity — both drills and labs.** Drill walkers use a pickaxe sprite; lab walkers use a flask/gear sprite. Count derives from `drillsRunning + labsRunning` (the running counts the PowerPanel already reads), **capped at 6 visible walkers** for legibility. Drills-only would under-represent the power-split choice — the whole point of the slider is who gets power, so both consumer types must be visible.
3. **Pause at the shaft — yes.** On arrival, a walker idles with a digging bob in place for a beat before walking back. Cheap in CSS/DOM (hold at 100% of `offset-distance`), and it is what makes the walk read as work rather than a commute loop.
4. **Cell layout — row-major fill, shaft anchored bottom-right.** Settlements fill cells row-major from the top-left in deterministic order (a pure function of the `villageView` milestone counts, so the village grows visibly as milestones unlock). The shaft entrance is fixed at cell 255 (bottom-right); paths run Manhattan from settlements to the shaft. Authored per-milestone layouts were rejected for this pass (row-major is the cheapest deterministic layout; 40px cells leave room to author shapes later if it reads as a parking lot).
5. **Side column split — left = production, right = consumption + progress.** Left column: Generators, Drills, Power split (slider), then the Mine button card. Right column: Labs, Research sequence cards, Village status / era-goal card. Fuel → power → consumers reads top-down per column, and both helper panels sit at the same distance from the village they serve. Mirroring (Labs left) was rejected: it splits the fuel→consumers flow across the centre.
6. **Sprite art — hand-drawn frames in code (SVG/CSS), no external asset.** Frames reuse the existing brand-mark pickaxe path as the base silhouette, hand-drawn in the Charcoal Forge palette (2–4 frames per direction: side + front, horizontal travel flipped with `scaleX(-1)`). A generated sprite-sheet asset adds a pipeline dependency for no gain at this fidelity.
7. **Research rail placement — right column, as a vertical sequence of cards.** The bottom rail is dropped (research-2 §1 geometry). Research renders in the right column below Labs as sequence cards in prereq order, with a connector encoding the chain and the era goal (Steelworks) as the final, larger, gold-washed card. Statuses keep `coalResearchViews()`; the era-goal row keeps its gold tint.

## Layout geometry (research-2 §1, adopted)

Fixed 1280×720 stage; top bar 52px; main area 668px tall; 12px padding + 12px gaps → **644px usable height**.

| Piece | Size |
|---|---|
| Centre village grid | **16×16, 40px cells, 640px square**, full-height main |
| Side columns | **296px each** (1280 − 24 pad − 640 centre − 24 gaps = 592, split evenly) |
| Village header | Thin strip above or below the grid inside the centre column (next threshold / fully lit / era goal) |

Cards stack vertically with 12px gaps in each side column, matching the prototype's `.plant` rhythm.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The village is a place in the centre, helpers on both sides (Priority: P1)

The player opens the Mine screen and sees the village as a square 16×16 grid in the centre of the screen — houses standing in cells, lit ones glowing gold, the shaft entrance marked at the bottom-right. To the left are the production cards (Generators, Drills, Power split) and the Mine button; to the right are Labs, the research sequence, and the village status / era-goal card. As generator milestones are reached, more cells fill with houses and lit houses light up. Nothing about the numbers changes — only where they live.

**Why this priority**: The row's namesake and the spatial promise of Direction A — every panel gets a home, and the village becomes a place rather than a strip.

**Independent Test**: Render the Mine screen at the fixed stage; assert the three-column layout (296 / 640 / 296) with the 16×16 grid centred, helper cards present in both side columns, and the village header strip inside the centre column. Assert the lit/unlit cell counts match `villageView` for a seeded state.

**Acceptance Scenarios**:

1. **Given** any game state, **When** the Mine screen renders, **Then** the village grid is a 16×16 square of 40px cells centred in the stage, with helper cards stacked in a 296px column on each side.
2. **Given** a seeded state with N lit houses, **When** the screen renders, **Then** exactly N cells render as lit houses and the remaining settlement cells render unlit, filled row-major from the top-left, with the shaft marked at cell 255.
3. **Given** a fresh game, **When** the screen renders, **Then** the village header shows the next threshold and the era-goal line, and no house is lit.
4. **Given** the player buys generators and crosses a milestone, **When** the screen re-renders, **Then** the newly lit houses appear in the grid (no reload needed) and the header advances to the next threshold.
5. **Given** the redesigned layout, **When** the player tabs through controls, **Then** focus-visible gold rings appear on every interactive element and panels carry their `aria-label`s.

---

### User Story 2 - Workers walk to the mine in Stardew style (Priority: P1)

When drills and labs are running, small worker sprites walk tile-by-tile from their settlement cells to the shaft entrance, bobbing with each step, face the direction they travel, pause at the shaft with a digging bob, then walk back. Pickaxe sprites represent drills; flask/gear sprites represent labs. When machines stop, their walkers stop too — the walk illustrates the running counts the player already sees in the power cards.

**Why this priority**: The owner-required new feature (research §7, research-2 §2) and the screen's signature life — the one memorable element in an otherwise disciplined control room.

**Independent Test**: Render with seeded running counts (e.g. 2 drills, 1 lab running); assert exactly 3 walker elements exist, drill walkers carry the pickaxe sprite and lab walkers the flask/gear sprite, each with a staggered animation delay and a Manhattan path from a settlement cell to cell 255. With 8 machines running, assert the visible walker count is capped at 6. With zero running, assert no walkers render.

**Acceptance Scenarios**:

1. **Given** drills and labs running, **When** the grid renders, **Then** walkers move in discrete tile steps (not smooth gliding), bob ±1–2px per step, swap frames at ~6–8 fps, and face their travel direction (horizontal travel flips the sprite).
2. **Given** a walker reaching the shaft, **When** it arrives, **Then** it pauses with a digging bob in place for a beat before walking back.
3. **Given** more than 6 machines running, **When** the grid renders, **Then** at most 6 walkers are visible, staggered so they do not march in lockstep.
4. **Given** `prefers-reduced-motion`, **When** the grid renders, **Then** walkers render statically at the shaft (state still readable: lit house = working) and no keyframes run.
5. **Given** a machine stops (power exhausted or starved), **When** the screen re-renders, **Then** its walker disappears — walkers always match the current running counts.

---

### User Story 3 - The plant reads top-down, and the Mine button stays the hero (Priority: P1)

The left column reads as a flow: Generators make power, Drills consume it, the Power split slider divides what remains between drills and labs, and the Mine button sits below them as the only saturated element, breathing with its `forge-breathe` halo. When the generators starve, a banner appears directly above the button saying why. The right column mirrors the flow for consumers: Labs, then the research sequence, then the village status.

**Why this priority**: The control-room hierarchy is the redesign's usability claim — fuel → power → consumers must read at a glance, and the hero action must survive the layout change.

**Independent Test**: Render with a seeded state; assert the left column contains Generator, Drill, Power-split, and Mine cards in that order, the Mine button retains its float-pop behaviour on click, and the starved banner renders above the button (and only) while starved.

**Acceptance Scenarios**:

1. **Given** any state, **When** the screen renders, **Then** each machine card shows its header (name × count, running/stopped), 2–3 KPI numbers in tabular-nums, and a buy CTA with the derived price; buy buttons disable below price exactly as before.
2. **Given** the generators starved, **When** the screen renders, **Then** a starved banner sits directly above the Mine button with the reason and fix; when fuel returns, the banner disappears.
3. **Given** the player clicks Mine, **When** the swing settles, **Then** a float pop shows the coal delta, as before — the button's API and dispatch are unchanged.
4. **Given** the player moves the lab-share slider, **When** the split updates, **Then** the drills/labs KPI readouts update immediately and the walkers' drill/lab mix follows the running counts.

---

### User Story 4 - Research becomes a sequence, not a list (Priority: P2)

The right column shows research as sequence cards in prereq order, connected by a connector line, with the era goal (Steelworks) as the final, larger, gold-washed card. Done items read as researched; the next item is legible at a glance. The top bar gains a live "Power made/s" KPI chip beside Coal and Science.

**Why this priority**: Research is the era's spine (Constitution XIII); encoding the chain spatially makes the goal legible without changing any research data or buy behaviour.

**Independent Test**: Render with a seeded research state; assert research cards appear in prereq order in the right column below Labs, the era-goal card is visually distinct, and buy/done states match `coalResearchViews()`. Assert the top bar shows Coal, Science, and Power made/s chips.

**Acceptance Scenarios**:

1. **Given** a fresh game, **When** the screen renders, **Then** all research items appear as sequence cards in prereq order, including Steelworks as the final enlarged era-goal card.
2. **Given** an item researched, **When** the screen renders, **Then** its card reads Researched (gold border) and the next card in the chain is the active one.
3. **Given** the top bar, **When** power production changes, **Then** the Power made/s chip updates from `powerMadePerSec` without a reload.

---

### Edge Cases

- **Zero running machines**: no walkers render; the grid is static houses and paths. No empty-state copy is invented.
- **All 256 cells used**: settlement fill is capped by the grid; milestones beyond the grid capacity (if authored) simply fill remaining empty cells — the layout stays a pure function of `villageView`.
- **Reduced motion**: all keyframes (walk, bob, flicker, breathe) collapse under the existing `prefers-reduced-motion` block; walkers render statically at the shaft.
- **Starved + running counts zero**: banner shows, no walkers, lit houses stay lit (village lighting is derived from milestones, never from animation).
- **Slider extremes (0% / 100% lab share)**: cards and walkers follow the running counts; no division-by-zero or NaN in KPI readouts.
- **Buy below price**: buttons disabled exactly as before; no state change on attempt.
- **Combat-regex gate**: all new copy (village, houses, shaft, workers, research names) must pass the standing whole-word smoke gate.
- **Dead CSS**: the redesign deletes the dead tail (~lines 1495–3934) in the same pass; no new styles are added for removed screens.
- **No state change**: no engine, store, save, or content change is permitted by this row — a save made before and after the redesign loads identically.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine screen MUST render as three columns inside the fixed 1280×720 stage: a **296px left helper column**, a centred **640px village grid**, and a **296px right helper column**, with the 52px top bar above and 12px padding/gaps. No bottom research rail exists.
- **FR-002**: The village MUST be a **16×16 grid of 40px square cells** in the centre column, with a thin header strip (next threshold / fully lit / era goal) inside the centre column above or below the grid. Settlements fill cells **row-major from the top-left** as a deterministic pure function of `villageView`; the shaft entrance is anchored at **cell 255 (bottom-right)**; paths run Manhattan from settlements to the shaft.
- **FR-003**: Cell states MUST render as: empty (faint hairline cell), settlement house (house glyph), lit (gold fill + `--glow-gold` halo, slow flicker), unlit (muted outline), shaft (ember-marked). Lit state derives from existing `villageView` milestone data only.
- **FR-004**: Workers MUST animate in **Stardew style** as DOM/CSS sprites: discrete tile-stepping with a short hold per tile, a 2–4-frame walk cycle swapping at ~6–8 fps, a ±1–2px bob per step, direction facing (horizontal travel flips via `scaleX(-1)`, vertical travel uses the front frame), and a pause with a digging bob at the shaft before returning.
- **FR-005**: Worker count MUST derive from the existing running counts (`drillsRunning + labsRunning`), capped at **6 visible walkers**, each with a fixed staggered animation delay. Drill walkers use a pickaxe sprite; lab walkers use a flask/gear sprite. Worker motion MUST be presentational only — no new actions, no save changes, no `engine/` edits, no JS animation loop or rAF; movement uses CSS keyframes + Motion Path (`offset-path`) with a pure, deterministic path computation.
- **FR-006**: The **Charcoal Forge palette stays as-is**. Only the two token additions from research.md §5 are permitted: `--line-strong: rgba(255,255,255,0.14)` and `--glow-gold: rgba(242,177,53,0.35)` (plus promoting the existing ember halo to `--glow-ember`). Excalifont remains the display/numeral face; Space Grotesk remains the body face.
- **FR-007**: The **Mine button MUST live in the left column below the Drills card**, keeping its existing API, dispatch, float-pop behaviour, and `forge-breathe` halo. The **starved banner MUST sit directly above the Mine button** and appear only while starved.
- **FR-008**: The left column MUST stack, top to bottom: **Generators, Drills, Power split (slider), Mine**. Each machine card shows header (name × count · running/stopped), 2–3 KPI numbers in `tabular-nums`, and a buy CTA with the derived price, disabled below price. The Power split card holds the lab-share slider with its existing semantics.
- **FR-009**: The right column MUST stack, top to bottom: **Labs, Research sequence cards, Village status / era-goal card**. Research cards render in prereq order with a connector encoding the chain; the era-goal (Steelworks) card is the final, larger, gold-washed card. Statuses keep `coalResearchViews()`; no research data, cost, prereq, or buy behaviour changes.
- **FR-010**: The top bar MUST add a live **"Power made/s"** KPI chip beside Coal and Science, read from `powerMadePerSec`. Settings overlay behaviour is unchanged.
- **FR-011**: All existing accessibility behaviour MUST be preserved: focus-visible gold ring, `aria-label`s on panels, `role="status"` on starved/stopped states, and the `prefers-reduced-motion` collapse (walkers static at the shaft under reduced motion).
- **FR-012**: The implementation MUST use **plain CSS** with the existing token system — no Tailwind, no new dependencies, no canvas, no game engine. New keyframes (walk, bob, flicker) live beside the existing keyframes.
- **FR-013**: `styles.css` MUST delete the dead tail for removed screens (~lines 1495–3934) in the same pass; no new styles are added for removed screens.
- **FR-014**: This row touches the visual/interactive surface, so the Principle XII **`/frontend-design` gate MUST be cleared before any UI edit** at implement time. Data/engine-only parts are exempt (there are none in this row).
- **FR-015**: No engine, store, save-schema, content, or balance changes are permitted: no new persisted state, no schema-version bump, no migration, no new store actions, no `src/engine/` edits, no `src/content/` edits. All data sources (`villageView`, `coalResearchViews`, `powerMadePerSec`, running counts) are read as-is.

### Key Entities

- **Village grid** (presentational): a 16×16 cell matrix — pure presentation of `villageView` milestone counts; deterministic row-major fill; shaft anchored at cell 255.
- **Cell** (presentational): one of empty / settlement / lit / unlit / shaft; lit derived from milestone data.
- **Worker** (presentational): a DOM sprite on a precomputed Manhattan path from a settlement cell to the shaft; identity (pickaxe = drill, flask/gear = lab) and visibility derived from running counts; capped at 6.
- **Machine card** (presentational): Generator / Drill / Lab card — header, KPI row(s), buy CTA; data from existing `engine/power.ts` helpers only.
- **Power split card** (presentational): the lab-share slider with its existing persisted semantics.
- **Research sequence card** (presentational): one research item in prereq order, with connector to its successor; era-goal card enlarged and gold-washed.
- **Starved banner** (presentational): derived starved state, rendered above the Mine button only.

#### Non-goals / Scope boundaries

- **No engine, save, content, or balance changes** — presentation only (FR-015).
- **No workers that do things** — no carrying coal, queueing at doors, blocking paths, or path state machines (CSS/DOM keyframes only; a canvas state machine is deferred until workers gain behaviour).
- **No authored per-milestone village layouts** — row-major fill only (Scope decision 4).
- **No new dependencies, Tailwind, canvas, or game engine** (FR-012; research-2 §4).
- **No palette change** — Charcoal Forge as-is (FR-006).
- **No bottom research rail** — research lives in the right column (Scope decision 7).
- **No new screens or navigation** — the single Mine screen, restructured.
- **No combat vocabulary anywhere** — standing smoke gate.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (layout)**: At the fixed 1280×720 stage, the Mine screen renders 296px helper columns on both sides of a centred 640px 16×16 grid of 40px cells, with the village header inside the centre column and no bottom rail — verified by render test and visual check.
- **SC-002 (village truthfulness)**: For any seeded state, lit/unlit cell counts exactly match `villageView` (row-major fill, shaft at cell 255); crossing a milestone lights the new houses on re-render with no reload.
- **SC-003 (Stardew walk)**: With seeded running counts, walkers step tile-by-tile with bob and frame swaps at ~6–8 fps, face travel direction, pause with a digging bob at the shaft, and return; drill walkers are pickaxe sprites and lab walkers flask/gear sprites; visible walkers never exceed 6; zero running machines renders zero walkers; reduced motion renders walkers statically at the shaft.
- **SC-004 (hero + flow)**: The Mine button sits in the left column below Drills with unchanged click/float-pop behaviour; the starved banner renders directly above it only while starved; every machine card shows header, KPIs, and a price-derived buy CTA disabled below price, exactly as before.
- **SC-005 (research + top bar)**: Research renders as prereq-ordered sequence cards in the right column with the Steelworks era-goal card enlarged and gold-washed; statuses match `coalResearchViews()`; the top bar shows Coal, Science, and a live Power made/s chip.
- **SC-006 (zero behaviour diff)**: No `src/engine/`, `src/content/`, save-schema, or store-action changes; a save made before the redesign loads identically after it; all existing suites pass unmodified except any re-pointed to the new layout; typecheck, lint, and the CI test suite are green on the implement commit (tests CI-only per owner policy).
- **SC-007 (gates)**: The `/frontend-design` gate is cleared before any UI edit; the combat-regex smoke gate passes with the new copy; accessibility behaviour (focus ring, `aria-label`s, `role="status"`, reduced-motion collapse) is preserved; the dead CSS tail is removed in the same pass.

## Constitution Check (v3.1.0)

Checked against `.specify/memory/constitution.md` (v3.1.0 — Principles I–XIII).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for Item 072; flow continues plan → tasks → implement. |
| II. Data-Driven Content | ✅ | No content changes; the grid, cells, and walkers are presentation of existing authored data (`villageView`, `coalResearchViews`, running counts). |
| III. Decimal Everywhere | ✅ | No new quantities; all KPIs display existing Decimal-derived values through the existing formatting paths. |
| IV. Deterministic Engine | ✅ | No `src/engine/` edits; worker paths and cell fill are pure deterministic functions of existing state; no `Math.random()` / `Date.now()` introduced. |
| V. Save Versioning | ✅ | Zero new persisted state; no schema bump, no migration; saves load identically before and after (FR-015). |
| VI. Incremental Slices | ✅ | US1 (layout), US2 (walkers), US3 (plant + Mine button), US4 (research rail) are independently testable surfaces. |
| VII. Player-Respecting Design | ✅ | Starved/stopped states stay visible with reasons; no numbers change; no silent behaviour change. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired. |
| IX. Model-Tiered Delegation | ✅ | Process principle — no spec impact. |
| X. Ponytail Minimalism | ✅ | Presentation only: reuses existing panels, helpers, keyframes, and tokens; CSS keyframes instead of a runtime loop; no new dependencies; dead CSS deleted rather than extended. |
| XI. Composable Extraction Resolver | ✅ | Resolver untouched; no engine edits at all; no combat code anywhere (standing smoke gate). |
| XII. Frontend-Design Gate | ✅ | FR-014 — the gate MUST be cleared before implementation begins. |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | The era goal (Steelworks) stays visible as the final research card and in the village header; the power split stays the player's allocation instrument; no countdowns or buried goals are introduced. |

## Assumptions

- **Research inputs are authoritative**: research.md, research-2.md, and the prototype are the design source; where research-2 supersedes research.md (centre grid, both-side helpers, Stardew animation, dropped bottom rail), research-2 wins.
- **All §5 open questions are resolved by adoption** (Scope decisions 1–7): the most coherent option per question is recorded and flagged for owner redirect; no clarification markers remain.
- **Running counts exist**: `drillsRunning` / `labsRunning` are already exposed by the power helpers the PowerPanel reads; if a count is absent, the plan step derives it from the same helpers — never from new engine state.
- **40px cells**: the research-2 geometry (640px square, 296px side columns) is adopted unchanged; the plan step may verify fit at implement time but must not re-litigate the square.
- **House glyph**: the existing house shape from `VillagePanel` is reused as the cell glyph; no new art assets beyond hand-drawn sprite frames.
- **Dead CSS bounds**: ~lines 1495–3934 of `styles.css` are the dead tail per research.md §1; the plan step confirms the exact cut before deleting.
- **Test fixture shape**: new suites follow the existing UI test patterns (store reset in `beforeEach`, seeded states); suite names are the plan step's call.
