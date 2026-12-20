# Implementation Plan: UX Fixes Batch 4 — Onboarding, Visual & Hygiene (FINAL batch)

**Branch**: `HOT5/043-ux-fixes` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

The final batch of item 55 closes the audit's remaining actionable findings —
F-13/F-14/F-15 plus the two ledger addenda batch 3 logged. Six items, all
minimal contained diffs, no engine/content/state/save surface touched
(`CURRENT_SAVE_VERSION` stays **19**):

1. **F-14 (P1) First-run hint + title attrs** — one dismissible hint line on
   Mine in the existing `ops-hint` idiom, dismissal persisted UI-local
   (localStorage keyed to `state.mine.rng.seed` — research R2: reset re-seeds
   → hint returns; no schema bump, fail-open); `title` attributes on the
   Resurvey button (`MineScreen.tsx:173-184`) and the RP wallet chip
   (`App.tsx:284-292`) — neither control has any existing tooltip, so `title`
   is genuinely additive, not a duplicate channel (research R3). Copy,
   placement, and dismiss affordance go through the `/frontend-design` gate;
   probes pin the final strings.
2. **F-15 (P2) Market trend-column removal** — owner-confirmed REMOVE. The
   diff follows the in-repo 4-column bars precedent (`.mkt-rows--bars`):
   drop the row trend span (`MarketPanel.tsx:114`), the header's unlabeled
   trend `<span/>` (line 86), the trend track from `--mkt-cols`
   (`styles.css:2349`), the dead `.mkt-row__trend*` rules
   (`styles.css:2438-2451`), and the trend-referencing comments
   (research R4 enumerates every site, including two stale comments in
   `styles.css` that name the trend column).
3. **Addendum (a) (P3) Export-textarea accessible name** — one
   `aria-label` attribute on the export-dialog textarea (`App.tsx:404`);
   axe critical `label` violation flips to 0. Import textarea, readonly +
   select-on-focus, batch-3 Copy button, batch-1 focus contract untouched.
4. **F-13 (P4) Dead Sidebar deletion** — delete `src/ui/components/Sidebar.tsx`
   (109 lines, zero importers) + reword the two `App.tsx` comments (lines
   24, 49). **Plan-step finding beyond the spec's named scope**: the
   `styles.css` "shipped-but-unmounted" section carries three Sidebar
   comment references (lines 53, 2857, 2993) and an orphaned `.tab-nav*`
   rule block (2993-3025) used exclusively by the deleted file — the SC-005
   "zero `Sidebar` references in src/" probe fails while the comments live,
   and ponytail deletion-over-addition forbids leaving CSS for a deleted
   component (research R1).
5. **Addenda (b)+(c) (P4) Quickstart number corrections** —
   `batch2/quickstart.md` P4 (lines 137-139): "75" is the Iron Shafts
   **unlock threshold**, the true deterministic refresh cost is **73**; P3
   (line 110): the "≈ first 2–13 s" sub-credit window becomes **20–80 s**
   (model-derived, observed ≈37–38 s). `batch2/research.md` stays
   byte-identical (dated historical artifact). Docs-only — no `src/` change.

Work is ordered by spec priority — **F-14 → F-15 → addendum (a) → F-13 +
docs** — each independently verifiable by its own probe (quickstart P1–P5),
then the batch-1/2/3 reruns (P6–P8) as the final no-regression gate. This is
the last batch: after P8 passes, every actionable audit finding (F-01…F-11,
F-13…F-15) is fixed and item 55's done-means is met (F-12 ruled out per
`fix-plan.md`). Verification is programmatic only — Playwright probes
mirroring the audit evidence on the fingerprint-verified dev server (:5174,
never :5173); no screenshots (owner rule), no local test runs (CI only).

## Technical Context

**Language/Version**: TypeScript (strict mode), React 18 + Vite (existing stack)

**Primary Dependencies**: NONE new. In-repo: the `ops-hint` idiom
(`OpsColumn.tsx:42` and five sibling uses), `localStorage` (web platform —
rung 3; the save-key strip methodology already uses it in probes), native
`title` attribute (rung 3 — no tooltip library), `aria-label` (existing
batch-1/2 idiom), the `.mkt-rows--bars` 4-column template precedent
(`styles.css:2576`). Playwright ^1.61.1 devDependency (probe tooling);
axe-core stays CDN-only (batch-1 rerun methodology).

**Storage**: none new — save schema stays **v19**, persisted format
byte-identical, no migration change. The hint dismissal flag is
UI-local `localStorage` (key + seed-binding in research R2), never part of
the save payload. F-14/F-15/addendum-a add no state fields.

