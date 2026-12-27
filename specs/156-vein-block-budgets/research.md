# Research: Vein Block Budgets x5 (156)

Phase 0 for [plan.md](./plan.md). All unknowns resolved; no NEEDS CLARIFICATION remains.

## D1 — Where the x5 lives

**Decision**: scale inside `layerBlockBudget` in `src/content/veins.ts:181-183` — one line:
`5 * (Math.ceil(mix.size / 8) + mix.density)`.

**Rationale**: `layerBlockBudget` is the single reader of the budget (engine `freshCell` at
`src/engine/vein.ts:26`, the validator rule, and every test fixture all call it). One line here
propagates to fresh fields, v1 migrations, and tests with zero other source edits. Spec Assumptions
fix x5 as the owner's decision — no per-mix or configurable knob.

**Alternatives considered**:
- A `tuning.scaleBudget` constant — rejected: config for a value that never changes (ponytail
  ladder rung 1; spec Assumptions explicitly forbids a new knob).
- Editing all 21 mix entries by hand — rejected: 21 hand-authored numbers invite drift and the
  validator's `< 3` rule would then guard hand-copied values instead of the formula.

## D2 — No save migration (FR-002 verified at plan time)

**Decision**: no migration, no version bump. Verified against the save module, not assumed:

- `VEIN_SAVE_VERSION = 2` (`src/engine/save/schema.ts:22`) — shape untouched by this feature.
- `deserializeVeinCell` (`schema.ts:381-403`) validates remainders only as `>= 0` — there is no
  budget upper bound, so old saves (per-layer remainders <= 11) load silently under the new
  budgets (>= 15).
- v1 path: `loadVeinGame` (`storage.ts:220-221`) routes version-1 to `migrateVeinV1ToV2`
  (`migrate.ts:369-383`), which validates the old cells then regenerates the field via
  `generateVeinField(content)` — migrated cells automatically get the scaled budgets (FR-003).
- Loader fallback (malformed -> fresh + one console warning) is untouched.

## D3 — Validator `< 3` rule becomes unreachable from valid data

**Finding**: with `5 * (ceil(size/8) + density)`, positive-integer `size` and `density > 0` give
budget >= 5 * (1 + epsilon) > 5 — the `layerBlockBudget(mix) < 3` rule (`veins.ts:200-202`) can
never fire on valid authoring data. The minimum legitimate per-layer budget is 15 (Diamond).

**Decision**: keep the rule unchanged (FR-004 forbids relaxing validator rules; it stays a
defensive guard). Update the mutation test (`content.test.ts:324-329`) so it still exercises the
rule: mutate density to `-1` (budget 0 < 3 fires; the joined output also contains
"density must be > 0", and the `toContain` assertion still passes). One-line test edit.

**Alternative considered**: deleting the mutation case — rejected: drops coverage of a rule that
still exists in the validator.

## D4 — Test sweep inventory (FR-005)

Repo-wide grep for `layerBlockBudget`, `CONTRACT_TOTALS`, and old-total literals. Result:

| File | Coupling | Action |
|------|----------|--------|
| `tests/unit/vein/content.test.ts` | `CONTRACT_TOTALS` (122-144), formula assertion (209-213), title (215), named constants 11/3 (221-222), budget-<3 mutation (324-329) | rewrite to x5 semantics (D3 for the mutation) |
| `tests/unit/vein/engine.test.ts` | line 489 hardcodes `remainders[1]` `"7"` (Coal budget-derived: 9 - 2) | update to `"45"` — Coal budget 45 means layer 0 does not exhaust within 10 strikes (plan.md item 7 supersedes; NOT "43") |
| `tests/unit/vein/engine.test.ts` | fixtures at 22, 167-172, 308-310, 557-559 derive from `layerBlockBudget`; manual remainders `[1,1,1,1]` at 295, 540 | auto-adapt / unaffected — confirm only |
| `tests/unit/mining/vein-save.test.ts` | budget assertions (215, 268) derive from `layerBlockBudget`; `v1EnvelopeBytes` fixture `"3 + density"` (66) is a historical-shape payload discarded at migration | auto-adapt / leave fixture as-is (it represents an old save) — confirm only |
| smoke tests (`tests/smoke/*`) | no vein-budget coupling found | none |
| `designs/*.html` | standalone mockups, not built | none |

Engine and UI source: zero edits — `freshCell` reads the formula dynamically.