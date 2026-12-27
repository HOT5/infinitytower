# Implementation Plan: Vein Block Budgets x5

**Branch**: `HOT5/164-vein-block-budgets` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

Spec number stays **156** (repo sequential convention; the Orca item number is 164 — do not rename).

## Summary

Scale the per-layer vein block budget by exactly 5 (owner decision after GTNH research): one
formula line in `src/content/veins.ts` (`layerBlockBudget`), per-cell totals move from 12-44 to
60-220. No save migration (verified: version stays 2, deserialization has no remainder upper
bound, v1 migration regenerates fields through the formula). No engine or UI edits — `freshCell`
reads the formula dynamically. The work is the formula plus a precise test sweep of everything
encoding old totals (tests run in CI only, so expectations are pinned here, not iterated).

## Technical Context

**Language/Version**: TypeScript (strict), Vite, React 18 (UI untouched)

**Primary Dependencies**: none added; break_infinity.js via `src/lib/decimal.ts` (existing
boundary — `freshCell` wraps the budget in `d()`)

**Storage**: localStorage vein save, envelope version 2 (`VEIN_SAVE_KEY`) — unchanged

**Testing**: Vitest (CI only per owner policy; local gates = typecheck + lint)

**Target Platform**: web (fixed 1280x720 viewport — untouched)

**Project Type**: web game; `content/ → engine/ → state/ → ui/` layer flow

**Performance Goals**: none affected (field generation cost is unchanged; 120 cells x 4 layers)

**Constraints**: no code comments (owner rule, FR-007); no `ponytail:` comments needed — the
one-line change is self-explanatory, so `/ponytail-debt` has nothing to harvest

**Scale/Scope**: 1 source line + 2 test files; 21 mixes, 120 cells, 60 materials all untouched

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — no violations, Complexity Tracking empty.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven | Spec 156 on disk with checklists; this plan follows the SDD flow |
| II. Data-Driven Content | Change lives in the content module's single formula — the authored budget table stays declarative; no engine seam touched |
| III. Decimal Everywhere | No new native numbers in gameplay paths: `layerBlockBudget` keeps its existing `number` return; Decimal conversion stays at `freshCell`'s `d()` boundary |
| IV. Deterministic Engine | Formula is pure; RNG, yields, exhaustion untouched |
| V. Save Compatibility | No migration: version stays 2; `deserializeVeinCell` bounds remainders only at >= 0 (old remainders <= 11 valid under budgets >= 15); v1 path regenerates via `generateVeinField`; loader fallback unchanged (research.md D2) |
| VI. Independent Slice | One shippable tuning delta; US1/US2/US3 each independently testable |
| VII. Player-Respecting | Honest numbers; veins last longer, no pacing trickery |
| VIII. (retired) | N/A |
| IX. Model-Tiered Delegation | Implement = Sonnet tier (mechanical edits against this pinned plan); gates = CI |
| X. Ponytail | Skill active (session hook); ladder rung 5 holds — one line, no new constant, no knob, no abstraction; `/ponytail-debt` runs post-implementation (expected: zero `ponytail:` comments) |
| XI. Composable Extraction | No combat, no resolver edit; extraction pipeline reads the budget through the existing seam |
| XII. Frontend-Design Gate | N/A — data/content-only, zero `src/ui/` edits (spec Assumptions; `git status` verified in quickstart) |
| XIII. Power Allocated | No power/goal/era surface touched |

## Project Structure

### Documentation (this feature)

```text
specs/156-vein-block-budgets/
├── spec.md              # existing (uncommitted)
├── checklists/requirements.md
├── plan.md              # this file
├── research.md          # Phase 0 (D1-D4)
├── data-model.md        # Phase 1 (formula + scaled budget table)
├── quickstart.md        # Phase 1 (validation scenarios)
└── tasks.md             # next step (/speckit-tasks — NOT created here)
```

`contracts/` skipped: the project has no external interface, and the save-envelope contract is
unchanged (version 2, same shape) — nothing to pin beyond research.md D2.

### Source Code (files touched)

```text
src/content/veins.ts        # ONE line: layerBlockBudget formula x5
tests/unit/vein/content.test.ts    # CONTRACT_TOTALS, formula assertion, title, constants, mutation case
tests/unit/vein/engine.test.ts     # ONE expectation (line 489)
# nothing else: src/engine/, src/ui/, vein-save.test.ts, smoke tests — confirm only
```

