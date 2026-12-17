# Design Notes — ITRTG-Style UI Redesign (022)

**Constitution Principle XII (frontend-design gate) output.** Binding source of truth for every visual decision. Subject: a dense dark panel-game mining idle UI — the vernacular of progression miners: forge metal, ore stone, ember light, loot-grid rarity. The current "Emerald Glass" look (green gradients, 16–22px glassy radii, airy spacing) is replaced by **Charcoal Forge**: solid charcoal panels, gold/ember accents, tight spacing, rarity as the only saturated colour family.

## 0. Bans and identity

- **No new deps, no fonts, no raster art.** Inline SVG icons only, authored here.
- **No new `!important`, no `display:none` legacy-killers.** Dead legacy blocks get deleted, not hidden.
- **No combat-era vocabulary** in any rendered string (smoke gate regex).
- **Test contracts are law** (FR-012): class names, aria-labels, and text formats asserted by tests survive the redesign byte-identical where the test reads them.
- Excalifont stays for display (brand, screen titles, big numerals); Space Grotesk for UI body.

## 1. Palette — Charcoal Forge tokens

Retint the EXISTING variable names (cascade stays intact for untouched selectors) and add rarity tokens. All in the `:root` block of the rewritten theme section.

| Token | Value | Role |
|-------|-------|------|
| `--bg-deep` | `#0b0d12` | page behind the stage |
| `--paper` (→ stage base) | `#12151d` | stage backdrop base |
| `--paper-edge` | `#1a1e28` | legacy "raised surface" fallback |
| `--panel` *(new)* | `#181c25` | panel body surface |
| `--panel-2` *(new)* | `#1e232e` | panel header / hover surface |
| `--edge` *(new)* | `#2a3040` | solid 1px panel edge |
| `--line` | `rgba(255,255,255,.07)` | hairline dividers |
| `--surf` / `--surf2` | `rgba(255,255,255,.035)` / `.065` | row/card washes |
| `--txt` | `#e9e4d6` | warm bone-white text |
| `--mut` | `#8b93a4` | ash muted |
| `--mut2` | `#6b7385` | deep muted |
| `--gold` | `#f2b135` | Forge Gold — credits, primary actions, legendary |
| `--ember` *(new)* | `#e8873a` | Ember Orange — progress fills, hover glow, secondary accent |
| `--em` (retint) | `#5ec98d` | jade — success/ore-value green, kept name |
| `--lime` (retint) | `#a8e05f` | secondary green tint, kept name |
| `--accent-green/violet` | `var(--em)` | legacy aliases follow the retint |
| `--accent-amber` | `var(--gold)` | legacy alias |
| `--accent-danger` | `#f27d72` | danger |

**Rarity scale** (presentation-only, `src/ui/components/rarity.ts` + CSS vars):

| Rarity | Colour | Derived from |
|--------|--------|--------------|
| common | `#98a2b3` | ore `earliestPickaxeTier` 1 · pickaxe tier 1 · miner 1 |
| uncommon | `#6fcf7f` | tier 2 |
| rare | `#58a6ff` | tier 3 |
| epic | `#b57bee` | tier 4 |
| legendary | `#f2b135` | tier 5–6 |
| mythic | `#f26d5e` | tier 7+ |

Mapping: `rarityOfTier(n)` → index `min(6, n-1)` into `[common, uncommon, rare, epic, legendary, legendary, mythic]`… concretely: 1→common, 2→uncommon, 3→rare, 4→epic, 5→legendary, 6→legendary, 7→mythic. Auto-miners map by ladder index (0→common … 3→epic). Ore and pickaxe map by their authored tier fields. One pure function per family in `rarity.ts`; no magic strings in components.

## 2. Typography

- **Display**: Excalifont — brand title, screen/panel big titles, hero numbers (balances, prices, mine-button label). Weights 400; size 15–40px per context.
- **UI body**: Space Grotesk 400/500/600 — rows, labels, buttons, tooltips.
- **Utility caps**: 10–11px, `text-transform: uppercase`, `letter-spacing: .1em`, `color: var(--mut2)` — panel headers, slot labels, stat labels. This small-caps eyebrow is the ITRTG panel signature.
- Numerals: `font-variant-numeric: tabular-nums` on every value line (existing `--num-features`).

## 3. Panel language (the shared unit)

