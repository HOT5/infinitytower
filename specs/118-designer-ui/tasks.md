---

description: "Task list for feature 118 — Designer UI Mockup (Steam Shell Reproduction)"
---

# Tasks: Designer UI Mockup — Steam Shell Reproduction (118)

**Input**: Design documents from `specs/118-designer-ui/` — spec.md (FINAL, decisions D1–D8 approved), plan.md (change map + deleted/moved/restyled inventory), research.md (R1–R11), data-model.md, contracts/ui-shell.md, quickstart.md (V1–V5), checklists/requirements.md.

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅ — all settled on branch `HOT5/118-designer-ui` (tip 8b861f1, the plan commit).

**Tests**: INCLUDED as updates, not new TDD — `tests/unit/ui/SteamMvpScreen.test.tsx` (overview-composition block) and `tests/smoke/steam-mvp.test.tsx` (70/30 grid + `#overview` order-rule assertions) reference removed/renamed surfaces and go red in CI if not updated with the implementation (research R10). **Tests run in CI only (owner policy)** — never run the suite locally; targeted single-file vitest runs are allowed; local gates are `npm run typecheck` + `npm run lint`. npm only — never pnpm. The stale-test sweep (T024) is mandatory before push — a recurring CI class per owner memory.

**Standing rules for every task** (recorded from plan.md + owner rules):

- NO code comments anywhere (owner rule, FR-023) — FR-023 outranks the `ponytail:` comment convention: resolve every deliberate simplification immediately instead of deferring with a comment, so no `ponytail:` debt can accumulate (research R11); `/ponytail-debt` still runs post-implementation and finds nothing (SC-006).
- Frozen boundaries (FR-021, SC-005): `src/engine/**`, `src/content/**`, `src/engine/save/**` (schema v21/v22 + migrations), `src/state/**`, `src/lib/**` — untouched; no save version bump; the diff touches only `src/ui/**` and `tests/**`.
- Frozen scene art (115/116/117): ForestScene (400×250) and VeinField (400×250) canvases, art modules, sprites, per-mix palettes, walk interpolation, focus ring, reduced-motion and hidden-document settling — untouched; only their parent screen's JSX moves them (D7).
- Game content always wins over the mockup (D1): layout, chrome, navigation and action placement are reproduced; the mockup's authored content (stale wallet, "Stone pick ready" wording, mine copy) is never adopted.
- No combat vocabulary in any rendered string (the smoke combat-regex gate fails the build); no new game state anywhere — the caption and outpost map derive read-only from existing state.
- Design values are transcribed from the read-only mockup (`tripodfish/designs/infiniti-pixelorama-ui.html` / `.pxo` — never modified, never copied wholesale); art is re-drawn in code per D6.
- `/frontend-design` gate (Constitution XII) runs before ANY visual code (T002); `/pixelorama` before code-drawing the outpost map and icon/plate art (T009, T013); `/web-game-playtest` for verification with a text-only verdict (T025); `/ponytail-debt` after (T027); `/speckit-git-commit-push` after commit (after_implement hook).
- PS 5.1 git-wrapper gotcha: verify every commit with `git show --stat` that only intended files landed.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4 from spec.md)
- Include exact file paths in descriptions

## User Story → Phase Mapping

| Story | Delivered by |
|---|---|
| US1 — The player navigates the designer shell (P1) 🎯 MVP | Phase 3 |
| US2 — The player works beside a persistent live scene (P1) | Phase 4 |
| US3 — The player sees the whole game in the pixel-forge language (P2) | Phase 5 |
| US4 — The player uses the game comfortably on a phone (P2) | Phase 6 |
| (Cross-cutting) CI test updates, R10 | Phase 7 |
| (Cross-cutting) Verification, FR-024 | Phase 8 |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: workspace readiness. No new dependencies (plan Technical Context — ponytail rung 4: plain Canvas 2D + React, nothing here needs one).

