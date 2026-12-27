---

description: "Task list for feature 145 — Mine: always-available Dig stone"
---

# Tasks: Mine — Always-Available Dig Stone

**Input**: Design documents from `/specs/145-dig-stone/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Part of this feature (FR-009, research D5) but **CI-only** — write, never execute locally (owner policy). Local gates are typecheck + lint + build. npm only, never pnpm. Zero code comments (owner rule). `designs/` is read-only. **No vision anywhere** (FR-010): DOM/programmatic verification only, no screenshots, no image reads.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Exact file paths in descriptions
- Constraint citations point at `data-model.md` / `contracts/ui-contract.md` — the canonical sources; do not restate their rules here

## Path Conventions

Single web app (Vite + React): `src/`, `tests/` at repository root. Four-layer architecture `content/ → engine/ → state/ → ui/` — this diff lives entirely in `ui/` and `tests/`. Settled plan decisions the tasks must not re-litigate: row id `mine-stone` (research D3) and the standard `.action-row` layout instead of FR-005 "primary styling" (research D4, one-word revert path noted there).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the workspace is ready before any change.

- [ ] T001 Confirm branch `HOT5/145-dig-stone` is checked out with a clean tracked tree (untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untouched; npm only, never pnpm); run baseline `npm run typecheck`, `npm run lint`, `npm run build` and confirm all green before starting

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The design gate every UI task consumes.

**⚠️ CRITICAL**: No UI code (T003+) can begin until T002 is complete.

- [ ] T002 Invoke `/frontend-design` as the first implement-step task (Constitution XII, plan §Constitution-Check XII): **structural review only** (DOM/CSS/state) — confirm the research D4 layout decision (standard `.action-row`, no `forest-gather`/`primary`) against the 141/142 riverbank precedent and the row contract in contracts/ui-contract.md; confirm the new container inherits existing class-based styling with zero `styles.css` change. **NO screenshots, NO image reads, never visual** (FR-010 — owner removed vision); the reference set is the existing riverbank rows, `designs/` stays read-only

**Checkpoint**: Design gate cleared; implementation can begin.

---

## Phase 3: User Story 1 — Dig stone from the Mine tab, always (Priority: P1) 🎯 MVP

**Goal**: A labeled "Dig stone" row present and enabled on the Mine tab of every profile (bare hands → Steam Age complete); each press grants +1 stone in the Steam inventory through the existing `mine-stone` source; `q-stone` settles at 2/2. The US2 feedback wording ships in the same handler (research D2) — US1+US2 are the shippable P1 pair per the plan.

**Independent Test**: Fresh profile → Mine tab: `#mine-stone` exists inside `#mine-actions`, no `aria-disabled`, `#mine-stone-reason` empty, accessible name "Dig stone"; press twice → steam `inventory["stone"]` reads 2 and `facts["q-stone"] === true`; `#feedback` contains "Dug 1 stone."; `canvas.vein-field` attribute snapshot identical before/after.

### Implementation for User Story 1

- [ ] T003 [US1] Add to `src/ui/screens/SteamMvpScreen.tsx` the three new pieces per data-model.md `mineStoneVeinRows` / `onMineStonePress` / "veinRowIconName — one added branch" and contracts/ui-contract.md "DOM contract — the new row": (1) `onMineStonePress` handler — verbatim riverbank idiom (`SteamMvpScreen.tsx:840-850`) **minus the scene pulse**: snapshot `inventory["stone"]` → `onActionClick(allTabAction("gather-mine-stone"))` → Decimal diff → if gain > 0 `setAnnouncement("Dug 1 stone.")` (research D2; this wording is also US2 acceptance 1); (2) `mineStoneVeinRows: VeinRow[]` literal beside `forestVeinRows`/`riverbankVeinRows` — fields per data-model.md `mineStoneVeinRows` (`primary` unset per research D4; `reason`/`complete` unset so the row is never gated); (3) one `veinRowIconName` branch `if (id === "mine-stone") return "stone";` before the existing fallthroughs (`veinRowStampName` untouched). Zero content/engine/state/save/CSS edits; zero code comments
- [ ] T004 [US1] Add the `<div id="mine-actions">` container inside `section#mine`, after the intro copy / `#vein-counter` block and **above** `#mine-controls`, rendering `{tab === "mine" ? mineStoneVeinRows.map(renderVeinRow) : null}` — guard mirrors `#forest-actions`/`#vein-list` (research D3; contracts/ui-contract.md container contract: exactly one row). Depends on T003 (same file)

