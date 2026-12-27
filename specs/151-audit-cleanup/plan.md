# Implementation Plan: Audit Cleanup (Orca Item 153)

**Branch**: `HOT5/151-audit-cleanup` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Docs-and-copy cleanup with exactly two small code touches. (1) **Bronze-gate copy** (FR-001/002): the unified string "Alloy bronze to unlock the bucket." replaces both current copies by editing the ONE existing source — `LOCKED_TEXT["recipe-alloy-bronze"]` in `SteamMvpScreen.tsx:85` — and deleting the Forest riverbank water row's special-case (`:931-935`) so it routes through the shared `describeBlocker` path like every other locked row. (2) **Clock injection** (FR-003/004): the six `storage.ts` entry points that call `Date.now()` take the clock as a parameter (now-callback for the three autosave starters, plain `nowMs: number` for the three export/import helpers, matching the file's existing `nowMs` pattern); `store.ts` passes the clock; zero schema/version/envelope change. The remaining stories (FR-005/006/007) are docs-only: Feature Ledger rows + header refresh, CLAUDE.md architecture/cohort fix, and supersession annotations on the 142/145/136/137 contract and spec docs.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite — verified against the tree.

**Primary Dependencies**: none added (owner rule). All edits are to existing modules.

**Storage**: localStorage versioned JSON saves — coal v21 (`SAVE_KEY`), steam v22 (`STEAM_SAVE_KEY`), vein v1/v2 (`VEIN_SAVE_KEY`). Untouched by this feature.

**Testing**: Vitest — CI-only per owner policy; locally only targeted typecheck/lint/build.

**Target Platform**: Browser (fixed 1280×720 fit-to-window).

**Project Type**: Web game (content → engine → state → ui layering).

**Constraints**: NO code comments anywhere; NO vision (no screenshots/image reads — DOM/programmatic verification only); `designs/` read-only; minimal diff (Constitution X); save format untouched; npm only.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

- **I. Spec-Driven**: this plan derives from `specs/151-audit-cleanup/spec.md` (committed 8cc3ef6). ✅
- **II. Data-Driven Content**: FR-001 routes copy through the existing `LOCKED_TEXT` data map (defined once, consumed generically by `describeBlocker`) — content, not bespoke branches; the change deletes a bespoke per-row branch. ✅
- **III. Decimal Everywhere**: no gameplay quantities touched. ✅
- **IV. Deterministic Engine**: FR-003 IS the Principle IV compliance fix — `src/engine/` gains zero wall-clock reads; time becomes an injected input. No RNG or tick semantics change. ✅
- **V. Save Compatibility**: FR-004 forbids any schema/version/migration change; envelopes stay byte-identical for equal timestamps. ✅
- **VI. Independent slices**: US1 (copy) and US2 (clock) are independent; docs stories ship in the same change with zero risk. ✅
- **VII. Player-Respecting**: honest, consistent copy; no behavior change beyond the string. ✅
- **VIII.** Retired. N/A. ✅
- **IX. Model tiering**: Sonnet-tier implement is appropriate — every edit site is pinned by line number in this plan. ✅
- **X. Ponytail**: active. Shortest diff wins — reuse the existing `LOCKED_TEXT` entry and the file's existing `nowMs` pattern; no new constants, helpers, or files in `src/`. No `ponytail:` comments needed (nothing is a deliberate shortcut); zero code comments per owner rule. `/ponytail-debt` runs post-implementation. ✅
- **XI. Composable extraction**: no resolver/loop change. ✅
- **XII. Frontend-design gate**: FR-001 changes rendered copy (player-visible), so the gate runs — **structurally** (owner no-vision rule): string swap + branch deletion, zero layout/CSS/interaction change. `/frontend-design` invoked before implementation; its output is recorded, no screenshots. ✅
- **XIII. Power allocation**: untouched. ✅

No violations → Complexity Tracking table stays empty.

**Re-check after Phase 1**: the design below adds nothing beyond the two code files, two test files, and docs — all gates hold post-design. ✅

