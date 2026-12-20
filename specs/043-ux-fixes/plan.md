# Implementation Plan: UX Fixes Batch 3 — Settings & Dialog Polish

**Branch**: `HOT5/043-ux-fixes` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Three Low findings from the 042 audit (F-09..F-11), all contained small diffs
inside the settings overlay, its export dialog, and one parser diagnostic.
Two files touched (`src/ui/App.tsx`, `src/engine/save/schema.ts`), ~25 lines
total. No schema-version bump (v19 stays), no persisted-format change, no
engine simulation change — F-11 is diagnostic-text-only. Each finding has one
smallest patch (audit report §Quick wins / §Improvement proposals), verified
against the audit's own recorded baselines:

1. **F-11 (P1, hard gate) Parser silence** — `schema.ts:284-288`: split the
   `parsePickaxeDurability` guard so a legitimately **absent** map
   (`undefined` — what a fresh v19 serialize omits) seeds full durability
   **without** warning; `null`/non-object/array/malformed-per-entry keep the
   existing warn + seed/clamp exactly as today. Seeded parse results and the
   persisted format are identical in every case; migration path untouched
   (research R1). Flips the audit's only console warning (baseline: 1 at
   18.2s in `audit-b.json`) to 0 on a fresh-save round-trip.
2. **F-09 (P2) Cloud-row explanation** — `App.tsx:341-351`: when `!tgId`
   (no Telegram account — the desktop-browser case), render a visible hint
   line under the disabled "Save to cloud" button reusing the existing
   `settings-menu__hint` idiom, pinned copy **"Cloud sync works inside
   Telegram"**, bound as the button's accessible description via
   `aria-describedby` (research R3). Explain-not-hide (spec assumption); the
   hint and the "Synced <time>" hint are mutually exclusive by construction
   (a sync requires the account).
3. **F-10 (P3) Export Copy button** — `App.tsx:384-389`: a **Copy** button in
   the existing `sketch-btn` idiom above the existing Close button, calling
   `navigator.clipboard.writeText(dialog.code)`; transient truthful feedback
   is a label swap "Copy" → "Copied" (~1.5s) on success, label unchanged on
   failure — never a false success (research R4). Readonly textarea +
   select-on-focus untouched (keep-as-is); the button joins batch-1's focus
   containment automatically (the trap queries `button:not([disabled])`).

Work is ordered by spec priority — **F-11 → F-09 → F-10** — each independently
verifiable by its own probe suite (quickstart P1–P3), then the batch-1 rerun
(P4) + batch-2 rerun (P5) + global guards (P6). F-11 first: it is the P1 hard
gate, the only finding outside `App.tsx`, and needs no UI surface to verify.
Verification is programmatic only — Playwright probes mirroring the audit
evidence on the fingerprint-verified dev server (:5174, never :5173); no
screenshots (owner rule), no local test runs (CI only).

## Technical Context

**Language/Version**: TypeScript (strict mode), React 18 + Vite (existing stack)

**Primary Dependencies**: NONE new. In-repo: `navigator.clipboard.writeText`
is a web-platform API (rung 4 — no dependency, no helper); existing
`settings-menu__hint` / `sketch-btn` / `settings-menu__item` class idioms
(`styles.css:420-446, 577-592`); existing `aria-describedby`/`aria-label`
idioms (batch-2 F-05/F-08 pattern); `parseDecimal` + full-durability seeding
already live in `schema.ts`. Playwright ^1.61.1 is an existing devDependency
(probe tooling; clipboard + init-script stubs are core APIs). axe-core stays
CDN-only (batch-1 rerun).

**Storage**: none new — F-11 is diagnostic-only: the persisted save format is
byte-identical and `CURRENT_SAVE_VERSION` stays **19** (verified
`schema.ts:38`; serialize already omits an undefined durability map,
`schema.ts:540-544`). No state fields added, no migration change. F-09/F-10
add transient React state only (an `aria-describedby` binding; a copied-flag).

**Testing**: Vitest — CI only per owner policy (never run locally). Local
gates: `npm run typecheck` + `npm run lint`. **One new CI check**: a small
absent-silence unit assertion (research R2) landing in the existing
`save-migration-v19.test.ts` current-version-grace suite; existing malformed-
side warn tests stay untouched and green (verified: no test anywhere asserts
a warn on the absent field — R1). Verification is otherwise the Playwright
probe set (quickstart P1–P6).

**Target Platform**: web browser (single-player offline game), fixed
1280×720 viewport with fit-to-window scaling; the F-09 desktop case is the
non-Telegram browser, the inside-Telegram case is probe-simulated via an
init-script stub of `window.Telegram.WebApp`.

**Project Type**: web app (existing single-project layout under `src/`).

**Performance Goals**: unchanged — LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
(audit baseline 0.30s / 0.0005 / 32ms; the fixes add one conditional `<p>`,
one button, and one removed console call — no render or engine work).

**Constraints**: minimal contained diffs — the owner likes the current design;
every keep-as-is element in the audit report §Keep-as-is is untouched
(FR-005): palette, pill nav, hit-based mining, tooltip system, Furnace/
Research disabled copy, backpack-full state, reset/import wording, export
select-on-focus, UI-size presets, reduced motion, admin panel, perf profile.
npm only (untracked broken pnpm files left alone); dev server :5174 only
(:5173 is a stale different worktree — forbidden); no PR without owner
approval; `/frontend-design` gate (Principle XII) BEFORE any UI code for
F-09/F-10 (F-11 is engine-diagnostic-only — gate N/A for that slice);
ponytail skill active (Principle X), `/ponytail-debt` after implementation.

