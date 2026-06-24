# Tasks: UI Navigation Redesign

**Feature**: `014-ui-nav-redesign` | **Branch**: `014-ui-nav-redesign`

**Input**: Design documents from `specs/014-ui-nav-redesign/`

**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓

**Tests**: Not explicitly requested — test tasks are omitted. Smoke test *update* (existing file) is included in the Polish phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. US1 + US2 are the P1 MVP; US3–US5 are P2 increments.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no inter-task dependencies within the phase)
- **[Story]**: `[US1]`–`[US5]` maps to spec.md user stories
- Exact file paths included in all task descriptions

---

## Phase 1: Gate (Constitution Principle XII)

**Purpose**: Clear the mandatory Frontend-Design gate before any React component or CSS code is written. Per `plan.md` Constitution Check, Principle XII is a **hard gate** — no UI code may be authored until this skill runs and produces a binding design decision.

- [ ] T001 Run `/frontend-design` skill and obtain binding design decisions covering: sidebar column width and visual treatment, active-entry highlight style (colour, border, shadow), Mine/Depleted button layout within the 2-row MineScreen grid, and screen-area sizing within the 1280×720 stage — record decisions before proceeding to Phase 2

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Type definition and CSS groundwork that every user story depends on. No component rendering code yet.

**⚠️ CRITICAL**: No user story component work can begin until this phase is complete.

- [ ] T002 Add `type NavScreen = "mine" | "inventory" | "equipment" | "market"` to `src/ui/App.tsx` per `data-model.md` §1; position before the component function; confirm the type is usable by `Sidebar.tsx` (import or co-locate)
- [ ] T003 [P] Add `.nav-sidebar` CSS rule to `src/ui/styles.css` — a minimal wrapper rule (~4 lines: `border-right` separator, horizontal padding) for the sidebar `<nav>` container that sets the column boundary alongside the existing `.nav-rail__list`, `.nav-rail__item`, `.nav-rail__item--active`, `.nav-rail__label` selectors already present in the file (R-001 in `research.md`; no other new selectors)

**Checkpoint**: `NavScreen` type is available; `.nav-sidebar` rule exists; no functional change visible yet

---

## Phase 3: User Story 1 — Sidebar Navigation Shell (Priority: P1) 🎯 MVP

**Goal**: Persistent left sidebar with four labelled entries (Mine, Inventory, Equipment, Market); tapping an entry immediately switches the main content area; Mine is highlighted as active on load.

**Independent Test**: Load the game. Verify the sidebar is present with four entries. Tap each entry in turn and confirm the main content area changes, with the tapped entry highlighted as active. (P2 screens may show empty content until Phases 5–7.)

- [ ] T004 [US1] Create `src/ui/components/Sidebar.tsx` — stateless presentational component with props `{ activeScreen: NavScreen; onNavigate: (screen: NavScreen) => void }`; render `<nav className="nav-sidebar"><ul className="nav-rail__list">` with four `<li><button className="nav-rail__item [--active]">` entries for Mine, Inventory, Equipment, Market in that order; apply `.nav-rail__item--active` to the entry whose `screen === activeScreen`; set `aria-current="page"` on the active entry and `undefined` on others; each button's accessible name must equal its label text so smoke tests can use `getByRole("button", { name: "Mine" })` etc. (BC-S1 through BC-S7 in `contracts/sidebar.md`)
- [ ] T005 [US1] Modify `src/ui/App.tsx` — add `const [activeScreen, setActiveScreen] = useState<NavScreen>("mine")`; replace the direct `<MineScreen />` render with `<div className="shell-body"><Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} /><div className="screen-area">{activeScreen === "mine" && <MineScreen />}</div></div>`; the `shell-body` CSS (`grid-template-columns: auto minmax(0, 1fr)`) and `.screen-area` class already exist from the feature-004 stub — no new layout rules needed; InventoryScreen/EquipmentScreen/MarketScreen conditionals are added in their own story phases (T010, T013, T015) (BC-A1 through BC-A4 in `contracts/screens.md`)

**Checkpoint**: Sidebar visible with all four entries; Mine entry highlighted on load; Mine screen renders in the content area; tapping other entries switches `activeScreen` (content area blank for P2 screens — expected until Phases 5–7)

---

## Phase 4: User Story 2 — Mine Screen with Visible Depleted State (Priority: P1) 🎯 MVP

**Goal**: Mine button fully within stage bounds at all times; "Swing" label renamed to "Mine"; Depleted state is always interactive (triggers regen on tap, never `disabled`); Mine screen stripped down to VeinPanel + SwingButton only.

