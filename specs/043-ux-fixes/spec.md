# Feature Specification: UX Fixes Batch 4 — Onboarding, Visual & Hygiene (FINAL batch)

**Feature Branch**: `HOT5/043-ux-fixes`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "043 UX fixes batch 4 — fix the onboarding/visual/hygiene findings from the 042 UX audit: F-13 (delete dead Sidebar.tsx, unused legacy nav), F-14 (no onboarding; jargon only explainable via hover tooltips — first-run hint + title attributes), F-15 (Market trend column is a permanent em-dash placeholder — owner confirmed: REMOVE). Plus ledger addenda from batch 3: (a) the export-dialog textarea carries a pre-existing axe critical 'label' violation (one-attribute aria-label fix), (b)+(c) docs hygiene — the batch-2 quickstart's '75 cr' is the shaft unlock threshold (true deterministic refresh cost is 73) and its '2-13s' miner-sell window estimate is stale (model truth 20-80s, observed ~37s). Real src/ code fixes + docs corrections, minimal contained diffs; the owner likes the current design — no restyle beyond each finding. Batches 1-3 are implemented and probe-verified (latest commit c10ba34) and must not regress. This is the FINAL batch: after it implements, every audit finding is fixed."

## Problem Statement

Batches 1 (accessibility hard gates), 2 (feedback & copy accuracy) and 3 (settings & dialog polish) of the 043 UX-fix cycle are implemented and probe-verified. Batch 4 closes the audit's actionable finding set — the last three Low findings plus the hygiene items batch 3 logged in the Feature Ledger:

1. **Dead code (F-13)**: `src/ui/components/Sidebar.tsx` is a 109-line legacy left-rail nav component with **zero importers** (verified: the only references are two explanatory comments in `App.tsx`; no test references it; no `.nav-sidebar` CSS rule exists in `styles.css`). It misleads future contributors into thinking two nav systems coexist.
2. **No onboarding (F-14)**: a first-time player on the Mine screen meets "Resurvey", "H3 D3" richness tiers, "richness" and the top-bar "RP" chip with no explanation; the tooltip system exists but is hover/keyboard-focus only — undiscoverable otherwise. The audit's smallest patch: `title` attributes mirroring the key tooltips (Resurvey, RP chip) plus one dismissible first-run hint line on Mine ("Swing to break blocks — each block needs N hits"), extending the `ops-hint` idiom the haul panel already uses well.
3. **Dead UI column (F-15)**: every Market ore row renders a permanent em-dash in a styled trend cell (`MarketPanel.tsx:114`, `mkt-row__trend--up`, aria-hidden) — dead visual real estate that implies price-history data the game does not have. **Owner decision (confirmed): REMOVE the column** — the `fix-plan.md` open design call ("confirm with owner before removing; it may be reserved space") is resolved: remove, revisit only when real price history lands. Precedent in-repo: the bars variant (`.mkt-rows--bars`) already ships a 4-column template with no trend cell ("a trend dash would lie about a fixed price").
4. **Ledger addendum (a) — axe critical on the export textarea**: the export-dialog save-code textarea (`App.tsx:404`) has no accessible name (the import textarea passes via its placeholder). Pre-existing, outside the audit's scan set (7 screens + import + reset-confirm); batch 3 pinned it as a known finding. One-attribute fix candidate: `aria-label` in `App.tsx`.
5. **Ledger addenda (b)+(c) — docs accuracy**: the batch-2 quickstart pins two stale numbers: P4's "75 cr" is Iron Shafts' **unlock threshold**, not the refresh cost (true deterministic cost: **73** = 0.28 × tier-2 content-only stock value); P3's "≈ first 2–13 s" sub-credit window estimate is stale under the 025 continuous-fill model (model-derived truth **20–80 s** at 0.025 units/s × weighted-average price; observed ≈37–38 s in batch-2/3 probe runs). The numbers must match what the probes actually assert, or the runbook misleads the next runner.

The owner likes the current design: every keep-as-is element in the audit report MUST NOT be touched; fixes are minimal diffs in the same visual language. **This is the final batch of item 55** — after it implements, all 14 actionable audit findings (F-01…F-11, F-13, F-14, F-15) are fixed and the item's done-means is met (F-12 remains ruled out per `fix-plan.md`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A first-time player gets oriented on the Mine screen (Priority: P1)

