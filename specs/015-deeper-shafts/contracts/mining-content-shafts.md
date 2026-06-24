# Contract: Mining Content Extensions for Deeper Shafts

## Purpose
Specify authored content requirements for deeper shafts and richer veins.

## Content Shape (additive)

- Extend mine/shaft content with:
  - unlock rule metadata
  - selector summary metadata (`richnessTier`, dominant ores)
  - additional deeper shaft node mappings

## Required Guarantees

1. At least two deeper shafts are authored beyond starter.
2. Every shaft has >=1 node type with explicit `regenMix`.
3. Deeper shaft expected value is higher than starter from authored bounds/prices only.
4. No hidden runtime multiplier may modify “depth richness.”
5. Dominant ore ids referenced by summaries must exist in `oreTypes`.

## Validation Rules

- Shaft ids unique.
- Node type references valid.
- Unlock rules valid and evaluable.
- Summary metadata complete for all shafts.
