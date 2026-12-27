# Implementation Plan: Reset Progress Actually Resets

**Branch**: `HOT5/150-reset-progress` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

The Settings popover's Reset progress button does nothing by mouse because the
document `pointerdown` inside-check (`SteamMvpScreen.tsx:374-378`) tests the
toggle **button** ref instead of the `div.settings-chip` **wrapper**, so any inner
pointerdown hides the popover mid-gesture and the click never lands (Export save
is mouse-broken by the same cause). Even when the handler runs (keyboard), it
wipes only the vein key while the coal `070-save`, steam save, and steam backup
survive, `freshVeinState` carries old stock over, `importSteamSave` backs the old
slot up, and the mining channel is never reset in memory (autosave resurrects it
within 30 s).

The fix is two edits in one component file plus one test file: (1) correct the
shared inside-check with a wrapper ref — one fix unblocks every popover action;
(2) rewrite `handleResetProgress` to delete all four save keys before re-init,
then reuse the existing store seams `dispatch({type:"reset"})`, `reinitVein()`,
and `reinitSteam()` (research.md Decision 2 swaps `startNewSteamProfile()` for
`reinitSteam()` to satisfy FR-006 with zero store changes), delete the
`resetArmed` step (FR-004), and keep the "Progress reset." announcement. No
engine, content, store, or save-format changes; no new dependencies; no code
comments.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Node via npm.

**Primary Dependencies**: none added. React hooks (`useState`/`useRef`/`useEffect`),
`@testing-library/react` + `@testing-library/dom` 10.4.1, Vitest, jsdom 24.1.3
(all already installed).

**Storage**: browser localStorage — four keys (`infinity-tower/070-save` v21,
`infinity-tower/steam-save` v22, `infinity-tower/vein-save` v2,
`infinity-tower/steam-save-backup`); no format or version changes.

**Testing**: Vitest. jsdom 24.1.3 has no `PointerEvent` constructor;
@testing-library `fireEvent.pointerDown` falls back to a bubbling
`Event("pointerdown")` — sufficient because the handler reads only `event.target`
(verified in `node_modules/@testing-library/dom/dist/events.js` + `event-map.js`;
research.md Decision 5). Tests run in CI only per owner rule.

**Target Platform**: desktop browser, fixed 1280×720 viewport; single-player,
offline-capable, localStorage persistence.

**Project Type**: web game (client-only SPA). Four-layer architecture
`content/ → engine/ → state/ → ui/`; this change lives entirely in `ui/` + tests.

**Performance Goals**: none affected (event-handler + one-time wipe; no render-loop
or engine changes).

**Constraints**: minimal diff (ponytail, Principle X); zero code comments (FR-008);
no vision/screenshots — DOM/programmatic verification only; `designs/` read-only;
no save-format/engine/content changes (FR-007); contract 118 popover behavior
preserved.

**Scale/Scope**: one component file (~15 lines changed: 3 imports, effect
inside-check, handler body, arm-state deletion, wrapper ref), one test file
(~70 lines added), this spec dir. Store/engine: zero lines.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Evidence |
|---|---|---|
| I. Spec-Driven Development | ✅ | Spec committed (58e7d28) before plan; plan re-verified every source claim against `7d2e760` working tree. The `startNewSteamProfile` → `reinitSteam` seam substitution (research.md D2) changes mechanism, not intended behavior — FR-006 explicitly defers mechanism to the plan, so no spec update is required. |
| II. Data-Driven Content | ✅ | No content touched; no new mechanics. |
| III. Decimal Everywhere | ✅ | No numeric logic added or changed; reset produces existing initial states. |
| IV. Deterministic Engine | ✅ | `src/engine/` untouched; reset reuses pure initial-state constructors. |
| V. Save Compatibility | ✅ | No version constant moves (v21/v22/v2); no migration added. Deletion of user keys is the *requested* behavior, not silent data loss; Export/import paths untouched. |
| VI. Incremental Shippable Slices | ✅ | US1/US2 are P1 and independently testable; US3 is a guard-rail sweep, not a dependency. |
| VII. Player-Respecting Design | ✅ | FR-006 removes the false "original data still available" claim; single-click reset with an instant visible announcement (owner rule); no dark patterns. |
| VIII. Knowledge Capture (RETIRED) | ✅ | N/A — durable record goes to the Feature Ledger at implement time per workflow. |
| IX. Model-Tiered Delegation | ✅ | Plan authored at orchestration tier; implementation tasks are Sonnet-tier edits against a frozen design; gate runs are Haiku-tier chores. |
| X. Ponytail Minimalism | ✅ | Skill active for implementation. Ladder: rung 2 (existing seams/refs) holds — zero new abstractions, zero new dependencies, deletion over addition (arm state removed). The `ponytail:` comment convention is **superseded by owner rule FR-008 (zero code comments)**: no `ponytail:` markers may be written; `/ponytail-debt` still runs post-implementation and must find zero introduced markers (the fix is small enough that no shortcut needs deferring). |
| XI. Composable Extraction / No Combat | ✅ | Extraction pipeline untouched; no combat concepts introduced. |
| XII. Frontend-Design Skill Gate | ✅ | `/frontend-design` must be invoked **before implementation** (interaction-surface change: event contract + button lifecycle). Structural only — no vision, no screenshots, no pixel work (owner rule); `designs/` read-only. Design decisions are already frozen by the spec (remove arm step, keep label/copy/announcement); the gate confirms the interaction pattern, adds no layout. |
| XIII. Power Allocated, Not Accumulated | ✅ | No power/era/goal surface touched; objectives remain visible. |

