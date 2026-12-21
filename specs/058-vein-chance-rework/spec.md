# Feature Specification: Shaft Vein Hit / Drop Chances — Two-Stage Presence (Variant B)

**Feature Branch**: `HOT5/058-shaft-vein-hit`

**Created**: 2026-12-21

**Status**: Draft

**Input**: Owner-approved decision (variant B, two-stage chance model): (1) first pick a vein by `spawnWeight` via the existing `selectVein` (unchanged); (2) then every ore in the vein has a presence chance — a miss means the ore is absent entirely (not zero); (3) the primary ore is ALWAYS guaranteed present and never has a presence chance. Current state verified against `src/engine/mining/veins.ts` and `src/content/mining.ts`: `selectVein` is a cumulative-weight walk with exactly 1 PRNG draw; `rollDeposit` draws bands once for primary / secondary / in-between (always present) and draws a rare-check (`value × 100 < rareFreq`) for sporadic only, band draw only on hit; `expectedDeposit` uses presence probability 1 for non-sporadic and `rareFreq / 100` for sporadic. `VeinMaterialDef` carries `rareFreq` (sporadic only, ≤ 25 unless an adaptation note authors higher). Three pooled node types: tier-1 (4 veins), tier-2 (11 veins), tier-5 (2 veins). Specify only — no code, no plan, no tasks.

## Background

Today only sporadic materials are probabilistic. Secondary and in-between materials are always present, so every deposit of a given vein has the same material set — only amounts vary. That makes veins predictable and wastes the slot distinction: a "secondary" ore that always appears is just a smaller primary.

Variant B makes every non-primary material probabilistic: the vein is picked first (stage 1), then each non-primary material independently rolls for presence (stage 2). A miss removes the ore from the deposit entirely. The primary ore remains the guaranteed body of the vein — a vein always has at least one ore, and it is always its primary.

## User Scenarios & Testing

### User Story 1 — Non-primary ores can be absent (Priority: P1)

A player surveying a shaft gets a deposit whose primary ore is always present, but secondary, in-between, and sporadic ores may each be missing. Two deposits of the same vein can differ in which ores they contain, not just in amounts.

**Why this priority**: This is the core behaviour change. Everything else (retune, validation, expectations) follows from it.

**Independent Test**: Seed the RNG, roll deposits for a vein with non-primary materials, and verify: every deposit contains the primary; each non-primary appears at approximately its authored presence chance; a miss produces no entry for that ore (not a zero).

**Acceptance Scenarios**:

1. **Given** a vein with a primary material, **When** a deposit is rolled, **Then** the primary is present in every deposit, with an amount drawn from its band.
2. **Given** a vein with a secondary material at presence chance 90, **When** deposits are rolled many times, **Then** the secondary is present in approximately 90% of deposits and absent (no entry) in the rest.
3. **Given** a vein with an in-between material at presence chance 70, **When** deposits are rolled many times, **Then** the material is present in approximately 70% of deposits and absent in the rest.
4. **Given** a vein with a sporadic material, **When** deposits are rolled many times, **Then** the material is present at its authored presence chance (15–25) and absent otherwise.
5. **Given** the same seed, **When** the same vein's deposit is rolled twice, **Then** both runs produce identical compositions (determinism — presence rolls are threaded through the seeded PRNG, never `Math.random()`).
6. **Given** a deposit where a non-primary material missed, **When** the deposit is inspected, **Then** the material is absent from `remaining` entirely — it is not present with a zero amount.

---

### User Story 2 — Presence chance is one unified field (Priority: P1)

All non-primary materials declare their presence chance through a single field, `presenceChance`. The sporadic-only `rareFreq` field is retired. A primary material carries no presence chance at all.

**Why this priority**: One field means one rule in `rollDeposit`, one rule in `expectedDeposit`, and one validation rule — no sporadic special case. This is the seam the plan builds on.

**Independent Test**: Inspect authored content: every non-primary material has exactly one `presenceChance` in (0, 100]; no primary has one; no `rareFreq` remains anywhere.

**Acceptance Scenarios**:

1. **Given** a secondary, in-between, or sporadic material, **When** content is authored, **Then** it declares `presenceChance` (percent, 0 < value ≤ 100) and nothing else probabilistic.
2. **Given** a primary material, **When** content is authored, **Then** it has no `presenceChance` (and no `rareFreq`).
3. **Given** a sporadic material, **When** content is authored, **Then** its presence chance is expressed as `presenceChance`, identical in form to other slots — sporadic differs only by its lower authored default range (15–25).
4. **Given** authored content with `rareFreq` anywhere, **When** content validation runs, **Then** validation fails (the field no longer exists in the type).

---

### User Story 3 — Expectations reflect presence (Priority: P1)

Stock-quote and robot fill-rate calculations (`expectedDeposit`) must account for the chance that a non-primary material is absent, not just its amount band. A material with presence chance 90 contributes 90% of its midpoint, not 100%.

**Why this priority**: `expectedDeposit` feeds `computeMineStockValue` and `robotFillRates`. If it assumed non-primary materials always present, stock values and robot weights would overstate what a shaft actually yields.

