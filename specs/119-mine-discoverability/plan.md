# Implementation Plan: Mine Discoverability — No Ore Art Before Identification, X/10 Readout, Prospect Rename, Pickaxe-Gated Prospect

**Branch**: `HOT5/119-mine-discoverability` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Reverse the 118 fix-round-2 always-on decor coin grid so undiscovered Mine cells render
plain slate rock (FR-001/FR-002), surface the persisted per-cell identification progress
as an "Identifying: X/10 blocks" readout under the vein counter (FR-003–FR-005), rename
every user-facing "discover" string to "prospect" (FR-006/FR-007), and gate prospecting
behind the first crafted pickaxe at both the UI (locked control + truthful reason) and
the engine (tool-gap denial instead of the false "exhausted") (FR-008/FR-009). The change
touches four source files — `veinFieldArt.ts`, `VeinField.tsx`, `SteamMvpScreen.tsx`,
`vein.ts` — plus a four-file stale-test sweep. No save change (progress already persisted
in vein-save v2), no content change (threshold already tuned), no new dependencies, no
new abstractions.

## Technical Context

**Language/Version**: TypeScript (strict, `noUnusedLocals`), React 18, Vite

**Primary Dependencies**: none added — plain Canvas 2D + React per project convention;
readout reads existing engine state and `veinContent.tuning`; no new module

**Storage**: none — vein save stays **v2** (`VEIN_SAVE_VERSION = 2`); `discoveredProgress`
is already serialized/deserialized per cell (`schema.ts:331,395-397`); the engine denial
path returns the same state reference, and `store.dispatchVein` skips the save on
identity (`store.ts:275-278`), so denial persists nothing (FR-010)

**Testing**: Vitest (CI-only per owner policy; targeted runs allowed). Stale-test sweep:
`tests/smoke/steam-mvp.test.tsx`, `tests/unit/ui/SteamMvpScreen.test.tsx`,
`tests/unit/vein/engine.test.ts`, `tests/unit/vein-field-art.test.ts` (research R8).
Combat-regex smoke gate (`tests/smoke/app.test.tsx:11`) sweeps the mine panel — new copy
verified clean against it (R9)

**Target Platform**: desktop web ≥960px + phone widths (959/470/365 breakpoints, 118 rules KEEP)

**Project Type**: web game, single screen (`SteamMvpScreen`); App routes every profile to
the Steam shell (`App.tsx:18`) — coal-era `MineScreen`/`mining.ts` copy is unrouted and out
of scope (R10)

**Performance Goals**: 60 fps UI; backdrop bake stays one `drawImage` per frame — removing
`buildCoinGrid` from the bake only shrinks it (R2)

**Constraints**: FR-011 — 118 chrome/layout and 115/117 engine mechanics untouched; FR-012 —
zero code comments anywhere (owner rule, outranks the `ponytail:` marker convention);
FR-013 — `/frontend-design` gate before any visual code, `web-game-playtest` text-only
verification (owner rule)

**Scale/Scope**: 4 source files modified, 4 test files updated, 1 new UI test block, zero
new files in `src/`, zero content/engine-schema edits

## Constitution Check

*Gate: passed pre-Phase 0; re-checked post-Phase 1 below.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven | PASS — spec FINAL (commit 71c4521); this plan is SDD step 2 of 4; no later steps run here |
| II. Data-Driven Content | PASS — no content edit; the readout threshold reads `veinContent.tuning.identificationThreshold` (content/veins.ts:174), never a hardcoded 10; counter reads `tuning.gridCells` as today |
| III. Decimal Everywhere | PASS — no new gameplay quantity; the readout renders the existing bounded 0–10 integer `discoveredProgress` (engine field, display-only) and existing Decimals are untouched |
| IV. Deterministic Engine | PASS — the new discover guard is a pure predicate on state (`equippedLevel`); it returns before the scan, consumes no RNG, and changes no roll |
| V. Save Compatibility | PASS — no version bump, no migration, no state-shape change (FR-010); v2 already persists `discoveredProgress`; denial keeps state identity so nothing is written |
| VI. Incremental Slices | PASS — US1+US2 (P1: art reversal + readout) and US3+US4 (P2: rename + gate) are each independently testable; all land in one sequential story per owner workflow |
| VII. Player-Respecting | PASS — honest lock reason, honest tool-gap denial (never the false "exhausted"), visible identification progress; no dark patterns |
| VIII. (retired) | N/A — Feature Ledger updated post-implement per workflow gate 4 (FR-002 supersession + the 117 tier-0-reason reversal recorded there) |
| IX. Model-Tiered Delegation | PASS — plan authored at orchestrator tier; implementation routes to Sonnet tier; gate/verification commands per matrix |
| X. Ponytail | PASS — see note below |
| XI. Composable Extraction / no combat | PASS — one guard inside the existing `discover` command case; resolver/loop untouched; no combat vocabulary in any new string (verified against the smoke gate regex, R9) |
| XII. Skill Gates | PASS — recorded for implement (see gate plan below) |
| XIII. Power Allocated / goals visible | PASS — no gameplay change; Quest Book and goals stay visible on every tab |