```
┌──────────────────────────────┐
│ HEADER  · uppercase eyebrow  │  ← --panel-2 bg, 1px bottom --edge, 30–34px tall
├──────────────────────────────┤
│ body: rows / cards / bars    │  ← --panel bg, 1px solid --edge, radius 10px
└──────────────────────────────┘
```

- Radius: **10px** panels, **8px** rows/cards, **6px** small controls (replaces 13–22px glass radii).
- Borders: 1px solid `var(--edge)`; no glass gradients on panels — flat charcoal with a 1px top inner highlight `inset 0 1px 0 rgba(255,255,255,.03)`.
- Panel header right side may carry a muted summary (e.g. "2 / 7 owned").

## 4. Item card + rarity + tooltip (the signature)

```
┌─┬────────────────────────────┐
│▌│ [icon]  Copper      ▸ tip  │  ← 2px left bar in rarity colour
│▌│   128 held · ≈ 96 cr       │
└─┴────────────────────────────┘
```

- Class contract: `.item-card` + `.rar-{common|uncommon|rare|epic|legendary|mythic}` sets `--rar` (colour) and `--rar-soft` (~22% alpha tint). Card: `border: 1px solid var(--edge); border-left: 2px solid var(--rar); background: linear-gradient(180deg, var(--rar-soft), transparent 55%), var(--panel);` plus a faint `0 0 14px -6px var(--rar)` glow on hover.
- Icon tile: 36–42px, radius 8px, existing per-ore gradient bg (`getOreBg`) for ore; `--panel-2` + rarity-coloured glyph for tools/miners.
- **Tooltip**: child `<span class="tip" role="tooltip">` inside the card; card gets `tabindex={0}`. CSS-only reveal: `.item-card:hover .tip, .item-card:focus-visible .tip, .item-card:focus-within .tip { opacity: 1; transform: none; }`. Positioned above the card, centred, `width: max-content; max-width: 260px`, dark solid bg (`#0d1017`), 1px `--edge` border, radius 8px, small shadow, 12px body / 10px caps header. Stat rows inside: label left (mut), value right (bone). Transition `opacity .14s, transform .14s`. Edge safety: rows near the stage bottom (shop/market last rows) use `.tip--below` variant (tooltip below the card) — chosen per surface in markup where overflow is known.
- Touch: tooltip is enrichment only; the card face already shows icon/name/value.

## 5. Per-screen layout

### Shell / topbar
- Topbar: solid `#10131a` bar, 1px bottom `--edge`, 52px tall. Brand mark keeps the pickaxe glyph, re-tinted gold-on-charcoal (mark bg becomes `--panel-2` with gold stroke instead of green gradient tile).
- Nav pills: active = gold gradient (`--gold`→`--ember`) with `#141005` text; hover = `--surf2` wash. Inactive `--mut`.
- Wallet chips: `--panel` bg, 1px `--edge`, radius 8px; icon (coin / ore crystal 16px) + caps label + Excalifont value. Credits value gold, ore values jade.
- Gear: square-ish 38px, `--panel`/`--edge`, hover gold border.
- Settings dialog: `#10131a` solid, radius 12px, same panel language; buttons flatten to charcoal rows with gold hover edge (replaces the current green-tinted glass).
- Stage backdrop: `--bg-deep` with two faint radial washes (gold 6% top-right, ember 4% bottom-left) — ambient forge light, very quiet.

### Mine (3 columns + action row)
```
┌ shafts ─┬────── vein (main) ──────┬── operations ──┐
│ 240px   │        1fr              │     272px      │
│ list of │ title + vein total      │ Haul panel     │
│ shaft   │ block-progress bar      │ Next pickaxe   │
│ cards   │ ore-channel rarity rows │  + cost bar    │
│         │                         │ Automation     │
├─────────┴─────────────────────────┤                │
│ [ MINE (ember-gold, big) ][Resurvey]              │
└───────────────────────────────────┴────────────────┘
```
- Vein panel: header strip carries node title; body left = shaft meta + Σ remaining + block bar; right/below = ore-channel rows (existing `.vein-channel` class) restyled as rarity-accented rows with icon tile, eligible/blocked state kept.
- Operations column: three stacked panels —
  - **Haul**: top 5 held ores (icon, name, amount, ≈ value at current market price), sorted desc by value; empty → "Nothing held — swing at the vein." hint line.
  - **Next pickaxe**: equipped → next tier name, yield delta, cost, progress bar `min(1, credits/cost)`; max tier → "Ladder complete" line.
  - **Automation**: owned miners (icon, name, interval, assigned shaft) or hint "No auto-miners yet — the Shop sells them."
