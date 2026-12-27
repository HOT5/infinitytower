# Implementation Plan: Screen Cleanup Bundle — Title Top, Stockpile/Away/Next Panels Removed, Taller Scene

**Branch**: `HOT5/153-scene-title-stockpile` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Pure UI/CSS cleanup on the Steam Age screen (`src/ui/screens/SteamMvpScreen.tsx`,
`src/ui/styles.css`) plus removal of the in-memory away-summary display plumbing
(`src/state/store.ts`, `src/state/steam-selectors.ts`): delete the Stockpile bar, let
each tab's existing `<h2>` lead the work area, unify the three scene-frame clamps to
`clamp(128px, 38vw, 345px)`, delete the `#offline` "While you were away" panel and its
trigger logic (keeping the offline catch-up simulation and the save format), and delete
the `.forest-route` "Next at the Workshop" hint. No DOM restructuring, no new
components, no engine changes.

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite — as per existing project.

**Primary Dependencies**: none added. React, break_infinity.js via `src/lib/decimal.ts`, Vitest (CI-only).

**Storage**: untouched — no save-format change, no migration (FR-007, SC-008).

**Testing**: existing Vitest files updated for removed elements (CI runs them); local
gates are `npm run typecheck` + `npm run lint` only (owner rule: tests CI-only).
DOM-measured success criteria verified via a `/web-game-playtest` headless pass.

**Target Platform**: browser (fixed 1280×720 viewport, fit-to-window scaling).

**Project Type**: web game (client only).

**Performance Goals**: none changed — removals only reduce render work.

**Constraints**: no code comments anywhere; no vision/screenshots (DOM verification
only); `designs/` read-only; minimal diff (ponytail); engine untouched.

**Scale/Scope**: ~5 removal blocks in one TSX file, 2 CSS clamp edits + 2 dead-CSS
deletions, 1 store plumbing removal, 2 view-model type fields, 3 test updates.

## Constitution Check

*Gates assessed before Phase 0 (see [research.md](./research.md)); re-checked after Phase 1.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven Development | PASS — spec committed at 10c039d; this plan follows the SDD flow. |
| II. Data-Driven Content | PASS — no content authored; UI removal only. |
| III. Decimal Everywhere | PASS — removed display code used Decimals only for formatting; no numeric logic added. |
| IV. Deterministic Engine | PASS — zero engine changes; `advanceSteam`/replay untouched. |
| V. Save Compatibility | PASS — no schema change, no migration; away summary was never persisted. |
| VI. Incremental Slices | PASS — five independent stories, each independently testable via the spec's scenarios. |
| VII. Player-Respecting Design | PASS — offline catch-up still applies earned progress (FR-007); only the report goes. |
| VIII. Knowledge Capture | RETIRED — Feature Ledger updated post-implement per workflow. |
| IX. Model-Tiered Delegation | N/A at plan step; implement is a small, clear UI diff (Sonnet tier sufficient). |
| X. Ponytail Minimalism | PASS — deletion over addition; dead CSS/consts deleted with their consumers; no new code. Ponytail skill active for implementation; `/ponytail-debt` runs post-implement (owner rule: no `ponytail:` comments will be introduced — the diff is pure deletion). |
| XI. Composable Extraction / No Combat | PASS — engine untouched; no combat vocabulary. |
| XII. Frontend-Design Gate | PLAN-PENDING — `/frontend-design` MUST be invoked before the implement step writes any UI code (the design decision is recorded below); removals/scale per owner-annotated screenshots. |
| XIII. Power Allocation | PASS — no gameplay or goal visibility change; goals/quest book untouched. |

**Design decision recorded for the gate** (to be confirmed via `/frontend-design` before
implement): titles lead the work area as each tab's existing `h2` (unchanged markup, new
slot); scene frames uniform at `clamp(128px, 38vw, 345px)` on Forest/Mine/Workshop; the
three informational panels leave the top of the screen; feedback/status lines keep their
current positions (FR-003).

**Post-Phase-1 re-check**: no violations introduced by the design; Complexity Tracking
empty.

## Project Structure

### Documentation (this feature)

