# Mock Data Cheat Sheet (038)

Real game data shapes for mock content, extracted from `src/content/mining.ts` (read-only source of truth) and the current screens. Mocks inline their own copies of this data per direction; nothing here is shared as a visual asset between directions.

## Currencies and formatting

- Credits (cr) and Research Points (RP) are the two wallet currencies (top-bar chips).
- Compact notation: standard below 1000; short-scale suffixes K, M, B, T, Qa, Qi above (examples: "1.5K", "2M", "1T"). Bar resources render as "current / max" (example: "84 / 100").
- Backpack: starter capacity 100; upgrade +150 per level, base cost 75 cr, cost growth ×2.5, max level 20 (cap reaches 3,100).

## Ores (49 GTNH-style materials, sample per price band)

| Band (sell price) | Examples | Hardness/Density tier | Earliest pickaxe tier |
| ----------------- | -------- | --------------------- | --------------------- |
| 0.5-1 | Lignite, Coal, Chalcopyrite | 2 / 2 | 1 (Wooden) |
| 1-2 | Copper | 2 / 2 | 1 |
| 1-3 | Iron, Pyrite, Magnetite, Rock Salt, Lepidolite | 3 / 3 | 2 (Iron) |
| 2-6 | Cinnabar, Sulfur, Opal | 3 / 3 | 2 |
| 6-12 | Vanadium Magnetite, Ruby | 4 / 4 | 3 (Steel) |
| 40-80 | Redstone | 6 / 6 | 5 (Diamond) |
| 80-160 | Gold | 6 / 6 | 5 |

- Rarity scale (presentation only): common, uncommon, rare, epic, legendary, mythic. Ore rarity derives from authored price rank.

## Shafts (tier-grouped, 036)

| Shaft | Richness | Dominant ores | Unlock |
| ----- | -------- | ------------- | ------ |
| Surface Shafts | Surface | Copper, Chalcopyrite, Coal, Lignite | Free starter |
| Iron Shafts | Rich | Magnetite, Brown Limonite, Banded Iron | Earn 75 cr |
| Gold Shafts | Deep Rich | Gold, Redstone | Earn 2,500 cr |

- Vein example (Copper body): Chalcopyrite primary 65-90, Iron secondary 26-38, Pyrite in-between 13-21, Copper sporadic 6-12. Slot categories: primary, secondary, in-between, sporadic.
- Mine screen also shows: equipped pickaxe with durability, mining level and XP, resurvey action, shaft selector.

## Pickaxes (8 tiers, ladder with prereqs)

| Tier | Name | Yield/swing | Hits/swing | Durability | Repair cost | Recipe |
| ---- | ---- | ----------- | ---------- | ---------- | ----------- | ------ |
| 1 | Wooden | 1-2 | 1 | 200 | Lignite ×5 | starter (free) |
| 2 | Iron | 3-5 | 2 | 400 | Copper ×10, Coal ×5 | Chalcopyrite ×30, Coal ×15 |
| 3 | Steel | 8-12 | 3 | 600 | Iron ×15, Coal ×8 | Iron ×40, Coal ×25 |
| 4 | Tungsten | 14-20 | 4 | 800 | Magnetite ×15, Van. Magnetite ×8 | Magnetite ×40, Van. Magnetite ×20 |
| 5 | Diamond | 24-32 | 5 | 1,000 | Ruby ×15, Van. Magnetite ×15 | Ruby ×40, Van. Magnetite ×40 |
| 6 | Plasma | 40-52 | 6 | 1,200 | Gold ×12, Redstone ×12 | Gold ×30, Redstone ×30 |
| 7 | Quantum | 64-80 | 7 | 1,500 | Gold ×30, Redstone ×30 | Gold ×80, Redstone ×80 |
| 8 | Neutronium | 96-120 | 8 | 2,000 | Gold ×40, Redstone ×40 | Gold ×100, Redstone ×100 (research-gated) |

