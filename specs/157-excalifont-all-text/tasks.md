---

description: "Task list for Excalifont for ALL Game Text (Item 165)"
---

# Tasks: Excalifont for ALL Game Text

**Input**: Design documents from `/specs/157-excalifont-all-text/`

**Prerequisites**: plan.md (authoritative selector inventory), spec.md, research.md (R1–R7), data-model.md, quickstart.md. No `contracts/` — the verification contract lives in quickstart.md.

**Tests**: No new vitest tests are requested. Verification is program-first (FR-005): a one-off Playwright computed-style sweep, run from a scratch file OUTSIDE the repo. Owner gates for this feature: **typecheck + lint run locally; vitest runs in CI only** (owner rule — do not add a local vitest run to the gate task). **No code comments** in any edited file (owner rule, FR-008). **No screenshots** — program-first DOM checks only; screenshots would require a fresh subagent (max 2) and owner sign-off first, which this feature does not need.

**Organization**: Tasks are grouped by user story (US1 = all text renders Excalifont, US2 = dead font variables removed) so each story is independently implementable and testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)
- Exact file paths in descriptions; line numbers reference `src/ui/styles.css` on branch `HOT5/165-excalifont-font` as verified in plan.md

## Phase 1: Foundational (Blocking Prerequisites)

**Purpose**: The mandatory design gate, the verification script, the license asset, and the SC-003 baseline — all must be ready before any CSS edit.

- [X] T001 Invoke `/frontend-design` skill and record the gate outcome (Principle XII — MANDATORY before any CSS edit). The typography decision is already fixed by the owner (single typeface: Excalifont for all text, plan.md Constitution Check); the gate run only records it and checks fallback/metric implications. No file edits.
- [X] T002 [P] Create the verification script `C:/Users/danii/AppData/Roaming/orca/chat-scratch/086ab06c0c973012969fa2dc6a6fc4e1/verify-font.mjs` exactly as specified in quickstart.md Scenario C (Playwright chromium, sweep of visible text elements, quest-book coverage via `#open-quest-book`, overflow metrics, external-font-request check, console-error check, exit code). Scratch file OUTSIDE the repo — it is never committed. Playwright 1.61.1 and chromium are already installed; no new dependencies.
- [X] T003 [P] Vendor `public/fonts/OFL.txt` with the full SIL Open Font License 1.1 text (FR-007, R7) and update the status block in `public/fonts/README.md` to record vendoring as complete. `public/fonts/excalifont.woff2` itself is untouched (FR-002).
- [X] T004 Run the SC-003 baseline BEFORE any CSS change (quickstart.md Scenario A): start `npm run dev`, run `node verify-font.mjs http://localhost:5173/` against the unmodified tree, and record `scrollWidth`/`scrollHeight` and the bad-font count as baseline. The many non-Excalifont elements reported pre-change are expected; only the overflow metrics are the baseline. Depends on T002; must complete before T005.

**Checkpoint**: Gate recorded, script ready, license vendored, baseline captured — CSS edits may begin.

---

## Phase 2: User Story 1 - Consistent hand-drawn typography everywhere (Priority: P1) 🎯 MVP

**Goal**: Every text surface — `:root`/body default, buttons, nav, Steam Age screen, quest book, save panels — resolves to `var(--excali)` so all game text renders in Excalifont.

**Independent Test**: Run the dynamic sweep (T008): `fontLoaded` true, `steam.bad`/`book.bad` empty, one same-origin local font request, no overflow vs baseline, no console errors, exit code 0.

### Implementation for User Story 1

All edits are in `src/ui/styles.css` (single file → strictly sequential, no [P]). Add NO code comments anywhere (FR-008). Repoint declarations BEFORE deleting the variables (T009) so no `var()` reference is left dangling.

