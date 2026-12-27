---

description: "Task list for Feature 153 — Screen Cleanup Bundle implementation"
---

# Tasks: Screen Cleanup Bundle — Title Top, Stockpile/Away/Next Panels Removed, Taller Scene

**Input**: Design documents from `/specs/153-scene-title-stockpile/` (spec.md, plan.md, research.md, quickstart.md)

**Prerequisites**: plan.md Edit Map (a)–(e) pins every change; research.md R1–R6 carries the ripple analysis; quickstart.md carries the SC-001…SC-008 validation script.

**Tests**: not TDD — the owner runs tests CI-only. Test tasks below are *updates to existing tests* for removed UI (owner rule: stale tests encoding old mechanics must be swept), verified locally via typecheck only.

**Organization**: phases follow the plan's Edit Map (a)–(e), one phase per user story. Edits to shared files (`src/ui/screens/SteamMvpScreen.tsx`, `src/ui/styles.css`) are **serialized** — no parallel edits to the same file across tasks.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US5 map to spec.md user stories
- Exact file paths and plan.md Edit Map anchors in every description; line numbers verified at `10c039d` — re-anchor on content at implement time

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: constitutional gate before any UI code is written.

- [X] T001 Invoke `/frontend-design` (Constitution XII mandatory gate) and confirm the design decision recorded in plan.md: titles lead the work area as each tab's existing `h2` (unchanged markup, new slot — zero DOM restructuring); scene frames uniform at `clamp(128px, 38vw, 345px)` on Forest/Mine/Workshop; the Stockpile bar, away panel and next-hint panel leave the top of the screen; `#feedback`/`#tool-state` status lines keep current positions (FR-003). Pure removal + two numeric CSS edits — no new components, no new dependencies, `designs/` stays read-only.

**Checkpoint**: gate cleared; implement phases may begin.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: none — no shared infrastructure, no engine or save changes (plan: engine untouched, save format untouched). All work is story-scoped; story phases proceed in the order below because of shared-file serialization.

---

## Phase 3: User Story 1 - Stockpile bar gone from every screen (Priority: P1) 🎯 MVP

**Goal**: the `<details className="worksite-stock">` summary bar is deleted entirely (not hidden) on Forest/Workshop, freeing the top slot for the title (plan Edit Map (a); research R1).

**Independent Test**: headless DOM scan for "Stockpile" across all six tabs → zero occurrences (SC-001); resource lists, action buttons and quest book below the scene unchanged (FR-009).

### Implementation for User Story 1

- [X] T002 [US1] Edit Map (a) UI side in `src/ui/screens/SteamMvpScreen.tsx`: delete `const veinBalance = …` (~line 1396 — both call sites were inside `quickStock`); delete the `quickStock` `<details className="worksite-stock">` block (~1397–1418); at the render slot (~1556) change `{compactWorksite ? <div className="worksite-readouts">{quickStock}{feedback}</div> : null}` to drop `{quickStock}` only — keep the `.worksite-readouts` wrapper and `{feedback}` (FR-003). Keep `STOCK_LABELS` (~233, other consumers ~994/~1004) and the second `feedback` render site (~1703). No code comments.
- [X] T003 [P] [US1] Edit Map (a) CSS side in `src/ui/styles.css`: delete the four dead `.worksite-stock*` rules (~1479–1483). Keep `.worksite-readouts` (~1473–1478) — still wraps `feedback`.

**Checkpoint**: no "Stockpile" text renders anywhere; SC-001 satisfied; feedback line still renders on Forest/Workshop.

---

## Phase 4: User Story 2 - Screen title leads the work area (Priority: P1)

**Goal**: each tab's existing `<h2>` (Forest ~1558, Mine ~1582 inside `.heading`, Workshop ~1628, Power ~1680, Tower ~1692; Inventory led by the `#stock` `<summary>Inventory</summary>` ~1428) is the first visible text-bearing element of the work column. **Zero DOM edits** — plan Edit Map (b) / research R2 verified the ordering; this phase is verification only, and depends on T002 (the bar left the slot).

