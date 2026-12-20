# Implementation Plan: UX Fixes Batch 2 — Feedback & Copy Accuracy

**Branch**: `HOT5/043-ux-fixes` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Four contained feedback/copy-accuracy fixes from the 042 audit (F-05..F-08).
Presentation-only — zero engine, economy, save-schema, or gameplay diff
(FR-007); save schema stays v19. Each finding has one smallest patch at one
site, verified against the audit's own recorded baselines:

1. **F-05 (P1) Shop labels** — `ShopScreen.tsx:46-62`: in the available-but-
   unaffordable branch, the button face becomes "Buy" (never "Locked") and
   the shortfall reason moves into the accessible name — `aria-label`
   "Buy {name}: Need {cost − credits} cr" (Furnace/Research idiom). No
   `title` attribute (the row `.tip` hover stays the single tooltip system);
   face layout unchanged (nowrap/ellipsis). Prereq-locked rows keep "Locked".
2. **F-06 (P2) Wallet precision** — `App.tsx:270`: `formatInt(credits)` →
   `formatDecimal(credits, 3)`. **3 decimals chosen by measurement**
   (research R2): the audit-suggested 2 fails the reproduction (1.005M is
   1.00499… as a double → `toFixed(2)` = "1.00" → "1M"); 3 passes with
   margin while exact integers render identically (5000 → "5K", never
   "5.00K"). RP chip stays `formatInt` — extension measured non-consistent,
   never flagged, CI-asserted.
3. **F-07 (P2) Miner Sell copy** — `AutoMinerCard.tsx:37-42, 68`: new
   `showPayout = sellValue.gte(1)` gate shared by face + hint — below 1 cr
   the button reads plain "Sell" and the hint promises no number; at ≥ 1 cr
   "Sell · +N cr" (N ≥ 1) is unchanged. The audit's suggested
   `formatInt(sellValue) !== "0"` guard is **rejected by measurement**
   (formatInt(0.5–0.9) = "1" → over-promises "+1 cr"; research R3). The
   `canSell` disabled gate stays `sellValue.gt(ZERO)` — selling is never
   blocked, full-backpack recovery holds by construction.
4. **F-08 (P3) Resurvey reason** — `MineScreen.tsx:164-173`: the disabled
   sub-label + `aria-label` mirror the existing `selectRefreshQuote` reason —
   `not-depleted` → "Vein healthy"; `insufficient-funds` → "Need {cost −
   credits} cr" (Furnace pattern); `ready` keeps today's cost display.
   Verified by the **live-probe route** (research R4): all tier-2 vein
   materials have hardness ≥ 3 > wood pickaxe's 2, so Iron Shafts under the
   starter pickaxe is deterministically depleted → `insufficient-funds` is
   reachable in a probe with no engine change and no save seeding.

Work is ordered by spec priority — F-05 → F-06 → F-07 → F-08 — one file per
finding, four disjoint files, each independently verifiable by its own probe
suite (quickstart P1–P4), then the batch-1 rerun (P5) + global guards (P6).
Verification is programmatic only — Playwright probes mirroring the audit
evidence on the fingerprint-verified dev server (:5174, never :5173); no
screenshots (owner rule), no local test runs (CI only).

## Technical Context

**Language/Version**: TypeScript (strict mode), React 18 + Vite (existing stack)

**Primary Dependencies**: NONE new. In-repo: `formatDecimal(value, decimals)`
already exists in `src/lib/format.ts` (`formatInt` is its `decimals=0`
specialization — F-06 needs no formatter change); existing Decimal imports
via `src/lib/decimal.ts`; existing `aria-label`/`title` idioms
(`FurnaceScreen.tsx:251`); existing pure selectors `selectRefreshQuote` /
`isMineDepleted` (`store.ts`). Playwright ^1.61.1 is an existing devDependency
(probe tooling); axe-core stays CDN-only (batch-1 rerun).

**Storage**: none — no persistence surface. All four fixes are per-render
display projections over existing state/content (data-model.md). Save schema
**v19** untouched; no state fields added; no migration.

**Testing**: Vitest — CI only per owner policy (never run locally). Local
gates: `npm run typecheck` + `npm run lint`. **Zero test-file edits**
(research verified: no existing test asserts shop-row labels, resurvey
sub-labels, miner-sell strings, or the Credits chip; `format.test.ts` tests
untouched `format.ts`). Verification is the Playwright probe set (quickstart
P1–P6) against the WMI-detached dev server.

**Target Platform**: web browser (single-player offline game), fixed
1280×720 viewport with fit-to-window scaling.

**Project Type**: web app (existing single-project layout under `src/`).

**Performance Goals**: unchanged — LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
(audit baseline 0.30s / 0.0005 / 32ms; the fixes add no render or engine
work — string/format swaps only).

**Constraints**: minimal contained diffs — the owner likes the current design;
every keep-as-is element in the audit report §Keep-as-is is untouched
(FR-006): palette, pill nav, hit-based mining, tooltip system, Furnace/
Research disabled copy, backpack-full state, reset/import wording, export
select-on-focus, UI-size presets, reduced motion, admin panel, perf profile.
npm only (untracked broken pnpm files left alone); dev server :5174 only
(:5173 is a stale different worktree — forbidden); no PR without owner
approval; `/frontend-design` gate (Principle XII) BEFORE any UI code;
ponytail skill active (Principle X), `/ponytail-debt` after implementation.

