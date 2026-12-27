# Implementation Plan: Export/Import Save Format Mismatch

**Branch**: `HOT5/154-export-import-format` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

The Steam Age export handler downloads the save decoded to raw JSON (`atob(code)`, `SteamMvpScreen.tsx:555`) while the import path expects the base64 save-code — so the game cannot import its own export. Fix: remove the `atob` decode so `handleExport` downloads exactly what `exportSteamSave` produced, the format `importSteamSave` consumes. One production line; plus one new headless round-trip test file. Save schema (v22), autosave, reset, and the original-data export are untouched.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18.3, Vite 5

**Primary Dependencies**: break_infinity.js (Decimal, via `src/lib/decimal.ts` only); no new dependencies

**Storage**: localStorage (v22 steam envelope under `STEAM_SAVE_KEY`; schema unchanged)

**Testing**: Vitest 2 + jsdom 24 + @testing-library/react 16 (all installed); suite runs in CI only per owner rule

**Target Platform**: web (fixed 1280×720 viewport); verification is headless DOM-only — no vision, no screenshots

**Project Type**: web game (single Vite app, layered `content/ → engine/ → state/ → ui/`)

**Performance Goals**: none affected (one-line handler change; no tick/render impact)

**Constraints**: owner rules — no code comments anywhere; npm only (never pnpm); tests CI-only (local gates: typecheck + lint + build); minimal diff (ponytail); no save-format changes; `designs/` read-only

**Scale/Scope**: 1 production line edited + 1 new test file; 0 existing tests modified; 0 UI-copy changes (sweep: [research.md](./research.md) R3)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven Development | ✅ | Spec committed at 31cfdf6; this plan follows specify → plan. Behavior-changing bug fix has a spec. |
| II. Data-Driven Content | ✅ N/A | No content, generators, or recipes touched. |
| III. Decimal Everywhere | ✅ | Inventory/yield values stay Decimal; the test compares via `.toString()` (existing pattern). No native `number` introduced. |
| IV. Deterministic Engine | ✅ | No engine change. The new test uses the existing fake-timer harness (`setSystemTime(0)`); no `Math.random()`/wall-clock in engine code touched. |
| V. Save Compatibility & Versioning | ✅ | v22 envelope untouched — no version bump, no migration, no data loss. Export format aligns to the format import already accepts; old exports were never importable, so no player save is invalidated by this change. |
| VI. Incremental Slices | ✅ | Single vertical slice: export→import round-trip works; US2 (rejection preserved) is regression protection in the same test file. |
| VII. Player-Respecting Design | ✅ | Fixes a player-facing data-loss trap; no dark patterns; announcement messages unchanged. |
| VIII. Knowledge Capture | ✅ N/A | Retired (owner decision 2026-12-17); durable record lives in this spec/plan + Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan step executed by the dispatched worker per the coordinator's routing; implement step routes per the matrix (Sonnet-tier edit against an already-pinned line). |
| X. Ponytail Minimalism | ✅ | Ladder applied: rung 1 — the fix is deleting a decode, not writing code; rung 2 — test reuses existing fixtures/harness (`runSteamWalkthrough`, `seedProgress` pattern, jsdom/testing-library already installed); no new dependency; no abstraction. **Ponytail skill must be active for the implement step; `/ponytail-debt` runs post-implementation.** No `ponytail:` comments are expected (no shortcut taken); owner rule bans code comments anyway. |
| XI. Composable Extraction / No Combat | ✅ N/A | No extraction, resolver, or combat surface touched. |
| XII. Frontend-Design Skill Gate | ✅ (scoped out) | No visual/interactive outcome change: same button, label, popover flow, and file input; only the downloaded file's encoding changes (research R6). No UI copy or layout edits in the sweep (R3). If implement touches layout/copy, `/frontend-design` must run first. |
| XIII. Power Allocation | ✅ N/A | No power, era, or goal-visibility surface touched. |

**Post-Phase-1 re-check**: design (R2 pinned edit + R4 verification harness) introduces no new violations. Complexity Tracking stays empty.

