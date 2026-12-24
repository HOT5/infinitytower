# Implementation Plan: Built House Appears Without Page Refresh (Item 77)

**Branch**: `HOT5/077-house-refresh-fix` (already created for the specify step; this
plan step adds no branch, no PR, no source edits — dispatch constraints for this step).
**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Scope decisions binding from the spec** (do not re-litigate in tasks/implement):
presentation-only fix in the village view; engine, store, content, and save
behaviour unchanged; no save-version bump or migration; no new dependency;
`CURRENT_SAVE_VERSION` unchanged; the existing signature guard is preserved.
Phase 0/1 artefacts are folded into this plan (Technical Context, Constitution
Check, Research, Data Model, Contracts, Quickstart sections below) rather than
split into `research.md` / `data-model.md` / `quickstart.md` — this dispatch
asked for `plan.md` only, and the design is one file.

## Summary

`VillagePanel` and the store are correct: `buyHouse`
(`src/ui/components/VillagePanel.tsx:43` → `src/engine/power.ts:527-541`)
increments `houseCount`, `dispatch` emits only on reference change
(`src/state/store.ts:85-89`), and the panel re-renders via
`useSyncExternalStore`. The defect is in `VillageView`: the Pixi `draw`
closure is created once inside the mount-only `useEffect` (`[]`,
`src/ui/components/VillageView.tsx:29-132`) and closes over the `village`
value from the **first render** (`:26`). The signature effect (`:136-141`)
does fire on house/job/population changes, but every redraw re-runs the
stale closure, so the house loop (`:81-88`) and the villager rebuild
(`:89-102`) render the first render's counts. The ticker (`:106-123`) and
the canvas pointer handler (`:61-62`) already read fresh state via
`store.getState()` — only the static scene is frozen. A page refresh
remounts the component, which is why the house appears then.

The fix is one move: **make `draw` read current state at draw time** —
`villageView(store.getState(), content)` at the top of `draw`, exactly
like the ticker and pointer handler already do — and use that local
value for the house loop and villager rebuild. The mount-only effect,
`drawRef`, the signature effect, the ticker, and the cleanup stay as
they are. No other file changes.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4.
No dependency changes: `pixi.js` v8 is already installed (076).

**Primary Dependencies**: `pixi.js` (dynamic `import()` inside the mount
effect, unchanged). No new packages, no `@pixi/react`.

**Storage**: untouched. `CURRENT_SAVE_VERSION` unchanged; `loadGame()`
never throws (unchanged). This is a presentation-only fix — no save,
migration, or engine change of any kind.

**Testing**: Vitest, **CI-only per owner policy — the suite never runs
locally** (CLAUDE.md). Local gates for the implement step:
`npm run typecheck`, `npm run lint`, `npm run build`. Tests use npm only,
no pnpm. There is currently **no** `VillageView` test and no `pixi.js`
mock anywhere in `tests/`; the implement step adds one
(`tests/unit/ui/VillageView.test.tsx`, see Verification).

**Target Platform**: browser, fixed 1280×720 stage scaled to fit
(`src/lib/viewport.ts`); `VillageView` renders into the centre column
of `MineScreen` (`src/ui/screens/MineScreen.tsx:66`). No layout, CSS,
or visual change is intended.

**Project Type**: web app (idle mining game). Only the `ui/` layer is
touched; `content/` → `engine/` → `state/` are read-only for this fix.

**Performance Goals**: unchanged. `draw` still runs only on signature
change (houses, lit houses, job counts, idle, population), never per
frame; the ticker keeps doing only sprite lerp / smoke. Reading
`villageView` at draw time is O(1) scalar derivation, same cost as the
render-time call it replaces.

**Constraints**: no `Math.random()` / `Date.now()` added (the fix adds
neither — `Date.now()` already exists in the ticker, unchanged); no
engine, store, content, or save edits; no combat vocabulary anywhere
(standing smoke-gate regex); the signature guard and the fallback view
(`:143-151`) keep their current behaviour; `draw`'s child-build order
must not change (the ticker indexes villagers by
`stage.children.length - villagers.length + index`, `:112`).

