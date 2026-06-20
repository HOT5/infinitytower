# Quickstart: Dynamic Enemy System

## Prerequisites

- Node dependencies installed with `npm install`.
- Work on branch `005-dynamic-enemy-system`.
- Read [spec.md](./spec.md), [plan.md](./plan.md), and the contracts in [contracts/](./contracts/).

## Validation Commands

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

## Scenario 1: Generated Roster Bounds

1. Start a fresh save.
2. Open Floor 0 / Zone 1.
3. Confirm the current run's enemy count is within the zone preview's quantity range.
4. Fight through the roster.
5. Confirm defeated + remaining equals the generated roster count throughout the run.
6. Confirm the zone clears only after the final generated enemy is defeated.

**Expected outcome**: Every generated roster obeys the zone's min-max quantity and contains only eligible predefined enemy types.

## Scenario 2: Stat and Reward Bounds

1. Preview a zone with multiple eligible enemy ranges.
2. Start a run in that zone.
3. For each generated enemy, compare resolved HP, Attack, Defence, XP reward, and Spirit Stone reward with the previewed ranges for that enemy type.
4. Defeat each enemy and observe granted rewards.

**Expected outcome**: All resolved stats and rewards are within inclusive min-max bounds. Exact ranges produce fixed values.

## Scenario 3: Reload Stability

1. Start a dynamic zone run.
2. Record the active roster, current enemy, enemy HP, and pending rewards.
3. Export the save or reload the app.
4. Load the same save.
5. Compare the active run values.
6. Defeat the current enemy after reload.

**Expected outcome**: The same roster/current enemy/enemy HP/pending reward outcome is restored; defeating the enemy grants the preexisting reward, not a reroll.

## Scenario 4: Deliberate Zone Switching

1. Start an unlocked zone run and record its roster.
2. Select a different unlocked zone.
3. Confirm the old run is abandoned and the selected zone gets a new generated roster.
4. Return to the original zone later.

**Expected outcome**: Deliberate zone selection starts a new run for the selected zone; rerolls are controlled by player action, not incidental UI/navigation.

## Scenario 5: Migration from v2 Save

1. Prepare a v2 save with non-zero Spirit Stones, level/XP, attributes, current floor/zone, cleared zones, and lifetime counters.
2. Load it through the v3 migration pipeline.
3. Inspect migrated state.

**Expected outcome**: Player progress is preserved, save version becomes v3, RNG state exists, and `activeRun` is valid for the saved floor/zone. If the old active enemy cannot be mapped exactly, the player is placed into a valid encounter in that same floor/zone.

## Scenario 6: Content Validation

1. Temporarily author invalid dynamic content in a test fixture: empty enemy pool, inverted quantity range, inverted stat range, invalid reward range, unknown enemy type, or non-positive combat value.
2. Run the validation unit tests or start dev mode with the fixture.

**Expected outcome**: Validation reports clear authoring problems before play can reach the invalid zone.

## Scenario 7: Preview Accuracy

1. Open the Tower screen.
2. Preview several locked and unlocked zones.
3. Confirm each preview shows possible enemy count, per-enemy stat ranges, and reward ranges.
4. Start an unlocked zone run and compare generated values to preview.

**Expected outcome**: Previewed ranges never contradict generated combat values. Locked zones remain previewable but non-selectable.

## Focused Test Targets

Use these while implementing individual slices:

```powershell
npx vitest run tests/unit/rng.test.ts
npx vitest run tests/unit/encounters.test.ts
npx vitest run tests/unit/validate.test.ts
npx vitest run tests/unit/migrate.test.ts
npx vitest run tests/unit/preview.test.ts
npx vitest run tests/unit/actions.test.ts tests/unit/progression.test.ts
```

## Implementation Notes

- Phase 1 setup adds reusable test fixture helpers in `tests/unit/fixtures/` and a temporary
	`src/content/enemies.ts` boundary. The placeholder exists only until the dynamic content model
	lands in the foundational phase.

## Completion Gate

The feature is ready only when:

- All functional requirements in [spec.md](./spec.md) are covered by tests or quickstart checks.
- `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` pass.
- v2 saves migrate to v3 without losing progress.
- Active generated runs are stable across serialize/deserialize/reconcile.
- Obsidian vault notes are updated per Constitution VIII.