As a new player on a fresh save, I want a one-line hint telling me what to do ("swing to break blocks") and hover/title explanations on the jargon controls (Resurvey, RP), so I understand the core loop without having to hover everything or read external docs.

**Why this priority**: the audit's mandatory first-time-user lens flags this as the only remaining finding that touches a *new player's* comprehension of the core loop; every other batch-4 item is contributor-facing or narrow-surface. It ranks above US2 because onboarding value is broader than removing one dead column.

**Independent Test**: fresh save → Mine screen → the first-run hint is visible; dismissing it makes it stay gone across reloads; the Resurvey button and the RP wallet chip each carry a `title` attribute mirroring their tooltip content. Delivering just this story already orients a first-time player.

**Acceptance Scenarios**:

1. **Given** a fresh save (no prior Mine visit recorded), **When** the Mine screen renders, **Then** a dismissible first-run hint line conveys the core loop with copy in the spirit of the audit suggestion ("Swing to break blocks — each block needs N hits" — exact wording pinned by the `/frontend-design` gate; probes pin the final string), built with the existing hint idiom (`ops-hint` family — "empty screens are an invitation to act"; the haul panel already does this well).
2. **Given** the hint is visible, **When** the player dismisses it (the dismiss affordance is a frontend-design decision within the existing idiom), **Then** the hint is gone and **stays gone across a reload** — a returning player is never nagged. Dismissal state is UI-local (see FR-002): the save schema is NOT touched and NOT version-bumped.
3. **Given** the Mine screen with a fresh save, **When** the Resurvey button is inspected, **Then** it carries a `title` attribute whose text mirrors the existing tooltip content for Resurvey (the hover tooltip system itself is keep-as-is and unchanged — `title` is the always-available fallback the audit asks for, not a replacement).
4. **Given** the top bar, **When** the RP (Research) wallet chip is inspected, **Then** it carries a `title` attribute explaining what RP is / where it comes from, mirroring the existing tooltip content for that chip.
5. **Given** the hint shown, **When** the layout is measured, **Then** there is no layout shift or overflow regression (CLS stays within the audit budget; reduced-motion safe dismissal; the hint does not push the action row or veil panel out of the 1280×720 fit-to-window viewport).

---

### User Story 2 - The Market table shows no dead placeholder column (Priority: P2)

As a player on the Market screen, I want the ore table to show only columns with real data (Ore · Price · Value · Sell), so the table doesn't imply a trend feature that doesn't exist.

**Why this priority**: visible dead UI on a main screen, but narrow surface (Market only) and purely cosmetic; owner has confirmed removal, so there is no decision risk. Ranks below US1 (new-player comprehension) and above US3/US4 (zero user-visible change).

**Independent Test**: Market → Ores tab → the DOM contains zero trend cells and the header strip has no trend column; the Bars tab is unchanged. Delivering just this story already removes the misleading placeholder.

**Acceptance Scenarios**:

1. **Given** the Market screen (Ores tab), **When** the row grid is inspected, **Then** **no** `.mkt-row__trend*` element exists in any row (baseline: every row renders an em-dash placeholder), the header strip renders only the real columns (Ore · Price · Value · Sell — the unlabeled trend `<span/>` gone), and the shared column template (`--mkt-cols`) declares 4 columns so header and rows cannot drift apart.
2. **Given** the removal, **When** the Market screen renders, **Then** the table layout is intact: columns align, no overflow, the sell button column stays fixed-width (the audited "payout text never shifts the others" property preserved), and the row tooltip system (keep-as-is) still works on hover/focus.
3. **Given** the Bars tab, **When** it renders, **Then** it is unchanged (it already ships the 4-column no-trend template — the removal makes the two variants consistent).
4. **Given** the removal, **When** the dead CSS is cleaned, **Then** the `.mkt-row__trend`, `.mkt-row__trend--up`, `.mkt-row__trend--down` rules and the trend-referencing comments in `MarketPanel.tsx` / `styles.css` are gone — no orphaned selectors or stale "placeholder" commentary left behind.

---

### User Story 3 - The export save code is nameable by assistive technology (Priority: P3)

As a screen-reader user exporting my save, I want the save-code textarea to have an accessible name, so I know what I'm looking at instead of an unnamed textbox.

