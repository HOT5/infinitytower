# Contract: OreIcon component + palette map (public surface — UNCHANGED)

FR-008: the component's public contract stays identical, so every consumer
keeps working with no edits.

## Component

```tsx
OreIcon({ oreId: string, size?: number }) → <svg>
```

- Props: `oreId` (ore id string), `size` (px, default 16). Unchanged.
- Output: `<svg className="ore-icon" width={size} height={size}
  viewBox="0 0 24 24" aria-hidden="true">` — three rock-body paths
  (`ROCK_BODY`/`ROCK_LIGHT`/`ROCK_SHADE`) followed by the per-ore motif.
- Behaviour contract:
  - **49 current ids** → dedicated motif + curated palette (never the
    fallback).
  - **Unknown / future ids** → generic single-vein fallback motif +
    `FALLBACK_COLORS` (graceful degradation retained).
  - **Legacy dead keys** (`iron-ore`, `tin`, …, `voidstone`) → still resolve
    to their existing art/palette harmlessly; `iron` renders the same art as
    `iron-ore`.

## Consumers (verified — no consumer edits in this feature)

| Component | Sizes used |
|---|---|
| `src/ui/App.tsx` | 20 |
| `src/ui/components/VeinPanel.tsx` | 46 |
| `src/ui/components/Inventory.tsx` | 56 / 36 / 28 |
| `src/ui/components/MarketPanel.tsx` | 40 |
| `src/ui/components/OpsColumn.tsx` | 26 |
| `src/ui/components/SwingButton.tsx` | 30 |
| `src/ui/screens/AdminScreen.tsx` | 16 |

## Palette map

```ts
ORE_COLORS: Record<string, [string, string, string]> // [light, mid, deep]
FALLBACK_COLORS: [string, string, string]            // exported unchanged
```

Same key space as the component; additive changes only (plus the coal value
update). No export/import signature changes.