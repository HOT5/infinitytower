---

description: "Task list for feature 150 — Reset progress actually resets"
---

# Tasks: Reset Progress Actually Resets

**Input**: Design documents from `/specs/150-reset-progress/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/popover-and-reset.md, quickstart.md

**Tests**: Part of this feature (FR-009, research D5) but **CI-only** — write, never execute locally (owner policy). Local gates are typecheck + lint + build. npm only, never pnpm. Zero code comments (FR-008 / owner rule). `designs/` is read-only. **No vision anywhere** (owner rule): DOM/programmatic verification only, no screenshots, no image reads. Minimal diff (ponytail, Principle X).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Exact file paths in descriptions
- Constraint citations point at `data-model.md` / `contracts/popover-and-reset.md` / `research.md` — the canonical sources; do not restate their rules here

## Path Conventions

Single web app (Vite + React): `src/`, `tests/` at repository root. Four-layer architecture `content/ → engine/ → state/ → ui/` — this diff lives entirely in `src/ui/screens/SteamMvpScreen.tsx` + `tests/unit/ui/SteamMvpScreen.test.tsx`. Settled plan decisions the tasks must not re-litigate: wrapper-ref inside-check with the button ref kept for focus (research D1), `reinitSteam()` instead of `startNewSteamProfile()` in the reset flow only (research D2), four-key wipe before any re-init with the mining channel reset via `dispatch({type:"reset"})` (research D3), arm state deleted entirely (research D4), `fireEvent.pointerDown` + popover-open assertion as the jsdom RC-1 gate in the existing unit file, smoke tests unedited (research D5), key imports from `src/engine/save/schema.ts` beside the existing `VEIN_SAVE_KEY` import (research D6).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the workspace is ready and clear the mandatory UI gate.

- [X] T001 Confirm branch `HOT5/150-reset-progress` is checked out with a clean tracked tree (untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untouched; npm only, never pnpm); then invoke `/frontend-design` (structural only — the design is frozen by the spec/plan: remove arm step, keep label/copy/announcement; no layout, no vision, no pixel work, `designs/` read-only) before any UI edit (FR-010 / Principle XII), and record its confirmation in this file
  - Gate confirmation (2026-12-27, IMPLEMENT worker): branch checked out, tracked tree clean; `/frontend-design` invoked structural-only before any UI edit — frozen design passes (stable "Reset progress" label, matching "Progress reset." announcement, contract-118 close/focus behaviors preserved, no false preservation claims); no layout, pixel, or vision work added

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The RC-1 fix that unblocks every popover action by mouse — Reset AND Export save. All user stories depend on it.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 Add one `useRef<HTMLDivElement>` on the `div.settings-chip` wrapper (~:279) in `src/ui/screens/SteamMvpScreen.tsx` and change the document `pointerdown` inside-check (:374-378) to test the wrapper ref's `contains(target)`; keep `settingsChipRef` on the `#settings-toggle` button as the focus target per contract C1 / research D1 / FR-001. Zero code comments

**Checkpoint**: foundation ready — inner popover clicks no longer hide the popover mid-gesture; Export save is unblocked by the same edit

---

## Phase 3: User Story 1 — One click resets everything, visibly (Priority: P1) 🎯 MVP

**Goal**: A single mouse click on "Reset progress" wipes all four save keys, resets every channel in memory, and announces "Progress reset." with no arm step and no reload.

**Independent Test**: seed progress in the unit harness, dispatch pointerdown-then-click on `#reset-progress`, assert announcement + fresh DOM state + key absence + reload persistence — all without touching other stories' assertions.

### Implementation for User Story 1