### Tests for User Story 1 (CI-only — write, do not run locally)

- [ ] T005 [US1] Add one additive `describe` to `tests/unit/ui/SteamMvpScreen.test.tsx` (existing idiom: `render` + `fireEvent.click(document.getElementById(...))` + `store.getSteam()` reads) covering research D5 groups 1–3: (1) fresh profile on the Mine tab → `#mine-stone` present, no `aria-disabled`, `#mine-stone-reason` empty, accessible name "Dig stone"; (2) press ×2 → `inventory["stone"]` reads 1 then 2, vein stock unchanged, `#feedback` contains "Dug 1 stone."; (3) after the second press `store.getSteam().state?.facts["q-stone"] === true`. No existing test edits (research D5: sweep re-verified — every Mine-tab assertion addresses elements by id; no test counts Mine rows/buttons)

**Checkpoint**: US1+US2 shippable — button works, feedback announced, quest completes. MVP done.

---

## Phase 4: User Story 2 — Riverbank-consistent press feedback, display-only scene (Priority: P1)

**Goal**: The press response is the riverbank wording in `#feedback` (implementation landed inside T003's handler per research D2 — no separate code task) while the Mine scene stays a pure display: no new canvas animation, no interactive elements inside the scene surface, reduced motion has nothing to suppress (the response is text — D5 needs no reduced-motion test).

**Independent Test**: Press once on a fresh profile; `#feedback` (`role="status"`, `aria-live="polite"`) contains "Dug 1 stone."; `canvas.vein-field` attribute snapshot and the scene surface's zero-interactive-elements invariant are identical before/after.

### Tests for User Story 2 (CI-only — write, do not run locally)

- [ ] T006 [US2] Extend T005's additive describe in `tests/unit/ui/SteamMvpScreen.test.tsx` with research D5 group 4: scene immutability — `canvas.vein-field` attribute snapshot identical before/after a press, zero interactive elements inside the scene surface (116/136/137 display-only contracts). Same file as T005 — sequential, not [P]

**Checkpoint**: Feedback contract proven; US1+US2 independently testable.

---

## Phase 5: User Story 3 — Nothing else moves: contracts, neighbors, suite green (Priority: P2)

**Goal**: Purely additive — Forest's six action buttons, the Inventory `#gather-mine-stone` row, the Mine vein flow, and frozen contracts 116/118/136/137/138/140/142/143/144 keep their exact current behavior.

**Independent Test**: DOM-diff the neighbors (Forest six labels + announcements, Inventory row present, Mine vein gating/reason/counters); typecheck/lint/build green; CI suite green.

### Tests for User Story 3 (CI-only — write, do not run locally)

- [ ] T007 [US3] Extend T005's additive describe in `tests/unit/ui/SteamMvpScreen.test.tsx` with research D5 group 5: neighbor invariance — Forest `#forest-actions` still holds exactly six buttons with unchanged labels/announcements (142 contract), Inventory `#gather-mine-stone` still present and behaving as today (FR-006), Mine vein flow assertions pass unchanged (`#discover-vein` bare-hand reason, `#mine-block`, `#vein-counter`, `mine-vein-*`). Global id uniqueness keeps holding (`mine-stone` ≠ `gather-mine-stone`; smoke `tests/smoke/steam-mvp.test.tsx:109-110`) — grep-verified in research D3, no edit needed. Same file as T005/T006 — sequential

**Checkpoint**: All stories independently functional; frozen contracts preserved.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T008 Local gates in order: `npm run typecheck`, `npm run lint`, `npm run build` — all green; confirm zero code comments introduced anywhere in the diff (owner rule; npm only, never pnpm); do NOT run `npm run test` locally
- [ ] T009 Run `/web-game-playtest` per quickstart.md — headless DOM/state checks only, **no screenshots, no image reads** (FR-010): dev server on a non-5173 temp port (killed when done); checks 2–6 — fresh-profile Mine-tab row assertions, press ×2 grant/feedback/quest settle, scene-snapshot immutability, neighbor sweep, 365px no-horizontal-overflow + ≥44px touch target, zero console errors — plus quickstart "Save check" (pre-feature v22 save loads intact; dig presses stack onto the existing balance and persist via autosave); verdicts recorded as text only
- [ ] T010 Run `/ponytail-debt` — expect zero debt: the owner's no-comments rule supersedes the `ponytail:` comment convention for this diff (plan §X), so no deferred-work comments exist to harvest
- [ ] T011 Update the Feature Ledger `.specify/memory/roadmap.md` — row 145 status + decision log entry

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: No dependencies — start immediately
- **T002 (frontend-design gate)**: After Setup — BLOCKS all UI code (T003+); Constitution XII
- **US1 (Phase 3)**: After T002; T003 → T004 same file, sequential; T005's describe lands in the same change
- **US2 (Phase 4)**: Implementation rides T003 (D2); T006 extends the same describe file — sequential after T005
- **US3 (Phase 5)**: T007 extends the same describe file — sequential after T006
- **Polish (Phase 6)**: After all stories

### Within Each Story

- One source file (`SteamMvpScreen.tsx`) and one test file (`SteamMvpScreen.test.tsx`) carry the whole feature — every task is sequential; there is no parallel work to schedule
- Tests (CI-only) land in the same change as the code they encode (FR-009); they are never executed locally

### Parallel Opportunities

- None — single-worktree sequential by design (ponytail: one file per layer of the diff)

---

## Parallel Example: none available

```bash
# The entire feature is one source file + one test file; tasks run in order:
# T003 (handler+literal+icon branch) → T004 (container) → T005/T006/T007 (describe groups)
```

---

## Implementation Strategy

### MVP First (US1 + US2 — both P1)

1. T001 Setup, T002 frontend-design structural gate
2. T003/T004 the ~35-line diff in `SteamMvpScreen.tsx`
3. T005 the describe's US1 groups
4. **STOP and VALIDATE**: DOM checks per the US1 independent test — dig works end-to-end, `q-stone` flips

### Incremental Delivery

1. T006/T007 add the US2 scene-invariance and US3 neighbor-invariance coverage to the same describe
2. Polish (T008–T011) closes the gates, quickstart DOM verification, ponytail debt, and ledger

### Tier routing (plan §IX)

The implementation (T003–T007) is small and unambiguous — route to Sonnet tier; the gate runs (T008, T009 checks) route to Haiku tier.

---

## Notes

- Tests run in CI only — write them, never execute locally; CI is the counting authority
- Zero code comments anywhere; npm only; `designs/` read-only
- DOM-only verification everywhere (FR-010): no screenshots, no image reads, text verdicts
- Frozen contracts 116/118/136/137/138/140/142/143/144 preserved (FR-008); no combat words in new strings (smoke combat-regex gate)
- Commit after each task or logical group; the branch push happens at the implement step via the `after_implement` git hook — do not push mid-branch
- Scope guard: zero diff under `src/content/`, `src/engine/`, `src/state/`, `src/ui/styles.css`, `src/ui/components/`, `tests/smoke/`, `designs/`; no save-schema change (steam v22 / coal v21, no migration)