**Independent Test**: Mine until the vein depletes. Verify the Depleted indicator is fully visible within the game window with no clipping or scrolling required. Tap it; verify the vein regenerates and the Mine button reappears.

- [ ] T006 [P] [US2] Modify `src/ui/components/SwingButton.tsx` — remove `disabled={depleted}` so the button is always enabled in both states; change `aria-label` to `"Mine"` when `depleted === false` and `"Depleted"` when `depleted === true`; change visual label text from `"Swing"` to `"Mine"` for the active state (keep `"Depleted"` for the depleted state); `onSwing` callback fires on click regardless of `depleted` — both states dispatch `{ type: "swing" }` and the engine's `ensureRegen` stage handles regen automatically (BC-SB1 through BC-SB6 in `contracts/swing-button.md`; R-004 in `research.md`)
- [ ] T007 [P] [US2] Simplify `src/ui/screens/MineScreen.tsx` — remove the `__mid` div and all its contents; remove imports for `Inventory`, `ToolPanel`, `MarketPanel`; remove the `payoutTotal` and `canSell` derivation block (these move verbatim to `MarketScreen.tsx` in T014); retain `useSyncExternalStore` subscription, `firstSite`/`sumDecimalMap` helpers, per-swing yield delta tracker (`prevInvRef`, `floatRef`, yield-delta logic), `VeinPanel` in `__top`, and `SwingButton` in `__bottom` (BC-M1 through BC-M6 in `contracts/screens.md`; R-003 in `research.md`)
- [ ] T008 [P] [US2] Update `.mine-screen` CSS in `src/ui/styles.css` — remove the feature-013 `grid-template-rows: auto auto 1fr` override that produced the 3-row layout; the grid reverts to the 2-row default (`auto 1fr` for `__top` + `__bottom`); also remove or simplify the `mine-screen__top` two-column template (`minmax(0, 1fr) minmax(0, 1.4fr)`) since `__top` now contains only `VeinPanel` and no longer needs a side-by-side column split (R-003 in `research.md`)

**Checkpoint**: Mine screen shows only VeinPanel + SwingButton; Mine button and Depleted indicator are both fully within the 1280×720 stage bounds with no overflow or clipping; tapping Depleted dispatches `{ type: "swing" }` and engine `ensureRegen` regenerates the vein; SC-001 satisfied

---

## Phase 5: User Story 3 — Inventory Screen (Priority: P2)

**Goal**: Dedicated inventory view accessible via sidebar showing per-ore-type quantities; the existing `<Inventory>` component is reused unchanged.

**Independent Test**: Mine several swings, tap "Inventory" in the sidebar, verify per-channel ore counts match what was collected. Sell all ore, return to Inventory, verify counts are zero.

- [ ] T009 [P] [US3] Create `src/ui/screens/InventoryScreen.tsx` — thin store subscription root: call `useSyncExternalStore(store.subscribe, store.getState)` to get current state; render `<Inventory inventory={state.mine.inventory} oreTypes={content.oreTypes} />` with identical props to the former MineScreen usage; no prop derivation beyond the direct state reads (BC-IS1 through BC-IS4 in `contracts/screens.md`)
- [ ] T010 [US3] Modify `src/ui/App.tsx` — add `import { InventoryScreen } from "./screens/InventoryScreen"`; add `{activeScreen === "inventory" && <InventoryScreen />}` inside the `screen-area` div after the mine conditional (from T005)

**Checkpoint**: Tapping Inventory in the sidebar displays per-channel ore rows with correct quantities; selling ore and returning shows zeroed counts

---

## Phase 6: User Story 4 — Equipment Screen (Priority: P2)

**Goal**: Dedicated equipment/pickaxe upgrade view; heading and sidebar label both read "Equipment" (not "Pickaxes"); existing `<ToolPanel>` is reused with minimal rename.

**Independent Test**: Navigate to Equipment. Verify all pickaxe tiers listed, the equipped tier visually marked, and "Equipment" as the screen heading. Earn enough credits and verify the Buy button enables; tap it and confirm the next tier becomes equipped.