- MINE button: full-width of centre column, ~84px tall, gold→ember gradient, `#141005` Excalifont label, press = translateY(2px) + shadow cut; breathing glow re-tinted to ember. Icon plays `mine-swing-anim` on click (wired via `swinging` class, 320ms).

### Inventory
- Header row: title + summary ("N discovered · M undiscovered") as one caps line.
- Discovered: card grid `repeat(auto-fill, minmax(190px, 1fr))` — item cards (rarity, icon, balance big Excalifont, ≈ market value, tooltip: H/D labels, price range, held).
- Undiscovered strip: one muted panel — hint line ("N ore types undiscovered — dig deeper to reveal") + a wrap row of **40px silhouette tiles**: each keeps class `.inv-card--undiscovered`, `aria-label="Undiscovered ore"`, renders the ore icon at 60% size under `filter: brightness(0) invert(1) opacity(.18)` (shape hint, no colour), no text.
- Empty-inventory case keeps the existing hint line.

### Equipment
- Row 1: two hero cards — **Equipped** (rarity-accented, gold "EQUIPPED" slot badge, icon, stats: yield range, hardness label, density label, hits/swing) and **Next upgrade** (cost, Δ line, progress bar, Buy button keeping `sketch-btn` semantics). Maxed state keeps current copy.
- Row 2: **Ladder** panel — all 7 pickaxes as item cards in a `repeat(7, 1fr)` grid (compact: tier badge, icon, name, yield, H/D caps). Equipped card: gold edge + "Equipped" tag; locked: dimmed + lock glyph; next-up: rarity edge + buy affordance stays on the hero card only (ladder cards are informational — no Buy buttons here, avoiding a second purchase path and the one-"Equipped"-text contract is untouched because the tag word renders only once per screen).
- Row 3: **Automation** — existing miner cards, restyled to panel language (kept `.eq-miner-card` classes).

### Shop
- Two column panels with header summaries ("Pickaxes · N/7 owned", "Auto miners · N/4 owned").
- Pickaxe rows → dense item rows: icon tile (pickaxe glyph, rarity), name, stat line (yield · H · D · hits/swing), price (gold Excalifont), buy slot keeping exact states: `Equipped` pill (exactly one on screen), `Locked` disabled, `Buy` enabled/disabled with `aria-label="Buy {name}"`. Unaffordable buy shows a 2px cost-progress underline (reuse the `--progress` pattern from 019).
- Miner rows → same row anatomy: icon tile, name, interval + upgrade-count line, price, owned/locked/buy slot.
- Rows are `.shop-row` class kept; rarity accent via left bar.

### Market
- Header panel: "MARKET" caps label + countdown (text format preserved) + total held value (gold).
- Rows: `.mkt-row` grid kept (5 columns); rarity icon tile; name+held; price text stays `{price} cr` exactly; trend placeholder kept; est value gold; sell button ember when actionable, flat disabled otherwise. Row hover raises + tooltip (price range from authored min–max, held, est).
- Sell-all bar: full-width ember-gold button, disabled = charcoal.

## 6. Motion

- Wired swing keyframes (`.mine-swing__icon.swinging`, 320ms rotate) — added by click handler in `SwingButton`, removed on `animationend`.
- Float-pop: existing, re-tinted lime/gold.
- Bars: `transition: width .35s cubic-bezier(.2,.7,.2,1)` (existing pattern) on block-progress and cost-progress.
- MINE breathing glow: existing `em-breathe`, re-tinted ember.
- Card hover: `translateY(-1px)` + glow, `transition .14s`. Tooltip fade/slide `.14s`.
- Ambient: the two stage radial washes are static (no animation) — restraint. One optional 6s opacity breathe on the MINE glow only.
- **Reduced motion**: the existing global `@media (prefers-reduced-motion: reduce)` guard (animation/transition duration → 0.001ms) covers everything new; keep the existing `.float-pop { display:none }` and swing-transform suppressions.

## 7. Accessibility