**Scale/Scope**: 4 source files (`src/ui/screens/ShopScreen.tsx`,
`src/ui/App.tsx`, `src/ui/components/AutoMinerCard.tsx`,
`src/ui/screens/MineScreen.tsx`); ~25 lines total diff. No new components,
screens, dialogs, dependencies, content entries, or test files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven | ✅ | Spec exists (`specs/043-ux-fixes/batch2/spec.md`, commit `33a7655`); this plan follows the `constitution → spec → plan → tasks → implement` flow. |
| II. Data-Driven Content | ✅ N/A | No game content touched — pure UI presentation/copy fixes. No new node types, tools, or recipes. |
| III. Decimal Everywhere | ✅ | All reads of credits/backpack value stay `Decimal` (`sellValue.gte(1)`, `cost − credits`); formatting only — no native-number conversions introduced. `format.ts` untouched. |
| IV. Deterministic Engine | ✅ | Zero diff under `src/engine/`; no resolver, RNG, or tick change. F-08's reason comes from the existing pure selector. |
| V. Save Versioning | ✅ | Save schema v19 untouched; no state fields added; display projections are transient. |
| VI. Incremental Slices | ✅ | Four user stories ship independently: US1 (Shop) alone flips the 4-rows-"Locked" baseline; US2 (wallet) alone flips the sellAll "1M"→"1M" baseline; US3 (sell) alone removes the "+0 cr" promise; US4 (resurvey) alone replaces the bare "Free" sub-label. |
| VII. Player-Respecting | ✅ | Honest labels replace misleading ones; shortfall copy teaches the player what to do; no dark patterns; no behavior change for players who read numbers. |
| VIII. Knowledge Capture — RETIRED | ✅ N/A | claude-mem retired 2026-12-17; durable notes go to the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Orchestrator (coordinator) routes; implementation is mechanical work against a fully-specified plan (four one-site diffs); verification is command running. |
| X. Ponytail Minimalism | ✅ | Every fix reuses existing machinery: F-05/F-08 are aria-label string swaps on existing buttons (rung 2 — existing idiom); F-06 is a formatter-parameter change (rung 2 — `formatDecimal` already exists); F-07 is one boolean gate feeding existing label/hint expressions (rung 6 — one line of logic). No new helper, no new component. Ponytail skill active for implementation; `/ponytail-debt` run post-implementation. |
| XI. Composable Extraction | ✅ N/A | No mining/resolver surface touched; no combat concepts introduced (combat-regex gate unaffected). |
| XII. Frontend-Design Gate | ✅ planned | All four fixes touch the visual/interactive surface → `/frontend-design` MUST be invoked at the start of the implement step, before any UI code is written. The design decisions here are "no restyle, existing idiom, copy pinned by spec" — the gate confirms and records them. |

No violations → Complexity Tracking stays empty.

**Post-Phase-1 re-check**: design artifacts (research.md, data-model.md,
contracts/, quickstart.md) introduce no new dependencies, no engine/state/
save surface, and no restyle — all gates still pass. The plan-step judgment
calls the spec left open are resolved with measurements: F-06 precision = 3
decimals (2 fails the audit boundary), F-07 mechanism = label suppression
via shared `gte(1)` gate (audit's `!== "0"` guard measured over-promising),
F-08 verification = live probe route (deterministic by content math — no CI
test needed, batch-1 zero-new-test precedent).

## Project Structure

### Documentation (this feature)

```text
specs/043-ux-fixes/
├── spec.md              # batch 2 spec (existing, commit 33a7655)
├── fix-plan.md          # master 4-batch grouping (existing)
├── batch1/              # batch 1 artifacts (shipped, commit a8dd41d)
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output — measured decisions R1–R6
├── data-model.md        # Phase 1 output — four display projections
├── quickstart.md        # Phase 1 output — probe-based validation guide (P1–P6)
├── contracts/
│   └── ui-feedback-contract.md  # Phase 1 output — C1–C6 behavioral contract
├── checklists/
│   └── requirements.md  # existing
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   ├── ShopScreen.tsx        # F-05: buy-label branch (lines 46-62)
│   │   └── MineScreen.tsx        # F-08: resurvey sub-label + aria (lines 164-173)
│   ├── App.tsx                   # F-06: credits chip formatter (line 270)
│   └── components/
│       └── AutoMinerCard.tsx     # F-07: showPayout gate (lines 37-42, 68)
├── lib/format.ts                 # UNTOUCHED (formatDecimal already exists)
├── engine/                       # UNTOUCHED (FR-007)
├── content/                      # UNTOUCHED (FR-007)
└── state/                        # UNTOUCHED (FR-007)

docs/ux-audit/
├── report.md                       # read-only reference: findings + smallest patches
└── evidence/audit-a.json, audit-b.json  # read-only: probe baselines the fixes must flip
```

**Structure Decision**: single existing web-app layout; no new directories.
Four files touched, all under `src/ui/` — the layer that owns presentation
per the four-layer dependency flow (`content/ → engine/ → state/ → ui/`).

## Complexity Tracking

No Constitution Check violations — table intentionally empty.