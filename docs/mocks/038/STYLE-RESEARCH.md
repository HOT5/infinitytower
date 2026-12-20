# Style research: Idling to Rule the Gods and Revolution Idle

Status: research complete. The owner rejected all three directions (Pickel,
Ironworks, Orbital Survey) with "Все очень плохо, мне не нравится. Должно
быть что-то в стиле idling to rule the gods или revolution idle"
(2026-12-20), then confirmed the replacement scope through the coordinator:
three variants, all in the reference style family (recorded at the end of this
document).

## Sources

Fetched directly (2026-12-20):

1. https://itrtg.wiki.gg/wiki/New_Players_Guide (Idling to Rule the Gods wiki)
2. https://itrtg.wiki.gg/ (wiki hub; navigation and system list)
3. https://shugasu.de (developer studio page for Shugasu GmbH)
4. https://shugasu.de/games/itrtg/index.html (official game pitch page)
5. https://play.google.com/store/search?q=idling%20to%20rule%20the%20gods&c=apps
6. https://store.steampowered.com/app/2763740/Revolution_Idle/?cc=us
7. https://store.steampowered.com/search/?term=revolution+idle&cc=us
8. https://play.google.com/store/search?q=revolution%20idle&c=apps

In-repo baseline:

9. specs/022-itrtg-ui-redesign/design-notes.md (Charcoal Forge theme, feature
   022; the owner previously asked for "the dense dark panel-game aesthetic of
   Idling to Rule the Gods" in specs/022-itrtg-ui-redesign/spec.md)
10. specs/038-ui-mock-designs/mock-data-notes.md (mock data shapes)

Screenshot-level detail was not reachable from this environment (image-only
pages and several wikis blocked fetches). Layout and system claims below come
from the fetched text sources; visual claims that could not be cited to a
fetched page are marked "inferred" and should be confirmed against the live
games before mocks are built.

## What the references are

### Idling to Rule the Gods (ITRG)

- Idle RPG by Shugasu GmbH. Setting: year 9001, the god Hyperion. You run
  shadow clones that train and fight passively while you siphon their strength,
  rebirth, raise monuments, train pets, and push toward Ultimate Beings
  (source 4).
- Scale: 4.5 stars from 12.4K ratings, 500K+ downloads on Google Play; also on
  Steam (app 466170), Kongregate, Kartridge (sources 1, 5).
- Interface structure, from the new player guide (source 1):
  - One main screen with the character in the center and menus around the
    edges. Stats sit bottom left. Clone counter top left. Rebirth panel on the
    left above the character. Info screen also on the left.
  - Features live on icon tabs along the top: Creation ("white circle button"),
    Physical (fist), Skills (shield), Monsters (slime), Special Fights (three
    stick figures), Gods (large figure), God Power (orange icon top left),
    Statistics ("123 tab" with subtabs), Might (pair of wings), Challenges
    (next to the Rebirth button), Pet Campaigns (flag), Pet Village (grouped
    houses), Space Dimension (spaceship), Settings (gears).
  - The Creation screen carries the main progress bar; at maximum rate the bar
    turns black while active.
  - Training screens show a per-clone "Cap" and tools like Sync (balance
    assignment across Physical and Skills).
  - Hovering a key button (Unleash Might) reveals exact multipliers in a
    tooltip.
- Read: dense panel game. Many parallel systems, each with its own tab, all
  sharing one persistent screen. Numbers everywhere. The progress bar and the
  rebirth multiplier are the emotional anchors.

### Revolution Idle

- Free incremental by Oni Gaming / Nu Games. Released 2025-05-01 on Steam
  (early access 2024-10-11). Store tags: Incremental, Idler, Minimalist, 2D,
  Futuristic, Mouse Only, Automation, Relaxing (source 6).
- Pitch: "numbers explode… and never stop"; "Multiply. Automate. Accelerate.
  Reach infinity then go beyond." Generators, Challenges, Stars, an Eternity
  reset layer, a Unity layer, a macro builder, 520+ achievements, offline
  progress, leaderboards, cross-platform sync. Prestige raises multipliers and
  exponents. Infinity arrives around 1.79e308; colors spectrums accelerate a
  circle-filling indicator past it (source 6).
- Scale: 2M+ players claimed, 130K Discord members, Very Positive reviews
  (90% of 471 recent, 86% of 7,945 all). Android version rated 4.8 from 45.6K
  ratings, 500K+ downloads (sources 6, 8).
- Interface read: a minimalist single-screen layout. Store tags "Minimalist"
  and "Mouse Only" plus the "circle filling" description point to a centered
  circular progress/click target with generator rows feeding it and a stack of
  big scientific-notation counters. Per-generator accent colors and spectrum
  effects past infinity (inferred from source 6 wording; confirm visually).

## Shared DNA (what both games give the same idle feel)

1. Dark backdrop, luminous numbers. Both are dark-themed UIs where the
   resource counters are the brightest thing on screen.
2. Big number typography with compact notation. Short-scale suffixes (K, M,
   B, T…) plus scientific notation for the huge end.
3. One dominant central action. ITRG: character plus main progress bar.
   Revolution Idle: circle-filling indicator. For Infinity Miner the analogue
   is the MINE button and the vein/extraction readout.
4. Persistent multi-panel layout. Tabs or rows around a stable center; you
   never leave the "screen you are playing on".
5. Prestige/rebirth visibility. ITRG keeps the rebirth multiplier panel on
   the left at all times; Revolution Idle layers prestige (Stars, Eternity,
   Unity) into the main loop. Infinity Miner has no prestige yet, so the brief
   maps the slot to research and shaft depth.
6. Per-system color coding. Each system/tab/generator gets its own accent
   color, and rarity tiers reuse the same scale.
7. Dense but readable rows. Progress bars, cost chips, level pips, and
   tooltips-with-multipliers over generous whitespace.
8. Small caps or uppercase micro-labels above values (inferred for both;
   ITRG wiki shows tab-icon language, and the Charcoal Forge notes from
   feature 022 already adopted this as "the ITRG panel signature").

## Proposed design tokens: "Deep Shaft"

Baseline is the owner-approved Charcoal Forge theme from feature 022
(specs/022-itrtg-ui-redesign/design-notes.md), tuned toward the two
references. Charcoal Forge already passed owner review once, so this is an
adjustment, not a reinvention.

### Palette

| Token | Hex | Use |
| ----- | --- | --- |
| --bg-deep | #0b0d12 | page background, behind the stage |
| --panel | #181c25 | panel body |
| --panel-2 | #1e232e | raised rows, hover state |
| --edge | #2a3040 | 1px panel borders |
| --txt | #e9e4d6 | primary text |
| --mut | #8b93a4 | secondary text, labels |
| --gold | #f2b135 | credits, primary CTA, rebirth-analog |
| --ember | #e8873a | gradient partner of gold, warnings |
| --em | #5ec98d | positive deltas, completion |
| --cyan | #58c4dd | RP/research accent (new, per-system coding) |
| --violet | #9d7bd8 | prestige/research-tree accent (new) |
| --danger | #f27d72 | reset, worn tools, errors |

Rarity scale (unchanged from feature 022): common #98a2b3, uncommon #6fb86a,
rare #58a4dd, epic #a06fd8, legendary #e0913a, mythic #f26d5e.

Rationale: ITRG is warm amber-on-charcoal; Revolution Idle is cooler and more
saturated. Deep Shaft keeps the warm charcoal base (owner already approved it)
and adds two cool accents so each system can carry its own color the way both
references do.

### Typography

- Display: keep one characterful face for the brand and big headings
  (Excalifont, as in Charcoal Forge). If the owner wants a flatter look,
  substitute Space Grotesk 700.
- Body: Space Grotesk 400/500/700.
- Numbers: tabular figures wherever a value updates (font-variant-numeric:
  tabular-nums). Big counters at 20-28px, row values at 13-14px.
- Eyebrow labels: 10-11px uppercase, letter-spacing 0.1em, color --mut. This
  is the panel signature from feature 022 and it reads as "idle game"
  immediately.

### Spacing, radii, borders

- Panel radius 10px, row radius 8px, control radius 6px (feature 022 values).
- Panel borders 1px solid --edge. No shadows except on the stage and modals.
- Panel padding 10-14px. Row gap 6-8px. Panel gap 12px.
- Header strip per panel 30-34px with eyebrow title and optional chip.

### Signature widgets

- Big action button: MINE button around 84px tall, gold-to-ember vertical
  gradient, dark text, slight inner highlight. Below it a thin vein-remainder
  bar and the swing yield ticker.
- Progress bars: 6-8px tall, rounded, fill in --gold or the system accent;
  the "at maximum rate turns black/dark" trick from the ITRG Creation screen
  maps to a pulsing darker fill when auto-miners run at full speed.
- Floating receipts: +N ore and +N cr pop above the MINE button and drift up
  (feature 022 float-pop composite).
- Tooltips: hover on any multiplier-bearing button shows exact numbers, as
  the ITRG Unleash button does.
- Corner counters: wallet chips (Credits, RP) top right like the ITRG stat
  corners; mining level and XP bar bottom left of the Mine screen.

## Component patterns mapped to surfaces

### Shell (top bar + nav)

- Top bar: brand lockup left, nav pills center, wallet chips right (Credits
  --gold, RP --cyan), gear button far right. Nav pill for the active surface
  gets its system accent underline.
- Nav order stays: Mine, Inventory, Equipment, Shop, Market, Furnace,
  Research. Each pill carries a small dot in the surface accent color.

### Mine

- Three columns (240px / 1fr / 272px), as in feature 022: left rail with
  shaft selector and vein profile; center with ore node art, vein remainder
  bar, big MINE button, floating receipts; right rail with equipped pickaxe
  (durability bar), mining level and XP bar, resurvey action.
- Shaft selector rows use the rarity scale for dominant ores.

### Inventory

- Grid of item cards (feature 022 .item-card): icon, name in rarity color,
  2px rarity left bar, held count in compact notation. Sort chips on top
  (All, Ores, Bars, Materials).

### Equipment

- Pickaxe ladder as rows: tier icon, name, yield/swing and hits/swing chips,
  durability bar, repair cost chips. Locked tiers greyed with a prereq label.
- Auto-miner cards share the row pattern with swing-interval and cost chips.

### Shop

- Two-tab or two-column split: upgrades (pickaxes) and automation grid
  (Crawler Drone, Mining Bot, Industrial Rig, Quantum Array). Each card shows
  cost chip in --gold, level pips, and per-unit upgrade rows (Faster Drill,
  Power Strike, Deep Scoop, Backpack).

### Market

- Table of ore rows: name in rarity color, current price vs band range, held
  count, estimated value. A countdown chip to the next 30-minute re-roll.
  Sell-all-bars button in --gold at the top of the bars section.

### Furnace

- Icon flow strip (ore → bar) at the top, recipe chips below, then queue
  rows with thin progress bars. Furnace level badge and queue capacity chip
  in the panel header.

### Research

- Tree laid out as connected nodes on --panel cards: node name, RP cost chip
  in --violet, effect text, prereq links drawn as 1px --edge connectors.
  Purchased nodes get a filled accent border. RP conversion row (10,000 cr →
  25 RP) sits in the panel header.

### Settings overlay

- Same Charcoal Forge modal pattern: dark scrim, centered panel, row list.
  UI size presets, Save to cloud, Export/Import save code (textareas in
  dialogs), Admin entry with "Dev only" badge, Reset progress in --danger.

### Dialogs

- Confirm/export/import share one modal component: eyebrow title, body, two
  buttons (cancel ghost, action solid). Error state uses --danger text and
  border.

### Admin

- Section cards (Currency, Ores, Equipment, Backpack, Robots, Shafts), each
  with grant buttons and a "Dev only" badge in --danger outline.

## Mock data mapping

Everything in specs/038-ui-mock-designs/mock-data-notes.md ports directly:

- Wallet chips: Credits and RP with compact notation (K/M/B/T/Qa/Qi), bars as
  "current / max".
- Ores: use the same price-band samples (Lignite through Gold). Rarity comes
  from the price rank rule already documented there.
- Shafts: Surface/Iron/Gold rows with unlock labels ("Free starter",
  "Earn 75 cr", "Earn 2,500 cr").
- Pickaxes: all 8 tiers with yield/swing, hits/swing, durability, repair cost.
- Auto-miners: 4 units with interval, cost, backpack, and Crawler upgrade
  rows.
- Furnace: 3 levels, ore-to-bar recipes with queue rows and progress.
- Market: price rows with band range and re-roll countdown.
- Research: the 5-node tree with costs and prereqs; RP conversion row.
- XP: level toast plus XP bar (level 2 at 83 XP example).
- No prestige panel: the brief does not invent one. The prestige slot in the
  references maps to the research and shaft screens; if the owner later wants
  a prestige-style panel, that is a content decision, not a mock one.

## Confirmed scope: three takes (owner, 2026-12-20)

The owner confirmed "Да три варианта": three variants, all inside the ITRG /
Revolution Idle style family. The old "completely unrelated to each other"
requirement is superseded; the takes share the family DNA above and must be
clearly distinguishable from each other. The split:

1. **Deep Shaft** (ITRG-leaning dark fantasy). Warm charcoal base #0b0d12,
   gold #f2b135 and ember #e8873a accents, Big Shoulders display face with
   Manrope body, three-column Mine layout, panel language from the proposed
   tokens. The reference theme: feature 022 Charcoal Forge.
2. **Singularity** (Revolution Idle-leaning). Cooler near-black blue base
   (about #0a0e18), cyan #58c4dd and violet #9d7bd8 accents, IBM Plex Mono
   everywhere, minimalist single-screen emphasis, large scientific-notation
   counters, circular progress motif around the main action.
3. **Dusk** (hybrid). Mid-tone slate base (about #141a26), teal and amber dual
   accents, Unbounded display face with Public Sans body, denser table-style
   rows and chip-first layouts.

All three font families are already inlined as base64 woff2 subsets in the
current mock pages, so each take can reuse them without new font work.