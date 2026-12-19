# Implementation Plan: 034 — Pickaxe Card Duplicate Materials Row

**Branch**: `034-pickaxe-card-mats-dedup` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

## Summary

Remove the duplicate missing-materials row from the Equipment screen's
next-tier card. The card currently renders the crafting requirements twice
when the player cannot craft: the full "Materials" stat row inside the stat
list (`EquipmentScreen.tsx` ~99–102) and a `shortOnly` row below the Craft
button (~116–123), both added by the 028 tool rework (`27239b7`). Owner
confirmed (2026-12-19): keep the full stat row, delete the below-button row —
this card only. Technically: one JSX block deleted, one dead CSS rule
deleted (`.eq-craft-missing`), one small regression test added. No engine,
state, content, save-schema, ToolPanel, or OpsColumn change; no new
dependencies; no migration.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (web).

**Primary Dependencies**: none new. The change is pure deletion of existing
JSX/CSS plus reuse of the established test idioms (singleton store,
`adminGrant`, Testing Library — `research-gating.test.tsx` /
`ToolPanel.test.tsx` precedent; ponytail rung 4).

**Storage**: untouched — no save schema change, no migration. The card reads
`state.mine.inventory` (Decimal balances) as before; nothing is written.

**Testing**: Vitest, **CI-only per owner policy** (GitHub Actions runs
`npm run test`; Vitest is never run locally). Local gates at implement:
`npm run typecheck` + `npm run lint`. Test surface:
- NEW `tests/unit/ui/EquipmentScreen.test.tsx` — the one runnable check for
  this change (SC-001/SC-002): renders the Equipment screen through the
  singleton store and counts `.mat-row` / `.mat-row__item--short` chips in
  the next-tier card across the three affordability states (US1 sc.1–3).
- UNCHANGED and load-bearing for FR-004/SC-003: `tests/unit/ui/ToolPanel.test.tsx`
  (its "missing materials" assertions at lines 74–92 protect the Shop
  surface, which this plan does not touch), `tests/smoke/app.test.tsx`
  (navigates to Equipment; no materials-row assertions — stays green).

**Target Platform**: desktop browsers; fixed 1280×720 game stage.

**Project Type**: web game (idle/incremental), layered `content/ → engine/ →
state/ → ui/`; this change touches `ui/` only (one screen component + CSS +
tests).

**Performance Goals**: 60 fps UI — the change removes rendered nodes; no
runtime cost added.

**Constraints**: presentation-only (FR-005); Craft enablement logic
(`canCraft` via `coversCost`) must not change (FR-003); Shop tool list and
Ops column must render identically (FR-004); branch stands on latest `main`
(verified 2026-12-19: 0 behind `origin/main`, 1 ahead — the spec commit
`4753e22`); tests never run locally; PR only after asking the owner.