**Scale/Scope**: 1 source file changed (`src/ui/components/VillageView.tsx`,
~2 lines of logic), 1 test file added. Nothing else.

## Constitution Check

*GATE: evaluated pre-design; re-evaluated after the design below — all pass.*

| Principle | Check |
|---|---|
| I. Spec-Driven | Spec exists (`spec.md` + requirements checklist, all boxes checked); this plan follows it. No implementation before tasks. |
| II. Data-Driven | No content change. `villageView` derivation is already generic data-driven (`content.village`); the fix only changes *when* it is evaluated. |
| III. Decimal Everywhere | Untouched — the fix touches no gameplay quantity. |
| IV. Deterministic Engine | Untouched — no engine edit; reading `store.getState()` at draw time is presentation behaviour, not simulation. No `Math.random()` / `Date.now()` added. |
| V. Save Compatibility | Untouched — no schema, version, or migration change; `loadGame()` behaviour identical. |
| VI. Independent Slices | Single P1 slice: the fix alone delivers Story 1 and Story 2 (houses, lit windows, job placement all read the same fresh value). Story 3 is a regression guard. |
| VII. Player-Respecting | No dark patterns; the fix makes the view honest about purchases that already succeeded. |
| VIII. RETIRED | N/A. |
| IX. Model-Tiered Delegation | Plan authored at orchestration tier; implement/verify routed per matrix at dispatch time. |
| X. Ponytail | Ladder rung 2/4: reuse the existing `store.getState()` + `villageView` pattern the ticker and pointer handler already use. One local computed value replaces the captured closure variable; no ref indirection, no effect restructuring, no new abstraction. No `ponytail:` shortcut is introduced, so no debt is created. |
| XI. Composable Extraction | No resolver change; no combat code anywhere. |
| XII. Frontend-Design Gate | **Mandatory pre-implement gate**: the implement step must invoke `/frontend-design` before touching `VillageView.tsx`, even though the fix changes no layout, colour, or typography — the gate confirms "no visual change intended" rather than designing anything new. This plan does not satisfy the gate; it schedules it. |
| XIII. Power Allocated | Untouched — lit-house derivation (`powerUnusedPerSec`) is already correct; the fix only renders it fresh. Goals remain visible. |

**Complexity Tracking**: none — no constitution violations requiring
justification.

## Research (Phase 0 — decisions)

**R1 — Read fresh state inside `draw` (chosen).**
At the top of `draw`, compute `const current = villageView(store.getState(), content)`
and use `current.houses` / `current.litHouses` / `current.stokers` /
`current.miners` / `current.researchers` / `current.idle` in the house
loop and villager rebuild. This is the same pattern the ticker
(`:108`) and the pointer handler (`:61-62`) already use, so it needs no
new mechanism. It fixes every stale element at once (houses, lit
windows, villager counts/positions), not just houses, and it fixes the
purchase-during-load edge for free: the initial `draw()` call after the
async Pixi import (`:105`) reads whatever state is current *then*,
regardless of the signature effect having marked the new signature as
seen while `drawRef` was still `null`. The mount-only effect, the
`[]` dependency array, `drawRef`, the signature effect, and cleanup are
all left exactly as they are.

**R2 — Latest-state ref (rejected).**
Updating a `villageRef.current = village` on every render and reading
the ref inside `draw` also works, but it is strictly more indirection
for the same result: a second snapshot to keep in sync, updated during
render, for a value `draw` can derive directly from the store in one
call. Rejected on ponytail rung 5 (one line beats a ref).

**R3 — Re-subscribing / recreating `draw` on signature change (rejected).**
Giving the Pixi `useEffect` a dependency on `village`/`signature` would
tear down and rebuild the whole Pixi `Application` (async import,
`init`, canvas append, ticker registration) on every house purchase or
job assignment. That churn risks double-canvas and lost-ticker bugs
for a problem that is a one-line read. Rejected.

