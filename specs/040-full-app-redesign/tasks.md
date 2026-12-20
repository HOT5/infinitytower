---

description: "Task list for feature 040 — Full App Redesign v2 (one-scroll-canvas mocks)"
---

# Tasks: Full App Redesign — v2 One-Scroll-Canvas

**Input**: Design documents from `/specs/040-full-app-redesign/`

**Prerequisites**: plan.md (v2, WP0–WP6), spec.md (revision 2), research.md (R11–R17), data-model.md (§1–§4), contracts/mock-pages.md (v2), quickstart.md (v2)

**Tests**: No TDD tasks — the spec does not request a test suite. The Playwright walk (Phase 7) is the programmatic verification gate; Vitest stays untouched (standing rule: CI-only).

## v2 notes (read before starting)

- **One canvas, one source file**: all section work edits `docs/mocks/040/_pages/index.html`. Unlike v1 (nine separate pages), story tasks are **sequential, never parallel across stories** — the `[P]` marker applies only to genuinely different files.
- **The v1 "binding override" is superseded**: build-inlining via `build.mjs` is the canonical asset strategy (research R12). `build.mjs`, `fonts/`, `_shared/tokens.css`, `_shared/logo.svg`, and `logo.html` carry over **unchanged** (R17 — no logo re-authoring).
- **Unsink order is binding**: the unslop pass (T021) runs **before** the walk (T023) so the walk validates final copy (R11).
- **All work stays in `docs/mocks/040/`**: nothing under `src/`, `tests/`, `package.json`, or `.github/` changes (SC-008, FR-014). The walk runs via `node docs/mocks/040/mocks-walk.mjs` — no npm script, no CI wiring (R8; ponytail rung 1).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US4 from spec.md)
- Exact file paths included in every description

## Path Conventions

All deliverables live under `docs/mocks/040/` (repo root = worktree `C:/Users/danii/orca/workspaces/infinitytower/040-redesign`, branch `HOT5/040-redesign`). The repo is npm-only; no new dependencies (playwright `^1.61.1` is already a devDependency).

---

## Phase 1: Setup — Gates, Cleanup, Carry-Over Audit (WP0)

**Purpose**: Design gate, branch check, carry-over verification, and the port audit that guarantees FR-018 ("merges relocate, never drop"). No canvas code before Phase 1 completes.

- [X] T001 Session gate check (run the `/speckit-session-gate-check` skill); confirm branch `HOT5/040-redesign` is at `03642b8` (plan v2) or later via `git fetch --all --prune` + `git log --oneline -1`. No repo edits in this task.
- [X] T002 [P] Run the `/frontend-design` gate (Constitution XII, FR-015, plan WP0.1) with brief = spec.md "Design Direction" + Singularity token table + the plan's canvas decisions (sticky two-row header, anchor-chip row, section rhythm, in-section dialogs, native `<dialog>`/`<details>`). Record the binding design decisions it produces (chip-row treatment, section rhythm, header composition) for the implement completion report. **No canvas code (T005+) may be written before this gate has run.**
- [X] T003 [P] Carry-over audit (plan WP0.3, R17): verify `docs/mocks/040/fonts/` holds the three IBM Plex Mono woff2 files, `_shared/logo.svg` exists, and the logo sheet `_pages/logo.html` + built `logo.html` are intact (3 concepts, 64/32/16 px ladder, recommendation marker — FR-013 unchanged). Run `node docs/mocks/040/build.mjs` and confirm it reproduces the current outputs byte-identically **before any edit**. Do NOT re-author the logo (R17 — rung 1); re-run the logo-design skill only if this audit finds the sheet broken.
- [X] T004 [P] Port audit (plan WP0.4, R13): using the data-model.md §1 per-section tables as the checklist, list every content block from the seven superseded sources `_pages/{haul,tools,furnace,research,settings,dialogs,admin}.html` (current app content: wallet, mine, haul blocks, tools blocks, furnace, research, settings, dialogs, admin). Record the inventory in the implement completion report so nothing is dropped during the T010–T018 merges (FR-018).

**Checkpoint**: gate cleared, carry-overs verified, port inventory recorded.

---