**Scale/Scope**: 2 source files modified (`EquipmentScreen.tsx`,
`styles.css`), 1 test file added. Net diff is deletion-dominant.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ | Spec approved at `4753e22` with both clarifications owner-confirmed (2026-12-19); every change derives from FR-001…FR-006. |
| II. Data-Driven Content | ✅ | No content change; recipes stay declarative data. The fix removes a redundant *render*, touching no data or handler. |
| III. Decimal Everywhere | ✅ | No new number handling; the surviving row reuses the existing `MaterialsRow`/`formatInt` Decimal display path untouched. |
| IV. Deterministic Engine | ✅ | Zero engine changes. The new UI test uses the singleton store + fake-timer idiom; no `Math.random()` introduced. |
| V. Save Compatibility | ✅ | No schema change, no migration — pure presentation deletion; existing saves load identically (FR-005). |
| VI. Incremental Slices | ✅ | US1 (P1, the fix) ships alone; US2 (P2) is a no-change protection verified by the untouched ToolPanel/OpsColumn code paths and their existing tests. |
| VII. Player-Respecting | ✅ | Same information, shown once; short entries stay visibly red (FR-002); no dark patterns. |
| VIII. Knowledge Capture | ✅ (RETIRED) | claude-mem retired (constitution v3.0.0); durable knowledge lives in spec/plan/tasks + Feature Ledger. No memory requirements. |
| IX. Model-Tiered Delegation | ✅ | Plan at Opus tier (this chat); implementation routes to a Sonnet-tier implement worker — the task is a clear, bounded deletion against an approved spec. |
| X. Ponytail | ✅ | Ponytail skill **active for every implementation task** (full intensity). The ladder stops at rung 6: the shortest working diff is deleting ~8 JSX lines + a 3-line CSS rule; the only addition is one small test file (the spec's SC-001 demands a runnable check). `/ponytail-debt` runs post-implementation. |
| XI. Composable Extraction | ✅ | No mining/resolver/content change. No combat code; the smoke combat-regex gate is unaffected. |
| XII. Frontend-Design Gate | ✅ | UI surface changes (a rendered row disappears; card layout shifts) → `/frontend-design` **MUST be invoked before any implementation task**; its output is the binding design decision, constrained to "remove the duplicate, change nothing else" (owner clarification 2). Recorded as the first task gate. |

**Gate result: PASS** — no violations, no Complexity Tracking entries needed.

Post-Phase-1 re-check: the design adds no state, no dependency, no engine
change; `data-model.md` confirms the save/content model is untouched; the UI
contract (`contracts/ui-contract.md`) keeps FR-001…FR-006 structurally true.
Gates still pass.

## Project Structure

### Documentation (this feature)

```text
specs/034-pickaxe-card-mats-dedup/
├── plan.md              # This file
├── research.md          # Phase 0 output (clarifications resolved; root cause verified)
├── data-model.md        # Phase 1 output (no data change)
├── quickstart.md        # Phase 1 output (CI validation + owner visual check)
├── contracts/
│   └── ui-contract.md   # Phase 1 output (expected DOM shape per affordability state)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   └── EquipmentScreen.tsx   # MODIFY: delete the below-Craft
│   │                             #   `{!canCraft && <MaterialsRow … shortOnly
│   │                             #   className="eq-craft-missing" />}` block
│   │                             #   (~lines 116–123); collapse the now
│   │                             #   single-child fragment to the bare Craft
│   │                             #   button. Materials stat row (~99–102),
│   │                             #   canCraft/coversCost, Owned/Max-tier
│   │                             #   branches: untouched.
│   └── styles.css                # MODIFY: delete `.eq-craft-missing`
│                                 #   (~lines 3061–3063) — dead after the
│                                 #   removal (FR-006). `.mat-row*`,
│                                 #   `.mine-tools__missing`, `.ops-mats`
│                                 #   stay (still used).
tests/
└── unit/
    └── ui/
        └── EquipmentScreen.test.tsx  # NEW: one runnable check — materials
                                      #   appear exactly once on the
                                      #   next-tier card in all-short,
                                      #   partially-short, and covered states
                                      #   (US1 sc.1–3, SC-001/SC-002).
```

NOT touched (FR-004 / SC-003): `src/ui/components/ToolPanel.tsx` (its
below-Craft `shortOnly` row at ~176–183 is the Shop's only materials
display), `src/ui/components/OpsColumn.tsx` (single full row at ~63),
`src/ui/components/ToolBits.tsx` (`MaterialsRow` keeps the `shortOnly` prop —
ToolPanel still uses it), `src/ui/components/toolChecks.ts`, all of
`src/engine/`, `src/content/`, `src/state/`.

**Structure Decision**: single web project, existing layers. The fix lives
in the screen that owns the duplicated markup; the shared `MaterialsRow`
component is deliberately NOT modified — its `shortOnly` mode is correct
behavior on the Shop surface and would be dead-code surgery with regression
risk if touched.

## Key implementation decisions (binding for tasks)

1. **Delete, don't refactor** — remove the `{!canCraft && (…shortOnly…)}`
   block from `EquipmentScreen.tsx` and simplify the enclosing fragment to
   the bare Craft button (the fragment's only other child is gone). Keep the
   full Materials stat row exactly as-is: it renders in every state,
   color-codes shortfalls (FR-002), and lists ALL entries (edge case:
   partially covered).
2. **`MaterialsRow` stays generic** — do not remove the `shortOnly` prop or
   the `className` prop from `ToolBits.tsx`: ToolPanel (`shortOnly`,
   `mine-tools__missing`) and OpsColumn (`ops-mats`) both still consume
   them. Editing the shared component to fix one screen's duplicate would
   violate FR-004 and the ponytail "shortest diff in the right place" rule.
3. **Dead CSS cleanup (FR-006)** — delete only `.eq-craft-missing` from
   `styles.css`; verify with a repo-wide grep that no other reference
   exists (confirmed 2026-12-19: sole references were the deleted JSX and
   the rule itself). `.mine-tools__missing` and `.ops-mats` are live.
4. **Enablement untouched (FR-003)** — `canCraft` / `coversCost` / the
   `disabled={!canCraft}` attribute stay byte-identical; the Craft reducer is
   not touched.
5. **Test (the one runnable check)** — new
   `tests/unit/ui/EquipmentScreen.test.tsx` using the singleton-store +
   fake-timer + `adminGrant` idiom (`research-gating.test.tsx` precedent):
   - sc.1 (all short, the reported case): fresh save, rusty equipped → iron
     next tier (recipe chalcopyrite 30 / coal 15, stock 0) → exactly one
     `.mat-row` inside `.eq-upgrade-preview`, 2 × `.mat-row__item--short`,
     Craft button present and disabled, no `.eq-craft-missing` anywhere.
   - sc.2 (partially short): grant chalcopyrite ≥ 30 only → one row with
     1 `--ok` + 1 `--short`, both entries still listed.
   - sc.3 (covered): grant both entries → one row, 0 short, Craft enabled.
   Chip-count assertions (querySelectorAll on the preview card) directly
   encode SC-001 "identical counts in one location, zero below the Craft
   button". No changes to ToolPanel/smoke tests — they must stay green
   unchanged (SC-003 evidence).
6. **Gates at implement** — `/frontend-design` invoked BEFORE any code task
   (Principle XII; scope: confirm removal-only, no redesign); ponytail
   skill active for every code task, `/ponytail-debt` after (Principle X);
   `npm run typecheck` + `npm run lint` green locally; tests run in CI only
   (owner policy — GitHub Actions); Feature Ledger
   (`.specify/memory/roadmap.md`) updated at implement per quality gate 4.
7. **Git hygiene** — `git fetch --all --prune` before any git work (owner
   freshness rule); branch verified 2026-12-19: up to date with
   `origin/034-pickaxe-card-mats-dedup` (tip `4753e22`), 0 commits behind
   `origin/main`. The untracked `specs/032-environmental-hazards/` belongs
   to a paused chat — NEVER `git add -A`; stage only the 034 paths. Commit +
   push via `speckit.git.commit-push` after implement; PR only after asking
   the owner.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |