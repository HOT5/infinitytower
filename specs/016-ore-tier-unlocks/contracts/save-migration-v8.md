# Contract: Save Migration v7 → v8 (Ore Thresholds + Refresh Economy)

## Goal

Preserve player progression while adding ore-threshold progression and refresh-economy state.

## Migration Inputs

- v7 save envelope (`rng`, `mine`, `market`, `lastTick`)
- Authored v8 content (ore/pickaxe/mine refresh definitions)

## Migration Outputs

- v8 envelope with previous economic/progression state preserved
- New progression fields initialized safely:
  - `ownedPickaxeIds` includes starter + currently equipped tier
  - refresh/depletion helper fields initialized from current mine stock

## Preservation Guarantees

- Preserve: credits, inventory balances, equipped pickaxe, unlocked shafts, active shaft, RNG state, market state.
- No silent data loss for valid v7 saves.
- Deterministic replay behavior remains stable for unchanged action sequences.

## Failure Handling

- Malformed/unknown payload follows existing safe-load fallback (fresh v8 state).
- Migration must be idempotent at v8 (no-op when already v8).