## Phase 2: Foundational — Shared Blocks Rewrite (WP1 items 2–3)

**Purpose**: The `_shared/` blocks the canvas inlines via `build.mjs`. ⚠️ No section work may begin until this phase is complete. File names stay so `build.mjs` needs zero edits (R12/R13).

- [X] T005 [P] Rewrite `docs/mocks/040/_shared/shell.css` for the canvas (depends on T002): sticky two-row header per contract §3 (`.canvas-header`; status strip + chip row; never wraps to three rows), `--header-h` layout constant, chip row scrolls horizontally **within its own row only** (never page-wide), per-section `scroll-margin-top: var(--header-h)` + breathing room (contract §4), `html { scroll-behavior: smooth }` collapsed to `auto` under `prefers-reduced-motion` (FR-012), section rhythm (consistent spacing, hairline `--edge` dividers, system-accent eyebrows), and the v1 shared components carried over (panels, dense rows, counters + `glow-cyan`/`glow-violet`, ring gauge `.ring-fill`, edge-variant cards). `_shared/tokens.css` stays unchanged (data-model §3).
- [X] T006 [P] Rewrite `docs/mocks/040/_shared/shell.js` (depends on T002; file name kept for the build `//@SHARED_JS@` marker): drop the tab-bar renderer and inner-tab logic (forbidden in v2, SC-009); keep `formatCompact` (behavior identical to `src/lib/format.ts`: `< 1000` plain, `K/M/B/T…`, trimmed zeros), `pulse`, `spawnPop`; add the scrollspy (IntersectionObserver, rootMargin accounting for `--header-h`, toggles `.is-active` on the chip for the section in view — passive indicator, no `role=tab`/`aria-selected`/`aria-current="page"`, contract §4); add dialog wiring (`[data-dialog-open="reset|export|import"]` → `showModal()` on the three `<dialog>`s; `[data-dialog-close]` + native backdrop/Esc close, R15); port the v1 deterministic micro-sim per contract §5 (`[data-action="mine"]` strike + ore pop + ring step-down + vein/channel decrement + backpack increment; sell/craft/repair/upgrade state flips; scripted deterministic sequence, **no `Math.random` anywhere**). Static header markup lives in the page source — no shell renderer (R3 superseded).

**Checkpoint**: shared blocks ready; the canvas skeleton can now be assembled and built.

---

## Phase 3: User Story 1 — Canvas top + navigation + Mine hero (Priority: P1) 🎯 MVP

**Goal**: The owner opens the built `index.html` on a phone and sees the sticky two-row header (glowing credits/RP/level/backpack + anchor chips), the Mine hero (shaft chips, ring-gauge MINE button, dense vein rows, XP, Resurvey), and working chip-jump navigation.

**Independent Test**: Open `docs/mocks/040/index.html` at a 390 px viewport; verify the sticky header, the Mine hero, that every chip jump lands on its section, and that free scrolling works with no horizontal page scroll (spec US1).

### Implementation for User Story 1

- [X] T007 [US1] Rewrite `docs/mocks/040/_pages/index.html` as the canvas skeleton per contract §2: static sticky-header markup (status strip per contract §3: `[data-shell="brand"]` = `_shared/logo.svg` inline SVG + wordmark, `[data-shell="credits"]` `420` glow-cyan, `[data-shell="rp"]` `50` glow-violet, `[data-shell="backpack"]` `95 / 100` — values per data-model.md §1 "Wallet and progression"; chip row = exactly six `<a class="nav-chip" data-chip="…" href="#<id>">` links in section order, **no gear link**); `<main class="canvas">` with seven empty `<section id data-section>` in the fixed DOM order `mine → haul → tools → furnace → research → settings → admin` (contract §4); the three `<dialog id="dlg-reset|dlg-export|dlg-import">` mount points at the end of `<body>`. No inline event handlers; no `style` attributes except one-off layout nudges; opens from `file://` with zero network.
- [X] T008 [US1] Fill `#mine` in `docs/mocks/040/_pages/index.html` with the v1 Mine content (values per data-model.md §1 "#mine section" table; strings from `src/content/mining.ts`, FR-008): shaft chip row (Surface active · Iron unlocked · Gold locked with hint "Earn 2500 cr to unlock" — `<span class="chip">` state indicators, not links, contract §4), the ring-gauge MINE button `[data-action="mine"]` as the single dominant central action (signature element, FR-006), vein readout with dense ore-channel rows + block-hit progress, mining level + XP bar, Resurvey, field-summary rows as in-page anchors `#haul`/`#tools`; in-section edge-variant cards per data-model.md §2 (depleted vein → Resurvey invitation; backpack full → anchor link `#haul`). Unslop vocabulary applied inline (FR-011); icons as small inline SVGs tinted by per-system accent tokens.
- [X] T009 [US1] Run `node docs/mocks/040/build.mjs`, then the US1 checkpoint (plan WP1.5): the built `docs/mocks/040/index.html` opens at 390 px — sticky header shows the glowing counters + chip row, chip taps smooth-scroll to their sections with the eyebrow fully visible below the header, the scrollspy highlights the active chip, the Mine ring gauge is visible, no horizontal page scroll, no console errors.