**Why this priority**: an axe **critical**-class violation (accessibility basics — never skip), but on a narrow surface (only players who open the Export dialog) and a one-attribute fix; the audit's scan set never covered this dialog, which is why it survived three batches.

**Independent Test**: Settings → Export save → axe-core (or DOM inspection) shows the save-code textarea has an accessible name and the `label` rule passes. Delivering just this story already clears the violation.

**Acceptance Scenarios**:

1. **Given** the Export dialog is open, **When** the save-code textarea is inspected, **Then** it has an accessible name (one-attribute `aria-label` fix, pinned copy e.g. "Save code" — frontend-design gate N/A for an attribute-only a11y fix; probes pin the final string), and axe-core on the dialog reports **0** critical and **0** Serious violations.
2. **Given** the fix, **When** the Import dialog is inspected, **Then** it is unchanged (its textarea already passes via the placeholder accessible name — keep-as-is), and the export dialog's other behaviors (readonly, select-on-focus keep-as-is, Copy button from batch 3, focus containment from batch 1) are untouched.

---

### User Story 4 - The repo and its runbook tell the truth (Priority: P4)

As a future contributor (or the next probe runner), I want the dead legacy Sidebar gone from the codebase and the batch-2 quickstart's numbers corrected, so I'm not misled by unused code or stale estimates.

**Why this priority**: zero player-visible change — pure hygiene — but both items were explicitly logged by batch 3 / the audit as part of the owner-mandated "fix everything" set, and the quickstart is the operational runbook for the probe suites (wrong numbers there mislead the next run). Ranks last: no user-facing surface.

**Independent Test**: grep confirms zero Sidebar references and a clean typecheck/build; the quickstart text contains 73 (refresh cost) and 20–80 s (sub-credit window) instead of the stale values. Delivering just this story already makes repo and runbook truthful.

**Acceptance Scenarios**:

