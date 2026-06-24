# Contract: Mining Thresholds & Eligibility

## Purpose

Define deterministic mining allow/deny behavior using dual thresholds (hardness + density).

## Inputs

- Authored ore catalog (15 ores) with required hardness/density tiers
- Authored pickaxe ladder (7 tiers) with max hardness/density
- Equipped pickaxe id
- Active mine ore stock

## Behavioral Contract

1. Ore is mineable only if:
   - `pickaxe.maxHardnessTier >= ore.hardnessTier`
   - `pickaxe.maxDensityTier >= ore.densityTier`
2. If either condition fails, mining that ore is blocked.
3. Rusty pickaxe mines coal/tin only.
4. Mixed mine stock allows extracting eligible ores while keeping ineligible ores blocked.
5. Blocked attempt exposes missing requirement tier(s) in player-facing feedback.

## Invariants

- Eligibility decisions are deterministic for identical state/content.
- No mineability branch may bypass dual-threshold check.
- Mine 1 ore list is limited to ores intended for pickaxe tiers 1–2.