**R4 — Signature guard preserved, not replaced.**
The no-dependency-array effect (`:136-141`) plus `seenRef` stays: a
redraw fires only when houses, lit houses, job counts, idle, or
population change. Unchanged-signature store changes (e.g. coal ticks)
still skip the scene rebuild. The fix does not add a per-frame or
per-tick re-read of the scene; the ticker already reads fresh state
for animation.

## Data Model (Phase 1)

No data-model change. The only entity is the existing **scene snapshot**
(`houses`, `litHouses`, job counts, idle, population), currently
captured once at mount; after the fix it is derived fresh at each draw
via the existing pure `villageView(state, content)`
(`src/engine/power.ts:581-595`). Presentation only — no persistence,
no state shape change, no new fields.

## Contracts (Phase 1)

Internal, presentation-only. The binding contract is unchanged:

| Contract | Shape |
|---|---|
| View derivation | `villageView(state, content): VillageView` — called at draw time with `store.getState()`, not captured at mount. |
| Redraw trigger | Signature change only (`houses`, `litHouses`, `stokers`, `miners`, `researchers`, `idle`, `population`) via the existing no-dependency-array effect. |
| Accessible label / fallback | `ariaLabel` and the `failed` fallback (`:143-151`) keep reading the render-time `village` — already fresh via `useSyncExternalStore` (`:22`), unchanged. |
| Canvas clicks | Pointer handler keeps reading `store.getState()` fresh (`:61-62`); assignments now re-render because `draw` reads fresh too. |

## Project Structure

```text
specs/077-house-refresh/
├── spec.md                 # Done
├── checklists/requirements.md  # Done
└── plan.md                 # This file

src/ui/components/VillageView.tsx   # ONLY source file changed
tests/unit/ui/VillageView.test.tsx  # NEW — Pixi-mocked redraw tests
```

**Structure Decision**: existing four-layer layout, no new directories.
The fix stays inside the one component that owns the stale closure;
`MineScreen.tsx`, `VillagePanel.tsx`, `store.ts`, and all engine code
are verified-correct and untouched.

## File-by-File Change Plan

1. **`src/ui/components/VillageView.tsx`** — the whole fix:
   - Inside `draw`, before the house loop, compute
     `const current = villageView(store.getState(), content);` and
     replace the captured-`village` uses in the house loop (`:81-88`)
     and the villager rebuild (`:89-102`) with `current.*`. Do not
     touch the render-time `const village = villageView(state, content)`
     (`:26`) — the signature (`:134`) and `ariaLabel` (`:27`) still
     need it, and it is fresh on every render.
   - Keep `drawRef.current = draw; draw();` (`:104-105`), the ticker,
     the pointer handler, the mount-only `[]` effect, the signature
     effect, and the cleanup byte-for-byte. Child-build order in
     `draw` must not change (ticker villager indexing, `:112`).
   - No other edits: no CSS, no `MineScreen`/`VillagePanel` change,
     no engine/store/content change, no new imports (`store`,
     `villageView`, and `content` are already imported).
2. **`tests/unit/ui/VillageView.test.tsx`** (new) — see Verification.
   No other test files change; existing `village.test.ts` and
   `VillagePanel.test.tsx` suites must pass unchanged (SC-004).

## Risks & Mitigations

- **Ticker villager indexing breaks.** The ticker locates a villager's
  `Graphics` by `stage.children.length - villagers.length + index`
  (`:112`), which assumes villagers are the last `villagers.length`
  children added by `draw`. Mitigation: the fix changes only *which
  values* `draw` reads, never the order or count of `addChild` calls
  for a given scene — villagers remain the final additions, in the
  same order. Review the diff for order changes; do not refactor
  `draw`'s body beyond the read.
- **Purchase during async Pixi load is lost.** With the old code the
  signature effect marked the new signature as seen while `drawRef`
  was `null`, and the initial `draw()` rendered the captured snapshot.
  Mitigation: R1 makes the initial `draw()` itself read fresh state,
  so any purchase before load completes is in the first scene. The
  new test covers this by dispatching before the mocked `init`
  resolves.
