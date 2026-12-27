# Phase 1 Data Model: Audit Cleanup (151)

No persisted state changes. Two in-memory shapes are touched.

## 1. Locked-text map (`LOCKED_TEXT`, `SteamMvpScreen.tsx:82-89`)

- Existing shape kept: `Readonly<Record<string, string>>` keyed by blocker `jump.controlId`.
- Changed entry: `"recipe-alloy-bronze"` value — `"Alloy bronze to unlock this."` → **"Alloy bronze to unlock the bucket."**
- Consumers (unchanged): `describeBlocker` `locked` branch (`:110-113`) — rendered reasons and press announcements for every row gated on the bronze fact.
- Forest riverbank water row (`:924-937`): `reason` field simplifies from the special-cased ternary to the shared `describeBlocker(riverWater.blocker)` path; row identity, verb ("Fill bucket"), outputs and click behavior unchanged.

## 2. Storage entry points (`src/engine/save/storage.ts`)

Signatures before → after (all other functions untouched):

| Function | Before | After |
|----------|--------|-------|
| `startAutosave` | `(getState, intervalMs?)` | `(getState, now: () => number, intervalMs?)` |
| `startSteamAutosave` | `(getState, intervalMs?)` | `(getState, now: () => number, intervalMs?)` |
| `startVeinAutosave` | `(getState, intervalMs?)` | `(getState, now: () => number, intervalMs?)` |
| `exportSave` | `(state)` | `(state, nowMs: number)` |
| `importSave` | `(text, content)` | `(text, nowMs: number, content)` |
| `exportSteamSave` | `(state)` | `(state, nowMs: number)` |

- Validation rules: none added — callers in `src/state/store.ts` supply the clock; no defaulting inside the engine (a default would reintroduce the wall-clock read the feature removes).
- Invariants: no `Date.now(` remains in `src/engine/` after the change; `schema.ts`/`migrate.ts`/version constants are byte-unchanged; envelopes for equal timestamps are byte-identical.

## 3. Docs entities (no code)

- Feature Ledger `.specify/memory/roadmap.md`: header `Last updated` line; decision-log rows for 140 (retroactive), 148-supersedes-142-FR-010, and the annotation pass.
- CLAUDE.md: engine-layout prose, playable-cohort prose.
- Annotated docs: `specs/142-*/contracts/ui-contract.md`, `specs/145-*/contracts/ui-contract.md`, 136/137 spec docs — annotation text only, history preserved.