## Project Structure

### Documentation (this feature)

```text
specs/151-audit-cleanup/
├── plan.md              # This file
├── research.md          # Phase 0 (clock-injection design decisions)
├── data-model.md        # Phase 1 (signatures + copy entity)
├── quickstart.md        # Phase 1 (validation guide)
├── contracts/
│   └── storage-clock.md # Phase 1 (storage entry-point contract)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (files this feature touches — nothing else)

```text
src/ui/screens/SteamMvpScreen.tsx        # FR-001: LOCKED_TEXT value (:85), delete :931-935 special-case
src/engine/save/storage.ts               # FR-003: six signatures, ten Date.now() sites
src/state/store.ts                       # FR-003: pass clock at :250, :297, :299, :304, :305, :315
tests/unit/ui/SteamMvpScreen.test.tsx    # FR-002: :302, :304 expected strings
tests/unit/steam/persistence.test.ts     # FR-003: :222 exportSteamSave call gains nowMs
.specify/memory/roadmap.md               # FR-005/007: header, 140 row, 148-supersedes row, annotation-pass row
CLAUDE.md                                # FR-006: engine layout + cohort prose
specs/142-riverbank-fidelity/contracts/ui-contract.md   # FR-007 annotations
specs/145-dig-stone/contracts/ui-contract.md            # FR-007 annotations
specs/136-screen-sizes/ + specs/137-square-scenes/ docs # FR-007 annotations (spec.md/plan.md where the stale claims live)
```

**Structure Decision**: no new directories or modules; every change is an edit to a file that already exists.

## Design

### FR-001/002 — Bronze-gate copy, one string, one source

Verified routing: the Forest water row (`forest-water`) dispatches the Power `gather-spring-water` action (`SteamMvpScreen.tsx:893`), whose engine requirement is `{ kind: "fact", id: "q-bronze" }` (`src/content/steam.ts:163`). `describeGate` → `goalJump` → the bronze goal's event jump yields `controlId: "recipe-alloy-bronze"` (`steam-selectors.ts:347-348`), so `describeBlocker`'s `locked` branch (`:110-113`) already reads `LOCKED_TEXT["recipe-alloy-bronze"]`. Both the Power/Inventory gather rows and the Forest press **announcement** (test `:304`) flow through that one entry; only the Forest row's *rendered reason* special-cases its own copy.

Edits:

1. `SteamMvpScreen.tsx:85` — value becomes `"Alloy bronze to unlock the bucket."` (the single definition; no new constant).
2. `SteamMvpScreen.tsx:931-935` — the ternary collapses to the shared path:
   `reason: riverWater?.blocker == null ? "" : describeBlocker(riverWater.blocker)`.
3. `SteamMvpScreen.test.tsx:302` — expect the unified string; `:304` — expect it too (announcement copy changes with the entry).
4. Sweep: grep `src/` and `tests/` for "Alloy bronze to unlock water." and "Alloy bronze to unlock this." → zero matches (SC-001); unified string defined exactly once. `designs/` untouched (read-only).

Accepted consequence (spec Edge Cases, do not re-litigate): any other row whose jump resolves to `recipe-alloy-bronze` — including the pre-bronze iron gather row — renders the bucket sentence too.

### FR-003/004 — Clock injection into storage.ts

The file's existing pattern: sibling `loadGame`/`saveGame`/`loadSteamGame`/`saveSteamGame`/`loadVeinGame`/`saveVeinGame` all take `nowMs: number` and never read the clock. The six offenders take the clock as a parameter instead:

- **Autosave starters** (interval + visibilitychange + pagehide closures fire *after* registration, so a static value would freeze the timestamp — they take a now-callback):
  - `startAutosave(getState: () => MiningState, now: () => number, intervalMs = DEFAULT_AUTOSAVE_MS): () => void`
  - `startSteamAutosave(getState: () => SteamState, now: () => number, intervalMs = DEFAULT_AUTOSAVE_MS): () => void`
  - `startVeinAutosave(getState: () => VeinState, now: () => number, intervalMs = DEFAULT_AUTOSAVE_MS): () => void`
  - Three `Date.now()` sites each → `now()` (10 sites total across the three starters + helpers).
- **One-shot helpers** (called at invocation time — plain `nowMs: number`, matching the sibling pattern; `importSave` places it second, mirroring `importSteamSave(text, nowMs, content)`):
  - `exportSave(state: MiningState, nowMs: number): string`
  - `importSave(text: string, nowMs: number, content: MiningContent): MiningState`
  - `exportSteamSave(state: SteamState, nowMs: number): string`

Callers (`src/state/store.ts` — the only in-src caller of these six; `state/` may read `Date.now()` freely):

- `:250` — `exportSteamSave(fresh, now)` reusing one `Date.now()` value already computed for the paired `importSteamSave`.
- `:297` — `exportSaveString(state, Date.now())`.
- `:299` — `importSaveString(text, Date.now(), content)`.
- `:304` / `:305` — `startAutosave(() => state, () => Date.now())` / `startVeinAutosave(() => veinRuntime.state, () => Date.now())`.
- `:315` — `exportSteamSave(steamRuntime.state, Date.now())`.

Test call site: `tests/unit/steam/persistence.test.ts:222` — `exportSteamSave(state, <fixed ms>)`. No other test calls the six directly (all other save tests go through store methods, whose public signatures do not change).

**No save-format change** (FR-004): `schema.ts` and `migrate.ts` untouched; envelope shape and versions (coal v21, steam v22, vein v1/v2) unchanged; identical timestamps produce byte-identical envelopes. `startSteamAutosave` has no in-src caller but is swept for signature consistency per spec Assumptions (removal is not this feature's job).

### FR-005/006/007 — Docs

- **roadmap.md header**: refresh the `Last updated` line to `2026-12-27 · 150 — Reset progress` with a concise summary in the existing style.
- **roadmap.md decision log**: (a) retroactive row for **140** — Forest river water flow unified to one downstream current, shipped `9497a57` / PR #100 (log currently jumps 138 → 141); (b) **148-supersedes-FR-010** row — 148 removed the 142 Forest panel explanatory copy incl. the `#forest-water-requirement` sentence without recording it; (c) **annotation-pass** row recording the FR-007 doc annotations.
- **CLAUDE.md**: architecture section — replace the deleted `src/engine/mining/resolver.ts` / `stages/extract.ts` prose with the actual `src/engine/` layout (`state.ts`, `steam.ts`, `vein.ts`, `power.ts`, `model.ts`, `rng.ts`, `legacy.ts`, `utility.ts`, `save/{schema,migrate,storage}.ts`); Current State — single playable cohort: `App.tsx` routes every profile to `SteamMvpScreen` (the coal `MineScreen` shell is unrouted/dormant). Everything else stays unless wrong about the same facts.
- **Contract annotations** — short supersession note adjacent to each stale claim (not a rewrite of history): 142 + 145 `contracts/ui-contract.md` (label "Fill up bucket" → "Fill bucket", `.row.action-row` → compact row, tool-stamp removed, panel order, `#forest-water-requirement` removed by 148); 136/137 docs ("all six tabs identical squares / nothing cropped" → Forest crop owner-approved). Each note states: restyling the other screens like Forest is a separate design track (Orca Item 154), out of this feature's scope.

## Verification (owner rules encoded)

- Grep sweeps (SC-001/SC-002): old copies zero in `src/`+`tests/`; `Date.now(` zero call sites in `src/engine/` (prose mentions in existing comments stay — no new comments).
- Local gates: `npm run typecheck`, `npm run lint`, `npm run build` — npm only, no local test runs (CI is the counting authority).
- Save safety: diff shows zero changes under `src/engine/save/schema.ts` / `migrate.ts`; no version constants touched.
- `/frontend-design` gate: structural (copy swap, zero layout change), no vision.
- `/ponytail-debt` after implementation.

## Complexity Tracking

No violations — table intentionally empty.