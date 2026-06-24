# Contract: Save Migration v6 → v7 (Deeper Shafts)

## Goal
Preserve player progress while introducing persisted shaft unlock state.

## Migration Inputs
- v6 envelope (inventory, credits, pickaxe, sites, market, rng)
- authored shaft list (starter + deeper)

## Migration Outputs
- v7 envelope with all v6 fields preserved
- new unlock state initialized:
  - starter shaft unlocked
  - deeper shafts locked by default unless mapped from existing progression evidence
- `activeShaftId` validated:
  - keep existing active if valid+unlocked
  - otherwise fallback to starter

## Preservation Guarantees
- No loss of credits/inventory/equipped tier/RNG/market tick state.
- Deterministic replay compatibility remains unchanged.
- Older saves continue through existing migration chain to v6 then v7.

## Failure Handling
- malformed/unknown envelope still falls back through existing safe-load boundary to fresh starter v7 state.