**Independent Test**: Compute `expectedDeposit` for a node type with known presence chances and verify each material's contribution equals `spawnWeightShare × (presenceChance / 100) × midpoint` (primary: presence probability 1).

**Acceptance Scenarios**:

1. **Given** a secondary material at presence chance 90 in a vein with spawn-weight share *p*, **When** `expectedDeposit` is computed, **Then** its contribution is `p × 0.9 × midpoint`.
2. **Given** a primary material, **When** `expectedDeposit` is computed, **Then** its contribution is `p × 1 × midpoint` (unchanged).
3. **Given** a sporadic material at presence chance 20, **When** `expectedDeposit` is computed, **Then** its contribution is `p × 0.2 × midpoint` (same formula as any other non-primary slot).
4. **Given** any node type, **When** `expectedDeposit` is computed, **Then** no PRNG draws are consumed (0 draws, as today).

---

### User Story 4 — Authored presence chances are balanced per slot (Priority: P2)

Presence chances follow per-slot defaults so veins feel consistent: secondary mostly present, in-between often present, sporadic rare. Per-vein exceptions are justified in the content retune (e.g. gold in the Gold vein stays rare).

**Why this priority**: The defaults are the balance of the feature. They are data, not engine logic, so they can be retuned without touching the resolver.

**Independent Test**: Inspect authored content against the retune table in FR-008; every non-primary material matches its slot default or a listed exception.

**Acceptance Scenarios**:

1. **Given** the authored content after this feature, **When** a secondary material is inspected, **Then** its `presenceChance` is 90 unless listed as an exception.
2. **Given** the authored content after this feature, **When** an in-between material is inspected, **Then** its `presenceChance` is 70 unless listed as an exception.
3. **Given** the authored content after this feature, **When** a sporadic material is inspected, **Then** its `presenceChance` is its pre-existing `rareFreq` value (15, 20, or 25) — i.e. sporadic values are carried over unchanged, not re-rolled.
4. **Given** the Gold vein (`gold-body`), **When** its sporadic gold is inspected, **Then** its presence chance is 15 (the rarest tier), preserved from today.

---

### Edge Cases

- A vein's primary material is always present, so a deposit is never empty. (Veins require ≥ 1 primary — existing invariant.)
- A non-primary material that misses is absent from `remaining`, not zero — matching the pre-existing subset convention for sporadic misses.
- Presence rolls are per material, in authored order, and independent: a miss on one material does not change the draw sequence for the next except by consuming its own draw (see draw accounting in FR-004).
- `selectVein` is unchanged: still exactly 1 PRNG draw, cumulative-weight walk in authored array order.
- A save from before this feature loads cleanly: deposits are runtime-generated state (`remaining` maps hold already-rolled amounts, not presence-chance state), so no save version bump and no migration are needed. New deposits rolled after the change use the new presence model; already-saved `remaining` amounts are untouched.
- Extraction (`hitExtract`, `pickChannel`, `extract`), pickaxes, XP, research, and the save format are unchanged. A deposit with fewer materials simply offers fewer channels.

## Requirements

### Functional Requirements

#### Content model