**Testing**: Vitest — CI only per owner policy (never run locally). No test
file edits expected: zero test references to `Sidebar`/`tab-nav` (verified
by grep), the combat-regex smoke gate is unaffected, and the existing suite
asserts no market trend cell or Sidebar structure. Local gates:
`npm run typecheck` + `npm run lint`; build greenness is CI-carried.
Verification is the Playwright probe set (quickstart P1–P8).

**Target Platform**: web browser (single-player offline game), fixed
1280×720 viewport with fit-to-window scaling.

**Project Type**: web app (existing single-project layout under `src/`).

**Performance Goals**: unchanged — LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
(audit baselines 0.30s / 0.0005 / 32ms; the diff adds one conditional
`<p>` + dismiss button, removes one span per row and 5 CSS rules — no
render or engine work; Mine-route CLS baseline 0.0005 must hold).

**Constraints**: minimal contained diffs — the owner likes the current
design; every keep-as-is element in the audit report §Keep-as-is is
untouched (FR-008): palette, pill nav, hit-based mining feedback, tooltip
system (the `.tip` machinery is reused-never-modified), Furnace/Research
disabled copy, backpack-full state, reset/import wording, export
select-on-focus, UI-size presets, reduced-motion support, admin panel, perf
profile. FR-009: no engine/economy/resolver/RNG changes, no schema bump, no
new screens/dialogs/dependencies/content entries. npm only (untracked
broken pnpm files left alone, never committed — hand-run commits); dev
server :5174 only; `/frontend-design` gate (Principle XII) BEFORE any UI
code for F-14/F-15 (addendum-a is attribute-only a11y, F-13 is
deletion-only, docs are text — gate N/A for those three); ponytail skill
active (Principle X), `/ponytail-debt` after implementation.

**Scale/Scope**: 1 file deleted (`src/ui/components/Sidebar.tsx`, 109
lines) + 4 source files edited (`src/ui/App.tsx`,
`src/ui/screens/MineScreen.tsx`, `src/ui/components/MarketPanel.tsx`,
`src/ui/styles.css`) + 1 docs file (`specs/043-ux-fixes/batch2/quickstart.md`).
No new components, screens, dialogs, dependencies, content entries, or CSS
classes beyond whatever the frontend-design gate picks for the hint's
dismiss affordance (one class max, reusing the `ops-hint` family).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven | ✅ | Spec exists (`specs/043-ux-fixes/spec.md`, commit `534027f`); this plan follows the `constitution → spec → plan → tasks → implement` flow. |
| II. Data-Driven Content | ✅ N/A | No game content touched — UI copy/behavior, dead-code deletion, one a11y attribute, docs text. Zero changes under `src/content/`. |
| III. Decimal Everywhere | ✅ | No quantity is read, computed, or formatted differently: the hint conveys static copy, F-15 removes a placeholder span (no number involved), the sell column's payout formatting is untouched. |
| IV. Deterministic Engine | ✅ | Zero `src/engine/` diff. The hint reads `state.mine.rng.seed` for the dismissal binding — a read, never a write; no RNG, tick, or resolver output changes. |
| V. Save Versioning | ✅ | No version bump: `CURRENT_SAVE_VERSION` stays 19, the persisted format is byte-identical, no migration change. The dismissal flag lives in UI-local localStorage, explicitly outside the save payload (FR-001 edge case); corrupt/absent flag fails open toward showing the hint. |
| VI. Incremental Slices | ✅ | Four user stories ship independently: US1 (F-14) alone orients a first-time player; US2 (F-15) alone removes the dead column; US3 (addendum a) alone clears the axe critical; US4 (F-13 + docs) alone makes repo and runbook truthful. P1 alone is a viable increment. |
| VII. Player-Respecting | ✅ | The hint teaches the core loop once and never nags a returning player (dismissal persists; reset re-shows for a genuinely new mine); the Market table stops implying price-history data the game doesn't have; honest docs numbers. |
| VIII. Knowledge Capture — RETIRED | ✅ N/A | claude-mem retired 2026-12-17; durable notes (item 55 done-means) go to the Feature Ledger after implement. |
| IX. Model-Tiered Delegation | ✅ | Orchestrator (coordinator) routes; implementation is mechanical work against a fully-specified plan (deletion, attribute additions, one small hint component slice, docs text); verification is command running. |
| X. Ponytail Minimalism | ✅ | Every fix climbs the ladder: F-13 is pure deletion (rung 1 — the code should not exist); addendum (a) is one attribute (rung 6); F-15 removes lines and follows the existing 4-column template (rung 2 — reuse the bars precedent); F-14 titles are native `title` attrs (rung 3); the hint reuses the `ops-hint` idiom + platform `localStorage` (rungs 2/3), one dismiss affordance class max. `/ponytail-debt` runs after implementation; 0 markers expected (no ceiling-worthy shortcut — the seed-bound flag has no upgrade path to write). |
| XI. Composable Extraction | ✅ N/A | No mining/resolver surface touched; no combat concepts introduced (combat-regex gate unaffected — the deleted Sidebar contains none). |
| XII. Frontend-Design Gate | ✅ planned | F-14 (hint copy/placement/dismiss affordance + title wording) and F-15 (column-removal layout outcome) touch the visual/interactive surface → `/frontend-design` MUST be invoked at the start of the implement step, before any UI code is written. Exempt: F-13 (dead-file deletion), addendum (a) (attribute-only a11y), docs corrections. The gate's binding decisions: hint copy (audit default "Swing to break blocks — each block needs N hits" as spirit), placement within the Mine screen, dismiss affordance, the two title strings, and whether the optional richness-meta titles ship. |