**Structure Decision**: existing single-project layout; no new directories, files, or modules.

## Test Sweep (pinned — CI-only, no local iteration)

Derivations verified against `src/engine/vein.ts` `breakBlock` semantics: each strike consumes 1
block from the current layer; a layer hitting 0 descends without refill; identification progress
is budget-independent.

### `src/content/veins.ts`

Line 182: `return Math.ceil(mix.size / 8) + mix.density;` →
`return 5 * (Math.ceil(mix.size / 8) + mix.density);`

### `tests/unit/vein/content.test.ts`

1. **`CONTRACT_TOTALS` (lines 122-144)** — every entry x5, same order:
   LigniteCoal 220, Coal 180, Cassiterite 140, OilSand 140, Dolomite 140, Magnetite 120, Gold
   120, Iron 120, Copper 120, CopperTin 120, MineralSand 120, GarnetTin 120, KaoliniteZeolite
   120, Lapis 120, Salts 100, Redstone 100, Apatite 80, Manganese 80, Soapstone 80, Mica 80,
   Diamond 60.
2. **Formula assertion (lines 209-213)** — expected value becomes
   `5 * (Math.ceil(mix.size / 8) + mix.density)`; test title updated to match.
3. **Totals test (line 215)** — title becomes "vein totals run 60 (Diamond) to 220 (Lignite
   Coal) in GTNH order, every total >= 12"; the `>= 12` safety-margin assertion (line 219)
   stays (minimum total 60 satisfies it).
4. **Named constants (lines 221-222)** — LigniteCoal 11 → **55**, Diamond 3 → **15**.
5. **Monotonicity test (lines 225-233)** — uniform scaling; passes unchanged (confirm only).
6. **Validator mutation (lines 324-329)** — `{ ...coal, size: 8, density: 1 }` now yields budget
   10, so the `< 3` rule no longer fires. Change the mutation to `{ ...coal, size: 8,
   density: -1 }`: budget `5 * (1 + -1) = 0` fires `mix "Coal" per-layer budget 0 < 3` (the
   joined output also contains "density must be > 0"; the `toContain` assertion still passes).
   Validator rule itself unchanged (FR-004; research.md D3).

### `tests/unit/vein/engine.test.ts`

7. **Line 489** — `expect(row.state.cells[0].remainders[1].toString()).toBe("7")` becomes
   **`"45"`**. Derivation: Coal budget 45; the 10 `mineBlock` strikes stay in layer 0 (45 → 35,
   `identified` at progress 10); the single `mineVein` consumes layer 0 (35 → 34); layer 1 is
   untouched at 45. (Old behavior: budget 9 exhausted layer 0 in 9 strikes, so `"7"` = 9 − 2.
   The new budget no longer descends within 10 strikes — do NOT write "43".)
8. **Line 490** — `yieldSum ... toBe("11")` unchanged (1 ore per strike, budget-independent;
   confirm).
9. **All other budget uses** (mkCell fixture line 22, respawn assertions lines 167-172,
   308-310, 557-559; manual `[1,1,1,1]` remainders lines 295, 540) derive from
   `layerBlockBudget` or are hand-set — adapt automatically / unaffected (confirm only). The
   5-cycle x 5-seed x 3-tier identification test (lines 493-512) needs no change: minimum cell
   total 60 >= 10 strikes per cycle, so no mid-cycle respawn either before or after.

### `tests/unit/mining/vein-save.test.ts` — no edits

10. Budget assertions (lines 215, 268) derive from `layerBlockBudget` — adapt automatically
    (confirm). The `v1EnvelopeBytes` fixture remainder `"3 + density"` (line 66) is a
    historical-shape payload: `migrateVeinV1ToV2` validates it (no upper bound) then discards the
    cells and regenerates the field with the new budgets. Leave as-is — it is exactly what an old
    save looks like.

### Smoke tests — no edits

11. No vein-budget coupling in `tests/smoke/*` (repo-wide grep). Combat-regex gate stays green.

## Implementation Notes

- Owner rule: **no code comments** in any edited file (FR-007); keep existing comment style of
  each file untouched.
- Local gates only: `npm run typecheck`, `npm run lint`. Tests run in CI (owner policy) — the
  pinned expectations above are the single source of truth for CI.
- Post-implementation: `/ponytail-debt` (expected: nothing to harvest), Feature Ledger row in
  `.specify/memory/roadmap.md`, then the mandatory commit-push hook.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.