- **FR-001**: `VeinMaterialDef` gains a single presence field, `presenceChance?: number` (percent, native bounded tuning ratio, same convention as today's `rareFreq`). It is REQUIRED on every non-primary material (`secondary`, `in-between`, `sporadic`) and FORBIDDEN on `primary` materials. `rareFreq` is removed from the type entirely.
- **FR-002**: `presenceChance` must be within (0, 100] — strictly greater than 0, at most 100. A value of 0 would mean "never present", which is equivalent to removing the material; a value above 100 is meaningless. (Percent, not a 0–1 fraction, to keep the existing authored convention and validation precedent.)
- **FR-003**: `slot` semantics are restated: `primary` = dominant body, always present, ≥ 1 per vein; `secondary` / `in-between` / `sporadic` = non-primary shares gated by `presenceChance`. The slot categories are retained (they drive the retune defaults); the probabilistic gate is now uniform across all three.

#### Deposit generation (`rollDeposit`)

- **FR-004**: `rollDeposit` processes materials in authored order. Per material:
  - **Primary**: exactly **1 draw** — a Decimal band draw (`rollDecimal` from `startMin` to `startMax`). No presence draw.
  - **Non-primary**: exactly **1 presence draw** first (`nextRng`). Hit iff `value × 100 < presenceChance`. On hit, exactly **1 band draw** (total 2 draws for the material). On miss, no band draw (total 1 draw for the material) and the material is ABSENT from `remaining` (not zero).
  - The presence comparison uses strict `<` against `presenceChance`, matching today's sporadic `value × 100 < rareFreq` rule.
  - Draws are threaded through the seeded PRNG in order; the sequence is deterministic for a given seed. (A miss consumes one fewer draw than a hit, so the PRNG stream position after a deposit depends on the hit/miss pattern — this is fine and deterministic; it is not a bug.)
- **FR-005**: `selectVein` is unchanged: exactly 1 draw, cumulative-weight walk in authored array order, last vein as boundary fallback. Vein picking remains stage 1; presence rolls remain stage 2.
- **FR-006**: `rollDeposit` returns the same shape as today: `{ remaining: Record<string, Decimal>, rng: RngState }`. Absent materials have no key in `remaining`.

#### Expectations (`expectedDeposit`)

- **FR-007**: `expectedDeposit` uses presence probability `q` = 1 for primary, `presenceChance / 100` for every non-primary slot (not only sporadic). Per material: contribution = `spawnWeightShare × q × midpoint`, merged per `oreId` across veins. Zero PRNG draws, as today. This keeps `computeMineStockValue` and `robotFillRates` consistent with actual deposit generation.

#### Validation (`validateMiningContent`)

- **FR-008**: Validation rules, replacing the current sporadic-only `rareFreq` check:
  - Non-primary material: `presenceChance` must be present and within (0, 100].
  - Primary material: `presenceChance` must be absent; if present, validation fails.
  - `rareFreq` is no longer a recognised field (removal from the type makes it a compile-time error for authored content).
  - Existing invariants preserved: `spawnWeight > 0`, ≥ 1 material, ≥ 1 primary, `oreId` resolves, `startMin > 0`, `startMin ≤ startMax`.
- **FR-009**: The authored content retune (data only, `src/content/mining.ts`):
  - Slot defaults: `secondary` → 90, `in-between` → 70, `sporadic` → keep each existing `rareFreq` value unchanged (all are already 15, 20, or 25; sporadic stays in the 15–25 band).
  - Exceptions: none beyond the carried-over sporadic values. In particular, gold in `gold-body` keeps 15 (rarest tier, tier-5 flagship), `vanadium-magnetite` in `magnetite-body` keeps 15, and `pollucite` in `mica-body` keeps 15 — all preserved from today.
  - `spawnWeight` values and `startMin` / `startMax` bands are unchanged. No vein is added, removed, or renamed.

#### Non-goals / unchanged

- **FR-010**: No change to extraction (`hitExtract`, `pickChannel`, `extract`), pickaxes, XP, research, market, or save format / version. No save migration is required (see Edge Cases).
- **FR-011**: No new mechanics, no UI change, no combat. Vein identity stays hidden as today.
- **FR-012**: `veinMaterialIds` is unchanged (union of all materials across the vein set, regardless of presence chance — it defines what channels a node type *can* yield, not what a single deposit contains).

### Key Entities

- **VeinMaterialDef**: gains `presenceChance?: number` (required for non-primary, forbidden for primary); `rareFreq` removed.
- **VeinDef**: unchanged shape (id, displayName, spawnWeight, materials).
- **Deposit** (`remaining` map): runtime-generated per deposit; a material with a missed presence roll has no entry.

## Success Criteria

- **SC-001**: Across 100+ seeded rolls of a vein with non-primary materials, each non-primary material appears in approximately its authored `presenceChance` percent of deposits (±10 percentage points), and the primary appears in 100%.
- **SC-002**: Given the same seed, two runs of `rollDeposit` produce identical `remaining` maps (zero divergence).
- **SC-003**: `expectedDeposit` matches the FR-007 formula for every slot class, including secondary and in-between (previously treated as presence 1).
- **SC-004**: Content validation rejects: a non-primary material missing `presenceChance`; a `presenceChance` of 0 or above 100; a primary carrying `presenceChance`. All 17 authored veins (4 tier-1 + 11 tier-2 + 2 tier-5) pass validation with the retuned values.
- **SC-005**: A save written before this feature loads without error and mines normally; no save version bump.
- **SC-006**: Verification is CI-only (unit tests for draw accounting, presence hit/miss, expected-deposit formula, and validation). No local test runs; no screenshots.

## Assumptions

- **Percent, not fraction**: `presenceChance` is a percent in (0, 100], matching the existing `rareFreq` convention. Justification: keeps authored data readable ("90" not "0.9") and preserves the existing validation precedent; converting the codebase to fractions would be a gratuitous change.
- **Unify, don't rename**: `rareFreq` is replaced by `presenceChance` rather than kept alongside. Justification: two fields for the same concept would invite drift; sporadic is now distinguished only by its default range, not by a separate mechanism.
- **Defaults, not per-vein tuning**: secondary 90 / in-between 70 / sporadic carried-over 15–25. Justification: uniform defaults keep the retune auditable and leave per-vein exceptions to the one already-justified case (gold). If balance feels off, these are data-only retunes.
- **Strict `<` hit test**: presence hit iff `value × 100 < presenceChance`. Justification: identical to today's sporadic rule; no reason to change the boundary semantics.
- **No save version bump**: presence chances are runtime generation parameters, not persisted state. Saves store rolled `remaining` amounts only.
- **Verification is CI-only** (unit tests + CI gates), per standing project rules.

## Open Questions

- None blocking. One item for the owner, recorded here so the plan can pin it: whether secondary/in-between defaults (90 / 70) should be per-vein exceptions anywhere beyond the carried-over sporadic values — the spec's default is "no exceptions", and any exception would be a data-only change.