```text
specs/153-scene-title-stockpile/
├── spec.md              # committed at 10c039d
├── plan.md              # this file
├── research.md          # Phase 0 (pin verification + ripple analysis)
├── quickstart.md        # Phase 1 validation guide
├── checklists/
│   └── requirements.md  # specify-step checklist
└── tasks.md             # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/ui/screens/SteamMvpScreen.tsx   # edits: remove quickStock/offline/forest-route blocks + their state, derivations, imports
src/ui/styles.css                   # edits: two clamp ceilings → 345px; delete dead .worksite-stock and .forest-route rules
src/state/store.ts                  # edit: remove buildOfflineSummary + offlineSummary runtime plumbing
src/state/steam-selectors.ts        # edit: remove SteamOfflineSummaryView type + SteamViewModel.offlineSummary field
tests/unit/ui/SteamMvpScreen.test.tsx   # edit: rewrite the offline-replay test to the inverted contract
tests/unit/steam/budget.test.ts          # edit: drop offlineSummary assertions, keep replay-emission + stock assertions
tests/smoke/steam-mvp.test.tsx           # edit: two Go-to-Workshop scenarios navigate via the tab rail
```

**Structure Decision**: single-project web app; edits confined to the existing UI/state
files above — no new files.

## Edit Map (pin every change)

Line numbers verified against `10c039d`; re-anchor on content.

### (a) Remove the Stockpile bar — FR-001, SC-001

- `src/ui/screens/SteamMvpScreen.tsx:1396` — delete `const veinBalance = …` (only consumers were inside `quickStock`).
- `src/ui/screens/SteamMvpScreen.tsx:1397-1418` — delete the `quickStock` `<details className="worksite-stock">` block.
- `src/ui/screens/SteamMvpScreen.tsx:1556` — `{compactWorksite ? <div className="worksite-readouts">{quickStock}{feedback}</div> : null}` → drop `{quickStock}`; keep the wrapper and `{feedback}` (FR-003).
- `src/ui/styles.css:1479-1483` — delete the four `.worksite-stock*` rules (dead after removal).
- Keep: `STOCK_LABELS` (233; other consumers at 994, 1004), `feedback` (1419; second site at 1703), `.worksite-readouts` CSS (1473-1478).

### (b) Title leads the work area — FR-002, SC-002

- No DOM edits. Verified ordering inside `.work stack` (`SteamMvpScreen.tsx:1491-1705`): after (a) and (d), the only visible elements preceding each tab panel are the hidden `#recovery` section (1538-1555, healthy loads) — so each visible tab's heading leads its section and is the first visible text-bearing element of `.work`:
  - Forest `<h2>Forest</h2>` at 1558 (first child of `#forest`).
  - Mine `<h2>Mine</h2>` at 1582 inside `.heading` (stays with `#tool-state` — content, not title; spec edge case).
  - Workshop `<h2>Workshop</h2>` at 1628.
  - Power `<h2>Power</h2>` at 1680; Tower `<h2>Tower</h2>` at 1692 (first elements of their sections).
  - Inventory: `#stock` panel `<summary>Inventory</summary>` at 1428 leads the tab (recorded in spec; no new heading).
- Verification detail: SC-002 script must skip `hidden`/zero-rect elements (the hidden `#recovery` section precedes the panels in DOM order).

### (c) Uniform scene height 345px — FR-004/FR-005, SC-003/SC-004

- `src/ui/styles.css:1489` — `.forest-frame` `height: clamp(128px, 38vw, 230px)` → `clamp(128px, 38vw, 345px)`.
- `src/ui/styles.css:1495` — Mine/Workshop scene selector `height: clamp(128px, 38vw, 280px)` → `clamp(128px, 38vw, 345px)`.
- Do not touch: base `.scene-surface { aspect-ratio: 1 / 1 }` (1143) — side-panel scene on Power/Tower/Inventory stays square (FR-005); `overflow: hidden` / `object-fit: cover` (1490, 1496, 1498-1500) already crop the taller canvas.

### (d) Remove the away panel + trigger logic — FR-006/FR-007, SC-005/SC-008

UI side (`src/ui/screens/SteamMvpScreen.tsx`):
- `:27` — remove `type SteamOfflineSummaryView` from the selectors import.
- `:91-103` — delete `REASON_TEXT` (only consumer: the blocker list at 1518).
- `:166-181` — delete `offlineSummaryText`.
- `:273` — delete `offlineDismissed` state.
- `:304` — remove `offlineSummary: runtime.offlineSummary,` from the `view` memo.
- `:561-562` — delete `summary` / `offlineHidden`.
- `:640-643` — delete `handleOfflineDismiss`.
- `:1496-1537` — delete the whole `#offline` `<section>` (heading 1498, summary 1500, blocker list 1501-1523, Dismiss 1525-1527, Inspect Tower 1528-1535). Keep `#recovery` (1538-1555) — different feature.
- `jumpTo` (454) stays — five other consumers (775, 1175, 1186, 1349, and `jumpNearby`-driven rows).