**Principle X note (ponytail vs FR-012)**: the owner's no-comments rule outranks the
`ponytail:` comment convention — implement resolves every simplification immediately
instead of deferring with a comment, then runs `/ponytail-debt` (finds nothing). Ladder
application: rung 1 removes code (the whole decor grid) rather than parameterizing it;
rung 2 reuses the existing `oreCellArt` identified-cell path, the existing `tool-gap`
reason, the existing `.reason`/`muted` styling, and the existing bare-hands pre-check
idiom from `handleMineBlock`; rung 6 is reached only for the one readout element and the
one engine guard. No new module, no new constant, no new CSS rule expected.

**Skill gates recorded for implement (Constitution XII + v3.1.1 named gates)**:
`/frontend-design` runs before ANY visual/interactive code (readout placement/style, lock
state presentation, renamed copy); `/web-game-playtest` for the verification pass
(text-only checks per owner rule — screenshots last resort); `/ponytail-debt` after
implementation; `/speckit-git-commit-push` after commit. `/game-sfx` N/A (no sound
change); `/pixelorama`/`/pixelfx` N/A (no new art drawn — the change deletes draw code
and reuses existing sprites).

**Post-design re-check**: research/data-model/contracts introduce no state, no
dependencies, no engine seam changes, no content entries — no violations; Complexity
Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/119-mine-discoverability/
├── plan.md              # This file
├── research.md          # Phase 0 — source grounding R1–R10
├── data-model.md        # Phase 1 — read entities + UI-derived values
├── quickstart.md        # Phase 1 — V1–V7 validation scenarios
├── contracts/
│   └── mine-ui.md       # Phase 1 — binding copy + engine-denial contract
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── ui/components/veinFieldArt.ts   # MODIFY — DELETE buildCoinGrid (lines 331-343) +
│                                   #   DECOR_TONE (line 163); drawCoin/COIN_HOST_TONES/
│                                   #   oreCellArt/mixTone/GRID/CELL all STAY (identified-
│                                   #   cell art + VeinField layout still use them)
├── ui/components/VeinField.tsx     # MODIFY — drop buildCoinGrid import (line 3) + bake
│                                   #   call (line 72); aria-label "cells discovered" →
│                                   #   "cells prospected" (line 130); drawScene UNTOUCHED
│                                   #   (already art-on-identified-only, lines 29-44)
├── ui/screens/SteamMvpScreen.tsx   # MODIFY — prospect copy (button/counter/reasons/
│                                   #   hints), pickaxe lock on the prospect control,
│                                   #   one new readout element under #vein-counter
├── engine/vein.ts                  # MODIFY — ONE guard in case "discover": equipped
│                                   #   level ≤ 0 → { state, blockReason: "tool-gap" }
│                                   #   before the nextUnknownCell scan (line 209-213)

tests/
├── smoke/steam-mvp.test.tsx        # MODIFY — counter textContent ×3 ("discovered
│                                   #   veins:" → "prospected veins:"), test title copy
├── unit/ui/SteamMvpScreen.test.tsx # MODIFY — mine-panel description assertion (line
│                                   #   50); ADD one small lock+readout test block
├── unit/vein/engine.test.ts        # MODIFY — tier-0 discover test retargets
│                                   #   "exhausted" → "tool-gap" (lines 520-525);
│                                   #   all-identified test gains pickaxesOwned:[1]
│                                   #   (lines 664-671, else the new guard preempts
│                                   #   the exhausted path)
└── unit/vein-field-art.test.ts     # MODIFY — DELETE buildCoinGrid import + the
                                    #   "decorates the whole field" golden (lines 93-
                                    #   115) + now-unused CELL/GRID imports; shadeOf
                                    #   goldens (incl. the #c59967 designer value) STAY