- `:focus-visible` ring: 2px solid `rgba(242,177,53,.75)` (gold), offset 2px — visible on charcoal, replaces the emerald ring.
- Item cards with tooltips: `tabindex={0}` + `role` stays default; tooltip `role="tooltip"` + card `aria-describedby` not required for CSS-only pattern, but tooltip text is real text (read by screen readers in DOM order) and `aria-hidden` is NOT set on it.
- All existing aria-labels preserved (FR-012).
- Disabled/locked semantics unchanged; colour never the only channel (rarity is also a left bar + name adjacency; locked keeps dashed/lock glyph; disabled keeps opacity + cursor).
- Contrast: body text `#e9e4d6` on `#181c25` ≈ 11:1; muted `#8b93a4` on panel ≈ 4.9:1 (AA for small text borderline-ok at 11px+ caps; deep-muted `#6b7385` reserved for ≥10px decorative caps only).

## 8. CSS file surgery plan

1. **Delete** dead legacy blocks: whiteboard `.app/.app__title/.app__top/.app__layout/.app__footer/.essence*/.tower*/.panel*/.list*/.ghost-btn*/.essence-float` + its reduced-motion patch; `.home-screen/.compact-status*/.xp-meter*/.xp-bar/.skills-panel*/.stats-screen/.resource-summary*`; entire RPG-tower section (character/combat/tower/zone-preview/allocator/stat-bar); `.nav-rail__*`, `.shell-body`, `.zone-banner`, `.top-bar__title`, `.top-bar__actions`; `.mine-tally*` (+ hidden chip rules), `.vein-channel-bar*`, `.inventory-channel*`, `.market-channel*`, `.mine-inventory*`, `.mine-bottom-row`, `.mine-equipped-label`, `.mine-block-progress*`, `.mkt-grid`, `.mkt-sell-btn`, `.shop-balance`, `.shop-section-label`, `.sketch-frame`. **Keep**: stage/topbar-structure/settings/ui-size/focus/reduced-motion blocks (restyled), `.sketch-card/.sketch-btn/.sketch-ghost` (mounted), `.mine-tools*` + `.tab-nav*` (ToolPanel/Sidebar components ship tested), `.vein-channel*` (mounted).
2. **Rewrite** the Emerald Glass section (from its header comment to EOF) as the Charcoal Forge theme: retinted `:root`, shell, and the five screens per §5.
3. Net effect expected: ~2900 → ~1500–1700 lines.

`ponytail:` note — tooltip is CSS-only (no portal/positioning lib); upgrade path: a floating-layer tooltip only if edge clipping ever bites at new content sizes.
---

## 9. Revision R1 (owner feedback on PR #28) — ore iconography

**Requirement (owner):** the original abstract cube/diamond glyphs must go. Every ore type in `src/content/mining.ts` gets an icon that recognizably evokes the material itself — stylised illustration of a rock chunk with veins/nuggets of the metal in its characteristic colour. Inline SVG only, Charcoal Forge palette, no external assets, no copied art. Applied everywhere `OreIcon` renders: Inventory cards, undiscovered strip silhouettes, Market rows, Mine vein-channel rows, Haul rail (OpsColumn), topbar wallet chips.

**System:** one shared rock-chunk silhouette (heptagonal, viewBox 24) with facet shading in charcoal stone tones (`#39414f` body / `#4d5668` light facet / `#272d3a` shade; obsidian + voidstone use a darker glassy rock `#232834/#313847/#171b24`). On top, a per-ore metal motif in `ORE_COLORS[oreId]` (bright `m0`, metal `m1`). Motif archetypes keep same-family ores distinct:

| Ore | Motif | Metal hue |
|-----|-------|-----------|
| Copper | rounded nuggets + flecks | bright orange `#fb923c` |
| Tin | flat speckles + thin vein | grey-silver `#a5b4c8` |
| Iron ore | angular rusty chunks + rust flecks | rust `#b45309` (retuned from stone-grey — recognisability) |
| Silver | bright branching veins | white `#cbd5e1` |
| Gold | large nuggets + highlights | gold `#fbbf24` |
| Titanium | parallel plate sheen | steel blue `#60a5fa` |
| Platinum | vein + sparkle stars | icy lavender-white `#c4b5fd` (retuned — was identical purple family to voidstone) |
| Obsidian | conchoidal glass fractures + violet sheen on near-black rock | slate + `#a78bfa` glint |
| Uranium | glowing veins + halo dots | lime `#a3e635`/`#bef264` |
| Palladium | soft glowing curved vein | cyan `#22d3ee` |
| Iridium | angular crystal spikes | burnt orange `#ea580c` (retuned — was identical to copper) |
| Osmium | dense fine speckle + vein | deep blue `#3b82f6` |
| Mythril | teal gem facets | teal `#2dd4bf` (retuned — was identical blue to titanium) |
| Adamantite | red hex crystals | red `#ef4444` |
| Voidstone | glowing violet cracks + void dot on near-black rock | violet `#c084fc` |

