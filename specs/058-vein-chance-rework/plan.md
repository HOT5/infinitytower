# Implementation Plan: Shaft Vein Hit / Drop Chances — Two-Stage Presence (Variant B)

**Branch**: `HOT5/058-shaft-vein-hit` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Two-stage chance model, variant B. Stage 1 (unchanged): `selectVein` picks a
vein by `spawnWeight` with exactly 1 PRNG draw. Stage 2 (new): every
non-primary material rolls for presence — a miss removes the ore from the
deposit entirely (no zero entry); the primary is always present.

The change is three coordinated edits, no new files and no new abstractions:

1. **Content** (`src/content/mining.ts`) — `VeinMaterialDef.rareFreq` is
   retired; one unified `presenceChance?: number` (percent, `(0, 100]`)
   replaces it on every non-primary material (`secondary`, `in-between`,
   `sporadic`), forbidden on `primary`. Authored values are retuned by slot:
   secondary → 90, in-between → 70, sporadic → each existing `rareFreq`
   carried over unchanged (all already 15, 20, or 25). `spawnWeight` and
   `startMin`/`startMax` bands are unchanged; no vein is added, removed, or
   renamed.
2. **Engine** (`src/engine/mining/veins.ts`) — `rollDeposit` gates every
   non-primary material on a presence roll (primary: band only); `expectedDeposit`
   applies `presenceChance / 100` to every non-primary slot, not only sporadic.
   `selectVein` and `veinMaterialIds` are untouched.
3. **Contract docs** — `specs/025-gtnh-ore-deposits/contracts/vein-generation.md`
   §2–§5 amended to the unified `presenceChance` model (the binding contract
   for `veins.ts`); the `rareFreq` wording in `docs/gtnh-2.9.3-ore-reference.md`
   §5 is historical provenance and is left as-is (no code reads it).