- [X] T003 [US1] Rewrite `handleResetProgress` (:621-639) in `src/ui/screens/SteamMvpScreen.tsx` per contract C2 / data-model.md "Save keys" validation rule / research D3: import `SAVE_KEY`, `STEAM_SAVE_KEY`, `STEAM_BACKUP_KEY` from `src/engine/save/schema.ts` next to the existing `VEIN_SAVE_KEY` import (:13) (research D6); one try/catch deleting all four keys **before** any re-init; then `store.dispatch({type:"reset"})` → `store.reinitVein()` → `store.reinitSteam()` (research D2 — NOT `startNewSteamProfile()`; `#new-profile` keeps it untouched per FR-007); keep tab switch to forest + focus `#tab-forest` + announcement "Progress reset." with the session-only variant on storage failure (existing copy at :638). Zero code comments
- [X] T004 [US1] Delete the `resetArmed` arm state everywhere per FR-004 / data-model.md "State transitions removed" / research D4 in `src/ui/screens/SteamMvpScreen.tsx`: state (:275), arm branch (:622-625), label ternary (:1762 → always "Reset progress"), `setResetArmed(false)` in popover `close()` (:368) and toggle onClick (:1738)

### Tests for User Story 1 (CI-only — write, do not run locally)

- [X] T005 [US1] Add a reset `describe` block to `tests/unit/ui/SteamMvpScreen.test.tsx` per FR-009 / research D5: seed progress via the existing harness (steam via `saveSteamGame` + `reinitSteam`, veins via `saveVeinGame` + `reinitVein`; placeholder bytes under `SAVE_KEY` / `STEAM_BACKUP_KEY` — assertions are key absence); `fireEvent.pointerDown(#reset-progress)` then `fireEvent.click(...)`; assert the popover is **still open after pointerdown** (the jsdom gate that fails on the bug — jsdom 24.1.3 `pointerDown` falls back to a bubbling generic `Event`, sufficient because the handler reads only `event.target`), then `#feedback` = "Progress reset.", popover hidden, `#tab-forest` focused, steam inventory 0 / no discovered veins, all four `infinity-tower/*` keys absent, and reload persistence via `reinitSteam`/`reinitVein` re-run against wiped storage (SC-002); cover the any-tab case (US1 scenario 4 — popover is in the shared header) and the storage-failure announcement variant (scenario 5). Zero code comments

**Checkpoint**: US1 fully functional — owner's repro (one mouse click) resolved; testable independently of US2/US3

---

## Phase 4: User Story 2 — The Settings popover keeps working for everyone (Priority: P1)

**Goal**: Contract 118 preserved — inner pointerdowns keep the popover open (so Export/Import/Reset clicks land by mouse), outside pointerdown and Escape still close it, and no armed state survives open/close cycles.

**Independent Test**: pointerdown inside the popover keeps it open; pointerdown on `document.body` closes it with focus on `#settings-toggle`; Escape closes it; the reset button label is never "Confirm reset?".

### Tests for User Story 2 (CI-only — write, do not run locally)

- [X] T006 [US2] Add contract-118 preservation tests to the same `describe` block in `tests/unit/ui/SteamMvpScreen.test.tsx` per FR-009(b) / research D5: pointerdown on `#export-save` inside the popover asserts open-state only (no click — no download side effects); pointerdown on `document.body` → hidden + focus on `#settings-toggle`; `keydown` Escape → hidden; after repeated open/close cycles the reset label always reads "Reset progress" (US2 scenario 5 — no stale arm state). Zero code comments

**Checkpoint**: US1 + US2 both independently verifiable — the shared header popover works by mouse for every action

---

## Phase 5: User Story 3 — Nothing else moves (Priority: P2)

**Goal**: Guard rail — zero changes to save formats, engine, content, Export/Import logic; sweep files stay green unedited.

**Independent Test**: scope-guard diff inspection + local gates; the sweep files must pass in CI **unedited**.

- [X] T007 [US3] Scope-guard check per quickstart §4 / SC-004 / FR-007: `git diff --stat main...HEAD -- src/engine/save src/content src/engine/mining` and `git diff main...HEAD -- src/engine/save/schema.ts | grep -i version` both empty; full diff touches only `src/ui/screens/SteamMvpScreen.tsx`, `tests/unit/ui/SteamMvpScreen.test.tsx`, and `specs/150-reset-progress/` documents; confirm the sweep files (`tests/unit/mining/save.storage.test.ts`, `vein-save.test.ts`, `tests/unit/steam/persistence.test.ts`, `legacy.test.ts`, `budget.test.ts`, `tests/smoke/steam-mvp.test.tsx`) carry zero edits (FR-009)
- [X] T008 [US3] Local gates per quickstart §1 / SC-005: `npm run typecheck`, `npm run lint`, `npm run build` — all green. Do NOT run `npm test` locally (CI is the counting authority); no screenshots or image reads anywhere

