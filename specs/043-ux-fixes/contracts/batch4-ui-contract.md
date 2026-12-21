# Contract: Onboarding, Visual & Hygiene (Batch 4 — FINAL)

**Date**: 2026-12-20 · Phase 1 output for [plan.md](../plan.md). The
behavioral contract each quickstart probe (P1–P8) proves. Baselines come
from `docs/ux-audit/report.md` + `docs/ux-audit/evidence/audit-a.json` /
`audit-b.json` and the batch-1/2/3 ledger rows — every probe is a
before/after flip of a recorded value or a grep-verifiable invariant.

## C1 — A first-time player is oriented, once (F-14 · P1)

**Given** a fresh save (init-script save-key strip per the batch-2/3
methodology), **when** the Mine screen renders, **then**:

- a dismissible first-run hint is visible conveying the core loop
  (swing → hits → block breaks), built in the existing `ops-hint` idiom;
  the exact string is pinned by the `/frontend-design` gate and the probe
  (audit default spirit: "Swing to break blocks — each block needs N
  hits");
- **dismiss** → hint absent → **reload** → still absent (same mine);
- the dismissal flag is **absent from the save payload**: exported save is
  byte-identical to the pre-dismiss export (schema v19 untouched,
  `CURRENT_SAVE_VERSION` stays 19);
- **reset** (fresh starter mine, new `rng.seed`) → hint visible again;
  a corrupt/absent flag → visible (fail-open);
- no layout-shift/overflow regression: Mine-route CLS ≤ 0.25 (baseline
  0.0005), the action row and veil panel stay inside the 1280×720
  fit-to-window stage, reduced-motion safe.

**Baseline**: no hint exists anywhere on Mine.

## C2 — Jargon controls are nameable without hover luck (F-14 · P1)

**Given** the Mine screen (fresh save) and the top bar, **when** the two
named controls are inspected, **then**:

- the **Resurvey button** (`MineScreen.tsx`) carries a non-empty `title`
  mirroring its existing explanation semantics (what resurvey does +
  cost/reason — agrees with the visible sub-label and `aria-label`);
- the **RP wallet chip** (`App.tsx`) carries a non-empty `title`
  explaining what RP is / where it comes from (credits → RP conversion);
- the `.tip` tooltip system is **unchanged** on every element that already
  has one (keep-as-is; hover + keyboard `:focus-visible` reveal still
  work — batch-1 property); no `title` is added to any element with an
  existing `.tip` (batch-2 F-05 decision stays intact).

**Baseline**: zero `title` attributes on these controls. Optional extra
jargon titles (richness meta) ship only if the gate admits them; the
probe pins whatever the gate decided.

## C3 — The Market table shows only real columns (F-15 · P2)

**Given** the Market screen, **when** the DOM is inspected on **both**
tabs, **then**:

- **zero** `.mkt-row__trend*` nodes exist in any row (baseline: every
  row renders an aria-hidden em-dash placeholder);
- `.mkt-head` renders **4** cells (Ore · Price · Value · unlabeled sell);
- computed grid `grid-template-columns` on header and rows resolve to the
  same **4**-track template (drift impossible);
- the sell column stays fixed-width (`152px` track): payout-text changes
  never shift the other columns (audited property preserved);
- row tooltips (`.tip`, hover/focus) and `aria-label`s still work; the
  sell flow (per-row + sell-all) is untouched;
- **grep**: no `mkt-row__trend` anywhere in `src/`; the dead CSS rules
  and trend-referencing comments are gone (the bars-variant comment
  stays — still true);
- a code comment at the `--mkt-cols` site notes revisit-when-real-price-
  history-lands (FR-003).

**Baseline**: 5 columns, every row a permanent em-dash.

## C4 — The export save code is nameable (addendum a · P3)

**Given** Settings → Export save (dialog open), **when** the save-code
textarea is inspected, **then**:

- it has an accessible name via a single `aria-label` attribute (copy
  pinned by probes, e.g. "Save code");
- **axe-core** (CDN v4.10.2, as audited) on the dialog reports **0
  critical and 0 Serious** violations (baseline: one critical `label`);
- unchanged: readonly + select-on-focus, batch-3 Copy button behavior,
  batch-1 focus containment / Escape / backdrop contract (tab order
  identical — the textarea was already focusable);
- the **Import dialog is untouched** (its textarea still passes via its
  placeholder name).

## C5 — The repo tells the truth (F-13 · P4)

**Given** the post-deletion tree, **when** probed, **then**:

- `src/ui/components/Sidebar.tsx` **does not exist**;
- `grep -rn "Sidebar" src/ tests/` returns **zero hits** (comments
  reworded, the orphaned `.tab-nav*` block deleted — research R1);
- `grep -rn "tab-nav" src/` returns zero hits;
- `npm run typecheck` + `npm run lint` clean (build + full suite
  CI-carried; no local test runs);
- the two `App.tsx` comments keep their design point (local widenings
  never touch the exported `NavScreen` union) without naming a deleted
  file.

**Baseline**: 109-line unused file + 5 comment references + 33 lines of
orphaned CSS.

## C6 — The runbook's numbers are true (addenda b+c · P4)

**Given** `specs/043-ux-fixes/batch2/quickstart.md`, **when** probed,
**then**:

- P4 states the deterministic refresh cost **73** and identifies 75 as
  the Iron Shafts **unlock threshold** (not the cost);
- P3 states the sub-credit window **20–80 s** (model-derived, observed
  ≈37–38 s), replacing "≈ first 2–13 s";
- the stale strings are gone from the corrected passages;
- `batch2/research.md` is **byte-identical** (hash unchanged — dated
  historical artifact);
- docs-only: zero `src/` diff in this slice.

## C7 — Nothing before batch 4 regresses (FR-007/FR-008 · P6–P8)

**Given** the post-batch-4 build on the fingerprint-verified :5174 server,
**when** the three prior probe suites re-run verbatim, **then** all are
green:

- **batch 1**: axe-core 0 Serious on all 7 screens (+ dialogs), 0
  hidden-overlay tab stops in the 25-stop walk, Escape/focus-trap
  contract, `--mut2` ≥ 4.5:1 on all four backgrounds (77-check rerun at
  batch 3);
- **batch 2**: shop "Buy/Need N cr" labels at 0 credits, wallet-chip
  visible change at ~1M scale (3 decimals), miner-sell zero-promise
  suppression, Resurvey disabled reason ("Vein healthy" / "Need 73 cr")
  (37-check rerun);
- **batch 3**: 0-warning round-trip, cloud-row hint, Copy button, plus
  its global guards (P1–P6);
- **global guards**: console 0 errors / 0 warnings / 0 pageErrors across
  every batch-4 flow; LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms (audit
  baselines 0.30 s / 0.0005 / 32 ms);
- **keep-as-is audit** (FR-008): palette/pill nav/hit-based feedback/
  tooltip system/disabled-state copy/backpack-full/reset-import wording/
  export select-on-focus/UI-size presets/reduced-motion/admin panel —
  untouched (diff audit: only the files named in plan §Project Structure).

**Closure (FR-011)**: P8 green ⇒ every actionable audit finding
(F-01…F-11, F-13…F-15) is fixed; F-12 stays ruled out per `fix-plan.md`;
item 55's done-means is met — recorded in the Feature Ledger after
implement, no PR without owner approval.