**Gate result**: PASS — no violations to track. Complexity Tracking table empty.

Post-Phase-1 re-check: design artifacts (research/data-model/contracts/quickstart)
introduce no new dependencies, no engine surface, no save-format change, and no
comment-bearing code; the gate still passes.

## Project Structure

### Documentation (this feature)

```text
specs/150-reset-progress/
├── spec.md                        # committed at 58e7d28
├── plan.md                        # This file
├── research.md                    # Phase 0 — 6 decisions, all verified in-tree
├── data-model.md                  # Phase 1 — keys, seams, removed arm state
├── contracts/
│   └── popover-and-reset.md       # Phase 1 — C1 popover events, C2 reset order
├── quickstart.md                  # Phase 1 — validation guide (no-vision)
└── tasks.md                       # Phase 2 (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
└── ui/
    └── screens/
        └── SteamMvpScreen.tsx     # ONLY source file changed
                                   #  - imports: + SAVE_KEY, STEAM_SAVE_KEY, STEAM_BACKUP_KEY (:13)
                                   #  - new useRef for div.settings-chip wrapper (~:279)
                                   #  - effect inside-check uses wrapper (:374-377)
                                   #  - handleResetProgress rewritten (:621-639)
                                   #  - resetArmed state + 3 references deleted (:275, :368, :1738, :1762)

tests/
└── unit/
    └── ui/
        └── SteamMvpScreen.test.tsx  # new describe block (~70 lines): reset flow,
                                     # key wipe, reload persistence, popover 118 contract

# UNTOUCHED (sweep-verified, must stay green unedited):
src/state/store.ts
src/engine/save/            (schema.ts, storage.ts, migrate.ts)
src/content/                (mining.ts, steam.ts, veins.ts)
tests/smoke/steam-mvp.test.tsx
tests/unit/mining/save.storage.test.ts
tests/unit/mining/vein-save.test.ts
tests/unit/steam/persistence.test.ts
tests/unit/steam/legacy.test.ts
tests/unit/steam/budget.test.ts
```

**Structure Decision**: single-project web app (existing layout). The fix is a
pure `ui/`-layer defect repair reusing `state/` seams — no layer boundary moves,
no new files outside the test tree and this spec dir.

## Implementation Shape (for /speckit-tasks)

Sequenced per spec priorities; each step is one small commit-sized unit:

1. **Gate first**: invoke `/frontend-design` (structural, no vision) before any
   UI edit (Principle XII / FR-010).
2. **RC-1 fix** (unblocks all popover actions): wrapper ref on `div.settings-chip`;
   inside-check tests the wrapper; button ref stays the focus target. Contract 118
   preserved (research.md D1).
3. **Reset handler** (FR-002/003/005/006): delete four keys in one try/catch
   **before** re-init; `dispatch({type:"reset"})` → `reinitVein()` →
   `reinitSteam()`; tab/focus/announcement unchanged (contracts C2). Delete
   `resetArmed` everywhere (FR-004).
4. **Regression tests** (FR-009): pointerdown-then-click reset test (asserts
   popover stays open after pointerdown — the jsdom gate that fails on the bug),
   key-wipe + reload-persistence assertions, popover inside/outside/Escape
   contract tests. Smoke and storage-layer files unedited.
5. **Gates**: typecheck + lint + build locally (npm only); `/ponytail-debt`
   (expect zero markers); Feature Ledger row; commit — **do not push** unless the
   owner's flow says so (this branch's plan artifacts stay local per dispatch;
   implement follows the normal speckit flow).

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |