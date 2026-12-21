# Implementation Plan: UX Fixes Batch 1 — Accessibility Hard Gates

**Branch**: `HOT5/043-ux-fixes` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Four contained accessibility fixes clearing the 042 audit's hard-gate Fail
(57 axe-Serious contrast nodes + 49 aria-prohibited nodes + 6 phantom tab
stops + broken modal keyboard contract). Presentation/behavior only — zero
engine, economy, save-schema, or gameplay diff (FR-008). Each finding has one
smallest patch, verified against the audit's own probes:

1. **F-01 (P1) phantom tab stops** — `styles.css`: add `visibility: hidden`
   to `.settings-overlay` and `visibility: visible` to `.settings-overlay--open`,
   extended into the existing opacity transition so the fade-out isn't clipped.
   Two lines; the closed overlay leaves the tab order natively.
2. **F-02 (P1) modal keyboard contract** — `App.tsx`: one `useEffect` keyed on
   `[settingsOpen, dialog]` giving the topmost open layer Escape-to-close,
   Tab containment (wrap within the layer), autofocus on open, and focus
   restore on close (reusing the existing gear-restore idiom at
   `App.tsx:291`). ~25 lines, one file, no new dependency.
3. **F-03 (P1) contrast token** — `styles.css:26`: `--mut2: #6b7385 → #828a9c`.
   Contrast math re-verified in research: 4.92:1 / 4.54:1 / 5.37:1 / 5.61:1
   against panel / panel-2 / settings-menu / page backgrounds — all ≥ 4.5:1
   (WCAG AA); hierarchy vs `--mut: #8b93a4` preserved (still lighter on every
   background). One token, same grey family, one step lighter.
4. **F-04 (P2) undiscovered tiles** — `Inventory.tsx:232`: add `role="img"` to
   the undiscovered-tile span so its `aria-label` is a permitted, AT-read
   accessible name. One attribute; visuals unchanged.

Work is ordered so each finding is independently verifiable (F-03 → F-01 →
F-04 → F-02, cheapest/most-isolated first; the F-02 effect is the only
multi-behavior diff). Verification is programmatic only — Playwright probes
mirroring the audit evidence + axe-core reruns on the live dev server; no
screenshots (owner rule), no local test runs (CI only).

## Technical Context

**Language/Version**: TypeScript (strict mode), React 18 + Vite (existing stack)

**Primary Dependencies**: NONE new. In-repo: React hooks already imported in
`App.tsx` (`useEffect`, `useRef`, `useState`); existing CSS idiom (transition
on `.settings-overlay`); existing close-button focus-restore idiom
(`App.tsx:291`). Audit used axe-core via CDN v4.10.2 — verification reuses the
same, no repo dependency added.

**Storage**: none — no persistence surface. Settings/dialog open state is
transient React state (audited by-design, F-12 ruled out). Save schema v6
untouched.

**Testing**: Vitest — CI only per owner policy (never run locally). Local
gates: `npm run typecheck` + `npm run lint`. Verification is the Playwright
probe set (see quickstart.md) against the WMI-detached dev server.

**Target Platform**: web browser (single-player offline game), fixed
1280×720 viewport with fit-to-window scaling.

**Project Type**: web app (existing single-project layout under `src/`).

**Performance Goals**: unchanged — LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
(audit baseline 0.30s / 0.0005 / 32ms, all green; the fixes add no render or
engine work).

**Constraints**: minimal contained diffs — the owner likes the current design;
every keep-as-is element in the audit report §Keep-as-is is untouched
(FR-007): palette family, pill nav, tooltip system, reduced-motion support,
export select-on-focus, UI-size presets, focus-visible outlines. npm only; no
PR without owner approval; `/frontend-design` gate (Principle XII) BEFORE any
UI code; ponytail skill active for all code (Principle X), `/ponytail-debt`
after implementation.

