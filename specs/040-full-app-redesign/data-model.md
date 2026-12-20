# Phase 1 Data Model: Mock Snapshot State + Design Tokens

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20 | **Revised**: 2026-12-20 — revision 2 (one-scroll-canvas)

The mocks have no runtime data model — every number is a static string baked
into the canvas page. This file is the single source for those values. Every
value traces to `src/content/mining.ts` (FR-008); display formatting follows
`src/lib/format.ts` compact notation. Revision 2: §1 values are
structure-independent and carry over **unchanged** from v1 — only the per-page
headings became per-section headings (the canvas is one page, `index.html`).

## §1 Snapshot state ("early-to-mid game, 420 cr in hand")

Consistency derivation (research R6): shaft unlock rules check the **current
credits balance** (`src/state/store.ts:160`), research conversion costs 10,000 cr
per 25 RP bundle (`tuning.researchConversion`). Lifetime earned ≈ 30,420 cr
(three conversions + current balance); current balance 420.

### Wallet and progression (sticky status strip, canvas header)

| Field | Value | Source |
|-------|-------|--------|
| Credits (current balance) | `420` | compact notation, cyan glow counter |
| Research points | `50` | violet glow counter; 75 earned (3 × 25 RP bundles), 25 spent on Efficient Mining |
| Backpack headroom | `95 / 100` | `tuning.backpackStarterCapacity` = 100; inventory sums to 95 (§1.3) |
| Mining level | `2` | `miningXp` 120 → level 2 (threshold 83), into-level 37, next threshold 174 (`src/engine/mining/xp.ts` curve) |
| Mining XP | `120` | 1 XP per extracted unit (`tuning.miningXpPerUnit`), player swings only |

### `#mine` section (canvas top)

| Field | Value | Source |
|-------|-------|--------|
| Active shaft | Surface Shafts (`tier-1`) | `tuning.starterMineId` |
| Shaft chips | Surface (active) · Iron Shafts (unlocked, 75 ≤ 420) · Gold Shafts (locked, hint "Earn 2500 cr to unlock") | `mines[*].unlockRule` thresholds 75 / 2500 vs balance 420 |
| Current vein | Copper body (`copper-body`, tier-1 pool) | `nodeTypes[tier-1-veins].veins` |
| Ore channel rows | Chalcopyrite (primary) `72 / 78` · Iron (secondary) `30 / 32` · Pyrite (in-between) `16 / 17` · Copper (sporadic) `0 / 9` | vein material bands `startMin–startMax` (65–90, 26–38, 13–21, 6–12); midpoints rounded |
| Vein total (ring gauge) | `118 / 136` ≈ 87% full | sum of channel remainders / sum of midpoints |
| Block-hit progress | block density 2 → hits needed `2 × 3 = 6` (`hitsPerDensityTier`); Iron Pickaxe delivers 2 hits/swing → 3 swings per block; current block `4 / 6` hits | resolver hit model (020) |
| Equipped pickaxe | Iron Pickaxe (tier 2), durability `240 / 400`, hits/swing 2, yield 3–5 | `pickaxes[iron]` |
| Resurvey | available (button, cyan outline) | UI action |
| Ops summaries (below action, narrow) | top haul rows (Iron 41, Copper 24, Coal 30) · next pickaxe: Steel Pickaxe, materials Iron `41 / 40` ✓ Coal `30 / 25` ✓ (craftable) · rig status: Crawler Drone mining, backpack `12 / 50` | §1.3, §1.4 |

### `#haul` section (stacked blocks: Ore carry → Bars → Backpack)

| Field | Value | Source |
|-------|-------|--------|
| Ore carry block rows | Copper `24` @ `1.6` · Iron `41` @ `2.4` · Coal `30` @ `0.8` | prices inside `sellPriceMin/Max` bands (copper 1–2, iron 1–3, coal 0.5–1); band + per-unit value detail via `<details>` tap-open (R16), never hover |
| Sell controls | per-row Sell 1 / Sell all; "Sell all" total `160.8` cr (24×1.6 + 41×2.4 + 30×0.8 = 38.4 + 98.4 + 24) | computed from rows above |
| Bars block rows | Copper Bar `3` @ flat `30` · Iron Bar `1` @ flat `45` | `bars[*].sellPrice` (flat, no market walk) |
| Backpack block | Backpack `95 / 100` (5 free) · capacity upgrade row "Backpack Capacity +150 — 75 cr" (level 0, `backpackUpgrades[0]`) · robot backpack: Crawler Drone `12 / 50` (`baseBackpackCapacity`) with its held ores listed | 023/024 content |