**Independent Test**: per tab, first *visible* (non-hidden, non-zero-rect) text-bearing element of `.work` matches the tab title — SC-002. The scan MUST skip the hidden `#recovery` section (~1538–1555), which precedes the panels in DOM order on healthy loads. Mine's `#tool-state` equipped readout is content, not the title (spec edge case).

- [X] T004 [US2] No DOM restructuring — per research R2 the title move is satisfied by T002's removal. Run the SC-002 DOM check against a detached dev server (quickstart.md): on all six tabs the first visible text-bearing element of `.work` is that tab's title; the script filters `hidden`/zero-rect elements so the `#recovery` section cannot match. Exactly one title per tab on repeated tab switches.

**Checkpoint**: SC-002 verified; no tab shows two titles.

---

## Phase 5: User Story 3 - Taller, uniform scene frames (Priority: P2)

**Goal**: Forest/Mine/Workshop scene frames uniform at `clamp(128px, 38vw, 345px)` — ~345px at 1280px width, 38vw in between, 128px floor (plan Edit Map (c); research R3). Serialized after T003 (same file, `src/ui/styles.css`).

**Independent Test**: `getBoundingClientRect().height` of the scene frame: 345±2px at 1280px on all three tabs (SC-003), ≈304px at 800px and 128px at 320px (SC-004); side-panel scene on Power/Tower/Inventory stays square (FR-005).

- [X] T005 [US3] Edit Map (c) in `src/ui/styles.css`: `.forest-frame` height `clamp(128px, 38vw, 230px)` → `clamp(128px, 38vw, 345px)` (~line 1489); the Mine/Workshop scene selector (`.steam-screen:has(#mine:not([hidden])) .scene-surface, .steam-screen[data-compact-worksite] .summary .scene-surface`) height `clamp(128px, 38vw, 280px)` → `clamp(128px, 38vw, 345px)` (~line 1495). Do NOT touch base `.scene-surface { aspect-ratio: 1 / 1 }` (~1143) or the existing `overflow: hidden` / `object-fit: cover` (~1490, 1496, 1498–1500) that crop the taller canvas.

**Checkpoint**: SC-003/SC-004 satisfied; Power/Tower/Inventory side scene unchanged.

---

## Phase 6: User Story 4 - No "While you were away" report (Priority: P1)

**Goal**: the `#offline` panel, its trigger logic and the in-memory summary plumbing are deleted end-to-end; the offline catch-up **simulation** and the save format stay untouched (FR-006/FR-007; plan Edit Map (d); research R4). Serialized after T002 (shared file `src/ui/screens/SteamMvpScreen.tsx`).

**Independent Test**: load an away save (≥30 s simulated progress): zero DOM occurrences of "While you were away" / "s simulated", no `#offline` element, no Dismiss/Inspect Tower buttons — while the inventory ledger still shows the catch-up outputs (SC-005); a pre-change save round-trips with no warning or data loss (SC-008).

### Implementation for User Story 4

- [X] T006 [US4] Edit Map (d) UI side in `src/ui/screens/SteamMvpScreen.tsx`: remove `type SteamOfflineSummaryView` from the selectors import (~27); delete `REASON_TEXT` (~91–103, only consumer was the blocker list); delete `offlineSummaryText` (~166–181); delete `offlineDismissed` state (~273); remove `offlineSummary: runtime.offlineSummary,` from the `view` memo (~304); delete `summary`/`offlineHidden` (~561–562); delete `handleOfflineDismiss` (~640–643); delete the whole `#offline` `<section>` (~1496–1537 — heading, summary line, blocker list, Dismiss, Inspect Tower). Keep `#recovery` (~1538–1555, different feature) and `jumpTo` (~454 — five other consumers). No code comments.
- [X] T007 [US4] Edit Map (d) state side in `src/state/store.ts`: delete `buildOfflineSummary` (~92–120); remove `offlineSummary` from `SteamRuntime` (~88) and its six assignments (~134, 145, 155, 242, 257, 264); drop the `ReplaySummary` engine-model import (~14) and the `SteamOfflineSummaryView` type import (~36) if now unused — confirm via typecheck. Engine untouched: `advanceSteam`'s `ReplaySummary` return and the load/import catch-up replay stay (FR-007).
- [X] T008 [US4] Edit Map (d) view-model in `src/state/steam-selectors.ts`: delete the `SteamOfflineSummaryView` interface (~118–127); remove the `offlineSummary` field from `SteamViewModel` (~144) and its `offlineSummary: null` literal (~894).
- [X] T009 [US4] Test sweep for (d): in `tests/unit/ui/SteamMvpScreen.test.tsx` (~195–204) rewrite "summarizes the offline replay on return" to the inverted contract — same away-save fixture (walkthrough saved, `reinitSteam` ~30 s later): assert `document.getElementById("offline")` is null AND the inventory reflects catch-up (`copper-ingot` = "14"); the Dismiss-click assertion goes. In `tests/unit/steam/budget.test.ts` (~120–124) delete only the `offlineSummary` field assertions — keep the replay-emission assertion (~119) and inventory-stock assertions (~125–131, Pages-deploy gate: do not weaken or delete its perf assertions beyond what the removal requires); retitle to drop "offline summary" wording.