**Checkpoint**: US1 fully functional — canvas top + navigation reviewable on a phone alone (MVP).

---

## Phase 4: User Story 2 — Economic loop: haul and tools (Priority: P2)

**Goal**: The owner verifies the merged Haul and Tools sections: every element of the current Inventory/Market and Equipment/Shop screens survived the merge into stacked blocks (FR-018).

**Independent Test**: Chip-jump to `#haul` and `#tools`; verify all stacked blocks and all elements in the spec's surface-coverage table render with no inner tabs (spec US2).

⚠️ Same source file as US1 (`_pages/index.html`) — tasks run sequentially, no `[P]`.

### Implementation for User Story 2

^- [X] T010 [US2] Port the v1 `haul.html` content blocks into `#haul` in `docs/mocks/040/_pages/index.html`, converting the inner tab panel to stacked blocks (plan WP2): **Ore carry** (held rows + live prices + per-row Sell 1 / Sell all controls; "Sell all" total; price-band and per-unit value detail via `<details>/<summary>` tap-open — R16, never hover-gated) → **Bars** (flat prices, per-row sell) → **Backpack** (headroom, capacity upgrade row, robot backpack with its held ores). Wire `[data-action="sell"]` per contract §5 (row decrement + credits glow pulse). Cross-links become in-page anchors. Values per data-model.md §1 "#haul section" table; strings from `src/content/mining.ts` (FR-008).
^- [X] T011 [US2] Port the v1 `tools.html` content blocks into `#tools` (depends on T010 — same file): **Pickaxes** (equipped hero card with durability + Repair control, next-tier craft preview with materials have/need, full ladder with locked prereq chain, research-gated top tier hidden per the snapshot) stacked above **Rigs** (owned rig: shaft assignment + upgrade rows; unowned rigs: purchase rows with the disabled "Need …" state and locked prerequisite hints). Wire `[data-action]` state-flip handlers per contract §5 (disabled-state flip / row marks done; no economy math). In-section edge-variant cards per data-model.md §2 (no rigs owned, max tier). Values per data-model.md §1 "#tools section" table.
^- [X] T012 [US2] Run `node docs/mocks/040/build.mjs`, then the US2 checkpoint: chip-jump to `#haul` and `#tools` — all stacked blocks visible in one continuous flow, zero inner tabs/panels, `<details>` disclosures open on summary tap, sell interaction decrements rows + pulses credits (spec US2 acceptance scenarios).

**Checkpoint**: US2 complete — the merged economic sections independently reviewable.

---

## Phase 5: User Story 3 — Production and progression (Priority: P3)

**Goal**: The owner verifies Furnace (queue, recipes, upgrade) and Research (RP, conversion, tree).

**Independent Test**: Chip-jump to `#furnace` and `#research`; verify every element in the spec's surface-coverage table is present (spec US3).

⚠️ Same source file — sequential, no `[P]`.

### Implementation for User Story 3