`ORE_COLORS`/`ORE_BG` retunes (iron-ore rust, platinum lavender-white, mythril teal, iridium burnt orange + matching washes) live in `src/ui/components/oreColors.ts` — presentation-only, no content change. Undiscovered tiles keep their `brightness(0) invert(1)` silhouette filter (targets the `svg` element, colour-agnostic). Public `OreIcon` API unchanged (`oreId`, `size`).

## 10. Revision R3 (owner decision on PR #28) — variant C «Глубина»

Owner saw the R2 icons and chose the «Глубина» background direction. Final treatment, applied consistently to Inventory, Market, Mine vein channels, the Haul rail, and topbar wallet chips:

1. **No tiles.** Every colored tile/frame behind an ore icon is gone (`inv-card__ore-icon`, `vein-channel__ico`, `mkt-row__ico`, `ops-row__ico` for ore rows, and the dashed undiscovered box). Icons float; `ORE_BG`/`getOreBg` deleted as dead code. Undiscovered ores stay as faint floating silhouettes (same `brightness(0) invert(1)` filter, no box).
2. **Bigger icons.** Inventory cards 56px, vein channels 46px, market rows 40px, undiscovered silhouettes 36px, Haul rail 26px, wallet chips 20px (coin 18px).
3. **Darkened depth surfaces.** `.inv-card`, `.mkt-row`, `.vein-channel`, `.mine-vein`, `.ops-panel`, `.mkt-header`, `.mkt-rows` get: rarity wash (`--rar-soft`) + `radial-gradient(120% 90% at 50% 0%, rgba(255,255,255,.05), transparent 55%)` over `linear-gradient(180deg,#0d1712,#0a120e)`, border `rgba(255,255,255,.08)` (rarity left bar preserved), `box-shadow: 0 10px 24px -12px rgba(0,0,0,.8)` + inner vignette; hover adds a `inset 0 0 0 100px rgba(255,255,255,.04)` lift instead of a flat background swap.
4. **Icon shadow.** `.ore-icon { filter: drop-shadow(0 4px 6px rgba(0,0,0,.6)) }` on every ore icon; undiscovered silhouettes keep their own filter (no shadow — they are ghosts).

## 11. Revision R4 (owner rollback on PR #28) — backgrounds untouched

Owner rejected the §10 darkened surfaces («фон должен оставаться таким, как и был»). §10 is reverted in full: no depth recipe, no vignette, no card/panel shadows, hover rules back to `var(--surf2)`; panel/card/row backgrounds are byte-identical to the pre-variant-C state. Of variant C only the icon treatment survives: larger icons, no tile/frame container, floating with `filter: drop-shadow(0 4px 6px rgba(0,0,0,.6))`. Screenshots re-captured; backgrounds now match the previous branch version exactly.

## 12. Revision R5 (owner feedback) — composite float receipt

The swing receipt was plain handwritten text (`+12 TIN`). It is now a composite per ore gained in a swing: the ore's 22px floating illustration + `+N` in the ore's accent colour (`ORE_COLORS[id][0]`) + the ore name in muted ink, all inside the existing `.float-pop` float-up animation (reduced-motion still hides it). Several ores in one swing render several `.float-pop` elements fanned out horizontally (96px steps, alternating 16px vertical offset) so they never collide. The CI smoke contract (`textContent` matching `+\d+ NAME`) is preserved by keeping the name in the text.

## 13. Revision R6 (owner decision) — float receipt «Крупнее и с воздухом»

Owner picked the larger, airier treatment for the R5 composite:

