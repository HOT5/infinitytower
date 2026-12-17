# Design Notes — Feature 026 UI Widening Gate (T002)

**Gate**: `/frontend-design` (Constitution XII / FR-011), run 2026-12-17 BEFORE
any UI edit. **Scope**: additive widening only (research R9) — the Charcoal
Forge idiom (charcoal panels, gold/ember accents, Excali display face) is
fixed; this feature changes N (17 shafts, 49 ore channels), not the design
language. Fixed 1280×720 viewport.

## Binding decisions

### D1 — Shaft selector: 4 → 17 items (MineScreen.tsx `.shaft-selector`)

- The shaft column (`.mine-screen__shaft-col`, 232px) **already scrolls**
  (`overflow-y: auto; min-height: 0`) — no structural change; a 17-item list
  scrolls within the fixed viewport. Single-column list idiom kept (a 232px
  column cannot carry two columns; grouping/vein icons were rejected as
  unrequested redesign — R9).
- **Compaction for headroom**: item padding `11px 13px → 8px 12px`, list gap
  `8px → 6px`. 17 items at ~52px + 6px gaps ≈ 970px of scroll depth instead
  of ~1250px; the unlock ladder (D1 order = data-model §2 content order)
  stays readable top-to-bottom.
- **Single-line clamp** on `.shaft-selector__name` and `.shaft-selector__meta`
  (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`) — GTNH
  vein names ("Kaolinite Zeolite Vein") and dominant-ore meta strings
  ("Rich · Basaltic Mineral Sand, Granitic Mineral Sand") are longer than the
  fantasy-era ones and must not wrap to multi-line cards. Item already has
  `overflow: hidden`; the clamp keeps every row exactly one height so scroll
  depth is predictable.
- Locked items keep the existing 0.5-opacity + unlockHint idiom (16 of 17
  shafts start locked — the selector's locked state is now the primary
  progression signal; no new visual treatment).

### D2 — Market rows: 15 → 49 (MarketPanel.tsx `.mkt-rows`)

- `.mkt-rows` **already has `overflow-y: auto; min-height: 0`** — 49 rows
  (~2.7k px) scroll inside the existing panel. **No CSS/JSX change.** Rows
  keep the rarity-border idiom (D4 feeds it).

### D3 — Inventory grid + undiscovered strip

- `.inv-grid` (`repeat(auto-fill, minmax(190px, 1fr))`) and
  `.inv-undiscovered__tiles` (`flex-wrap`) are already generic over N —
  **no change**. Undiscovered strip at 45+ silhouette tiles wraps within the
  strip; the existing hint sentence carries the count.

### D4 — Ore rarity bounds retune (`src/ui/components/rarity.ts`) — REQUIRED

`oreRarity` thresholds were tuned to the old fantasy price ladder
(Copper 0.5 … Palladium 85+). The new universe's price bands are exactly
six `priceMin` values — **0.5, 1, 2, 6, 40, 80** (research R8) — so the
bounds become a bijection onto the 6-step rarity scale, keeping every step
non-empty (the function's own ponytail note mandates retuning when prices
shift):

| priceMin band | rarity | channels |
|---|---|---|
| < 1 | common | Lignite, Coal, Chalcopyrite (0.5–1) |
| < 2 | uncommon | bulk H3 (1–3), Copper (1–2) |
| < 6 | rare | sporadic H3 (2–6): Cinnabar, Spodumene, … |
| < 40 | epic | H4 (6–12): Vanadium-Magnetite, Ruby |
| < 80 | legendary | Redstone (40–80) |
| ≥ 80 | mythic | Gold (80–160) |

Old bounds would leave rare/epic empty and demote Gold (80 < 85) to
legendary — unacceptable. Comments in `rarity.ts` updated to the new bands.

### D5 — Ore colors / icons (`oreColors.ts`, `OreIcon.tsx`)

- `OreIcon` falls back to `FALLBACK_COLORS` + generic rock art for unknown
  ids — correct idiom for the 41 Stone-band bulk materials (they ARE
  charcoal rock). `coal`, `copper`, `gold` keep their existing entries/art
  (ids survive the switch).
- **Add accent colors** (one entry each, same 3-tone shape) for the new
  universe's signature channels so the standout ores scan distinctly:
  `lignite` (dark brown), `chalcopyrite` (brassy yellow), `iron` (rust —
  same family as the retired `iron-ore`), `redstone` (red), `ruby`
  (crimson). All other GTNH materials take the fallback.
- Dead legacy entries (`tin`, `iron-ore`, `silver`, …) are **left in place**:
  unreachable after the content switch, pruning is cosmetic churn outside
  the additive-widening scope (R9). `OreIcon.tsx` art cases for dead ids
  likewise untouched — zero diff to that file.

### D6 — Screens verified generic (no diff expected)

`AdminScreen.tsx` iterates `content.oreTypes` / `content.mines`;
`App.tsx` top-3 ore chips and `OpsColumn` top-4 rows are intentional
generic slices; `VeinPanel` receives ≤4 ore rows per single-vein shaft.
No 15-ore/4-shaft hardcoding found anywhere in `src/ui/` (grep-verified).

## Out of scope (gate boundary)

- No grouping/filtering/search of the 17 shafts (unrequested redesign).
- No new icon art per GTNH material (fallback idiom covers it; per-material
  art is a future content pass if playtest demands).
- No changes to panel chrome, typography, palette — frozen Charcoal Forge idiom.