### `#tools` section (stacked blocks: Pickaxes above Rigs)

| Field | Value | Source |
|-------|-------|--------|
| Pickaxes block — equipped | Iron Pickaxe hero card: durability `240 / 400`, Repair control (cost Copper `10` + Coal `5` — held: Copper 24, Coal 30 ✓), yield 3–5, 2 hits/swing | `pickaxes[iron].repairCost` |
| Craft preview (next tier) | Steel Pickaxe: recipe Iron `40` + Coal `25`; have/need `41 / 40` ✓ and `30 / 25` ✓ → Craft enabled | `pickaxes[steel].recipe` |
| Ladder | Tier 1 Wooden (owned, `200/200`), Tier 2 Iron (equipped), Tier 3 Steel (craftable), Tiers 4–7 locked by prereq chain ("Requires … Pickaxe"), Tier 8 Neutronium hidden (research-gated, `neutronium-forging` not researched) | `pickaxes[*].prereqTierId`; 030 gating |
| Rigs block — owned | Crawler Drone: shaft assignment Surface, status "Mining", backpack `12 / 50`; upgrade rows Faster Drill `lv 1/5` next `62.5` cr (25 × 2.5¹), Power Strike `0/3` `50` cr, Deep Scoop `0/3` `75` cr, Backpack `0/10` `40` cr | `autoMiners[crawler].upgrades` (costGrowth 2.5) |
| Rigs block — purchase rows | Mining Bot `500` cr (prereq Crawler owned ✓, balance 420 → "Need 500" disabled state) · Industrial Rig locked "Requires Mining Bot" `6000` cr · Quantum Array locked "Requires Industrial Rig" `100K` | `autoMiners[*]` |

### `#furnace` section

| Field | Value | Source |
|-------|-------|--------|
| Tier header | Basic Furnace (rung 1/3), queue `1 / 1` | `furnaceLevels[basic]` |
| Running batch | Copper → Copper Bar, `23s` remaining of `60s`, progress bar | `smeltRecipes[smelt-copper]` (durationMs 60,000) |
| Recipe rows (icon flow) | Copper `10 → 1 bar, 60s` · Iron `12 → 1, 90s` · Magnetite `12 → 1, 90s` · Cassiterite `12 → 1, 90s` · Cinnabar `10 → 1, 120s` · Sulfur `10 → 1, 120s` · Ruby `10 → 1, 150s` | `smeltRecipes` (all `iconFlow: true`) |
| Research-locked rows | Gold — locked, "Requires Gold Smelting research" · Redstone — locked, "Requires Redstone Smelting research" | 030 gating (`gold-smelting` / `redstone-smelting` not researched) |
| Upgrade control | Improved Furnace `500` cr (balance 420 → disabled "Need 500"); ladder rungs Basic / Improved / Industrial shown as sequential numerals 1–3 | `furnaceLevels[*].upgradeCost` |

### `#research` section

| Field | Value | Source |
|-------|-------|--------|
| RP balance | `50` (violet) | §1 |
| Conversion row | `10,000 cr → 25 RP`; disabled at balance 420 with direction "Sell ore in Haul to raise credits" (direction links to the `#haul` anchor) | `tuning.researchConversion` |
| Tree (display order = content order) | Efficient Mining `25` — **researched** · Gold Smelting `50` — **available** (affordable, prereq met) · Deep Drilling `60` — **short** (`50 / 60` RP) · Redstone Smelting `80` — **locked** ("Requires Gold Smelting") · Neutronium Forging `150` — **locked** ("Requires Deep Drilling + Gold Smelting") | `researchNodes[*]` costs/prereqs/descriptions verbatim |

### `#settings` section, dialog overlays, `#admin` section

