# Implementation Plan: Pickaxe Repair Discoverability UX Fix

**Branch**: `037-pickaxe-repair-ux` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

## Summary

Presentation-only discoverability fix for the shipped 028 tool-durability feature
(no engine/economy/persistence change — FR-007/FR-009 regression guards):

1. **Mine screen (US1, P1)**: the equipped-pickaxe row in `VeinPanel` gains a
   compact always-visible durability indication next to the pickaxe name —
   distinguishing full vs. worn and updating live as player swings apply wear.
   Reuses the existing `DurabilityReadout` component (bar + `current / max` +
   "Worn" chip) — ponytail ladder rung 4; exact placement/styling is decided by
   the `/frontend-design` gate.
2. **Equipment screen (US2, P2)**: the Repair control becomes **always visible**
   for owned tools (equipped hero card + each owned ladder card) instead of
   appearing only after first wear — disabled (never hidden) at full durability
   or short materials — and gains a have/need `MaterialsRow` (reusing the Craft
   card's existing materials component) beside it so the exact shortfall is
   legible without clicking.

## Technical Context

**Language/Version**: TypeScript (strict mode), React + Vite (existing stack)

**Primary Dependencies**: NONE new. Reuse in-repo: `DurabilityReadout` +
`MaterialsRow` (`src/ui/components/ToolBits.tsx`), `coversCost`
(`src/ui/components/toolChecks.ts`), `formatPair`/`xpFillPercent`
(`src/lib/format.ts`), existing `.bar`/`.bar-fill` + `.mat-row` +
`dur-readout` CSS idioms (`src/ui/styles.css`).

**Storage**: localStorage save **v19 — unchanged**. No new state fields; the
display reads existing fields (`equippedPickaxeId`, `ownedPickaxeIds`,
`pickaxeDurability` (optional map; `?? durabilityMax` fallback idiom stays),
`inventory`).

**Testing**: Vitest — **CI only** per owner policy (never run locally). Local
gates: `npm run typecheck` + `npm run lint`. Programmatic Playwright DOM
verification on the dev server per owner policy (no screenshots).

**Target Platform**: web browser (single-player offline game)

**Project Type**: web app (existing single-project layout under `src/`)

**Performance Goals**: 60 fps UI unchanged; the new displays are pure renders of
existing state — no new engine work.

**Constraints**: presentation-only (FR-007/FR-009: zero diff to `engine/`,
`content/`, `state/`, save schema); do not restart/kill a dev server the owner
may be running; no PR without asking the owner; `/frontend-design` gate
(Principle XII) BEFORE any UI code; ponytail skill active for all code
(Principle X).

**Scale/Scope**: 3 UI source files touched (`VeinPanel.tsx`, `MineScreen.tsx`,
`EquipmentScreen.tsx`), possible small CSS additions, 1–2 test files. No new
components unless the design gate requires a compact variant.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven Development | ✅ Pass | Approved spec exists (`specs/037-pickaxe-repair-ux/spec.md`, owner-approved minimal scope on Item 47); this plan follows `constitution → spec → plan → tasks → implement`. |
| II. Data-Driven Content | ✅ Pass | No content added or changed; the displays read already-authored fields (`repairCost`, `durabilityMax`, `wearPerSwing`, `tuning.wornThresholdFraction`). |
| III. Decimal Numbers | ✅ Pass | No new gameplay quantities; durability math stays in the existing Decimal helpers (`lt`, `formatPair`, `xpFillPercent`) — no native `number` introduced. |
| IV. Deterministic Engine | ✅ Pass | `engine/` untouched — zero diff to resolver, `toolWear.ts`, reducer, RNG. UI only renders state. |
| V. Save Compatibility | ✅ Pass | Schema stays **v19**; no new persisted fields; no migration. |
| VI. Incremental Slices | ✅ Pass | US1 (P1, Mine-screen wear signal) is independently shippable; US2 (P2, Equipment repair surface) delivers the second increment. |
| VII. Player-Respecting Design | ✅ Pass | The fix IS the anti-dark-pattern: control always visible, honest have/need numbers, disabled-with-reason instead of silent no-op. |
| VIII. Knowledge Capture (RETIRED) | ✅ N/A | claude-mem retired 2026-12-17; durable knowledge lives in the Feature Ledger + feature artifacts. |
| IX. Model-Tiered Delegation | ✅ Pass | Plan step: orchestrator-tier chat (this session). Implement step routes to the worker (Sonnet tier for the UI edits; Haiku-tier chores if delegated). No silent escalation. |
| X. Ponytail Minimalism | ✅ Pass — **skill ACTIVE (full)** | Recorded here per the Constitution Check requirement: every implementation task runs with the ponytail skill engaged; the plan reuses existing components/idioms (rung 4) before writing anything; `/ponytail-debt` runs post-implementation. |
| XI. Composable Extraction | ✅ Pass | Mining resolver/`actionStages` untouched; no extraction behavior changes. |
| XII. Frontend-Design Gate | ✅ Pass — **scheduled** | This feature touches the visual surface, so the implement step MUST invoke `/frontend-design` **before any UI code** (scheduled as the first implement task, T-gate; binding design record captured in the feature dir). |

**Gate result**: PASS — no violations; Complexity Tracking empty.

Post-design re-check (after Phase 1): design introduces no new entities,
interfaces, or dependencies; all gates above still hold. PASS.

## Project Structure

### Documentation (this feature)

```text
specs/037-pickaxe-repair-ux/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (no new entities — read-only state map)
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── repair-ui-states.md  # Phase 1 UI-state contract (DOM invariants for tests)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   ├── MineScreen.tsx        # US1: pass the equipped tier + durability to VeinPanel
│   │   └── EquipmentScreen.tsx   # US2: always-visible Repair + MaterialsRow (hero + ladder cards)
│   ├── components/
│   │   ├── VeinPanel.tsx         # US1: durability indication in the equipped row
│   │   └── ToolBits.tsx          # reused as-is (DurabilityReadout, MaterialsRow); compact variant only if the design gate requires it
│   └── styles.css                # minimal new rules ONLY if the design gate requires them
└── engine/ | content/ | state/   # ZERO diff (FR-007/FR-009)

tests/unit/ui/
├── EquipmentScreen.test.tsx      # extend: repair visibility/enabled states + materials row (US2)
└── (VeinPanel/MineScreen display test)  # US1: full vs worn indication, updates on swing
```

**Structure Decision**: existing single-project layout; changes confined to the
`ui/` layer. `ToolPanel.tsx` (shipped-but-unmounted) stays out of scope.

## Complexity Tracking

> No Constitution Check violations — section intentionally empty.