- [X] T005 [US1] Repoint the global default and all `var(--sans)` usage sites to `var(--excali)` in `src/ui/styles.css`: `:root` global default (line 57), `body` (line 77), `.sketch-btn` (151), `.sketch-ghost` (202), `.topbar-nav__btn` (255), `.machine-card__buy` (805), `.tap-target__chip` (846), `.research-sequence__buy` (953) — the 8 sites in the plan.md "Repoint var(--sans)" table. The `--excali` definition (line 42), `@font-face` block (62–63), `--num-features` (45) and its usages stay untouched.
- [X] T006 [US1] Replace the hardcoded system font and all `var(--mono)` usages in the Steam Age / quest-book sections of `src/ui/styles.css` per the plan.md "Replace system-ui / var(--mono)" table (11 sites): `body:has(.steam-screen)` (1031, `font: 14px/1.45 system-ui, sans-serif` → `font: 14px/1.45 var(--excali)` — var() is valid in the `font` shorthand), `.steam-screen .brand/.mine strong/h2` (1039), `.steam-screen .stock-panel summary` (1212), `.quest-book h1, .quest-book .hero h2` (1258), `.quest-book .eyebrow, .subhead, .progress-count, .plate-label` (1260), `.quest-book .chapter-count` (1271), `.quest-book .group-title` (1274), `.quest-book .state` (1278), `.steam-screen :is(.kv dd, .ledger b, .action-row > div:nth-child(2) small, .progress small)` (1336 — KEEP the `font-variant-numeric: tabular-nums` on line 1337, R3: no-op on Excalifont, live on fallback fonts), `.steam-screen .compact-group h3` (1453), `.steam-screen .compact-measure` (1465).
- [X] T007 [US1] Delete the `font-family: ui-monospace, SFMono-Regular, monospace` line in `.save-code-area` (`src/ui/styles.css` line 435); the textarea inherits the body Excalifont stack (R4). Keep `font-size: 11px` and all other properties.
- [X] T008 [US1] Run the dynamic sweep (quickstart.md Scenario C): `node verify-font.mjs http://localhost:5173/` against the dev server after T005–T007. Verify against the quickstart expected-outcomes table AND the T004 baseline: `fontLoaded` true, `steam.bad`/`book.bad` empty (SC-001), exactly one same-origin `/fonts/excalifont.woff2` request and zero external font requests (SC-005), `overflowX` false with horizontal growth no worse than baseline (SC-003), `errors` empty, exit code 0. No screenshots.

**Checkpoint**: All routed text surfaces (SteamMvpScreen default view + quest book) compute to Excalifont first; US1 is independently verified.

---

## Phase 3: User Story 2 - No dead font variables leak a system font (Priority: P2)

**Goal**: Delete the dead/misleading font variables (`--sans`, `--ink-font`, `--mono`) so no future screen can ship system-font text, and prove by static audit that no unbundled/system-primary font remains.

**Independent Test**: Static audit (T010): every quickstart.md Scenario B grep returns zero hits and every remaining `font-family`/`font` declaration in styles.css is `var(--excali)` or inside `@font-face`.

### Implementation for User Story 2

- [X] T009 [US2] Delete the dead font variables from `src/ui/styles.css` (FR-003, R1, R2): `--sans: "Space Grotesk", ...` (line 43), `--ink-font: var(--excali)` (line 44, defined but never referenced), and `--mono: Consolas, monospace` in the `.steam-screen` scope (line 1001). Safe only because T005/T006 repointed every usage. Add no new variables (Principle X — deletion over addition).
- [X] T010 [US2] Run the static audit (quickstart.md Scenario B) from the repo root: `grep -rn "Space Grotesk\|Consolas" src/ index.html`, `grep -rn "var(--sans)\|var(--mono)\|var(--ink-font)" src/`, `grep -rn "ctx.font\|fillText\|strokeText\|measureText" src/` (FR-004 canvas record — expected zero hits), and hand-review every line of `grep -nE "font(-family)?:" src/ui/styles.css`. Expectations: all zero-hit greps stay zero; every printed declaration line is `var(--excali)` or inside `@font-face`; `system-ui`/`sans-serif` appear only inside the `--excali` fallback stack (line 42); `public/fonts/OFL.txt` exists.

**Checkpoint**: Single font variable (`--excali`) remains; SC-002 proven statically.