UNTOUCHED (verified): src/content/** (threshold already tuned), src/engine/save/**,
src/engine/model.ts (tool-gap already in BlockReason, line 57), src/state/store.ts
(discards blockReason today; UI pre-checks — the shipped idiom), src/ui/styles.css
(readout reuses .muted/.reason styling; no new rule expected), tests/unit/mining/
vein-save.test.ts (its discover test carries pickaxesOwned:[1] — guard inert, R8),
src/ui/screens/MineScreen.tsx + src/content/mining.ts:212 (unrouted copy, R10)
```

**Structure Decision**: single-project web app; every change lands in the existing
`ui/` + `engine/` files named above. No new component, no new art module, no new CSS
file. The readout is one `<p>` inside the existing `#mine` panel; the lock reuses the
existing `aria-disabled` + `.reason` small pattern already on the prospect control; the
engine change is one guard inside the existing command switch — the resolver seam is not
forked (Principle XI).

### Change map (spec requirement → module)

| Requirement | Where | Disposition |
|-------------|-------|-------------|
| FR-001 no ore art on undiscovered cells | `veinFieldArt.ts` `buildCoinGrid` + `DECOR_TONE`; `VeinField.tsx` import + bake call | DELETED (backdrop = `buildBackdrop` only); `drawScene` already gates `oreCellArt` on `cell.identified` — no change |
| FR-002 supersession of the 118 round-2 grid decision | Feature Ledger row (post-implement, workflow gate 4) | Ledger decision-log entry records the supersession; no code |
| FR-003 readout "Identifying: X/10 blocks" under the counter | `SteamMvpScreen.tsx` `#mine` panel, new `<p id="identifying-progress">` between `#vein-counter` and `#mine-controls` | NEW one-element render; X = `veinState.cells[veinState.characterCell].discoveredProgress`, threshold = `veinContent.tuning.identificationThreshold` (never hardcoded) |
| FR-004 readout reads real engine state | same derivation | PASS by construction — reads persisted `VeinCell.discoveredProgress` + content tuning; no UI-local counter |
| FR-005 hidden when identified / bare-handed | same element's condition | `equippedTier > 0 && !targetCell.identified` — identified target hands over to the vein row; bare hands hide it (stalled cells keep showing persisted progress per spec edge case) |
| FR-006 prospect wording everywhere | `SteamMvpScreen.tsx` lines 1014, 1554, 1571, 1574, 1584, 1587; `VeinField.tsx` line 130 | RENAME rendered strings + aria text only (contract fixes exact copy); internal identifiers (`discover-vein` ids, `kind:"discover"`, `discoveredProgress`, handler/row var names) STAY — FR-006 allowance, smallest diff, zero test-id churn |
| FR-007 stale-test sweep | 4 test files (tree above) | UPDATED same change; `vein-save.test.ts` verified NOT stale (R8); historical specs/contracts left as history (118 precedent) |
| FR-008 UI lock before first pickaxe | `SteamMvpScreen.tsx` prospect button + reason small + click handler | `aria-disabled={equippedTier <= 0 or fieldExhausted}`; reason precedence lock → exhausted; click pre-check announces the lock reason (mirrors `handleMineBlock`'s bare-hands idiom); predicate `equippedTier > 0` ⟺ `pickaxesOwned` non-empty (tier 1 Flint opens it) |
| FR-009 engine denial tool-gap | `vein.ts` `case "discover"` | ONE guard before the scan: `equippedLevel(state) <= 0 → { state, blockReason: "tool-gap" }`; `exhausted` stays reserved for the no-walkable-unknown field; existing reason reused, no new vocabulary |
| FR-010 no save change | — | CONFIRMED: v2 persists progress (schema.ts:331,395-397); denial keeps state identity → `store.ts:275` skips the save; no bump, no migration |
| FR-011 118 chrome + 115/117 mechanics untouched | — | Boundary: no edits to styles.css rules, tabs, scene column, lattice, scan, respawn floor, stall parking |
| FR-012 zero code comments | all touched files | Owner rule enforced at review; no `ponytail:` markers introduced (Principle X note) |
| FR-013 gates + playtest | quickstart V1–V7 | `/frontend-design` before visual code; text-only `web-game-playtest` (pixel-count via DOM eval returns numbers — 118 fix-round-2 precedent) |
| SC-001–SC-005 | quickstart V2–V7 | Mapped per scenario |

### Deleted vs restyled (grounded inventory)

- **DELETED**: `buildCoinGrid` (veinFieldArt.ts:331-343), `DECOR_TONE` (line 163), its
  import + bake call in VeinField.tsx (lines 3, 72), the grid golden test + `CELL`/`GRID`
  imports in vein-field-art.test.ts (lines 2, 93-115).
- **RENAMED (rendered text only)**: button label, vein counter, exhausted reason ×2,
  Forest hint, mine-panel description, VeinField aria-label.
- **NEW**: `#identifying-progress` readout element + its derive condition; the prospect
  lock reason string + aria-disabled/pre-check wiring; one engine guard; one small UI
  test block.
- **UNCHANGED**: `drawScene` identified-cell art path, `oreCellArt`/`drawCoin`/`mixTone`,
  backdrop bake, walk animation, `handleMineBlock`, all 115/117 engine semantics, save
  schema, content tables, selectors, store.

## Save Schema Confirmation (FR-010)

`VEIN_SAVE_VERSION = 2` (schema.ts:22); `discoveredProgress` is written per cell on
serialize (schema.ts:331) and validated on deserialize (schema.ts:395-397, integer 0–10
via `requireInteger`). Mid-identification saves load unchanged and the readout appears
immediately with the saved progress (spec edge case). The denial path returns the input
state reference; `dispatchVein` compares identity and returns without saving
(store.ts:275-278). **No version bump, no migration, no shape change.**

## Complexity Tracking

None — no Constitution Check violations to justify.