State side:
- `src/state/store.ts:92-120` — delete `buildOfflineSummary`.
- `src/state/store.ts:88` — remove `offlineSummary` from `SteamRuntime`; remove its six assignments (134, 145, 155, 242, 257, 264).
- `src/state/store.ts:14` — drop `ReplaySummary` from the engine-model import if now unused (verify with typecheck).
- `src/state/store.ts:36` — drop the `SteamOfflineSummaryView` type import.
- `src/state/steam-selectors.ts:118-127` — delete the `SteamOfflineSummaryView` interface.
- `src/state/steam-selectors.ts:144` — remove `offlineSummary` from `SteamViewModel`; `:894` remove its `offlineSummary: null` literal.

Kept (FR-007): `advanceSteam`'s `ReplaySummary` return and the load/import catch-up replay in `src/engine/steam.ts`; save schema (`STEAM_SAVE_VERSION` untouched); the emission-count and inventory-stock assertions in `tests/unit/steam/budget.test.ts:110-131` proving catch-up still runs.

Tests:
- `tests/unit/ui/SteamMvpScreen.test.tsx:195-204` — rewrite "summarizes the offline replay on return" (same away-save fixture: walkthrough to 87 s saved, `reinitSteam(117000)`): assert `document.getElementById("offline")` is null and the inventory reflects catch-up (`store.getSteam().state?.inventory["copper-ingot"]` = "14"); the Dismiss-click assertion goes.
- `tests/unit/steam/budget.test.ts:120-124` — delete the `offlineSummary` field assertions; keep emissions (119) and stock assertions (125-131); retitle the test to drop "offline summary" wording.

### (e) Remove the Next-at-the-Workshop hint — FR-008, SC-006

- `src/ui/screens/SteamMvpScreen.tsx:1114-1115` — delete `flintPick` / `flintPickText` (only consumer: 1569).
- `src/ui/screens/SteamMvpScreen.tsx:1566-1578` — delete the `.forest-route` block (heading, hint, Go to Workshop button).
- `src/ui/styles.css:1153-1155` — delete the three `.forest-route` rules (dead after removal).

Tests:
- `tests/smoke/steam-mvp.test.tsx:47-50` — the Forest→Go-to-Workshop shortcut assertion: replace the button click with the Workshop tab-rail click; keep asserting the Crafting category is selected (its default) — the "routes back to Crafting" intent survives via the default category; if the original intent depended on the jump's category-switch, assert `craft-pickaxe-1` is focusable after opening Workshop instead.
- `tests/smoke/steam-mvp.test.tsx:169-178` — "routes keyboard-activated Forest navigation onto the flint pickaxe row": the deleted button was this scenario's only trigger; rewrite to reach `craft-pickaxe-1` via the Workshop tab + category tab (keyboard activation on `workshop-tab-Crafting`), preserving the focus-on-row intent, or remove the scenario if its sole subject was the deleted button — decide at implement, prefer the rewrite.

### Guardrails

- No code comments anywhere (owner rule).
- No changes to: `#recovery` panel, quest book, canvas art, action buttons, resource lists, tab switching, save handling (FR-009).
- `npm` only; local gates typecheck + lint; tests CI-only.
- Minimal diff: the total change is deletions plus two numeric CSS edits.

## Complexity Tracking

None — no Constitution violations; nothing to justify.

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Dead-symbol leftovers break typecheck/lint | typecheck + lint after every edit batch; grep for `offlineSummary`, `worksite-stock`, `forest-route`, `flintPick`, `REASON_TEXT` before commit. |
| Smoke tests silently lose intent when rewritten | Each rewrite keeps the scenario's real assertion target (Crafting selection, row focus) minus the deleted control; CI is the counting authority. |
| Taller frames crowd the 720px viewport | `overflow: hidden` + `object-fit: cover` already crop; playtest measures layout at 1280×720 for overlap. |
| Title-lead scan hits the hidden `#recovery` section | SC-002 script filters to visible elements (non-zero rect, not `hidden`). |