**Scale/Scope**: 3 source files (`src/ui/styles.css`, `src/ui/App.tsx`,
`src/ui/components/Inventory.tsx`); ~30 lines total diff. No new components,
screens, dialogs, or dependencies.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven | ✅ | Spec exists (`specs/043-ux-fixes/batch1/spec.md`, commit `d57c77f`; relocated under `batch1/` when batch 2 specified); this plan follows the `constitution → spec → plan → tasks → implement` flow. |
| II. Data-Driven Content | ✅ N/A | No game content touched — pure UI presentation/behavior fixes. |
| III. Decimal Everywhere | ✅ N/A | No gameplay quantities read or written. |
| IV. Deterministic Engine | ✅ | Zero diff under `src/engine/`; no resolver, RNG, or tick change. |
| V. Save Versioning | ✅ | Save schema v6 untouched; no state fields added; settings/dialog state stays transient. |
| VI. Incremental Slices | ✅ | Three user stories ship independently: US1 (token) alone clears all 57 contrast violations; US2 (overlay) alone restores the keyboard contract; US3 (tiles) clears the 49 aria nodes. |
| VII. Player-Respecting | ✅ | Improves legibility and keyboard access; no dark patterns; no behavior change for mouse/touch players. |
| VIII. Knowledge Capture — RETIRED | ✅ N/A | claude-mem retired 2026-12-17; durable notes go to the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Orchestrator (coordinator) routes; implementation is Sonnet-tier mechanical work against a fully-specified plan; verification is Haiku-tier command running. |
| X. Ponytail Minimalism | ✅ | Every fix is the smallest patch that holds a ladder rung: F-01/F-03 are pure CSS (rung 4 — native platform features), F-04 is one attribute, F-02 is native DOM events + React's existing hooks (no focus-trap library — rung 4/5). Ponytail skill active for implementation; `/ponytail-debt` run post-implementation. |
| XI. Composable Extraction | ✅ N/A | No mining/resolver surface touched; no combat concepts introduced. |
| XII. Frontend-Design Gate | ✅ planned | F-01/F-02/F-03/F-04 touch the visual/interactive surface → `/frontend-design` MUST be invoked at the start of the implement step, before any UI code is written. The design decisions here are "no restyle, same family, one step lighter / same idiom" — the gate confirms and records them. |

No violations → Complexity Tracking stays empty.

**Post-Phase-1 re-check**: design artifacts (research.md, data-model.md,
contracts/, quickstart.md) introduce no new dependencies, no engine/state
surface, and no restyle — all gates still pass. The only judgment call
(F-02's autofocus target per layer) stays within the spec's Assumptions
("exact choice is a plan-step decision within the existing idiom").

## Project Structure

### Documentation (this feature)

```text
specs/043-ux-fixes/
├── spec.md              # batch 1 spec (existing, commit d57c77f)
├── fix-plan.md          # master 4-batch grouping (existing)
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output — per-finding decisions + contrast math
├── data-model.md        # Phase 1 output — entities touched (all transient/local)
├── quickstart.md        # Phase 1 output — probe-based validation guide
├── contracts/
│   └── ui-a11y-contract.md  # Phase 1 output — keyboard/contrast/aria contracts
├── checklists/
│   └── requirements.md  # existing
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── styles.css                  # F-01: .settings-overlay visibility (lines 360-377)
│   │                               # F-03: --mut2 token (line 26)
│   ├── App.tsx                     # F-02: overlay/dialog keyboard effect (lines 244-328)
│   └── components/
│       └── Inventory.tsx           # F-04: role="img" on undiscovered tile (line 232)
├── engine/                         # UNTOUCHED (FR-008)
├── content/                        # UNTOUCHED (FR-008)
└── state/                          # UNTOUCHED (FR-008)

docs/ux-audit/
├── report.md                       # read-only reference: findings + smallest patches
└── evidence/audit-b.json           # read-only reference: probe baselines the fixes must flip
```

**Structure Decision**: single existing web-app layout; no new directories.
Three files touched, all under `src/ui/` — the layer that owns presentation
per the four-layer dependency flow (`content/ → engine/ → state/ → ui/`).

## Complexity Tracking

No Constitution Check violations — table intentionally empty.