- [ ] T011 [P] [US4] Modify `src/ui/components/ToolPanel.tsx` — change `aria-label="Pickaxes"` → `aria-label="Equipment"` on the `<section>` element; change `<h2>Pickaxes</h2>` → `<h2>Equipment</h2>`; confirm no other player-facing rendered string contains the word "Pickaxes" (grep the component); the CSS class `mine-tools` is internal and stays unchanged (BC-ES2, BC-ES3, BC-ES5 in `contracts/screens.md`; FR-011; R-008 in `research.md`)
- [ ] T012 [P] [US4] Create `src/ui/screens/EquipmentScreen.tsx` — thin store subscription root: call `useSyncExternalStore`, render `<ToolPanel pickaxes={content.pickaxes} equippedPickaxeId={state.mine.equippedPickaxeId} credits={state.mine.credits} onBuy={() => store.dispatch({ type: "buyUpgrade" })} />` (BC-ES1 in `contracts/screens.md`)
- [ ] T013 [US4] Modify `src/ui/App.tsx` — add `import { EquipmentScreen } from "./screens/EquipmentScreen"`; add `{activeScreen === "equipment" && <EquipmentScreen />}` inside the `screen-area` div

**Checkpoint**: Tapping Equipment shows all pickaxe tiers under the "Equipment" heading; Buy buttons are enabled/disabled per affordability; the word "Pickaxes" no longer appears in any player-facing rendered text; SC-005 satisfied

---

## Phase 7: User Story 5 — Market Screen (Priority: P2)

**Goal**: Dedicated market view with per-channel prices, countdown, and Sell All button; `payoutTotal`/`canSell` computation migrates from `MineScreen.tsx` into `MarketScreen.tsx`.

**Independent Test**: Accumulate ore, navigate to Market, verify prices and countdown are displayed. Tap Sell All, verify credits increase by the correct amount and ore drops to zero. Return immediately — verify Sell All is now disabled.

- [ ] T014 [US5] Create `src/ui/screens/MarketScreen.tsx` — thin store subscription root: call `useSyncExternalStore(store.subscribe, store.getState)`; derive `payoutTotal = Σ state.mine.inventory[channel] × state.market.prices[channel]` using the identical `Decimal` formula copied verbatim from `MineScreen.tsx` (same `sumDecimalMap` helper); derive `canSell = payoutTotal.gt(0)`; render `<MarketPanel oreTypes={content.oreTypes} market={state.market} tickIntervalMs={content.marketTuning.tickIntervalMs} payoutTotal={payoutTotal} canSell={canSell} onSellAll={() => store.dispatch({ type: "sellAll" })} onSettle={(nowMs) => store.dispatch({ type: "settleMarket", nowMs })} />` (BC-MS1 through BC-MS6 in `contracts/screens.md`)
- [ ] T015 [US5] Modify `src/ui/App.tsx` — add `import { MarketScreen } from "./screens/MarketScreen"`; add `{activeScreen === "market" && <MarketScreen />}` inside the `screen-area` div

**Checkpoint**: Tapping Market shows per-channel prices and countdown; Sell All enabled when ore held, disabled when empty; selling correctly increases credits and zeroes inventory; market countdown continues running regardless of which screen is active (spec §Edge Cases; FR-016)

---

## Final Phase: Polish & Cross-Cutting Concerns

**Purpose**: Smoke test alignment, regression verification, ponytail debt harvest.

- [ ] T016 Update `tests/smoke/app.test.tsx` — apply all selector changes from R-007 in `research.md`: (1) `getByRole("button", { name: "Swing" })` → `{ name: "Mine" }`; (2) `getByLabelText("Pickaxes")` → `getByLabelText("Equipment")`; (3) prepend `fireEvent.click(screen.getByRole("button", { name: "Market" }))` sidebar navigation before any assertions that query Market-screen content; (4) prepend `fireEvent.click(screen.getByRole("button", { name: "Equipment" }))` before Equipment-screen assertions; (5) update any four-surfaces mount assertions to check sidebar entries (via `getByRole("button", { name: "Mine" })` etc.) instead of querying for inline panels
- [ ] T017 [P] Run `npm test` in the repository root to execute all Vitest/jsdom smoke tests — confirm zero regressions across all modified files (SwingButton, MineScreen, ToolPanel, Sidebar, InventoryScreen, EquipmentScreen, MarketScreen, App); if tests fail, fix before proceeding
- [ ] T018 Run `/ponytail-debt` to harvest all `ponytail:` comments introduced during implementation and confirm Principle X (ponytail minimalism) compliance: no new `npm` dependencies added, `.nav-rail__*` CSS reused wholesale (R-001), no reinvented abstractions

---

## Dependencies & Execution Order

### Phase Dependencies