**Checkpoint**: SC-005/SC-008 satisfied; away time is still simulated into inventory/counters/goals — only the report is gone.

---

## Phase 7: User Story 5 - No "Next at the Workshop" hint (Priority: P2)

**Goal**: the `.forest-route` hint block and its `flintPick` derivation are deleted; the Go to Workshop button no longer exists (FR-008; plan Edit Map (e); research R5). Serialized after T006 (shared file `src/ui/screens/SteamMvpScreen.tsx`) and T005 (shared file `src/ui/styles.css`).

**Independent Test**: headless DOM scan across all six tabs for "Next at the Workshop" and "Go to Workshop" → zero occurrences (SC-006); Forest scene/action groups unchanged otherwise.

- [X] T010 [US5] Edit Map (e) UI side in `src/ui/screens/SteamMvpScreen.tsx`: delete the `flintPick` / `flintPickText` derivation (~1114–1115, only consumer was the hint block); delete the `.forest-route` block (~1566–1578 — heading, hint `<small>`, Go to Workshop button). No code comments.
- [X] T011 [US5] Edit Map (e) CSS side in `src/ui/styles.css`: delete the three dead `.steam-screen .forest-route*` rules (~1153–1155).
- [X] T012 [US5] Test sweep for (e) in `tests/smoke/steam-mvp.test.tsx`: rework the two Go-to-Workshop consumers to navigate via the tab rail (`getByRole("tab", { name: "Workshop" })`), preserving each scenario's real intent — ~47–50 (shortcut scenario): click the Workshop tab and keep asserting the Crafting category is selected (its default preserves the "routes back to Crafting" intent; if the original intent depended on the jump's category-switch, assert `craft-pickaxe-1` is focusable after opening Workshop instead); ~169–178 ("routes keyboard-activated Forest navigation onto the flint pickaxe row"): rewrite to reach `craft-pickaxe-1` via the Workshop tab + keyboard activation on `workshop-tab-Crafting`, preserving the focus-on-row intent (prefer the rewrite over deleting the scenario).

**Checkpoint**: SC-006 satisfied; no guided-hint UI remains.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: gates, validation and commit for the whole bundle.

