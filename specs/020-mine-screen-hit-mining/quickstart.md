# Quickstart & Validation Guide: Mine Screen Overhaul & Hit-Based Mining (020)

## Prerequisites

```
npm install          # ensure deps
npm run typecheck    # must be green before starting
npm run test         # 75 green baseline
```

## Validating P1: Hit-Based Ore Breaking

### Unit tests (engine)

Run:
```
npx vitest run tests/unit/hitExtract.test.ts
```

Expected test coverage:
- **New block selection**: Single swing on a fresh site picks a block and sets `blockProgress.oreId`.
- **Hit accumulation**: Three consecutive swings with Rusty pickaxe (hitsPerSwing=1) on Iron Ore (densityTier=3, threshold=9) → `hitsLanded` reaches 3, no yield yet.
- **Block break — exact hits**: Swing that brings `hitsLanded` to threshold → `yields[oreId] > 0`, `blockProgress` resets to `null`.
- **Overshoot**: Pickaxe with `hitsPerSwing=5` on a block with `threshold=3` → block breaks on first swing (no carry-over).
- **Depleted guard**: `Σremaining = 0` → ctx returned unchanged, RNG not advanced.
- **RNG determinism**: Seed the RNG, replay 10 swings, assert byte-identical `yields` sequence (Constitution IV).
- **Save round-trip**: Serialize a `SiteState` with non-null `blockProgress`, deserialize, assert fields match.

### Migration test

Run:
```
npx vitest run tests/unit/migrate.test.ts
```

Expected:
- v8 → v9 migration sets `blockProgress: null` on all sites.
- `CURRENT_SAVE_VERSION` is `9`.

### Manual smoke check

1. `npm run dev`
2. Open the game. Click Mine several times.
3. Inventory counter does **not** increment on the first click. It increments when a block breaks.
4. For Copper, count clicks until ore appears — should be ~3 (densityTier 1 × 3).
5. For Iron Ore (if the vein has it), ~9 clicks.
6. Save the game (it autosaves), reload the page. Mine once. Verify the hit counter continues from where it left off (not reset to 0).

---

## Validating P2: Mine Screen Redesign (post design gate)

**Gate**: Run `/frontend-design` before any UI implementation. Only proceed to these checks after the gate has run and visual decisions are locked.

### Manual visual check

1. `npm run dev`
2. Mine screen loads. Confirm:
   - A hit progress indicator is visible (e.g., a bar or hit counter) showing current block progress.
   - The active pickaxe tier name is visible without navigating away.
   - The mine action area looks and feels like a striking/mining action.
3. Break a block (mine until ore drops). Confirm the progress indicator resets visibly and a float-pop appears (`+N ORE`).

### Regression check

Run full test suite:
```
npm run test
```
All 75+ tests must remain green. Pay special attention to:
- `tests/unit/resolver.test.ts` — resolver must still work end-to-end.
- `tests/smoke.test.ts` — combat-regex gate must still pass (no HP/attack/enemy words in UI).

---

## Key files to verify

| File | What changed |
|------|-------------|
| `src/content/mining.ts` | `PickaxeTier.hitsPerSwing`, `MiningTuning.hitsPerDensityTier` added |
| `src/engine/model.ts` | `SiteState.blockProgress` added |
| `src/engine/mining/stages/hitExtract.ts` | NEW stage |
| `src/engine/mining/resolver.ts` | `actionStages.swing` updated to `[ensureRegen, hitExtract]` |
| `src/engine/save/schema.ts` | `SerializedSiteState.blockProgress` added, `CURRENT_SAVE_VERSION = 9` |
| `src/engine/save/migrate.ts` | `migrateV8toV9` added |
| `src/ui/screens/MineScreen.tsx` | (P2) block progress wired to UI |
| `src/ui/components/SwingButton.tsx` | (P2) redesigned per design gate output |

---

## Acceptance scenario map

| Spec scenario | Test location |
|--------------|--------------|
| US1 §1 — no ore until block breaks | `hitExtract.test.ts` (accumulation without break) |
| US1 §2 — block breaks → ore + new block | `hitExtract.test.ts` (break trigger) |
| US1 §3 — dense ore = more swings | `hitExtract.test.ts` (threshold comparison) |
| US1 §4 — stronger pickaxe = fewer swings | `hitExtract.test.ts` (hitsPerSwing comparison) |
| US1 §5 — depleted vein regression | existing resolver tests; new depleted-guard test |
| FR-005 — block progress survives save/reload | `migrate.test.ts` + schema round-trip test |
| US2 §1-5 — UI visual scenarios | Manual check (post design gate) |
