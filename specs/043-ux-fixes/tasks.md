---

description: "Task list for UX Fixes Batch 4 — Onboarding, Visual & Hygiene (FINAL) (043)"
---

# Tasks: UX Fixes Batch 4 — Onboarding, Visual & Hygiene (FINAL)

**Input**: Design documents from `specs/043-ux-fixes/` (plan.md, spec.md, research.md R1–R7, data-model.md §1–§4, contracts/batch4-ui-contract.md C1–C7, quickstart.md P1–P8) + prior-batch probe suites under `specs/043-ux-fixes/batch1/`, `batch2/`, `batch3/` (no-regression gate) + audit baselines `docs/ux-audit/report.md` and `docs/ux-audit/evidence/audit-a.json` / `audit-b.json` + the batch-3 ledger addenda in `.specify/memory/roadmap.md`

**Prerequisites**: plan.md ✅ (commit `e6092e4`), spec.md ✅ (commit `534027f`), research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: NO test-file edits — zero `Sidebar`/`tab-nav`/trend references in `tests/` (research R1/R4 grep-verified); the combat-regex smoke gate is unaffected; the existing suite asserts no market trend cell or Sidebar structure. Owner policy: **CI only, never run Vitest locally** — build + suite greenness is CI-carried; local gates are `npm run typecheck` + `npm run lint`. Verification is the Playwright probe set from quickstart.md (P1–P8) against the fingerprint-verified dev server (:5174, never :5173); every probe flips a recorded audit baseline or a grep-verifiable invariant. No screenshots (owner rule — programmatic first, max two via sub-agent with text verdict as last resort).

**Organization**: Tasks grouped by user story (US1 = F-14 first-run hint + title attrs P1, US2 = F-15 Market trend-column removal P2, US3 = addendum-a export-textarea accessible name P3, US4 = F-13 dead Sidebar deletion + addenda-b/c quickstart corrections P4). Work order = spec priority = plan order: **F-14 → F-15 → addendum (a) → F-13 + docs**. This is the FINAL batch of item 55: after P8 passes, every actionable audit finding (F-01…F-11, F-13…F-15) is fixed; F-12 stays ruled out per `fix-plan.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths in every task

## Standing Rules (apply to every task)

- **npm only** (owner rule) — never pnpm; leave the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` alone, never commit them; hand-run commits (no commit_add_all)
- **No local test runs** — CI only; Playwright probes are the verification
- **Dev server :5174 only** — fingerprint-verify per quickstart.md §1 (`--mut2: #848c9e`; post-F-15 the 4-track `--mkt-cols` is a second fingerprint); `:5173` serves a different worktree with stale code and is **forbidden**; spawn WMI-detached only as fallback and read the actual port from `%TEMP%\it-dev.log`; never kill a server the owner may be running
- **No screenshots** — programmatic probes first; screenshots last resort (max two, via sub-agent, text verdict)
- **Minimal contained diffs** — the owner likes the current design: 1 file deleted (`src/ui/components/Sidebar.tsx`) + 4 source files edited (`src/ui/App.tsx`, `src/ui/screens/MineScreen.tsx`, `src/ui/components/MarketPanel.tsx`, `src/ui/styles.css`) + 1 docs file (`specs/043-ux-fixes/batch2/quickstart.md`); every keep-as-is element in the audit report §Keep-as-is untouched (FR-008); zero engine/economy/resolver/RNG diff, no save-schema version bump (stays **v19**), no persisted-format change, no new screens/dialogs/dependencies/content entries (FR-009)
- **Commit trailer**: `Co-Authored-By: Claude Code <noreply@anthropic.com>`; **no PR** without owner approval
- **One active chat/worker at a time** — tasks execute sequentially in this single implement session
- Ponytail minimalism (Principle X): every patch is the documented smallest one from the audit report / ledger addenda / research.md; `/frontend-design` gate (Principle XII / FR-010) cleared BEFORE any UI code for F-14 and F-15 (addendum-a attribute-only, F-13 deletion-only, and docs are exempt)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace and dev-server readiness. No repo code changes yet.