- [X] T013 Static sweep per quickstart.md: grep the working tree for every removed symbol — `worksite-stock`, `quickStock`, `veinBalance`, `Stockpile`, `offlineSummary`, `While you were away`, `REASON_TEXT`, `handleOfflineDismiss`, `forest-route`, `flintPick`, `Next at the Workshop`, `Go to Workshop` — zero hits in `src/` (expected survivors: `#recovery`, `STOCK_LABELS`, `ReplaySummary`/catch-up in the engine). Confirm the updated tests from T009/T012 no longer reference removed UI.
- [X] T014 Local gates in order (npm only, never pnpm): `npm run typecheck`, `npm run lint`, `npm run build` — all clean; the full Vitest suite stays CI-only (owner rule), CI is the counting authority for T009/T012.
- [X] T015 Run `/ponytail-debt` — expect zero new `ponytail:` comments (the diff is pure deletion + two numeric CSS edits); resolve any introduced.
- [X] T016 DOM-only quickstart runtime validation per `quickstart.md` (SC-001…SC-008) via `/web-game-playtest` — NO vision, no screenshots: detached dev server on a NON-5173 temp port (`npx vite --port <TEMP_PORT> --strictPort`, log `%TEMP%\it-dev-156.log`, killed after), all six tabs iterated via the tab rail, console-error capture, `getBoundingClientRect` measurements at 1280/800/320px, away-save seed for SC-005, export/import round-trip for SC-008, plus FR-003/FR-005 confirmations (`#feedback` renders, `#tool-state` present, side scene square).
- [X] T017 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the shipped story, then commit all changes locally on `HOT5/153-scene-title-stockpile` (do NOT push here — push happens via the after-implement hook `speckit.git.commit-push`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: T001 gate — blocks ALL implementation (Constitution XII).
- **Phase 3 (US1)**: after T001. T002 (TSX) then T003 (CSS, [P] with T002 — different files).
- **Phase 4 (US2)**: after T002 (verification-only; the bar removal makes the titles lead).
- **Phase 5 (US3)**: after T003 (serializes `styles.css` edits).
- **Phase 6 (US4)**: after T002 (serializes `SteamMvpScreen.tsx`). T006 (TSX) → T007 (store.ts) → T008 (selectors) → T009 (tests; typecheck must pass on the new contract).
- **Phase 7 (US5)**: after T006 and T005 (both shared files). T010 (TSX) / T011 (CSS) can pair, then T012 (tests).
- **Phase 8 (Polish)**: after all story phases.

### Serialized files (no parallel edits)

- `src/ui/screens/SteamMvpScreen.tsx` — T002 → T006 → T010 (strict order).
- `src/ui/styles.css` — T003 → T005 → T011 (strict order).
- Test files touched once each: `SteamMvpScreen.test.tsx` (T009), `budget.test.ts` (T009), `steam-mvp.test.tsx` (T012).

### User Story Dependencies

- **US1 (P1)**: independent — can start after the gate.
- **US2 (P1)**: verification depends on US1's T002; no code of its own.
- **US3 (P2)**: depends on the CSS edits landing (T003) so one file owner at a time; visually reads best after the top-of-screen rework (spec rationale).
- **US4 (P1)**: depends on US1's T002 (shared TSX file); otherwise independent.
- **US5 (P2)**: depends on T006 and T005 (shared files); otherwise independent.

### Parallel Opportunities

Within the serialization constraints, only these pairs run in parallel: T002 ∥ T003 (different files), and T010 ∥ T011 (different files). Everything else is serial because shared files (`SteamMvpScreen.tsx`, `styles.css`) and typecheck coherence (T007 ∥ T008 would each leave the tree non-compiling) force ordering.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 gate → T002 + T003 (bar gone).
2. **STOP and VALIDATE**: SC-001 DOM scan on all six tabs.

### Incremental Delivery

1. US1 (bar gone) → US2 verified (titles lead) → US3 (uniform 345px frames) — the visible top-of-screen composition.
2. US4 (away report gone, catch-up kept) → US5 (hint gone).
3. Polish: sweep, gates, ponytail-debt, quickstart SC-001…SC-008, ledger, local commit.

Each phase is independently testable via its story's Independent Test above.

---

## Notes

- Guardrails on every task: **no code comments anywhere** (owner rule); **npm only, never pnpm**; tests CI-only — local gates are typecheck/lint/build; `designs/` read-only; no new dependencies; **no save-format changes, no migration**; engine (`src/engine/`) untouched; offline catch-up simulation semantics unchanged (FR-007).
- NO vision: all verification is DOM/programmatic; dev server detached via Invoke-CimMethod on a non-5173 temp port, killed after.
- Line numbers are `10c039d` pins — re-anchor on content at implement time (research.md preamble).
- The SC-002 title-lead scan MUST skip `hidden`/zero-rect elements (the `#recovery` section precedes panels in DOM order).
- `budget.test.ts` is the Pages-deploy gate: its perf/emission/stock assertions survive; only the `offlineSummary` object assertions go.