- **Redraw storm / lost intermediate state.** Each dispatch triggers a
  render and the signature effect calls `drawRef.current?.()`; with
  React batching, a coalesced render still ends with a `draw` reading
  the latest store state, so rapid successive purchases end at the
  final count. Mitigation: no change to the trigger; the test buys
  twice in succession and asserts two houses.
- **Pixi-mock brittleness in the new test.** A hand-rolled fake
  `Application`/`Graphics` could drift from the real API. Mitigation:
  keep the fake minimal — chainable `rect`/`circle`/`fill`/`stroke`,
  `stage` with `addChild`/`removeChild`, `ticker.add`, `destroy`, and
  a `canvas` element — and identify houses by their distinctive
  `rect(60, 44)` call, not by pixel or sprite internals. If the mock
  proves unmaintainable at implement time, fall back to asserting the
  accessible label plus store state (already-fresh paths) and verify
  the canvas redraw manually in the browser — but the mock is
  expected to be straightforward.
- **Frontend-Design gate (XII).** UI code before `/frontend-design`
  is unreviewed by definition; implement must run the gate first and
  confirm no visual change is intended before editing.
- **Scope creep into engine/store.** The diagnosis ruled these out
  with file/line evidence; if implementation finds a second cause, it
  must be recorded in the plan before fixing (spec Assumptions).

## Verification (Phase 1 — quickstart)

**Local gates (implement step, before CI):** `npm run typecheck`,
`npm run lint`, `npm run build`. No `npm run test` locally — CI only.
npm only, no pnpm.

**CI (Vitest) — new `tests/unit/ui/VillageView.test.tsx`:**
`vi.mock("pixi.js")` with a minimal fake `Application`/`Graphics`
(see Risks). With the view mounted at 0 houses:
(1) dispatch `buyHouse` (after seeding coal via `swing`/store
setup as existing UI tests do) and assert the fake scene gains one
house-sized `rect` — without remounting; (2) buy a second house and
assert two house rects and the aria-label reporting 2 houses;
(3) dispatch a `buyHouse` before the mocked `init` resolves and
assert the first scene already includes the house; (4) dispatch
`assign` stoker and assert one more villager `Graphics` at the
stoker anchor; (5) a store change that does not alter the signature
(e.g. a swing) triggers no extra `draw` rebuild (assert the fake
stage child count / draw-call count unchanged). Existing suites
(`tests/unit/mining/village.test.ts`,
`tests/unit/ui/VillagePanel.test.tsx`, and the full suite) pass
unchanged — no engine, save, or content behaviour is introduced.

**Browser check (implement step, `npm run dev`):** fresh load → buy a
house from the Village panel → the house appears in the centre view
immediately (no refresh); assign a villager via the panel and via a
canvas building click → villager appears at the building; confirm
panel and view counts agree. Assertions stay DOM/count-level, never
pixel-level.

**Manual sanity:** after buying a house, refresh the page and confirm
the count after refresh equals the count before (no double-counting,
no loss — Story 1, scenario 4). Fallback view (Pixi load failure)
still reports current counts (Story 3, scenario 3).

## Out of Scope (do not build)

Engine, store, content, or save changes of any kind; save migration
or version bump; per-frame scene re-reading; reworking the Pixi mount
or ticker; any visual/layout redesign; new dependencies; changes to
`MineScreen` or `VillagePanel`.

## Sequencing for the Tasks Step

1. `/frontend-design` gate (confirm no visual change intended).
2. Implement the `draw`-time fresh read in `VillageView.tsx` only.
3. Add `tests/unit/ui/VillageView.test.tsx` with the Pixi mock.
4. Local gates: `npm run typecheck`, `npm run lint`, `npm run build`.
5. Browser check + manual refresh sanity (above).
6. `/ponytail-debt` (expected no-op — no `ponytail:` comments
   introduced), Feature Ledger update, commit/push per workflow.