^- [X] T013 [US3] Port the v1 `furnace.html` content into `#furnace` in `docs/mocks/040/_pages/index.html` (depends on T012 — same file): tier header, running batch with countdown + progress bar, the seven icon-flow recipe rows, research-locked rows with the exact lock copy, upgrade control in its disabled state, sequential rung numerals only (plan WP3). Empty-queue variant card per data-model.md §2; `[data-action]` upgrade flip per contract §5. Values per data-model.md §1 "#furnace section" table.
^- [X] T014 [US3] Port the v1 `research.html` content into `#research` (depends on T013 — same file): RP balance (violet), conversion row disabled at the snapshot balance with the direction "Sell ore in Haul to raise credits" linking to the `#haul` anchor, the five-node tree with researched/available/short/locked statuses and verbatim names/costs/descriptions from `src/content/mining.ts`, zero-RP variant card per data-model.md §2; `[data-action]` convert flip. Values per data-model.md §1 "#research section" table.
^- [X] T015 [US3] Run `node docs/mocks/040/build.mjs`, then the US3 checkpoint: chip-jump to `#furnace` and `#research` — every element in the spec US3 acceptance scenarios present (recipe icon-flow rows, locked smelting rows, five-node tree statuses).

**Checkpoint**: US3 complete — all seven canvas sections now hold content.

---

## Phase 6: User Story 4 — Shell states: settings, dialogs, admin (Priority: P4)

**Goal**: The owner reviews the bottom of the canvas: Settings (four regrouped blocks), the three dialog overlays opened from Settings rows, and the dev-only Admin final section.

**Independent Test**: Jump to Settings; open each dialog overlay; scroll to Admin; verify all states and controls listed in the surface-coverage table render (spec US4).

⚠️ Same source file — sequential, no `[P]`.

### Implementation for User Story 4

^- [X] T016 [US4] Port the v1 `settings.html` content into `#settings` in `docs/mocks/040/_pages/index.html` (depends on T015 — same file): four blocks in order Display (UI size control) / Save (Export Save row → `[data-dialog-open="export"]`, Import Save row → `[data-dialog-open="import"]`, Cloud Sync toggle) / Danger (Reset progress — `--danger` token, visually separated from the harmless items, → `[data-dialog-open="reset"]`) / Dev (Admin panel → in-canvas `#admin` anchor, "dev build only" note). Per data-model.md §1 "#settings" row and contract §5.
^- [X] T017 [US4] Fill the three `<dialog>` overlays in `docs/mocks/040/_pages/index.html` (depends on T016): reset confirm stating the consequences plainly + Cancel/Reset buttons; export dialog with save-code block + Copy control; import dialog with code field + error state — copy per data-model.md §1 "dialog overlays" row. Each closes via `[data-dialog-close]` (native backdrop/Esc come from the platform, R15); verify the T006 wiring opens each dialog from its Settings row and closes back to the canvas.
^- [X] T018 [US4] Port the v1 `admin.html` content into `#admin` as the final canvas section (depends on T017 — same file): dev-only badge + the six grant sections (Currency, Ores, Equipment, Backpack, Robots, Shafts) per data-model.md §1 "#admin" row.
^- [X] T019 [US4] Delete the superseded sources and outputs (depends on T004 port audit complete + T018 — all content ported): `_pages/{haul,tools,furnace,research,settings,dialogs,admin}.html` and the seven matching built outputs `docs/mocks/040/{haul,tools,furnace,research,settings,dialogs,admin}.html`. No `build.mjs` edit needed — it globs `_pages/*.html` (R12/R13). After this task v2 has exactly two page sources.
^- [X] T020 [US4] Run `node docs/mocks/040/build.mjs`, then the US4 checkpoint (plan WP4): the built canvas has exactly the seven sections in DOM order, each dialog opens as a modal overlay from its Settings row and closes back to the canvas, Admin is the final dev-only section, and `docs/mocks/040/` contains exactly `index.html` + `logo.html` as built artifacts.

**Checkpoint**: all 11 surfaces live in the single canvas; per-surface pages are gone.

---

## Phase 7: Polish — Unslop, Walk, Audits, Ship (WP5–WP6)

**Purpose**: Final copy sweep, the programmatic paradigm gate, hygiene audits, and SDD close-out. The unslop pass runs **before** the walk (R11) so the walk validates final copy.