**Scale/Scope**: 2 source files (`src/ui/App.tsx`, `src/engine/save/schema.ts`)
+ 1 test file (`tests/unit/mining/save-migration-v19.test.ts`, one check);
~25 lines total diff. No new components, screens, dialogs, dependencies,
content entries. Save schema v19 untouched.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven | ✅ | Spec exists (`specs/043-ux-fixes/spec.md`, commit `370f171`); this plan follows the `constitution → spec → plan → tasks → implement` flow. |
| II. Data-Driven Content | ✅ N/A | No game content touched — parser diagnostic + UI copy/behavior. No new node types, tools, or recipes. |
| III. Decimal Everywhere | ✅ | F-11 touches no quantity: the seeding reuses the existing `durabilityMax` Decimal path; parse results are Decimal in both branches. No native-number conversions introduced. |
| IV. Deterministic Engine | ✅ | F-11 changes one diagnostic-text branch in `parsePickaxeDurability` — zero change to RNG, ticks, resolver, or any simulation output; seeded results are identical to today's in every input class (spec SC-001 scenario 4). |
| V. Save Versioning | ✅ | No version bump: the persisted format is byte-identical and parse semantics for valid saves are unchanged (diagnostic-only, spec Assumption "F-11 versioning"). Migration path untouched; `CURRENT_SAVE_VERSION` stays 19. |
| VI. Incremental Slices | ✅ | Three user stories ship independently: US1 (F-11) alone flips the round-trip warning count 1 → 0; US2 (F-09) alone replaces the dead control with an explained one; US3 (F-10) alone makes save-code recovery one click. |
| VII. Player-Respecting | ✅ | The dead control gains its reason (no player action required); the warning becomes meaningful (fires only on actual corruption); copy never promises a clipboard write that failed. |
| VIII. Knowledge Capture — RETIRED | ✅ N/A | claude-mem retired 2026-12-17; durable notes go to the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Orchestrator (coordinator) routes; implementation is mechanical work against a fully-specified plan (two one-site diffs + one CI check); verification is command running. |
| X. Ponytail Minimalism | ✅ | Every fix reuses existing machinery: F-11 is a two-line guard split around an existing seed block (rung 6); F-09 is one conditional `<p>` in an existing class + one `aria-describedby` (rung 2/4); F-10 is a ~6-line button on the existing `sketch-btn` idiom using the platform clipboard API (rung 4). No new helper, no new component, no new CSS class expected (research R4 — stacked placement reuses full-width button classes; if the frontend-design gate picks a row, that one class is the only CSS addition allowed). |
| XI. Composable Extraction | ✅ N/A | No mining/resolver surface touched; F-11 is save-parse diagnostics, not simulation; no combat concepts introduced (combat-regex gate unaffected). |
| XII. Frontend-Design Gate | ✅ planned | F-09 and F-10 touch the visual/interactive surface → `/frontend-design` MUST be invoked at the start of the implement step, before any UI code is written (F-11 slice exempt — engine-diagnostic-only). The design decisions here are "no restyle, existing idiom, copy pinned by spec" — the gate confirms the F-10 mechanism (label swap vs hint line) and placement (stacked default vs row). |

No violations → Complexity Tracking stays empty.

**Post-Phase-1 re-check**: design artifacts (research.md, data-model.md,
contracts/, quickstart.md) introduce no new dependencies, no state/save
surface (transient React state + one diagnostic branch only), and no restyle
— all gates still pass. The plan-step judgment calls the spec left open are
resolved in research.md: F-11 mechanism = guard split in `parsePickaxeDurability`
(R1), F-11 CI check = one absent-silence assertion in the v19 grace suite (R2),
F-09 accessible mechanism = `aria-describedby` → hint element (R3), F-10
mechanism = transient label swap, stacked placement default (R4).

## Project Structure

### Documentation (this feature)

```text
specs/043-ux-fixes/
├── spec.md              # batch 3 spec (existing, commit 370f171)
├── fix-plan.md          # master 4-batch grouping (existing)
├── batch1/              # batch 1 artifacts (shipped; probes re-run as no-regression gate)
├── batch2/              # batch 2 artifacts (shipped; probes re-run as no-regression gate)
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output — measured decisions R1–R6
├── data-model.md        # Phase 1 output — parse classification + two UI state matrices
├── quickstart.md        # Phase 1 output — probe-based validation guide (P1–P6)
├── contracts/
│   └── settings-dialog-contract.md  # Phase 1 output — C1–C6 behavioral contract
├── checklists/
│   └── requirements.md  # existing
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── ui/
│   └── App.tsx                   # F-09: cloud-row hint + aria-describedby (lines 341-351)
│                                 # F-10: export-dialog Copy button (lines 384-389)
├── engine/save/
│   └── schema.ts                 # F-11: parsePickaxeDurability guard split (lines 271-294)
├── ui/styles.css                 # expected UNTOUCHED (existing hint/button classes reused)
├── lib/format.ts                 # UNTOUCHED
├── content/                      # UNTOUCHED (FR-006)
└── state/                        # UNTOUCHED (FR-006)

tests/unit/mining/
└── save-migration-v19.test.ts    # +1 check: absent durability map deserializes silently
                                  # (existing malformed-side warn tests untouched)

docs/ux-audit/
├── report.md                       # read-only reference: findings + smallest patches
└── evidence/audit-b.json           # read-only: consoleWarnings baseline (1 @ 18.2s) the fix flips
```

**Structure Decision**: single existing web-app layout; no new directories.
Two source files + one test file — the engine slice stays inside
`engine/save/` (parse diagnostics), the UI slice inside `ui/` (presentation),
per the four-layer dependency flow (`content/ → engine/ → state/ → ui/`).

## Complexity Tracking

No Constitution Check violations — table intentionally empty.