No save version bump, no migration: deposits are runtime-generated state
(`remaining` maps hold already-rolled amounts), and no persisted field
changes. No extraction, pickaxe, XP, research, market, or UI change.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts` (Constitution III). No new dependencies — the change
reuses `nextRng`, `rollDecimal`, and the existing validator structure.

**Storage**: localStorage saves, unchanged (no version bump — see Summary).
Deposits rolled after the change use the new presence model; already-saved
`remaining` amounts are untouched.

**Testing**: Vitest, CI-only (owner policy — tests authored here, never run
locally; CI runs typecheck/lint/test on the PR). No screenshots, no UI work.

**Target Platform**: desktop web (existing game), offline-capable, local-first.

**Project Type**: incremental idle game; layered architecture
`content/ → engine/ → state/ → ui/` (dependencies point downward only).
This feature touches only `content/` and `engine/`; `state/` and `ui/`
consume the same shapes and need no edits.

**Performance Goals**: unchanged — `rollDeposit` stays O(materials); the
presence roll adds at most one draw per non-primary material.

**Constraints**: engine purity (no `Math.random`/`Date.now` in engine);
determinism (seeded RNG only, authored-order draws); save-forward
compatibility (never crash, never lose progress — Constitution V); UI work
must clear the frontend-design gate (Principle XII) — **not applicable**:
no visual/interactive surface changes.

**Scale/Scope**: 1 type field + validator rule in `src/content/mining.ts`
(plus data retune of 41 non-primary entries: 11 secondary, 14 in-between,
16 sporadic); 2 function bodies in `src/engine/mining/veins.ts`; 1 contract
amendment; test updates in `tests/unit/mining/veins.test.ts` and
`tests/unit/content/mining-content.test.ts`.

## Constitution Check

*GATE: passed before Phase 0 (research.md) and re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | spec.md approved (commit 88448cf); this plan → tasks → implement. |
| II. Data-Driven Content | ✅ | Presence chances are authored data in `mining.ts`; one field, one validation rule, one engine branch. Adding a material is a data entry. |
| III. Decimal | ✅ | `presenceChance` is a native bounded tuning ratio (percent, `(0, 100]` — same convention as the retired `rareFreq`); all amounts stay `Decimal` via `src/lib/decimal.ts`. |
| IV. Deterministic/Seeded | ✅ | Presence rolls thread through the seeded PRNG in authored order; no `Math.random`/`Date.now` added. Draw accounting pinned in §4 below. |
| V. Save Compatibility | ✅ | No persisted state changes; no version bump, no migration. Old saves load and mine normally (SC-005). |
| VI. Incremental Slices | ✅ | Content schema + retune, `rollDeposit`, and `expectedDeposit` are separable edits; tests gate each. |
| VII. Player-Respecting | ✅ | No save impact; deposits keep their primary guarantee — a deposit is never empty. |
| VIII. (RETIRED) | n/a | No claude-mem capture required (v3.0.0). |
| IX. Model-Tiered Delegation | ✅ | Plan authored by orchestrator tier; implementation routed to implementation tier per tasks. |
| X. Ponytail | ✅ | Reuse `nextRng`/`rollDecimal`; the sporadic-only branch becomes the general non-primary branch — no new helper, no new module. Ponytail skill engaged during implementation; `/ponytail-debt` run after. |
| XI. Composable Extraction | ✅ | No resolver fork: `rollDeposit`/`expectedDeposit` are pure helpers called by the existing `rollFreshRemaining` path; `hitExtract`, `pickChannel`, `extract` untouched. No combat code anywhere. |
| XII. Frontend-Design Gate | n/a | No visual/interactive surface changes (data/engine only). |

## Project Structure

### Documentation (this feature)

```text
specs/058-vein-chance-rework/
├── spec.md              # Approved (commit 88448cf)
├── plan.md              # This file
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created by this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts            # VeinMaterialDef: rareFreq → presenceChance;
│                            #   retune 41 non-primary entries (secondary 90,
│                            #   in-between 70, sporadic carried over);
│                            #   validateMiningContent presence rules
├── engine/
│   └── mining/
│       └── veins.ts         # rollDeposit: presence roll for every
│                            #   non-primary; expectedDeposit: q = presenceChance/100
│                            #   for all non-primary; selectVein unchanged
└── (state/, ui/ — untouched)
tests/unit/
├── mining/veins.test.ts      # presence hit/miss, draw counts, expected formula
└── content/mining-content.test.ts  # presenceChance validation + retune checks
specs/025-gtnh-ore-deposits/contracts/vein-generation.md  # §2–§5 amendment
```

**Structure Decision**: existing four-layer layout; no new modules, no new
dependencies. The change is confined to the two files that already own the
vein model, plus the contract that binds them.

## Draw Accounting (FR-004 / FR-005)

`rollDeposit` iterates `vein.materials` in authored order. Per material:

| Material | Draws | Behaviour |
|---|---|---|
| `primary` | 1 (band only) | Always present; `rollDecimal` from `startMin` to `startMax`. No presence draw. |
| Non-primary (`secondary`, `in-between`, `sporadic`) | 1 presence draw, +1 band draw on hit | `nextRng` first; hit iff `value × 100 < presenceChance` (strict `<`, same boundary rule as today's sporadic check). On hit, band draw; on miss, no band draw and the material is **absent** from `remaining` (no key, not zero). |

`selectVein` is unchanged: exactly 1 draw, cumulative-weight walk in
authored array order, last vein as boundary fallback. A miss consumes one
fewer draw than a hit, so the PRNG stream position after a deposit depends
on the hit/miss pattern — deterministic for a given seed, not a bug.
`expectedDeposit` and `veinMaterialIds` draw 0, as today.

## `expectedDeposit` Formula (FR-007)

Per vein: spawn-weight share `p = spawnWeight / Σ spawnWeight`. Per material:

```
contribution = p × q × midpoint,   midpoint = (startMin + startMax) / 2
q = 1                              (primary)
q = presenceChance / 100           (every non-primary slot)
```

Contributions merge per `oreId` across veins. Zero PRNG draws. This feeds
`computeMineStockValue` and `robotFillRates` — both call sites stay
unchanged; only the values they read become presence-aware.

## Validation Rules (FR-008)

In `validateMiningContent`, replacing the current sporadic-only `rareFreq`
check (lines 1305–1315):

- Non-primary material: `presenceChance` must be present and within
  `(0, 100]` (strictly > 0, at most 100).
- Primary material: `presenceChance` must be absent; if present, validation
  fails.
- `rareFreq` is no longer a recognised field — removal from the type makes
  it a compile-time error for authored content.
- Existing invariants preserved: `spawnWeight > 0`, ≥ 1 material, ≥ 1
  primary, `oreId` resolves, `startMin > 0`, `startMin ≤ startMax`.

Retune (FR-009), data only:

- Secondary → `presenceChance: 90` (11 entries).
- In-between → `presenceChance: 70` (14 entries).
- Sporadic → each existing `rareFreq` value carried over unchanged:
  15 (3 entries: `gold` in `gold-body`, `vanadium-magnetite` in
  `magnetite-body`, `pollucite` in `mica-body`), 20 (11 entries),
  25 (2 entries). No exceptions beyond the carried-over values.
- `spawnWeight` and `startMin`/`startMax` bands unchanged.

## Test Strategy (CI-only)

Unit tests in `tests/unit/mining/veins.test.ts` and
`tests/unit/content/mining-content.test.ts`, updated to the new model
(the existing fixtures using `rareFreq` move to `presenceChance`):

1. **Presence, hit/miss** — seed rolls over a fixture vein with
   secondary/in-between/sporadic materials: primary present in 100% of
   deposits; each non-primary present at approximately its authored
   `presenceChance` (±10 pp over 100+ rolls, SC-001); a miss produces no
   key in `remaining`, not a zero.
2. **Draw accounting** — exact `rng.counter` deltas: primary 1; non-primary
   miss 1, hit 2; `selectVein` 1 (unchanged); `expectedDeposit` 0.
3. **Determinism** — same seed, same vein → identical `remaining` maps
   (SC-002).
4. **Expected-deposit formula** — each slot class contributes
   `p × q × midpoint` with `q = presenceChance / 100` for non-primary
   (previously presence 1 for secondary/in-between), merged per `oreId`
   across veins (SC-003).
5. **Validation** — rejects: non-primary missing `presenceChance`; 0 or
   > 100; primary carrying `presenceChance`; authored content passes with
   all 17 veins (4 tier-1 + 11 tier-2 + 2 tier-5) (SC-004).
6. **Authored retune** — every secondary is 90, every in-between is 70,
   every sporadic equals its pre-existing `rareFreq` (15/20/25).

No local test runs — CI only, per standing project rules. No screenshots.

## Risks / Non-Goals

- **PRNG stream shift**: deposits now consume a presence draw for
  secondary/in-between materials, so seeded sequences differ from before.
  This is intended (new model); determinism per seed is preserved.
- **Expected-value drop**: secondary/in-between contributions fall by 10%
  and 30% respectively. Stock quotes and robot fill rates will read lower
  — that is the point (they previously overstated yields).
- **Non-goals (FR-010 / FR-011)**: no change to extraction
  (`hitExtract`, `pickChannel`, `extract`), pickaxes, XP, research,
  market, or save format/version. No new mechanics, no UI change, no
  combat. Vein identity stays hidden as today. `veinMaterialIds` is
  unchanged (union of all materials regardless of presence chance).

## Open Questions for the Owner

None blocking. The spec's open item — whether secondary/in-between
defaults (90 / 70) should be per-vein exceptions beyond the carried-over
sporadic values — is pinned as "no exceptions" by this plan; any exception
would be a data-only change.