**Checkpoint**: all stories complete and guard-railed

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T009 [P] Run `/ponytail-debt` — expect zero introduced markers (FR-008 zero-comments rule supersedes the `ponytail:` marker convention per plan Constitution X; the fix is small enough that no shortcut needs deferring)
- [X] T010 Run quickstart §3 manual DOM verification on the dev server — programmatic/console assertions only (owner's repro 3b, wipe + persistence 3c, popover contract 3d, console hygiene 3e); no screenshots, no vision
  - Verification (2026-12-27, IMPLEMENT worker): DOM-only Playwright probe against the detached dev server (non-5173 temp port, killed after) — 29/29 PASS: owner's repro (one mouse click → "Progress reset.", popover hidden, focus on forest tab, vein counter/ledger/quest facts fresh), all four keys absent immediately after reset, reload persistence with inventory byte-identical to a fresh-install control (post-reload water=20/16-row ledger is the pre-existing coal→steam migration of fresh pagehide-written bytes; no old progress resurrects), Export download unblocked by mouse (RC-1), popover open/close/Escape contract, console hygiene clean. No vision anywhere
- [X] T011 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the feature 150 row, then commit the implementation locally on `HOT5/150-reset-progress` (this branch's artifacts stay local per dispatch; push only per the owner's normal speckit flow after implement)
  - Done (2026-12-27, IMPLEMENT worker): ledger row appended to the decision log; implementation committed and branch pushed per dispatch (`git push -u origin HOT5/150-reset-progress`, no PR — coordinator routes). The forced `speckit.git.commit-push` hook was fulfilled by hand per dispatch instruction: its `git add -A` would stage the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml`, which the owner npm rule forbids committing; those two files remain untracked and untouched

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — gate first, immediately
- **Foundational (Phase 2)**: depends on T001 — BLOCKS all user stories (RC-1 unblocks every popover action)
- **US1 (Phase 3)**: depends on Phase 2
- **US2 (Phase 4)**: depends on Phase 2; tests share the file with T005 → run after it (not [P])
- **US3 (Phase 5)**: depends on Phases 3–4 (diff + gates inspect the finished change)
- **Polish (Phase 6)**: depends on all stories complete

### Within User Story 1

- T002 (foundational) → T003 (handler rewrite) → T004 (arm deletion — same file, sequential) → T005 (tests written against the frozen design; they must fail on the pre-fix behavior per the pointerdown-open gate)

### Parallel Opportunities

- Single source file + single test file → essentially sequential; only T009 (debt sweep, reads the diff) could run alongside T010/T011
- No cross-story parallelism is staffed — one implementer walks T001 → T011

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 gate → T002 RC-1 fix (already unblocks Export)
2. T003 + T004 reset handler → T005 reset tests
3. **STOP and VALIDATE**: the owner's repro is resolved; US1 testable independently

### Incremental Delivery

1. Foundational T002 → every popover action mouse-reachable
2. US1 → one-click reset, fully wiped, visible announcement (MVP)
3. US2 → contract-118 regression coverage locks the behavior
4. US3 + Polish → guard rails, gates, ledger, commit

### Notes

- Zero code comments in every diff (FR-008) — no `ponytail:` markers either (T009)
- Tests are CI-only: write them, never run them locally; local signal is typecheck + lint + build
- The reset test's popover-open assertion after pointerdown is the ONLY jsdom-visible gate for RC-1 (jsdom cannot reproduce "click never lands when the element hides mid-gesture") — do not weaken it to a click-outcome assertion
- Smoke tests and all sweep files stay unedited; contract 118 behaviors survive unchanged