- [ ] T001 Verify branch `HOT5/118-designer-ui` is checked out at tip 8b861f1 (the plan commit); abort and report to the coordinator if the tip differs. Run `npm install` if `node_modules` is missing (npm only, never pnpm). Confirm `npm run typecheck` is green on the untouched tree before any edit.
- [ ] T002 Invoke the `/frontend-design` gate (Constitution XII — mandatory before ANY visual code) and record the design-token transcription notes from the read-only mockup (palette hexes, plate/icon geometry, breakpoints) that T003+ consume.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: shared `styles.css` foundations every story renders against — design tokens and the 65/35 grid. Both tasks edit `src/ui/styles.css`, so they run sequentially.

- [ ] T003 Replace the `.steam-screen` palette custom-property block (`src/ui/styles.css:992-1004`) with the design's dark teal token set per data-model.md § Chrome assets — `--bg:#13191c` `--panel:#1b2227` `--tile:#242e33` `--border:#414e54` `--text:#efe8d8` `--muted:#aebbc1` `--amber:#e5b472` `--green:#a4bc87` `--blue:#b5d5df`, forge wood `#ae784b`, brass `#dcad68` (FR-011; research R5).
- [ ] T004 Change the `.steam-screen main` desktop grid from `7fr/3fr` to `minmax(0,65fr) minmax(0,35fr)` — work left, scene column right (FR-004; contracts/ui-shell.md §6); retire the stale pre-115 900/688 breakpoint blocks (`src/ui/styles.css:1062-1079`); re-check `html:has(.steam-screen) scroll-padding-top` (line 1006) against the new header height once the Settings chip lands (research R9).

**Checkpoint**: tokens + grid land with zero JSX edits; `npm run typecheck` + `npm run lint` green; no engine/content/save file touched.

---

## Phase 3: User Story 1 — The player navigates the designer shell (Priority: P1) 🎯 MVP

**Goal**: six-tab rail in design order (Forest first, Inventory last), fresh default Forest, top-right Settings dropdown on every tab, and the Inventory tab hosting the stockpile ledger with the production lanes deleted (FR-001–FR-003, FR-007 ledger side, FR-010).

**Independent Test**: quickstart V1 at desktop width — fresh load shows Forest selected, rail reads Forest → Inventory, Settings opens on all six tabs, keyboard Home/End land on Forest/Inventory, the Inventory tab lists every resource with available/reserved/net values. Fully testable without any chrome reskin.

### Implementation for User Story 1