- **Gate (Phase 1)**: No dependencies — must complete before **any** UI code is authored (Principle XII hard gate)
- **Foundational (Phase 2)**: Depends on Gate — **BLOCKS** all user story phases
- **US1 Shell (Phase 3)**: Depends on Foundational (T002, T003)
- **US2 Mine Fix (Phase 4)**: Depends on Foundational; component edits (SwingButton, MineScreen) are independent of the shell but should logically follow US1 so the depleted-state fix is tested in the new layout
- **US3 Inventory (Phase 5)**: Depends on US1 shell (sidebar navigation required to reach the screen)
- **US4 Equipment (Phase 6)**: Depends on US1 shell; independent of US3
- **US5 Market (Phase 7)**: Depends on US1 shell; independent of US3/US4; the `payoutTotal` removal from MineScreen (T007) creates a temporary gap — safe because MarketPanel is not rendered anywhere until MarketScreen is wired (T015)
- **Polish (Final Phase)**: Depends on all desired stories complete

### User Story Dependency Graph

```
Phase 1 (Gate: T001)
  └─ Phase 2 (Foundational: T002, T003)
      ├─ Phase 3 (US1: T004, T005) ─────────┐
      │                                       ├─ Phase 5 (US3: T009, T010)
      │                                       ├─ Phase 6 (US4: T011, T012, T013)
      │                                       └─ Phase 7 (US5: T014, T015)
      └─ Phase 4 (US2: T006, T007, T008) ← independent of shell; logically after US1
```

### Within Each Phase

- Phase 4: all three tasks (T006, T007, T008) touch different files — all parallelisable
- Phase 6: T011 (ToolPanel.tsx) and T012 (EquipmentScreen.tsx) are different files — parallelisable
- Once US1 shell is complete (T005): T009, T011, T012, T014 are all new files with no inter-dependencies — can all run in parallel

---

## Parallel Execution Examples

### Phase 2 (Foundational)

```bash
# Both can start simultaneously — different files:
Task T002: "Add NavScreen type to src/ui/App.tsx"
Task T003: "Add .nav-sidebar CSS rule to src/ui/styles.css"
```

### Phase 4 (US2 — Mine Screen Fix)

```bash
# All three can start simultaneously — different files, no inter-dependencies:
Task T006: "Modify src/ui/components/SwingButton.tsx"
Task T007: "Simplify src/ui/screens/MineScreen.tsx"
Task T008: "Update mine-screen CSS in src/ui/styles.css"
```

### P2 Screens (after T005 completes)

```bash
# All four new screen files can be authored in parallel:
Task T009: "Create src/ui/screens/InventoryScreen.tsx"
Task T011: "Modify src/ui/components/ToolPanel.tsx"
Task T012: "Create src/ui/screens/EquipmentScreen.tsx"
Task T014: "Create src/ui/screens/MarketScreen.tsx"
```

---

## Implementation Strategy

### MVP First (P1 Stories Only)

1. Complete Phase 1: Gate (frontend-design skill)
2. Complete Phase 2: Foundational (NavScreen type + .nav-sidebar CSS)
3. Complete Phase 3: US1 — Sidebar shell
4. Complete Phase 4: US2 — Mine screen depleted-button fix
5. **STOP and VALIDATE**: Depleted indicator fully visible (SC-001); sidebar navigation functional (SC-002); Mine screen contains only vein + action (SC-004)
6. **Ship/demo MVP**: All gameplay-critical bugs fixed; all four screens reachable via sidebar (P2 screens intentionally empty until next increment)

### Incremental Delivery (Add P2 Screens)

7. Phase 5 (US3): Inventory screen → test independently → confirm ore counts match
8. Phase 6 (US4): Equipment screen → test independently → confirm "Equipment" rename (SC-005)
9. Phase 7 (US5): Market screen → test independently → confirm Sell All works
10. Final Phase: Update smoke tests → `npm test` → `/ponytail-debt`

### Single-Developer Fast Path

```
T001 → T002 ‖ T003 → T004 → T005 → T006 ‖ T007 ‖ T008
     → T009 ‖ T011 ‖ T012 ‖ T014
     → T010 → T013 → T015
     → T016 → T017 ‖ T018
```

---

## Notes

- **[P]** tasks touch different files — safe to parallelise in multi-agent or multi-developer workflows
- **[US#]** label maps each task to a specific user story for traceability; each story phase is independently testable
- The `payoutTotal`/`canSell` removal from MineScreen (T007) and addition to MarketScreen (T014) creates an intentional temporary gap — Market Sell All is unavailable during the MVP window; this resolves when T015 completes
- No new `npm` packages may be added (plan.md Constraints: ponytail rung 4); any new dependency is a constitution violation
- Constitution Principle X (ponytail) must be active throughout; reuse `.nav-rail__*` CSS wholesale per R-001 before authoring any new selectors; mark shortcuts with `ponytail:` comments for T018
- Constitution Principle XII (Frontend-Design gate) is a hard constitutional gate — T001 **cannot be skipped or deferred**; no component or CSS code may be written until the skill runs