1. **Given** the dead component, **When** it is deleted, **Then** `src/ui/components/Sidebar.tsx` no longer exists, **zero** imports/references remain anywhere in `src/` or `tests/` (the two explanatory comments in `App.tsx` that name "legacy Sidebar.tsx" are updated so they no longer point at a deleted file), and typecheck + lint + build are green (CI-carried per owner rule — no local test runs).
2. **Given** the quickstart's P4 (Resurvey reason) runbook, **When** the stale number is corrected, **Then** it states the deterministic refresh cost **73** (0.28 × tier-2 content-only stock value) — and where it referenced "75", the text makes clear 75 is Iron Shafts' **unlock threshold**, not the refresh cost (matching the batch-2 ledger's measured deviation and the batch-3 probe observation "Need 73 cr" / "73 cr").
3. **Given** the quickstart's P3 (miner-sell promise) runbook, **When** the stale estimate is corrected, **Then** the sub-credit window reads **20–80 s** (model-derived under the 025 continuous-fill model: 0.025 units/s × weighted-average price) with the observed ≈37–38 s noted, replacing "≈ first 2–13 s".
4. **Given** the batch-2 `research.md`, **When** inspected, **Then** it is **left untouched** — it is a dated point-in-time research artifact recording the estimates as known at research time, and the Feature Ledger decision log already records the corrected truth (see Assumptions).

---

### Edge Cases

- **Hint dismissal persistence vs save schema**: dismissal MUST NOT ride in the save payload (no schema bump, no migration, `CURRENT_SAVE_VERSION` stays 19). UI-local storage (or equivalent) is the mechanism; a corrupted/absent dismissal flag degrades to "hint visible" (fail-open toward onboarding, never toward data).
- **Hint on a returning player**: dismissed → never re-shown on reload; a *fresh* save (post-reset) shows it again only if the dismissal state is tied to the save lifecycle — exact binding is a plan decision, requirement: reset/import flows never leave a stale hidden hint for a genuinely new mine.
- **Hint vs keep-as-is surfaces**: the hint must not alter the tooltip system, hit-based mining feedback, or the haul-panel `ops-hint` (the idiom is reused, not modified); reduced-motion preference respected (batch-1 property).
- **F-15 grid integrity**: the header strip and every row read the same `--mkt-cols` template — after dropping the trend column both must declare 4 columns; the `.mkt-rows--bars` override stays consistent. The `mkt-head` aria-hidden decorative role and row `tabIndex`/tooltip behavior are untouched.
- **F-13 comment hygiene**: deleting the file without updating the two `App.tsx` comments leaves references to a nonexistent file — the comments' *point* (the NavScreen union is deliberately untouched by legacy widening) survives; only the dead-file naming goes.
- **Addendum (a) vs batch-1 focus work**: adding `aria-label` to the export textarea does not change tab order or the focus trap (the textarea was already focusable); batch-1's dialog probes must stay green.
- **Docs-only diff**: the quickstart corrections touch no `src/` file; the probe suites' *assertions* already use the corrected values (batch-3 reruns observed "Need 73 cr" and ~37 s) — this is a runbook-text fix, not a behavior change.
- **Batch 1-3 no-regression**: batch 4 edits `App.tsx` (addendum a; F-14 title attrs may touch the top-bar chip) and `styles.css` (F-15) — all three prior probe suites re-run green (FR-006).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (F-14 hint): The Mine screen MUST show a dismissible first-run hint for a first-time player conveying the core loop (swing → hits → block breaks), in the existing hint idiom (`ops-hint` family). Exact copy, placement, and dismiss affordance go through the `/frontend-design` gate (Principle XII); probes pin the final string. Dismissal MUST persist across reloads and MUST be UI-local: **no save-schema change, no version bump** (`CURRENT_SAVE_VERSION` stays 19), no migration.
- **FR-002** (F-14 titles): The Resurvey button and the RP (Research) wallet chip MUST each carry a `title` attribute mirroring the existing tooltip content for that control. The hover/focus tooltip system itself is keep-as-is and unchanged; `title` is an additive always-available fallback. Additional jargon controls (e.g. richness-tier meta) MAY receive `title` attrs only if the frontend-design gate judges them within the same minimal idiom — the two named controls are the required minimum (the audit's smallest patch).
- **FR-003** (F-15): The Market trend column MUST be removed entirely — owner-confirmed: row trend cell, header trend cell, the trend column in the shared `--mkt-cols` template, and the dead `.mkt-row__trend*` CSS rules; stale "placeholder" commentary updated. The Market table (both Ores and Bars tabs) MUST render with intact alignment, fixed-width sell column, working row tooltips, and no overflow; the sell flow is untouched. Revisit only when real price history lands (noted in code comment).
- **FR-004** (addendum a): The export-dialog save-code textarea MUST gain an accessible name via a single `aria-label` attribute (pinned copy via probes). The import textarea, readonly/select-on-focus behaviors, batch-3 Copy button, and batch-1 dialog keyboard contract are unchanged. axe-core on the Export dialog: 0 critical, 0 Serious.
- **FR-005** (F-13): `src/ui/components/Sidebar.tsx` MUST be deleted with zero remaining references in `src/` or `tests/`; the two `App.tsx` comments naming it MUST be reworded so they no longer reference a deleted file (their design point preserved). Typecheck, lint, and build green (CI-carried).
- **FR-006** (addenda b+c): The batch-2 quickstart (`specs/043-ux-fixes/batch2/quickstart.md`) MUST state the deterministic refresh cost **73** (clarifying that 75 is the Iron Shafts unlock threshold) in P4, and the sub-credit window **20–80 s** (model-derived, observed ≈37–38 s) in P3, replacing the stale "75 cr"-as-cost and "2–13 s" values. `batch2/research.md` stays untouched (dated historical artifact; the ledger decision log carries the corrected truth). Docs-only diff — no `src/` change.
- **FR-007**: Batch 1, batch 2, and batch 3 fixes MUST NOT regress — all three probe suites re-run green: batch 1 (axe-core 0 Serious on all 7 screens, 0 hidden-overlay tab stops in the 25-stop walk, Escape/focus-trap contract, `--mut2` contrast ≥ 4.5:1), batch 2 (shop labels at 0 credits, wallet-chip visible change at ~1M scale, miner-sell zero-promise suppression, Resurvey disabled reason), batch 3 (0-warning round-trip, cloud-row hint, Copy button, plus its global guards).
- **FR-008**: Keep-as-is elements MUST NOT be touched (audit report §Keep-as-is): visual identity/palette, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled-state copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, focus-visible outlines, reduced-motion support, admin panel, performance profile.
- **FR-009**: Scope constraints: UI copy/behavior (F-14, F-15), one a11y attribute (addendum a), dead-code + comment deletion (F-13), docs text (addenda b+c) only — **no engine simulation/economy/resolver/RNG/gameplay-value changes; no save-schema version bump, migration change, or persisted-format change; no new screens, dialogs, dependencies, or content entries**.
- **FR-010**: The implementation MUST pass the `/frontend-design` skill gate (Constitution Principle XII) before UI code is written — required for F-14 and F-15 (visual/interactive surface); N/A for F-13 (dead-file deletion), addendum a (attribute-only a11y), and the docs corrections — and MUST follow the ponytail minimalism ladder (Principle X): each finding has a documented smallest patch in the audit report / ledger addenda.
- **FR-011** (final-batch closure): After this batch implements and its probes pass, **every actionable audit finding is fixed** — F-01…F-11 (batches 1–3), F-13…F-15 (this batch); F-12 remains ruled out per `fix-plan.md`. The Feature Ledger records item 55's done-means as met; no further 043 batch is opened without a new owner decision.

### Verification Approach *(owner-mandated: programmatic, no screenshots)*

Each acceptance scenario is verified against the live dev server serving THIS branch's worktree (WMI-detached `npm run dev`; a prior-batch instance on :5174 may be reused if its fingerprint matches this branch — :5173 belongs to a different worktree serving stale code and MUST NOT be used) with Playwright DOM/text probes; docs and dead-code items are verified by text/grep probes and CI-carried typecheck/lint/build (no local test runs):

- **First-run hint probe** (F-14): fresh save (init-script save-key strip per the batch-2/3 methodology) → Mine → hint visible with the pinned copy → dismiss → reload → hint absent; dismissal key absent from the save payload (schema v19 untouched); no CLS regression on the Mine route.
- **Title-attr probe** (F-14): Resurvey button and RP chip each expose a non-empty `title` mirroring their tooltip text; hover tooltip behavior unchanged (keep-as-is check).
- **Market-column probe** (F-15): zero `.mkt-row__trend*` nodes in the DOM on both tabs; `mkt-head` cell count = 4; computed grid column count on header and rows matches; sell-button column width stable across payout-text changes; row tooltip hover still reveals; grep: no `mkt-row__trend` in `src/`.
- **Export-label probe** (addendum a): open Export dialog → textarea accessible name present → axe-core on the dialog: 0 critical / 0 Serious `label` (and overall) violations; Import dialog unchanged.
- **Dead-code probe** (F-13): `Sidebar.tsx` absent; `grep -r "Sidebar" src/ tests/` returns zero hits; typecheck/lint/build green (CI).
- **Docs probe** (addenda b+c): `batch2/quickstart.md` contains "73" as the refresh cost and "20–80" as the window; the stale strings ("2–13", "75 cr" as cost) no longer appear in the corrected passages; `batch2/research.md` byte-identical.
- **Batch-1/2/3 reruns**: all three prior probe suites verbatim (batch 3's P1–P6, including the 77/77 batch-1 rerun and the global guards: console 0 errors / 0 warnings / 0 pageErrors, LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms).
- Screenshots are last resort only: max two, via sub-agent, text verdict (owner rule).

### Key Entities

- **First-run hint**: a dismissible, UI-local-persisted onboarding line on the Mine screen — its state belongs to the player's device, not to the save payload (FR-001).
- **Market row grid**: the shared `--mkt-cols` template binding the header strip and every row; after F-15 it declares exactly the four real-data columns (Ore · Price · Value · Sell) on both tab variants (FR-003).
- **Save-code textarea**: the export dialog's readonly field — the artifact whose accessible name addendum (a) supplies (FR-004).
- **Quickstart runbook**: the batch-2 probe-run procedure document — its numbers are operational assertions, not prose (FR-006).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: First-run hint probe passes: fresh save shows the pinned hint copy; after dismissal a reload shows no hint; the save payload/schema is byte-unchanged (v19); Mine-route CLS stays ≤ 0.25 (baseline 0.0005). (Baseline: no hint exists.)
- **SC-002**: Title probe passes: Resurvey button and RP chip each expose a non-empty `title` matching their tooltip content; tooltip system otherwise unchanged. (Baseline: no `title` attributes.)
- **SC-003**: Market probe passes: 0 `.mkt-row__trend*` nodes on both tabs, 4 header cells, grid columns aligned, sell-column width stable, sell flow + tooltips intact. (Baseline: every row renders an em-dash trend placeholder.)
- **SC-004**: Export-dialog axe probe passes: textarea has an accessible name; 0 critical and 0 Serious violations on the dialog. (Baseline: axe critical `label` violation.)
- **SC-005**: Dead-code probe passes: `Sidebar.tsx` deleted, zero `Sidebar` references in `src/` + `tests/`, typecheck/lint/build green. (Baseline: 109-line unused file + 2 stale comments.)
- **SC-006**: Docs probe passes: quickstart states 73 (refresh cost; 75 identified as unlock threshold) and 20–80 s (window, observed ≈37–38 s); stale values gone from the corrected passages; `research.md` untouched.
- **SC-007**: Batch-1 + batch-2 + batch-3 no-regression reruns pass in full (every probe listed in the Verification Approach).
- **SC-008**: No console errors or NEW warnings anywhere; performance thresholds stay green (LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms — audit baselines 0.30 s / 0.0005 / 32 ms).
- **SC-009**: Quality gates green: typecheck, lint, and the CI test suite pass; the Feature Ledger (`.specify/memory/roadmap.md`) is updated after implement with item 55's done-means recorded (all 14 findings fixed); no PR without owner approval.

## Assumptions

- **F-15 owner decision is final**: "УДАЛИТЬ (remove it)" — the `fix-plan.md` open design call is resolved; no further owner confirmation is needed at any later step.
- **Hint dismissal mechanism**: UI-local persistence (e.g. a localStorage key) satisfies "stays gone across reloads" without touching the save schema; the exact key/binding is a plan-step decision. Requirement fixed: no schema bump, fail-open toward showing the hint on corrupt/absent state, reset flows never strand a stale hidden hint.
- **Hint copy**: the audit's suggested line ("Swing to break blocks — each block needs N hits") is the pinned default spirit; the `/frontend-design` gate may refine wording/placement; probes pin the final string (same pattern as batch 3's pinned-copy decisions).
- **F-14 title scope**: the audit's smallest patch names Resurvey + RP chip — those two are required; extending `title` attrs to further jargon (richness meta, "H3 D3") is optional and only if the gate judges it within the minimal idiom. The hover tooltip system stays the primary explanation channel (keep-as-is).
- **F-13 diff boundary**: verified in-repo — no `.nav-sidebar` CSS rule exists (the file's own comment claims one was added by 017-T003, but `styles.css` carries none today), and no test imports the file; the diff is the file deletion + the two `App.tsx` comment rewordings. If the plan step finds other references, the same rule applies: reword/remove, keep the design point.
- **research.md stays historical**: addenda (b)/(c) name the batch-2 *quickstart*; `batch2/research.md`'s "2–13 s" is a dated research-time estimate and the ledger decision log already records the corrected truth — editing historical research artifacts is out of scope.
- **Save schema**: stays **v19** — nothing in this batch touches engine, content, state, save format, or migrations.
- **Environment (standing owner rules)**: npm only (no pnpm; untracked broken pnpm-lock.yaml / pnpm-workspace.yaml left alone, never committed — hand-run commits, no commit_add_all); no local test runs (CI only; Playwright probes are the verification); dev server detached via WMI; :5174 may serve this branch (reuse if fingerprint matches); :5173 forbidden; screenshots last resort (max two, sub-agent, text verdict); commit trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`; no PR without owner approval; sequentiality (one active chat/worker); claude-mem RETIRED.
- **Artifact layout**: batch 1 artifacts under `specs/043-ux-fixes/batch1/`, batch 2 under `batch2/`, batch 3 under `batch3/` (relocated in prep commit `73fdb64`); this batch 4 spec lives at the feature root; `fix-plan.md` remains at the root as the master grouping. `.specify/feature.json` already points at `specs/043-ux-fixes` (the feature root) — no update needed.
- **Final-batch closure**: after batch 4 implements and its probes pass, item 55's done-means is met (all 14 actionable findings fixed; F-12 ruled out). Any follow-up work is a new owner decision, not a 043 batch.