| Surface | Content | Source |
|---------|---------|--------|
| `#settings` section | Display (UI size control) · Save (Export Save → `<dialog>` overlay `#dlg-export`, Import Save → `<dialog>` `#dlg-import`, Cloud Sync toggle) · Danger (Reset progress — danger red `#ef6a5a`, visually separated, → `<dialog>` `#dlg-reset`) · Dev (Admin panel → `#admin` anchor, "dev build only" note) | spec IA section; R15 |
| dialog overlays (`<dialog>`, R15) | `#dlg-reset` confirm: states consequences plainly ("This erases all progress. There is no undo.") + Cancel / Reset buttons · `#dlg-export`: save code block + Copy · `#dlg-import`: code field + error state ("Save code is not valid — check for typos.") | spec US4 |
| `#admin` section | dev-only badge; grant sections: Currency, Ores, Equipment, Backpack, Robots, Shafts | spec coverage table row 11 |

## §2 Edge-state variant cards (research R9, v2: in-section)

| Section | Variant | Copy direction (invitation, never a dead end) |
|---------|---------|-----------------------------------------------|
| `#mine` | Depleted vein | "Vein exhausted. Resurvey to draw a new deposit." + Resurvey action |
| `#mine` | Backpack full | "Backpack full — mining is paused. Sell ore in Haul." + anchor link to `#haul` |
| `#tools` | No rigs owned | "No drones yet. A Crawler Drone mines for you while you swing." + cost 50 cr |
| `#tools` | Max tier | "Ladder complete. Every tier forged." (terse, no celebration filler) |
| `#furnace` | Empty queue | "Queue empty. Start a batch from a recipe below." |
| `#research` | Zero RP | "No research points. Convert 10,000 cr for 25 RP." |

## §3 Design token set (single source for every visual decision)

Owner tokens (spec, non-negotiable) + derived cool-family tokens (spec table).
Emitted as CSS custom properties in `assets/mocks.css`; the walk audits exact hex
values (SC-006).

| Token | Value | Role |
|-------|-------|------|
| `--void` | `#0a0e18` | App backdrop (owner) |
| `--panel` | `#101624` | Panel surface |
| `--panel-raised` | `#162030` | Raised rows / cards |
| `--edge` | `#223047` | Hairline bezels, dividers |
| `--text` | `#e2eaf4` | Primary text |
| `--muted` | `#8494ab` | Secondary text |
| `--faint` | `#5b6880` | Tertiary / placeholder |
| `--cyan` | `#58c4dd` | Primary accent; credits; Mine system (owner) |
| `--violet` | `#9d7bd8` | Research / progression (owner) |
| `--teal` | `#4fd6b8` | Haul / market accent |
| `--ice` | `#7fa8e8` | Tools / rigs accent |
| `--ember` | `#f09a4e` | Furnace accent (single warm) |
| `--danger` | `#ef6a5a` | Destructive actions only |

Type: IBM Plex Mono only — display 700 uppercase wide-tracking eyebrows, body
400, data 500 tabular. Motion: swing strike, counter glow pulse, ring
transition, smooth anchor-chip scroll jumps (CSS `scroll-behavior`), chip
highlight fade ≤150 ms; all collapse under `prefers-reduced-motion` (jumps
become instant); no ambient loops, no scroll-triggered reveals. Layout
constants (not tokens): `--header-h` = sticky two-row header height, used for
`scroll-margin-top` on sections and the scrollspy rootMargin.

## §4 Canvas section ↔ surface map (coverage table, FR-001, v2)

One canvas page — `index.html`. No per-surface pages exist in v2 (forbidden).

| Canvas home | Surfaces covered |
|-------------|------------------|
| `#mine` section (hero, canvas top) | 1 Mine screen |
| `#haul` section → Ore carry + Bars blocks | 3 Market screen |
| `#haul` section → Backpack block | 2 Inventory screen |
| `#tools` section → Pickaxes block | 4 Equipment screen |
| `#tools` section → Rigs block (purchase rows) | 5 Shop screen |
| `#furnace` section | 6 Furnace screen |
| `#research` section | 7 Research screen |
| Sticky header (status strip + anchor chips) | 8 Shell / top bar |
| `#settings` section | 9 Settings overlay |
| Dialog overlays (`<dialog>`, opened from Settings rows) | 10 Dialogs (confirm / export / import) |
| `#admin` section (final, dev-only) | 11 Dev admin screen |
| `logo.html` (separate sheet, built from unchanged `_pages/logo.html`) | Logo concept sheet (not a surface; SC-001 counts it separately) |