- [X] T001 Confirm workspace state: branch `HOT5/043-ux-fixes` at or past commit `e6092e4` (`git fetch --all --prune`; pull if behind); `node_modules` present — if missing run `npm install` (npm only; ignore the untracked pnpm files, never commit them). Re-confirm the measured inventories still hold: `Sidebar`/`tab-nav` hits in `tests/` = zero (R1); `mkt-row__trend` sites in `src/` match the R4 table; `CURRENT_SAVE_VERSION` = 19 (`src/engine/save/schema.ts`)
- [X] T002 Fingerprint-verify the dev server per quickstart.md §1: fetch `http://localhost:5174/src/ui/styles.css` and confirm `--mut2` is `#848c9e` (this worktree's disk value). If :5174 is down or mismatches, spawn WMI-detached (`Invoke-CimMethod`, `cmd /c npm run dev`, cwd = workspace root) and read the **actual** port from `%TEMP%\it-dev.log` — never assume 5173/5174; `:5173` (different worktree, stale code) is forbidden for all probes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution gate that MUST complete before ANY UI code is written for the F-14/F-15 slices.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Invoke the `/frontend-design` skill gate (Principle XII / FR-010) BEFORE any TSX/CSS edit — required for F-14 (US1) and F-15 (US2); N/A for addendum-a (attribute-only a11y), F-13 (dead-file deletion), and docs (text). Record the batch's binding design decisions per plan §Constitution Check + research R2/R3/R4: (1) hint copy — audit default spirit "Swing to break blocks — each block needs N hits", exact string pinned by gate + probes; (2) hint placement on the Mine screen (plan points at the action-row area, `MineScreen.tsx:160-185`) without pushing the action row or veil panel out of the 1280×720 stage; (3) dismiss affordance within the existing idiom — **one new class max**, reusing the `ops-hint` family; (4) the two `title` strings (Resurvey button, RP chip); (5) optional richness-meta titles (R3 extension) — default **no** (audit's smallest patch); ship only if the gate admits them within the same minimal idiom; (6) F-15 fr-weight re-balance for the 4-track `--mkt-cols` (bars precedent `styles.css:2568-2577` is the in-repo reference; probes pin only column count = 4 + alignment). Also run the session-gate check per `.specify/extensions.yml` before the implement step

**Checkpoint**: Frontend-design gate cleared — user story implementation can begin.

---

## Phase 3: User Story 1 — A first-time player gets oriented on the Mine screen (Priority: P1) 🎯 MVP

**Goal**: A dismissible first-run hint conveys the core loop (swing → hits → block breaks) on a fresh save, persisted UI-local (seed-bound localStorage, no schema bump), plus `title` fallbacks on the two jargon controls — FR-001/FR-002, contracts C1 + C2. Baseline: no hint exists; zero `title` attributes on the two controls.

**Independent Test**: Quickstart P1 — fresh save (init-script save-key strip) → Mine → hint visible with the pinned copy → dismiss → reload → still absent → reset → hint returns; Resurvey button and RP chip each carry a non-empty `title`; tooltips unchanged.

### Implementation for User Story 1

- [X] T004 [US1] F-14 hint — `src/ui/screens/MineScreen.tsx`: per research R2 + data-model.md §1 state matrix — add the dismissible first-run hint in the existing `ops-hint` idiom (haul-panel precedent; the idiom is reused-never-modified) with the T003-gated pinned copy. Dismissal = one localStorage key (e.g. `infinity-tower/mine-hint-dismissed` — prefix follows the existing `infinity-tower/save` idiom; key name finalized at implement) whose value is `state.mine.rng.seed` captured at dismiss time; hint renders iff stored value ≠ current seed **or is absent/corrupt → fail open, hint shows** (string compare; implement step picks bare compare vs the 2-line guard, R2 — probe pins absent/corrupt → visible). Read at render, written once from the dismiss handler; dismiss affordance + at most one new CSS class per T003. **Reset re-shows by construction** (fresh starter mine → new seed, `store.ts:611-612` → `resetGame`) — zero cleanup hooks, no reset/import listeners. No store dispatch, no engine/content/state/save diff, `CURRENT_SAVE_VERSION` stays 19, dismissal flag never rides in the save payload (data-model.md §1 invariants; FR-001 edge case). Keep-as-is: the haul-panel hint, the tooltip system, hit-based mining feedback, the global `prefers-reduced-motion` guard (batch-1 property)

- [X] T005 [US1] F-14 title attrs — `src/ui/screens/MineScreen.tsx:173-184` (Resurvey button) + `src/ui/App.tsx:284-292` (RP wallet chip): per research R3 — add a non-empty `title` attribute to each, gated copy. **Resurvey**: mirrors the existing explanation semantics — what resurvey does (re-generate the vein) + cost/reason, agreeing with the visible sub-label (batch-2 F-08 reason copy) and `aria-label` (line ~178); no `.tip` element exists on the button today. **RP chip**: freshly authored copy — what RP is and where it comes from (credits → RP conversion on the Research screen, `ResearchScreen.tsx:34/62`); the glyph is `aria-hidden` + visible label "Research" + `formatInt` value — untouched. Do NOT add `title` to any element that already has a `.tip` (batch-2 F-05 decision intact); the hover/focus tooltip system stays the primary channel, unchanged. Optional richness-meta / vein-header titles (R3 extension) ship ONLY if T003 admitted them — default no

### Verification for User Story 1

- [X] T006 [US1] Run the P1 probe (quickstart §3 P1 steps 1–9, contracts C1 + C2) against the fingerprint-verified server: fresh save via init-script save-key strip (`infinity-tower/save`) before boot → Mine → (1) hint visible with the gated pinned copy in the `ops-hint` idiom, dismiss affordance present; (2) dismiss → hint absent → reload → **still absent** (returning player never nagged); (3) export the save after dismissal → the exported code contains **no** dismissal flag (byte-compare against a pre-dismissal export of the same state where feasible; schema v19 untouched); (4) Settings → Reset progress → confirm → Mine → hint **visible again** (new `rng.seed` — data-model.md §1 matrix row 4; verify the seed actually changed); (5) corrupt-flag case: write garbage to the dismissal key, reload → hint **visible** (fail-open); (6) Resurvey button: non-empty `title` mirroring the sub-label/aria-label semantics ("Vein healthy" agreement on a fresh save); (7) RP chip: non-empty `title` explaining RP (credits → Research screen); (8) tooltip keep-as-is: a `.tip` row (vein channel or market row) still reveals on hover and keyboard focus; no `title` added to any `.tip` element; (9) layout guards: Mine-route CLS ≤ 0.25 (baseline 0.0005), action row + veil panel inside the 1280×720 stage (no overflow/wrap). Then `npm run typecheck` + `npm run lint` green (T004/T005 are the diffs)

**Checkpoint**: US1 complete — a first-time player is oriented once and never nagged; the two jargon controls are nameable without hover luck.

---

## Phase 4: User Story 2 — The Market table shows no dead placeholder column (Priority: P2)

**Goal**: The trend column is removed entirely (owner-confirmed "УДАЛИТЬ") following the in-repo `.mkt-rows--bars` 4-column precedent — row span, header span, grid track, dead CSS rules, and trend-referencing comments all go; FR-003, contract C3. Baseline: 5 columns, every row a permanent em-dash placeholder.

**Independent Test**: Quickstart P2 — Market → Ores tab → zero `.mkt-row__trend*` nodes, header cell count = 4, header and rows resolve the same 4-track template; Bars tab unchanged; grep: no `mkt-row__trend` in `src/`.

### Implementation for User Story 2

- [X] T007 [US2] F-15 MarketPanel.tsx — per research R4 inventory (line numbers as of commit `e6092e4`; re-locate by content if drifted): (1) reword the header comment (lines ~79-82) — drop the trend-placeholder sentence, keep the "rows carry their full text + tooltips for AT" point (header cells stay unlabeled); (2) delete the unlabeled 3rd `<span/>` (trend column's header cell) in `.mkt-head` (line ~86) — 5 spans → 4: Ore · Price · Value · empty-sell; (3) delete the `{/* Trend placeholder */}` comment + the row trend `<span className="mkt-row__trend mkt-row__trend--up" aria-hidden="true">—</span>` (lines ~113-114). **Keep**: the 5th sell-column `<span/>` (line ~88 — "self-explanatory" per the header comment), `MarketScreen.tsx:73` bars comment (still accurate post-removal). Untouched: row `tabIndex` / `.tip` tooltip / `aria-label` behavior, the sell flow. No `ponytail:` comment needed — the revisit note lands in T008's `--mkt-cols` site per R4

- [X] T008 [US2] F-15 styles.css — per research R4 inventory (line numbers as of commit `e6092e4`; re-locate by content if drifted): (1) drop the trend track (`minmax(24px, 0.9fr)`) from `--mkt-cols` (line ~2349) → **4 tracks**, fr weights re-balanced per the T003 gate decision (bars precedent `styles.css:2568-2577` is the in-repo reference — `minmax(0, 2.6fr) minmax(84px, 1fr) minmax(92px, 1.2fr) 152px`); add the one-line FR-003 code comment at this site ("revisit when real price history lands"); (2) delete the `.mkt-row__trend` / `--up` / `--down` rule block (lines ~2438-2451); (3) reword the `.mkt-row` comment (line ~2390) — drop "trend/", keep the fixed-sell-column point; (4) reword the `.mkt-row__est` comment (line ~2458) — the left-align rationale survives without the trend→value-gap clause. **Keep**: the bars-variant comment (line ~2572 — still true, now describes the single shared reality) and the `.mkt-rows--bars` override (intentionally different fr weights — a width variant, not redundancy; data-model.md §2). Post-removal invariants (data-model.md §2): header and rows read the same 4-track template (drift impossible); sell column stays `152px` fixed (payout-text stability preserved)

### Verification for User Story 2

- [X] T009 [US2] Run the P2 probe (quickstart §3 P2, contract C3) against the live server, both tabs: (1) Ores tab: **0** `.mkt-row__trend*` nodes in the DOM (baseline: every row an em-dash); `.mkt-head` child count = **4**; (2) computed `grid-template-columns` on `.mkt-head` and on a `.mkt-row` resolve to the same 4-track template; (3) sell-column stability: payout-text changes (sell ore / grant credits via Admin) never move the price/value columns' x-positions; sell track stays fixed; (4) row tooltip (`.tip`) hover + focus reveal intact; per-row Sell and Sell-everything flows still work (credits increase); (5) Bars tab: renders unchanged (4-column template, sell-all row); (6) repo grep (not DOM): `mkt-row__trend` → **0 hits in `src/`**; revisit-when-price-history comment present at the `--mkt-cols` site. Then `npm run typecheck` + `npm run lint` green (T007/T008 are the diffs)

**Checkpoint**: US2 complete — the table shows only real columns; both tab variants are consistent.

---

## Phase 5: User Story 3 — The export save code is nameable by assistive technology (Priority: P3)

**Goal**: The export-dialog save-code textarea gains an accessible name via a single `aria-label` attribute — the pre-existing axe critical `label` violation flips to 0; FR-004, contract C4. Frontend-design gate N/A (attribute-only a11y, FR-010).

**Independent Test**: Quickstart P3 — Settings → Export save → textarea accessible name present → axe-core on the dialog: 0 critical / 0 Serious violations; Import dialog unchanged.

### Implementation for User Story 3

- [X] T010 [US3] Addendum (a) — `src/ui/App.tsx:401-421` export-dialog branch: add ONE `aria-label` attribute to the `.save-code-area` readonly textarea (line ~404), copy pinned by the T003 record + probes (e.g. "Save code"). Per data-model.md §3 — the **Import** textarea (lines ~423-430) stays untouched (its `placeholder="Paste save code here…"` already passes axe; keep-as-is). Untouched around the fix: readonly + `onFocus` select-on-focus behavior, the batch-3 Copy button (`copied` state + stacked placement above Close), batch-1 focus containment (the textarea was already focusable — tab order and trap semantics identical), dialog Escape/backdrop contract. Zero CSS diff expected; one attribute is the whole diff (FR-004)

### Verification for User Story 3

- [X] T011 [US3] Run the P3 probe (quickstart §3 P3, contract C4): Settings → Export save → (1) save-code textarea exposes a non-empty accessible name (probe: accessible-name computation or the pinned `aria-label` string); (2) **axe-core** (CDN v4.10.2, exactly as audited) on the open Export dialog → **0 critical and 0 Serious** violations (baseline: one critical `label`); (3) keep-as-is: readonly + select-on-focus still work (click into the textarea, `selectionStart/End` span the value); Copy button behavior unchanged (batch 3); Escape closes, focus returns to the trigger (batch-1 contract); (4) Import dialog: textarea unchanged (placeholder name still passes axe); its dialog probes stay green. Then `npm run typecheck` + `npm run lint` green (T010 is the diff)

**Checkpoint**: US3 complete — the export save code is nameable; the axe critical is gone.

---

## Phase 6: User Story 4 — The repo and its runbook tell the truth (Priority: P4)

**Goal**: The dead legacy Sidebar is deleted with every reference gone (file + 2 `App.tsx` comments + 3 `styles.css` comment refs + the orphaned `.tab-nav*` block — research R1 boundary), and the batch-2 quickstart's stale numbers are corrected to the ledger's measured truth (73 / 75-as-unlock-threshold / 20–80 s) — FR-005/FR-006, contracts C5 + C6. Zero player-visible change.

**Independent Test**: Quickstart P4 + P5 — grep confirms zero `Sidebar`/`tab-nav` references and clean typecheck/lint; the quickstart text contains 73 (refresh cost) and 20–80 s (window); `batch2/research.md` byte-identical.

### Implementation for User Story 4

- [X] T012 [US4] F-13 deletion — per research R1 inventory (line numbers as of commit `e6092e4`; **styles.css numbers have shifted from T008's deletions — re-locate by content, not line numbers**): (1) delete `src/ui/components/Sidebar.tsx` (109 lines, zero importers — R1-verified); (2) reword the two `App.tsx` comments (lines ~23-25 and ~47-49) — keep the design point (local widenings never touch the exported `NavScreen` union), drop the dead-file naming; (3) reword `styles.css:53` comment — drop "/Sidebar" (the token block itself stays: ToolPanel still names it); (4) reword the `styles.css:2856-2859` section comment — drop "Sidebar" from the list, keep "ToolPanel"; (5) delete the orphaned `.tab-nav*` block (the `/* Sidebar (unmounted; nav lives in the topbar) */` comment + the four `.tab-nav*` rules `__list`, `__item`, `__item--active`, `__icon svg` — ~33 lines; sole consumer was the deleted file, R1). **Scope guard**: `ToolPanel.tsx` is also unmounted but stays OUT of scope (no owner decision — FR-009/FR-011): its file, its `.mine-tools*` rules, and its name in the section comment all stay; logged as a ledger note for T018. Zero test edits (zero `Sidebar`/`tab-nav` hits in `tests/` — R1-verified); combat-regex gate unaffected

- [X] T013 [US4] Addenda (b)+(c) — `specs/043-ux-fixes/batch2/quickstart.md`, per research R5 + the batch-3 ledger addenda (`.specify/memory/roadmap.md` 2026-12-20 row): (1) **P3** (line ~110): replace "≈ first 2–13 s post-assignment…" with the sub-credit window **20–80 s** (model-derived under the 025 continuous-fill model: 0.025 units/s × weighted-average price), noting **observed ≈37–38 s** in the batch-2/3 probe runs; adjust the polling instruction to cover the observed window (the ~55 s cadence is what batch 2 actually ran — the corrected text must match what the P7 rerun does); (2) **P4** (lines ~137-139): the deterministic refresh cost is **73** (0.28 × tier-2 content-only stock value, middles all 2) — where the text referenced "75" as the cost, state that 75 is the Iron Shafts **unlock threshold** (`mining.ts:489` — `unlockHint: "Earn 75 cr to unlock"`), not the refresh cost; the invariant N = cost − credits and the ready-label cross-check keep working with 73 (batch-3 P5 rerun observed "Need 73 cr" / "73 cr" live). **`batch2/research.md` stays byte-identical** — dated point-in-time artifact, never edited (the ledger decision log carries the corrected truth). Docs-only slice: zero `src/` file touched

### Verification for User Story 4

- [X] T014 [US4] Run the P4 + P5 probes (quickstart §3 P4/P5, contracts C5 + C6): **P4** — (1) `src/ui/components/Sidebar.tsx` does not exist (fs check); (2) `grep -rn "Sidebar" src/ tests/` → **0 hits**; `grep -rn "tab-nav" src/` → **0 hits**; (3) `npm run typecheck` + `npm run lint` clean (build + full suite CI-carried — no local test runs); (4) the app boots clean on Mine (console 0 errors — the deleted component was never mounted; this proves nothing imported it at runtime). **P5** — (1) `batch2/quickstart.md` P4 passage contains **73** as the refresh cost and names 75 as the Iron Shafts unlock threshold; (2) P3 passage contains **20–80 s** (+ observed ≈37–38 s); the stale "2–13" string is gone from the corrected passage; (3) `batch2/research.md` byte-identical (git diff empty / hash unchanged); (4) diff audit: this slice touched **no** `src/` file

**Checkpoint**: All four stories independently functional; SC-001…SC-006 met — every batch-4 finding implemented and probe-verified.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: The batch-level no-regression gate (all three prior suites verbatim), ledger, debt, and delivery. Depends on all user stories complete. **Closure of item 55.**

- [X] T015 Run the batch-1 no-regression rerun (FR-007, contract C7, quickstart P6): re-run the `specs/043-ux-fixes/batch1/quickstart.md` P1–P5 probe suite verbatim against the post-batch-4 build (scripts were throwaway — reconstruct from the batch-1 artifacts) — (1) axe-core (CDN v4.10.2, exactly as audited) on all 7 screens + dialogs → **0 Serious** violations; (2) 25-stop keyboard walk from a closed overlay → **0 hidden-overlay tab stops** (the new hint's dismiss button is the only new focusable element on Mine — a legitimate visible stop, not a phantom; the hint `<p>` itself is not focusable); (3) Escape closes the topmost layer only; 4 Tabs inside the open overlay → 0 outside-dialog stops; (4) tooltip keyboard reveal; (5) `--mut2` computed-style contrast ≥ 4.5:1 on all four backgrounds (77-check parity with the batch-3 rerun). Batch 4 touched `App.tsx` + `styles.css` — the prior surfaces must not have moved

- [X] T016 Run the batch-2 no-regression rerun (FR-007, contract C7, quickstart P7): re-run the `specs/043-ux-fixes/batch2/quickstart.md` P1–P6 suite verbatim — (1) shop rows at 0 credits: "Buy" disabled + "Need N cr" reason, never "Locked"; (2) wallet chip: visible text change on a ~5K backpack sale at ~1M scale (3 decimals); (3) miner-sell: plain "Sell" below 1 cr (never "+0 cr"), "Sell · +N cr" at ≥ 1 — poll cadence per the **corrected P3 numbers** (20–80 s window, observed ≈37–38 s; T013 landed the runbook text this rerun follows); (4) Resurvey disabled reason ("Vein healthy" / "Need 73 cr" / ready "73 cr"). Batch 4 edited `App.tsx` (RP-chip title) and `MineScreen.tsx` (hint + Resurvey title) — the top-bar chips and the Resurvey button must not have moved otherwise

- [X] T017 Run the batch-3 rerun + global guards (FR-007/FR-008/FR-009, contract C7 closure, quickstart P8): re-run the `specs/043-ux-fixes/batch3/quickstart.md` P1–P6 suite verbatim — 0-warning fresh-save round-trip, cloud-row hint (both Telegram cases), Copy button — plus the global guards: (1) console **0 errors / 0 warnings / 0 pageErrors** across every batch-4 flow (P1–P5 listeners); (2) perf — LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms (audit baselines 0.30 s / 0.0005 / 32 ms); (3) keep-as-is audit (FR-008 list): palette/visual identity, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, focus-visible outlines, reduced motion, admin panel, performance profile — untouched; (4) diff audit — only the files named in plan §Project Structure changed (`App.tsx`, `MineScreen.tsx`, `MarketPanel.tsx`, `styles.css`, deleted `Sidebar.tsx`, `batch2/quickstart.md`); (5) persistence surface — `CURRENT_SAVE_VERSION` = 19, serialize/migrations untouched, `src/engine/`, `src/content/`, `src/state/`, `src/lib/` **zero diff** (FR-009; data-model.md §4)

- [X] T018 Update the Feature Ledger `.specify/memory/roadmap.md`: batch 4 shipped (F-13, F-14, F-15 + addenda a/b/c) and **item 55's done-means recorded** — all 14 actionable audit findings fixed (F-01…F-11, F-13…F-15); F-12 ruled out per `fix-plan.md`; no further 043 batch without a new owner decision (FR-011). Decision-log entries: F-14 dismissal = seed-bound UI-local localStorage flag, fail-open, no schema bump; F-14 title scope = the two named controls, never on `.tip` elements, richness extension not shipped (gate default); F-15 = full removal per owner "УДАЛИТЬ", shared 4-track `--mkt-cols`, revisit only when real price history lands; F-13 boundary extended to the orphaned `.tab-nav*` block + three `styles.css` comment references (R1); quickstart numbers corrected to 73 (cost) / 75 (unlock threshold) / 20–80 s (observed ≈37–38 s). **ToolPanel note**: also unmounted (zero importers) but out of F-13's scope — no owner decision yet, CSS + comment kept. Probe verdicts P1–P8; SC-001…SC-009 status

- [X] T019 Run `/ponytail-debt` and resolve any `ponytail:` comments introduced by T004–T013 — 0 expected (plan Constitution Check X: no ceiling-worthy shortcut; the seed-bound flag has no upgrade path to write). If T004's localStorage read left a guard comment, remove it or take the documented path

- [X] T020 Commit all changes on `HOT5/043-ux-fixes` — hand-run `git add` of exactly the changed files (never commit_add_all; the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untracked, never committed), message e.g. `043: implement — batch 4 onboarding, visual & hygiene`, trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`; push the branch. **No PR** without owner approval. The post-implement `speckit.git.commit-push` hook (forced auto-run per `.specify/extensions.yml`) covers the same commit. **FINAL batch — do NOT start a next batch chat**: item 55 closes after this; the coordinator records done-means and the cycle ends

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 (server check needs the workspace confirmed); no code dependencies
- **Foundational (Phase 2)**: T003 after T001 — **BLOCKS all UI code for US1/US2** (Principle XII gate before any TSX/CSS edit; the gate's decisions feed T004/T005 copy, T007/T008 weights, and T010's pinned label). US3/US4 slices are gate-exempt but run after T003 anyway (single-worker sequentiality)
- **US1 (Phase 3)**: after T003. T004 → T005 → T006 (hint → titles → probe). Both T004 and T005 touch `MineScreen.tsx` — strictly sequential
- **US2 (Phase 4)**: after US1 (plan work order F-14 → F-15). T007 → T008 → T009. T008's CSS deletions shift later `styles.css` line numbers — T012 re-locates by content
- **US3 (Phase 5)**: after US2 (plan work order). T010 → T011. `App.tsx` — disjoint regions from T005's chip (lines ~284-292 vs ~401-421) but same file → sequential
- **US4 (Phase 6)**: after US3 (plan work order F-13 + docs last). T012 → T013 → T014. T012 touches `App.tsx` comments + `styles.css` (after T008's shifts); T013 is docs-only, disjoint from all code
- **Polish (Phase 7)**: after all stories complete — T015/T016/T017 need all diffs on the live server; T016 follows T013 (its miner-sell cadence follows the corrected quickstart text); T018 → T019 → T020 sequential

### Execution Order

Strictly sequential (single active chat/worker — owner rule): T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012 → T013 → T014 → T015 → T016 → T017 → T018 → T019 → T020. This matches the plan's work order (F-14 → F-15 → addendum a → F-13 + docs by spec priority). Each story phase is a self-contained, independently verifiable increment — stopping after any checkpoint leaves a shippable state (the earlier stories' probes stay green).

### User Story Dependencies

- **US1 (P1, F-14)**: independent — `MineScreen.tsx` + a top-bar `title` in `App.tsx`; the MVP (flips the no-onboarding baseline alone; the only batch-4 item touching a new player's comprehension)
- **US2 (P2, F-15)**: independent — `MarketPanel.tsx` + `styles.css` Market rules; no probe coupling to US1, but its CSS deletions shift line numbers US4's T012 relies on → ordered after US1 per the plan work order anyway
- **US3 (P3, addendum a)**: independent — one attribute in `App.tsx`'s export-dialog branch; benefits from nothing in US1/US2; its probe reuses the Settings → Export navigation (probe convenience only, no code coupling)
- **US4 (P4, F-13 + docs)**: runs last — the deletion rewords comments in `App.tsx` and `styles.css` that US1/US2 also touched (sequencing avoids edit collisions); the docs slice touches no `src/` file at all

### Parallel Opportunities

None in practice: single active worker/chat (owner rule) and the implement step runs one session — [P] markers omitted per the batch-3 precedent. File-level disjointness: US3's export-dialog region and US4's docs slice could run alongside others in a multi-worker split, but `App.tsx` (US1 chip / US3 textarea / US4 comments) and `styles.css` (US2 / US4) force sequentiality even then.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001–T002: workspace + fingerprint-verified server ready
2. T003: frontend-design gate cleared (F-14/F-15 decisions recorded)
3. T004–T005: first-run hint (seed-bound dismissal) + two title attrs
4. T006: P1 probe green
5. **STOP and VALIDATE**: US1 alone orients a first-time player and never nags a returning one — the batch's only new-player-facing fix

### Incremental Delivery

1. Setup + Foundational → gates ready
2. US1 → P1 green → onboarding hint + jargon titles (SC-001, SC-002, MVP!)
3. US2 → P2 green → the dead Market column is gone, both tabs consistent (SC-003)
4. US3 → P3 green → the export save code is nameable, axe critical cleared (SC-004)
5. US4 → P4 + P5 green → repo and runbook truthful (SC-005, SC-006)
6. Polish → batch-1 + batch-2 + batch-3 reruns + global guards (SC-007, SC-008), ledger + item-55 closure (SC-009), debt, commit+push

### Commit Cadence

Commit once after Phase 7 (T020) — the batch is ~1 file deleted + 4 files edited + 1 docs file; splitting adds no reviewability. The post-implement `speckit.git.commit-push` hook (forced auto-run) covers the same commit.

---

## Notes

- All tasks start **unchecked** — checking happens only as the implement step completes them
- Contract mapping: T004/T005/T006 → C1 + C2; T007/T008/T009 → C3; T010/T011 → C4; T012/T014 → C5; T013/T014 → C6; T015/T016/T017 → C7. FR mapping: FR-001→T004, FR-002→T005, FR-003→T007/T008, FR-004→T010, FR-005→T012, FR-006→T013, FR-007→T015/T016/T017, FR-008→T017 keep-as-is audit, FR-009→T017 diff audit + all tasks' scope guards, FR-010→T003, FR-011→T018/T020. SC mapping: SC-001/SC-002→P1, SC-003→P2, SC-004→P3, SC-005→P4, SC-006→P5, SC-007→P6–P8, SC-008→P8 global guards, SC-009→T018/T020
- data-model.md citations: T004 → §1 (hint state matrix — absent/garbage fail-open, seed-match hidden, seed-mismatch post-reset/import visible; invariants: no store/engine/save write path), T007/T008 → §2 (market column map before/after — track 3 REMOVED, sell column fixed `152px`, bars override stays), T010 → §3 (export textarea accessible-name source: none today → +one `aria-label`; import untouched), T017 → §4 (persistence surface: schema v19, engine/content/state/lib zero diff, the localStorage flag is the batch's only new persistent artifact)
- Line numbers in T004/T005/T007/T008/T010/T012/T013 are as of commit `e6092e4` (research measured at `534027f`, post-batch-3 implement) — **re-locate by content if drifted**; T008's CSS deletions shift T012's `styles.css` targets (the ~2458 comment, the ~2856 section comment, the ~2993 `.tab-nav*` block)
- Every probe is a before/after flip of a recorded baseline in `docs/ux-audit/evidence/audit-a.json` / `audit-b.json` and the batch-1/2/3 ledger rows; the audit report `docs/ux-audit/report.md` §Keep-as-is is the FR-008 checklist T017 audits against
- Probe scripts are throwaway (never committed — batch-1/2/3 precedent); fresh-save methodology = init-script save-key strip on `infinity-tower/save` (autosave races a bare `localStorage.clear()`); axe-core = CDN v4.10.2 as audited
- Watch items for the implement step: (1) T004's hint must not push the action row or veil panel out of the 1280×720 stage — Mine-route CLS baseline 0.0005 must hold; (2) T006's byte-compare of the export: if state drifted between pre/post-dismiss exports, compare structurally (no new keys in the payload) and note it; (3) T015's 25-stop walk will legitimately gain one stop from the dismiss button (visible + focusable) — assert no *hidden-overlay* stops, not a fixed total; (4) T017's diff audit must show zero `src/engine/` + `src/content/` + `src/state/` + `src/lib/` diff and `schema.ts` untouched (`CURRENT_SAVE_VERSION` = 19); (5) T012 must not touch ToolPanel — its name stays in the section comment; (6) T016's miner-sell cadence must follow the corrected 20–80 s window, not the stale 2–13 s text