---

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T011 Run the local quality gates (SC-004): `npm run typecheck` and `npm run lint` from the repo root — both green. Owner rule: the vitest suite runs in CI only; do not run `npm test` locally and do not add new test files (CSS-only change; the smoke combat-regex gate stays green in CI since no combat words are introduced). Depends on T009.
- [X] T012 Invoke `/web-game-playtest` for a real-input confirmation pass on the running build (quickstart.md Scenario E): navigate the routed screens, open the quest book, confirm no console errors and text renders. Program-first — no screenshots unless a check proves impossible to express programmatically (owner rule: screenshots only via a fresh subagent, max 2, owner asked first). Depends on T008, T011.
- [X] T013 Run `/ponytail-debt` and resolve any `ponytail:` comments introduced (expect zero — FR-008 bans code comments and the plan adds no shortcuts). Depends on T009.
- [X] T014 Update the Feature Ledger `.specify/memory/roadmap.md` with the Item 165 row: the change summary, the FR-002 glyph-coverage decision (bundle as-is, per-glyph fallback accepted — so it is not re-litigated), the R3 decision (tabular-nums is a no-op for Excalifont — no `tnum` feature; alignment kept via existing `text-align: right` rules), and the R5 canvas-audit record (zero `ctx.font`/`fillText`/`strokeText`/`measureText` under `src/`). Depends on T010–T013.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 1)**: T001 gates all CSS edits; T002 → T004 (baseline must run before any CSS change); T003 is fully independent
- **US1 (Phase 2)**: T005 → T006 → T007 (same file, sequential) → T008 (needs T004 baseline + all three edits)
- **US2 (Phase 3)**: T009 needs T005 + T006 complete (every `var(--sans)`/`var(--mono)` usage repointed before its definition is deleted); T010 needs T009
- **Polish (Phase 4)**: T011/T013 need T009; T012 needs T008 + T011; T014 needs T010–T013

### User Story Dependencies

- **US1 (P1)**: Starts after Phase 1. Independent test = dynamic sweep (T008).
- **US2 (P2)**: Depends on US1's repointing tasks (T005, T006) — deletion would break dangling `var()` refs otherwise. Independent test = static audit (T010).

### Within Each User Story

- Repoint declarations before deleting variable definitions (T005/T006 before T009)
- Implementation before its independent test task in each phase

### Parallel Opportunities

- T002 and T003 run in parallel with T001 and each other (script file, asset folder — no overlap with the gate or CSS)
- T001–T004 are the only parallelizable set; all CSS tasks (T005–T007, T009) touch `src/ui/styles.css` and are strictly sequential

---

## Parallel Example: Phase 1

```bash
# After T001 (frontend-design gate), launch together:
Task: "Create verification script in chat-scratch per quickstart.md Scenario C"   # T002
Task: "Vendor public/fonts/OFL.txt + update public/fonts/README.md"               # T003
# Then, once T002 finishes, on the UNMODIFIED tree:
Task: "Baseline sweep run (Scenario A), record overflow metrics"                  # T004
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (gate, script, OFL, baseline)
2. Complete Phase 2 (T005–T007 repoint + T008 sweep) → **STOP and VALIDATE**: all routed text computes to Excalifont
3. This alone delivers the owner-visible fix (Item 165)

### Incremental Delivery

1. Phase 2 = US1: typography fix, verified by computed-style sweep (MVP)
2. Phase 3 = US2: dead-variable deletion + static audit (root-cause hardening)
3. Phase 4 = gates, playtest, ponytail debt, ledger

---

## Notes

- [P] tasks = different files, no dependencies; CSS tasks are same-file and sequential
- Line numbers are from plan.md's verified inventory on `HOT5/165-excalifont-font`; re-locate by selector if a line shifted
- Owner rules encoded here: no code comments (FR-008), no screenshots (program-first), vitest CI-only, typecheck+lint local
- Verify sweep results against the T004 baseline before declaring SC-003
- Commit only after the full flow per the SDD workflow (implement step handles commit/push via `speckit.git.commit-push`)