1. **Bigger.** Ore illustration 30px, `+N` and ore name at 22px (was 18px), gap 8px.
2. **Clearance.** The float starts at `top: -52px` (pill bottom edge ~10px above the MINE button's top edge) with the existing 56px flight upward, so it never touches or overlaps the button at any animation frame.
3. **Pill backdrop.** Whole composite sits in a rounded pill: `background: rgba(10,14,12,.85)`, `border: 1px solid rgba(255,255,255,.1)`, `border-radius: 999px`, `padding: 5px 14px` — readable over any surface.
4. **Preserved.** Multi-ore fan widened to 180px X steps (pill width grew), alternating 16px Y offset; `prefers-reduced-motion` hide unchanged; CI text contract `+N NAME` unchanged.

## 14. Revision R7 (owner feedback) — float disappears faster

Owner: «it should disaper faster». `--motion-float` cut from 0.7s to **0.45s**, and the `float-pop` keyframes compressed so the flight still reads: opacity holds at 1 until the 55% stop (pill already at ~80% of its 56px climb), then collapses to 0 over the final 45% (~0.2s). The duplicated `ease-out` in the animation shorthand (the variable already carries it) was removed. Fast-burst check (8–12 clicks at ~60–120ms): `.float-pop` count never exceeds the current swing's ore count (React remounts the set per swing key), pill fully faded 800ms after the last click — no visual accumulation.

## 15. Revision R8 (owner feedback) — Equipment hover tooltips

Owner screenshot showed four defects; root causes in code and fixes:

1. **Translucent tip on locked cards.** `.eq-ladder-card--locked` carried `opacity: 0.55` as a group property, flattening the tooltip inside it to the same alpha. Fixed: opacity moved off the card onto `.eq-ladder-card--locked > :not(.tip)`, so content dims but the tip stays opaque.
2. **Tip clipped at scene top.** Row-1 ladder tips point up past the 1280×720 scene edge (measured box y = −25). Fixed: first-row tips flip below their card (`.eq-ladder__grid > .item-card:nth-child(-n + 4) .tip`, mirroring the grid's 4 columns) — opaque plate overlapping row-2 cards is the agreed trade-off.
3. **Tip buried under sibling cards.** The hover-lift `transform` on a card makes it a stacking context, trapping its z-40 tip beneath later sibling rows (elementFromPoint probe showed the Quantum card on top). Fixed: hovered/focused tip rows get `z-index: 40`.
4. **Two tips at once.** `.tip` reveals on both `:hover` and `:focus-within`, so a focused card plus a hovered card showed both. Fixed with one shared guard: while any tip-row is hovered, `body:has(…)` suppresses focus-revealed tips on other, non-hovered rows (all tip-row types, not just Equipment).

Before/after pairs in `screenshots/`: `before-eq-{double,row1,locked}.png` / `after-eq-*.png`.

## 16. Revision R9 (owner feedback) — tooltip stuck open after click

Owner: after clicking a tile the tooltip stayed open — `:focus-within` held the reveal after mouseup. Fix in `styles.css` only: every tip-row reveal switched from `:focus-within` to `:focus-visible`, so mouse click/focus no longer reveals (a mouse click never matches `:focus-visible`), while keyboard Tab navigation keeps it. The R8 single-tip guard and the sibling z-index bump were switched to `:focus-visible` to match. Verified with a Playwright probe: old CSS (injected for the before shot) keeps opacity 1 after click + mouse-away; new CSS drops to 0; Tab-focused card still reveals (opacity 1, focus ring visible). The 5-second stick-on-hover behaviour the owner is still considering was NOT implemented.

## 17. Revision R10 (owner decision) — ore rarity from sell-price rank

Owner: the tier-derived ore mapping (§1 table) left loot rarity jumping common→rare — no authored ore sits at pickaxe tier 2, so "uncommon" never rendered. Decision (binding): ore rarity now derives from `sellPriceMin` rank, not `earliestPickaxeTier`. Thresholds in `src/ui/components/rarity.ts`: <5 common (Copper/Tin/Iron) · <10 uncommon (Silver/Gold) · <25 rare (Titanium) · <40 epic (Platinum) · <85 legendary (Obsidian/Uranium) · ≥85 mythic (Palladium and up). Pickaxe and miner rarities stay tier/ladder-based (`rarityOfTier`, `minerRarity` unchanged). The §1 "Derived from" ore column is superseded by this revision. Unit guard: `tests/unit/ui/rarity.test.ts` asserts no rarity step goes empty across the authored ore set.