- [ ] T005 [US1] Rework the tab model in `src/ui/screens/SteamMvpScreen.tsx`: `ScreenTab = SteamTabId | "inventory"`; reorder + rename `SCREEN_TABS` (`:27-34`) to the contract §1 order (Forest, Mine, Workshop, Power, Tower, Inventory) with panel ids `#forest`…`#inventory`; default tab state `"overview"` → `"forest"` (D5); `baseTab` mapping (`:274`) carries over as `"inventory" ? "workshop" : tab`; `handleNewProfile` focus target `tab-overview` → `tab-forest` (R1, R7); the roving-focus ARIA handler (`:1682-1716`) stays untouched — Home/End resolve against the ordered list for free (shape per data-model.md § ScreenTab; FR-001, FR-010).
- [ ] T006 [US1] Move the Save settings panel from the aside into a "Settings" chip at the top-right of the header bar, opening a dropdown popover: `aria-expanded` on the chip, closes on Escape and outside click, returns focus to the chip; KEEP `#export-save`, `#original-option` hidden-when-null, `#import-save` file input, `#storage-status` and all handlers unchanged; present on every tab including Mine (D4 overrides the mockup's Mine-tab hiding rule); header layout mark → brand → era chip → wallet (margin-left auto) → Settings chip per contracts/ui-shell.md §2 (FR-003; research R2).
- [ ] T007 [US1] Turn the `#overview` tabpanel into the Inventory tab in `src/ui/screens/SteamMvpScreen.tsx` + `src/ui/styles.css`: DELETE the production-lane machinery — `OVERVIEW_GATHER_IDS`/`OVERVIEW_WORKSHOP_IDS`/`OVERVIEW_PROCESSING_IDS`, `PROCESSING_ROW_IDS`, `POWER_TOWER_ROW_IDS`, `AWAITING_WITHOUT_PICK`, `awaitingIds`, the `gatherRows`/`workshopRows`/`processingRows`/`powerRowList`/`towerRowList` lists, `phaseText`/`steamRateText`/`manualLaneText`, the `inOverview` conditionals and `#overview`-scoped CSS (styles.css `:1218-1233`, `:1251`, `:1264-1266`); KEEP `overviewViews` renamed (e.g. `allTabViews`) solely for the `runAction`/`repeatAction`/`toggleProcessorAction`/`stopAction`/`toggleBoilerAction` fallback lookups (`:589-604`) — announcements and blockers resolve from any tab; collapse the `!inOverview` guards on `boilerControlsBlock`/`boilerStatusBlock`/`utilityKv`/`processorBody`/`legacyBlock` to unconditional worksite-tab renders; `rowPanelNow`/`jumpNearby` lose their overview branch, jump semantics unchanged (research R7, FR-002). Move the stockpile `<details>` from the aside into the `#inventory` panel as an always-visible ledger rendering the existing `view.stockRows` — shape per data-model.md § Stockpile ledger, no shape change — and re-point `handleStockJump` to "select the Inventory tab and focus the ledger" (US1 AS5; contracts/ui-shell.md §3 goals surfaces).

**Checkpoint**: quickstart V1 passes at desktop width (Forest default, design-order rail, Settings dropdown on all six tabs, keyboard rail, Inventory-as-ledger); `npm run typecheck` + `npm run lint` green; US1 is the shippable MVP increment — no reskin required.

---

## Phase 4: User Story 2 — The player works beside a persistent live scene (Priority: P1)

**Goal**: desktop 65/35 split with a persistent right-hand scene column — Forest scene on Forest, vein field on Mine, code-drawn 192×192 outpost map on Workshop/Power/Tower/Inventory — with the design's status caption above it, Quest Book + goals re-homed beneath, and the narrow JS branch collapsed into the existing CSS order rules (FR-004–FR-006, FR-008).

**Independent Test**: quickstart V2 at desktop width — each tab's right column shows the right scene at column width, pixelated; gather wood fires the tree-fall response; Discover walks the miner; installing the boiler lights the outpost map; the caption updates through the ladder; resizing across 960px loses no tab selection, scene state or focus.

### Implementation for User Story 2

- [ ] T008 [US2] Re-home the scene surfaces in `src/ui/screens/SteamMvpScreen.tsx` + `src/ui/styles.css`: move `ForestScene` (`:1546`) and `VeinField` (`:1572`) out of the Forest/Mine panels into the right scene column (components, art modules and refs frozen — `forestSceneRef.fell()` stays mounted only while the Forest tab is active, exactly as today; research R3); delete `useNarrowLayout` (`:93-104`) and the narrow JSX branch (`:1719-1749`) — a single JSX tree ordered work column → scene column, with the existing `display: contents` + `order` CSS mechanism (styles.css `:1131-1141`) handling ≤959px stacking (research R2); move the canvas scaling rules (`#forest-scene`/`.vein-field`: `width: 100%; height: auto; image-rendering: pixelated`, styles.css `:1163`, `:1269`) to the scene-column wrapper, canvases keep their frozen native `width`/`height` attributes (D7, FR-004, FR-005).
- [ ] T009 [P] [US2] Invoke the `/pixelorama` gate, then create `src/ui/components/outpostMapArt.ts` — code-drawn terrain, roads, trees, equipment buildings, lit windows and smoke particles ported from the mockup's `drawScene` code (mockup lines ~1363-1500, 2085-2110) per D6; NOT ported (mockup-only chrome excluded by D2/FR-006): the Grid checkbox, `outpost-stats` dl, `outpost-feedback` jump button, per-tab map headings (research R4). Pure drawing functions — no state, no RNG (Constitution IV).
- [ ] T010 [US2] Create `src/ui/components/OutpostMap.tsx` — 192×192 native canvas component following the `ForestScene`/`forestSceneArt` convention: baked static terrain, one rAF loop, `document.hidden` + `prefers-reduced-motion` settling (FR-018); read-only props per data-model.md § OutpostMap inputs — `installed: { workbench, furnace, boiler, processor }` from `state.machines[id].installed`, `steamRunning` from `view.utilityRows[0].allocated > 0`; buildings render per installed flag; lit + smoke animate ONLY while `steamRunning` (spec edge case); CSS-scaled to the column, `image-rendering: pixelated` (D6, FR-005).
- [ ] T011 [US2] Wire the scene column in `src/ui/screens/SteamMvpScreen.tsx`: select the scene surface per active tab (Forest → Forest scene, Mine → vein field, Workshop/Power/Tower/Inventory → OutpostMap; mapping per data-model.md § SceneColumnContent); add the status caption above the scene as `● <status>` from a pure derive function — the caption ladder in data-model.md § SceneColumnContent in priority order: `view.proof.won` → "Steam Age complete" > Steam running → "Steam running" > processor demand without Steam → "Steam waiting" > pickaxe owned → pick-ready wording using the game's own terminology (D1 — NOT the mockup's stale "Stone pick ready"; exact wording finalized at the `/frontend-design` gate) > "Hand gathering"; no new state may be introduced (FR-005, FR-006).
- [ ] T012 [US2] Re-home Quest Book and Quest goals from the aside into the scene column in `src/ui/screens/SteamMvpScreen.tsx` + `src/ui/styles.css`: desktop — beneath the scene (column order: caption, scene, Quest Book, Quest goals per contracts/ui-shell.md §3); mobile — stacked after the scene via the order rules; pinning, progress and jump behavior unchanged (FR-008, D2 — constitution "goals are always visible" overrides the mockup's hiding rule).

**Checkpoint**: quickstart V2 passes at desktop width (scene column on every tab, frozen scene behavior intact, caption ladder, 960px-resize resilience); `npm run typecheck` + `npm run lint` green.

---

## Phase 5: User Story 3 — The player sees the whole game in the pixel-forge language (Priority: P2)

**Goal**: the full chrome reskin over the settled layout — forged plate buttons, code-drawn pixel icons replacing every text glyph, design row layout, segmented amber progress, Excalifont display headings, design notices — plus the quick-stock strip retirement (FR-007, FR-009, FR-011–FR-018). All icons and plates code-drawn; behavior, labels, reason logic and accessibility semantics unchanged.

**Independent Test**: quickstart V4 — every button/tab/toggle renders with the design's plate/icon treatment and no layout shift between states; glyphs `⚒ ◆ ◇ ⬢ ⬡` gone; wallet tokens are the game's four resources with pixel icons; quick-stock strip absent while wallet + Inventory ledger carry the numbers; reduced motion suppresses transitions while plates/focus rings stay visible.

### Implementation for User Story 3

- [ ] T013 [US3] Invoke the `/pixelorama` gate, then create `src/ui/components/PixelIcon.tsx` porting both mockup mechanisms verbatim as code-drawn modules (research R5): `pixelMasks` (13 masks — wood, stone, ore, pick, bench, forest, steam, ingot, tower, inventory-grid, quest, water, furnace — 12×12 rows of 12-char strings) + `pixelPalette` (13 colors) + a `pixelIcon()` 10×10 canvas drawer (mockup lines ~884-928), with game aliases per FR-013/D8 (flint → stone mask; iron/ores → ore family; ingots → ingot; wood → wood); `forgePlate()` 96×24 plates per state (timber primary / slate secondary × ready/hover/pressed/locked/complete/selected + brass focus ring, mockup lines ~2113-2143) and the `mountForgedControls` mechanism — one mount at module load converting each plate to a data-URL CSS custom property applied as pixelated border/background images. No external image assets (FR-012, FR-013).
- [ ] T014 [US3] Replace every text glyph with pixel icons in `src/ui/screens/SteamMvpScreen.tsx`: header mark `⚒` → pick icon (KEEP `aria-hidden`); wallet tokens `◆ ◇ ⬢ ⬡` → wood/stone/ingot/ingot icons — the four token ids (`bar-wood`, `bar-flint`, `bar-copper-ingot`, `bar-iron-ingot`), values from `veinRuntime.state.stock` and aria-labels all KEEP, only glyphs swap (research R8, D8, FR-009); tab buttons ≈20px icons per contract §1 mask column; action-row names ≈26px icons; tool-stamp icons inside action buttons; quest title icon (FR-013).
- [ ] T015 [US3] Apply the forged chrome to `src/ui/styles.css`: buttons render as the T013 plates — timber primary / slate secondary × ready / hover / pressed (inset shift) / locked (hatch + padlock mark) / complete (muted) / selected, brass focus ring, no layout shift between states; panels go square-cornered with inset bevel highlights and `--tile` inner surfaces for kv/inputs (FR-011, FR-012; contracts/ui-shell.md §5). All button behavior, enable/disable semantics and labels KEEP.
- [ ] T016 [US3] Restyle action rows to the design layout in `src/ui/screens/SteamMvpScreen.tsx` + `src/ui/styles.css`: column 1 pixel icon (~26px) + bold name + detail small; column 2 inputs/outputs small (KEEP the hide-held rule for wood/stone gather rows); column 3 action button with tool-stamp icon + verb label, reason small, jump button — KEEP `data-command`, `data-item`, `data-state`, the `${action.id}-reason` ids, `aria-describedby`, `aria-disabled`, `aria-label`, `data-jump` hidden logic and `jumpLabel` text, completion labels, and today's row information/reason logic/jump behavior (FR-014; contracts/ui-shell.md §4).
- [ ] T017 [US3] Render progress indicators as segmented amber pixel bars in `src/ui/styles.css` — quest pin meter, manual batch, Steam batch, proof; KEEP the `<progress>` elements, values and `aria-label`s (FR-015).
- [ ] T018 [US3] Typography + notices chrome in `src/ui/styles.css`: Excalifont (already embedded) on brand, panel headings, Inventory summary and the Forest primary gather button (which keeps its large wooden-plate treatment); body type keeps the current stack (FR-016); offline-summary and save-recovery notices, jump links, shortage/muted text and focus outlines adopt the design colors and square chrome with behavior and text unchanged (FR-017); `prefers-reduced-motion` keeps suppressing transitions and scene animations as today (FR-018).
- [ ] T019 [US3] Delete the quick-stock strip entirely in `src/ui/screens/SteamMvpScreen.tsx` + `src/ui/styles.css`: `QuickEntry` type, `quickEntries` memo (`:357-415`), `quickChanges` state + change-flash effect (`:417-437`), `prevQuickRef` usage, the `#quick-stock` section (`:1422-1432`), and the `.quick-stock`/`#quick-stats`/`.quick-stat`/`data-change` CSS rules (styles.css `:1210-1217`, `:1234-1242`, `:1256-1259`); KEEP `lastActionRef` — still used by action/legacy/fuel/reserve handlers — dropping only its quick-stat coupling (research R6, FR-007, D3: wallet + Inventory ledger carry the same numbers).

**Checkpoint**: quickstart V4 passes; a fresh profile can run the full early loop with announcements unchanged; `npm run typecheck` + `npm run lint` green; zero code comments in the diff.

---

## Phase 6: User Story 4 — The player uses the game comfortably on a phone (Priority: P2)

**Goal**: phone adaptation — compact rail at ≤470px, minimal bar at ≤365px, ≥44px touch targets everywhere, single-column stacking verified end-to-end at 390px (FR-019, FR-020).

**Independent Test**: quickstart V3/V4 at ~390px width — tabs switch, Settings opens, scene stacks below work, rows and controls operable without overflow or clipped labels; the bar fits brand + wallet + Settings at 365px.

### Implementation for User Story 4

- [ ] T020 [US4] Add the ≤470px compact rules in `src/ui/styles.css`: tab buttons stack icon over label at compact type sizes, wallet/rows compact, no horizontal overflow (FR-019); confirm the ≤959px single-column order (work first → scene column → goals surfaces after) still holds from the T008/T012 order rules.
- [ ] T021 [US4] Add the ≤365px minimal-bar rules in `src/ui/styles.css`: brand, wallet and Settings fit without wrapping or clipping (FR-019); KEEP the existing ≥44px touch-target rules (styles.css `:1158`, `:1177-1179`) and verify every navigation + gameplay action is operable at 390px viewport width (FR-020; research R9).

**Checkpoint**: quickstart V3 at 390px — the early loop completes with identical engine outcomes and unchanged announcements; no overflow at 365px.

---

## Phase 7: CI Test Updates (stale-test sweep class)

**Purpose**: R10 — two test files reference removed/renamed surfaces and go red in CI if not updated with the implementation. CI is the counting authority; red/green is verified in CI, not locally (owner policy), so these updates mirror the shipped surfaces rather than running TDD-first locally.

- [ ] T022 [P] Update `tests/unit/ui/SteamMvpScreen.test.tsx`: the "overview composition" describe (`:98-121`) — production-lane and quick-stat assertions become Forest-default + Inventory-tab assertions (rail order, `#inventory` ledger content, Settings chip); vein-loop tests (stock snapshots, `:226-255`) and `tab-mine` focus assertions stay unchanged (research R10).
- [ ] T023 [P] Update `tests/smoke/steam-mvp.test.tsx`: the "70/30 desktop grid" CSS-string assertion and the `#overview` work-first order rule (`:92-103`) become 65/35 + the new order rules; the keyboard Forest→Workshop routing test stays green (jump behavior unchanged); the combat-word smoke gate stays green (research R10).
- [ ] T024 Sweep `tests/**` for stale references to removed surfaces — grep for `overview`, `quick-stock`, the glyphs `⚒ ◆ ◇ ⬢ ⬡`, `7fr/3fr`/`70/30`, and the retired 900/688 breakpoint strings; fix any hit beyond the two files above. R10 scopes the update to exactly those two files — a third hit means an unplanned surface moved; report it to the coordinator. Mandatory before push.

**Checkpoint**: both CI files match the shipped shell; sweep clean; targeted single-file vitest runs of the two updated files pass locally (allowed); the full suite stays CI-only.

---

## Phase 8: Verification & Ledger (Polish & Cross-Cutting Concerns)

**Purpose**: quickstart V5 + the workflow's closing gates.

- [ ] T025 [US1-US4] Run the `/web-game-playtest` verification pass per quickstart V1–V4 at desktop (≥960px/1280px) AND mobile (~390px) width with a **text-only verdict** (owner rule, FR-024): fresh-load shell structure, scene column on every tab, the full early loop at both widths with identical outcomes, chrome spot checks (plate states, segmented progress, icons, glyphs gone, reduced motion), zero console errors. Screenshots are a last resort — at most two, via a fresh subagent, asking the coordinator before more.
- [ ] T026 Preservation gates (SC-005, SC-006): `git diff --stat` against the branch base touches only `src/ui/**` and `tests/**` — no engine, content or save-schema file; an existing v21/v22 steam save loads via Settings → Import without warning and the save version is unchanged; `npm run typecheck` + `npm run lint` green; no combat vocabulary in any new UI text.
- [ ] T027 Run `/ponytail-debt` — expect nothing: FR-023 (zero comments) means every simplification was resolved immediately during implementation; also grep the diff for any introduced comment and remove it.
- [ ] T028 Update the Feature Ledger `.specify/memory/roadmap.md` with the 118 row (delivered scope: six-tab designer shell, 65/35 scene column, outpost map, pixel-forge chrome, phone adaptation, CI test updates); commit + push land via the `/speckit-git-commit-push` after_implement hook (verify with `git show --stat` — PS 5.1 git-wrapper gotcha).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — T001 first, T002 immediately after (the gate precedes all visual work).
- **Foundational (Phase 2)**: depends on Setup; T003 → T004 (same file). Blocks all story phases — every story renders against the tokens and grid.
- **US1 (Phase 3)**: depends on Phase 2. The MVP increment.
- **US2 (Phase 4)**: depends on Phase 3 — the scene column re-homes the aside US1 dismantled (T008 collapses the branch whose JSX US1's T006/T007 reshapes); T009 [P] can run beside T008 (different files); T010 → T011 → T012 sequential (same screen file).
- **US3 (Phase 5)**: depends on Phase 4 — the reskin applies over the settled layout (spec: "layout (US1/US2) must be right first, then the reskin applies over it"); T013 precedes T014/T015/T016 (plates/icons consumed); T019 is independent within the phase.
- **US4 (Phase 6)**: depends on Phase 5 — compact rules restyle the icon-over-label rail the chrome phase built; T020 → T021 sequential (same file).
- **Tests (Phase 7)**: depends on Phases 3–6 (the updates mirror the shipped surfaces); T022 ∥ T023 (different files); T024 after both.
- **Verification (Phase 8)**: depends on everything; T025 → T026 → T027 → T028.

### User Story Dependencies

- **US1 (P1)**: after Foundational — no dependencies on other stories. Independently testable (V1) without any reskin.
- **US2 (P1)**: after US1 — consumes the dismantled aside; independently testable (V2) once landed.
- **US3 (P2)**: after US2 — pure reskin over the settled layout; independently testable (V4).
- **US4 (P2)**: after US3 — pure CSS layer; independently testable (V3 at 390px).

### Within Each User Story

- Tab model before tab-content moves (US1: T005 → T007).
- Art modules before their scene component before wiring (US2: T009 → T010 → T011).
- Icon/plate module before every consumer (US3: T013 → T014/T015/T016).
- Each checkpoint leaves `npm run typecheck` + `npm run lint` green and the frozen boundaries untouched.

### Parallel Opportunities

- T009 [P] runs beside T008 (new art module vs screen JSX).
- T022 ∥ T023 (different test files).
- Single worker executes sequentially; [P] marks record where a second worker could split the phase.

---

## Parallel Example: Phase 4

```bash
# T008 (screen restructure) and T009 (new art module) touch different files:
Task: "Re-home ForestScene/VeinField + collapse narrow branch in src/ui/screens/SteamMvpScreen.tsx"
Task: "Create src/ui/components/outpostMapArt.ts (code-drawn port per D6)"
```

---

## Implementation Strategy

### MVP First (US1 only)

1. T001 → T002 (gates) → Phase 2 (tokens + grid).
2. Phase 3 (US1) → **STOP and VALIDATE**: quickstart V1 passes at desktop width — the designer shell navigates with zero reskin.
3. Phase 4 (US2) → V2: the persistent scene column — the handoff's core layout element.
4. Phase 5 (US3) → V4: the pixel-forge chrome.
5. Phase 6 (US4) → V3 at 390px: phone adaptation.
6. Phases 7–8 → CI test updates, playtest verdict, preservation gates, ledger.

### Incremental Delivery

Each phase ends with typecheck + lint green and the frozen boundaries (engine/content/save) untouched; stop at any checkpoint to validate the delivered phase independently. US1+US2 alone already satisfy the headline layout requirements (tab order, Inventory-last, top-right Settings, 65/35, scene-right); the chrome and phone phases layer over without changing behavior.

## Notes

- No code comments anywhere (owner rule, FR-023) — outranks the `ponytail:` convention; resolve shortcuts immediately (research R11).
- Tests run in CI only — never run the suite locally; targeted single-file vitest runs allowed. npm only, never pnpm.
- The mockup is a read-only input: values transcribed, art re-drawn in code (D6); nothing under `tripodfish/designs/` is modified or copied wholesale.
- Game content wins over mockup content (D1): the stale wallet, "Stone pick ready" wording and mine copy are never adopted; wallet keeps the game's four resources (D8).
- Goals stay visible (D2) and Settings stays available on every tab including Mine (D4) — the constitution overrides the mockup's hiding rules in both places.
- Tab selection is session-only state — a save never carries a renamed tab id; no save version bump (FR-021, SC-005).
- `MineScreen` (coal era) and its village scene are out of scope — `SteamMvpScreen` is the only screen touched.
- PS 5.1 git-wrapper gotcha: verify every commit with `git show --stat` that only intended files landed.