Gates for "done" (owner-adapted): spec acceptance scenarios covered by the new test; `npm run typecheck` + `npm run lint` + `npm run build` green locally; full suite green in CI; Feature Ledger updated after implement; `/ponytail-debt` run and resolved.

## Project Structure

### Documentation (this feature)

```text
specs/154-export-import-format/
├── spec.md              # committed at 31cfdf6
├── checklists/requirements.md
├── plan.md              # this file
├── research.md          # Phase 0 output (verified trace, sweep, harness decisions)
├── quickstart.md        # Phase 1 validation guide
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

No `data-model.md` / `contracts/`: no entity or schema change; the transfer-format contract exists as engine code pinned by `persistence.test.ts` (research R5).

### Source Code (repository root)

```text
src/
└── ui/screens/SteamMvpScreen.tsx   # EDIT :555 only (remove atob decode in handleExport)

tests/
└── unit/ui/export-import-roundtrip.test.tsx   # NEW — headless round-trip + rejection regression

# Untouched (verified): src/engine/save/storage.ts, src/state/store.ts, save schema,
# all existing tests, all UI copy.
```

**Structure Decision**: single existing web app; the change stays in the `ui/` layer (handler only) plus one test file. No engine, store, or content edits — the engine contract is already correct and test-pinned.

## Implementation Shape (for /speckit-tasks)

1. **Pinned edit** — `src/ui/screens/SteamMvpScreen.tsx:555`: `downloadText("steam-save-v22.json", atob(code));` → `downloadText("steam-save-v22.json", code);`. Nothing else in `handleExport` changes. No comments (owner rule).
2. **Sweep** — none required: research R3 verified zero tests/copy encode the raw-JSON download expectation. Do not modify any existing test (SC-003).
3. **New test** — `tests/unit/ui/export-import-roundtrip.test.tsx` covering, in one file:
   - progressed-save round-trip (US1 scenarios 1-2, SC-001/002): seed via `runSteamWalkthrough(steamContent, 87000)` + `saveSteamGame` + `store.reinitSteam(87000)`; render; open settings; stub `URL.createObjectURL`/`revokeObjectURL` capturing the Blob; click `#export-save`; assert captured text is base64 (not `{`-prefixed JSON); feed it through `#import-save` via `Object.defineProperty(input, "files", …)` + `fireEvent.change`; assert "Save imported." announcement, gameplay fields identical to the pre-export snapshot (inventory `.toString()`, machine/goal progress; timestamp re-stamps excluded), and zero `console.error`/`console.warn`.
   - fresh-game round-trip (US1 scenario 3): same flow without seeding.
   - invalid-file rejection (US2 scenarios 1-2, FR-004/SC-004): non-save text file and valid-JSON-non-envelope file rejected with a reason; `STEAM_SAVE_KEY` still holds the pre-import active save.
   - Harness: copy the isolation pattern from `SteamMvpScreen.test.tsx:18-29` (fake timers, `setSystemTime(0)`, `localStorage.clear()`, reinit both runtimes). jsdom mechanism details and fallbacks: research R4 items 1-2.
4. **Local gates** — `npm run typecheck`, `npm run lint`, `npm run build` (npm only; no local vitest runs; no dev server needed).
5. **Post-implement** — `/ponytail-debt`, Feature Ledger row update, commit+push per the SDD flow (handled outside this plan step).

## Verification Plan (summary — details in quickstart.md)

- **Round-trip**: export → capture download programmatically → feed through the import file input → state restores identically; headless DOM-only (jsdom), zero console errors. Mechanism pinned in research R4.
- **Stale-expectation check**: sweep already done at plan time (research R3) — implement re-runs the two greps (`atob` in `SteamMvpScreen.tsx`; export/import references under `tests/`) to confirm nothing regressed.
- **Success criteria mapping**: SC-001/002/004 → new test file (CI); SC-003 → sweep evidence (R3) + zero existing-test modifications in the diff.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| —         | —          | —                                   |