No violations → Complexity Tracking stays empty.

**Post-Phase-1 re-check**: design artifacts (research.md, data-model.md,
contracts/, quickstart.md) introduce no new dependencies, no save/engine
surface (one localStorage key + four contained UI edits), and no restyle —
all gates still pass. The plan-step judgment calls the spec left open are
resolved in research.md: F-13 diff boundary extends to the orphaned
`.tab-nav*` CSS block + three `styles.css` comment references (R1), hint
dismissal mechanism = localStorage flag bound to `rng.seed` (R2), F-14 title
scope = the two named controls only, copy gated (R3), F-15 removal sites
enumerated exhaustively (R4), quickstart corrections pinned to the ledger's
measured values (R5), probe methodology carried from batch 3 (R6).

## Project Structure

### Documentation (this feature)

```text
specs/043-ux-fixes/
├── spec.md              # batch 4 spec (existing, commit 534027f)
├── fix-plan.md          # master 4-batch grouping (existing)
├── batch1/              # batch 1 artifacts (shipped; probes re-run as no-regression gate)
├── batch2/              # batch 2 artifacts (shipped; quickstart.md is a P4 correction target)
├── batch3/              # batch 3 artifacts (shipped; probes re-run as no-regression gate)
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output — measured decisions R1–R6
├── data-model.md        # Phase 1 output — hint-state matrix + market-grid column map
├── quickstart.md        # Phase 1 output — probe-based validation guide (P1–P8)
├── contracts/
│   └── batch4-ui-contract.md  # Phase 1 output — C1–C7 behavioral contract
├── checklists/
│   └── requirements.md  # existing
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── App.tsx                     # F-14: RP-chip title (lines 284-292)
│   │                               # addendum (a): export-textarea aria-label (line 404)
│   │                               # F-13: reword 2 legacy-Sidebar comments (lines 24, 49)
│   ├── screens/
│   │   └── MineScreen.tsx          # F-14: first-run hint + Resurvey title (action-row area, lines 160-185)
│   ├── components/
│   │   ├── MarketPanel.tsx         # F-15: trend span (114) + header span (86) + comment (79-82) removed
│   │   └── Sidebar.tsx             # F-13: DELETED (109 lines, zero importers)
│   └── styles.css                  # F-15: --mkt-cols track (2349), .mkt-row__trend* (2438-2451),
│                                   #       stale trend comments; F-13: .tab-nav* block (2993-3025)
│                                   #       deleted + comment rewords (53, 2857)
├── content/                        # UNTOUCHED (FR-009)
├── engine/                         # UNTOUCHED (FR-009 — schema stays v19)
├── state/                          # UNTOUCHED (FR-009)
└── lib/                            # UNTOUCHED

specs/043-ux-fixes/batch2/
└── quickstart.md                   # addenda (b)+(c): P4 "75→73" clarification (137-139),
                                    # P3 "2–13 s → 20–80 s" correction (110) — docs-only

docs/ux-audit/
├── report.md                       # read-only reference: F-13/14/15 smallest patches
└── evidence/                       # read-only: audit-a/b baselines the probes flip
```

**Structure Decision**: single existing web-app layout; no new directories.
One file deleted, four edited, one docs file corrected — every edit stays
inside its finding's named surface per the four-layer dependency flow
(`content/ → engine/ → state/ → ui/`; only `ui/` moves).

## Complexity Tracking

No Constitution Check violations — table intentionally empty.