- Wear: 1 durability per player swing; auto-miners never wear. Worn band below 25% durability halves yield.
- Hardness/density thresholds render as words (HARDNESS_LABELS/DENSITY_LABELS), not raw codes.

## Auto-miners (Shop + automation grid)

| Unit | Swing interval | Cost | Pickaxe | Backpack base |
| ---- | -------------- | ---- | ------- | ------------- |
| Crawler Drone | 10 s | 50 cr | Wooden | 50 |
| Mining Bot | 6 s | 500 cr | Iron | 150 |
| Industrial Rig | 3 s | 6,000 cr | Steel | 400 |
| Quantum Array | 1.5 s | 100,000 cr | Quantum | 1,000 |

- Per-unit upgrades (Crawler example): Faster Drill (+15% speed/level, base 25 cr, ×2.5, max 5), Power Strike (+1 hit/level, base 50, max 3), Deep Scoop (+20% yield/level, base 75, max 3), Backpack (+25 cap/level, base 40, max 10).

## Furnace and bars

- Furnace levels: Basic (queue 1, speed ×1), Improved (queue 2, ×0.8, 500 cr), Industrial (queue 3, ×0.65, 5,000 cr).
- Recipes: 10-12 ore in, 1 bar out, 60-150 s. Gold and Redstone recipes are research-gated.
- Bars and sell prices: Copper 30, Iron 45, Magnetite 45, Cassiterite 45, Cinnabar 70, Sulfur 70, Ruby 130, Redstone 850, Gold 1,700.
- Furnace screen shows an icon flow (ore → bar), recipe chips, queue rows with progress.

## Market

- Prices re-roll per ore inside the authored [sellPriceMin, sellPriceMax] band on a 30-minute tick grid; the screen shows a countdown to the next update.
- Bars sell at their fixed price. Sell-all-bars action. Rows show held counts and estimated value.

## Research tree (5 nodes, RP costs)

| Node | Cost | Prereq | Effect |
| ---- | ---- | ------ | ------ |
| Efficient Mining | 25 RP | none | +25% extraction |
| Gold Smelting | 50 RP | Efficient Mining | unlocks Gold recipe |
| Deep Drilling | 60 RP | Efficient Mining | +50% extraction |
| Redstone Smelting | 80 RP | Gold Smelting | unlocks Redstone recipe |
| Neutronium Forging | 150 RP | Deep Drilling + Gold Smelting | unlocks Neutronium pickaxe |

- RP conversion: 10,000 cr per bundle converts to 25 RP (one click per bundle).

## Mining XP (036)

- RuneScape-style curve, display level cap 99; 1 XP per extracted ore unit on player swings only. Level 2 at 83 XP, level 99 at 13,034,431 XP. Mine screen shows a level toast and an XP-toward-next-level bar.

## App shell surfaces

- Top bar: brand mark + title, nav pills (Mine, Inventory, Equipment, Shop, Market, Furnace, Research), wallet chips (Credits, RP), gear button.
- Settings overlay: UI size presets (stage scale), Save to cloud (Telegram), Export save code, Import save code, Admin panel entry (dev gate), Reset progress (danger), Close.
- Dialogs: confirm (reset), export save code (textarea), import save code (textarea + error state).
- Admin (dev-only grant console): sections Currency, Ores, Equipment, Backpack, Robots, Shafts, each with grant buttons and a "Dev only" badge.

## Prestige

Not implemented: `src/engine/model.ts` carries only a "Tier 2+ prestige concern" comment. Mocks express the progression arc (broke miner to deeper shafts and automation) through research, shop, equipment, and shaft screens; no prestige panel.

## Current brand (for distinction checks, SC-004)

- App shells itself as "Infinity Miner" with a small curved-pickaxe SVG glyph, dark charcoal panels, gold/ember accents, Space Grotesk body plus a handwritten display face.