^- [X] T021 Unslop pass over every text string in `docs/mocks/040/_pages/index.html` (plan WP5, FR-011, research R11) per the unslop skill at `C:/Users/danii/.orca/bots/clicker-dev/skills/unslop/SKILL.md`: banned filler list ("delve", "enhance", "foster", "landscape", "pivotal", "showcase", "testament", "underscore", "vibrant", "Welcome to"), sentence case, plain verbs, exact `src/content/mining.ts` game terms, no exclamation marks. Must NOT alter the strings the contract §6 walk table asserts (exact game terms stay verbatim).
^- [X] T022 [P] Rewrite `docs/mocks/040/mocks-walk.mjs` per contract §6 (parallel with T021 — different file): chromium library mode via the installed `playwright` devDependency (`npx playwright install chromium` once if the binary is missing; no new dependencies, no test-runner config); opens the deliverables from `file://` URLs resolved from the repo root; viewport 390×844; **zero screenshots** (owner policy). Assertion groups: (1) layout/self-containment for both deliverables — `scrollWidth <= innerWidth` (SC-003), zero `http:`/`https:` requests and zero relative subresource refs, only `data:`/`#` allowed (SC-002), every visible interactive control ≥44 px on the narrow axis, `getComputedStyle(document.body).backgroundColor === "rgb(10, 14, 24)"` (SC-006); (2) header hooks — brand/credits/rp/backpack present, six `[data-chip]` links in section order, no `[data-shell="settings-gear"]`; (3) paradigm audit SC-009 — zero `[role="tab"], [role="tablist"], [role="tabpanel"], [data-tab], [data-inner-tab], [data-panel], .tabbar`, no `:hover` rule toggling detail visibility, section DOM order exactly `mine,haul,tools,furnace,research,settings,admin` (FR-017); (4) anchor walk — each chip click → `location.hash === "#<id>"`, target section top at or below the header bottom, clicked chip gains `.is-active`; (5) free-scroll walk — every section becomes visible in order, sticky header remains at viewport top while scrolled; (6) per-section content strings per the contract §6 table; (7) dialog walk — each `[data-dialog-open]` → matching `<dialog>` `.open === true`, reset copy states the consequence, export shows a save code, import shows its error state, `[data-dialog-close]` → `.open === false`; (8) micro-sim walk — `[data-action="mine"]` click → pop in `[data-pops]`, ring `stroke-dashoffset` changes, vein channel counter decrements, backpack counter increments; (9) `logo.html` checks unchanged from v1 (three `.concept` marks, `.s64/.s32/.s16` ladder, recommendation badge); (10) copy audit — banned-filler + exclamation-mark scan over all canvas text → zero hits. Exit 0 = pass; failures print `[assertion-id] message`.
^- [X] T023 Run the walk until exit 0 (depends on T021 + T022): `node docs/mocks/040/build.mjs` then `node docs/mocks/040/mocks-walk.mjs`; fix any page or script issue the failures name. Local verification gate only — **no npm script, no CI step** is added (R8; ponytail rung 1). Zero screenshots taken.
^- [X] T024 Repo-hygiene gates (depends on T023): token audit per quickstart §4 (SC-006 — only data-model §3 hex values appear; background exactly `#0a0e18`, accents exactly `#58c4dd` / `#9d7bd8`); `git diff --stat main...HEAD -- src/` empty (SC-008 — mocks only); `npm run typecheck` and `npm run lint` green with zero config changes.
^- [X] T025 Run `/ponytail-debt` over everything introduced (Constitution X): resolve or promote every `ponytail:` comment created during Phases 1–6 before the feature is "done".
^- [X] T026 Update the Feature Ledger `.specify/memory/roadmap.md`: current state + decision-log entry for 040 v2 (one-scroll-canvas mocks, build-inlines canonical per R12, walk as a manual `node` gate per R8).
- [ ] T027 Commit + push `HOT5/040-redesign` (speckit.git.commit-push conventions; message e.g. `040: implement v2 — one-scroll-canvas mocks`; trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`). **No PR without owner approval** (FR-014). The completion report records the T002 design decisions and the T004 port-audit inventory.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: T001 first; T002 ∥ T003 ∥ T004. T002 (design gate) blocks all canvas code (T005+); T004 (port audit) blocks the deletion T019.
- **Phase 2 (Foundational)**: depends on T002 — **BLOCKS all section work**. T005 ∥ T006 (different files).
- **Phase 3 (US1)**: depends on Phase 2. T007 → T008 → T009 sequential (one file).
- **Phases 4–6 (US2/US3/US4)**: each depends on the previous phase's checkpoint — **all edit `_pages/index.html`, so the stories run strictly sequentially** (unlike v1's separate pages). Within each phase the port tasks are ordered by gameplay-loop position (Haul → Tools → Furnace → Research → Settings → dialogs → Admin).
- **Phase 7 (Polish)**: T021 ∥ T022 (different files); T023 depends on both; T023 → T024 → T025 → T026 → T027 sequential.

### User Story Dependencies

- **US1 (P1)**: after Foundational — no dependencies on other stories. Alone it is the viable reviewable artifact (MVP).
- **US2 (P2)**: after US1 checkpoint — depends on the canvas skeleton + header/nav existing (same file).
- **US3 (P3)**: after US2 checkpoint — same file.
- **US4 (P4)**: after US3 checkpoint — same file; the deletion T019 additionally requires the T004 port audit to be complete.

### Within Each User Story

- Content values cited from data-model.md §1 (single source — do not restate values in code comments); strings trace to `src/content/mining.ts` (FR-008); unslop rules applied inline, the T021 sweep is the backstop.
- Build + checkpoint task closes every phase so each story is independently verified before the next begins.

### Parallel Opportunities (v2 is narrow — one canvas file)

- Phase 1: T002 ∥ T003 ∥ T004.
- Phase 2: T005 ∥ T006 (shell.css vs shell.js).
- Phase 7: T021 (canvas copy) ∥ T022 (walk script) — the only cross-task parallelism in the story/polish region.

---

## Parallel Example: Foundational Blocks

```text
# After the T002 design gate, the two shared-block rewrites touch different files:
Task: "Rewrite docs/mocks/040/_shared/shell.css (T005)"
Task: "Rewrite docs/mocks/040/_shared/shell.js (T006)"

# Phase 7 — unslop (canvas text) and walk rewrite (script) run together:
Task: "Unslop pass over _pages/index.html copy (T021)"
Task: "Rewrite docs/mocks/040/mocks-walk.mjs per contract §6 (T022)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (gate, carry-over audit, port inventory).
2. Complete Phase 2: Foundational (⚠️ blocks all section work) — shell.css + shell.js rewrites.
3. Complete Phase 3: canvas skeleton + `#mine` hero + build checkpoint (T007–T009).
4. **STOP and VALIDATE**: open the built `index.html` at 390 px — sticky header, chip jumps, ring-gauge MINE button all work. P1 alone is the reviewable artifact the spec promises.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 (canvas top + nav + Mine hero) → MVP demo on a phone.
3. US2 (Haul + Tools stacked blocks) → economic loop reviewable.
4. US3 (Furnace + Research) → full production/progression coverage.
5. US4 (Settings / dialogs / Admin + source deletion) → 11-surface coverage complete.
6. Unslop → walk → audits → debt → ledger → commit/push.

### Model-Tier Routing (Constitution IX, per plan)

- Opus tier: T002 (design gate), T005/T006 (shared-block rewrites), T022 (walk script).
- Sonnet tier: canvas skeleton + section ports (T007–T018), unslop pass (T021).
- Haiku tier: mechanical chores (T001, T003, T004, T009, T012, T015, T020, T023–T027 command runs).

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks. In v2 almost everything touches `_pages/index.html` — when in doubt, run sequentially.
- Contract class names and `data-*` hooks are the stable interface between the page source and the walk — changing one side requires changing the other (contract preamble).
- No combat vocabulary anywhere (Constitution XI); copy stays in mining/extraction terms.
- FR-016: no reference to, or copying of, any other redesign effort or mock set — everything derives from `src/content/mining.ts`, the mandated palette, and this spec.
- The built `index.html` is one large file (base64 fonts inlined once, shared by all sections — smaller than v1's 8× duplication); that is the accepted payload.
- Commit after each task or logical group; stop at any checkpoint to validate independently.