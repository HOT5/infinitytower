# Infinity Miner — Design System Conventions

## Visual language

**Dark mine theme.** The game lives in a near-black underground palette: `--ink-bg` (#0d0c18) backgrounds, `--paper-edge` (#1e1d31/#2b2b46) card surfaces, white/lavender `--ink` text. Never use white backgrounds or light surfaces — everything is underground.

**Excalifont everywhere.** The primary font is Excalifont (a hand-drawn/sketch style). All headings, labels, button text, and values use it. Body copy defaults to the system stack. This gives the UI a hand-sketched feel that is core to the brand.

**Yellow is the action color.** `--canary` (#f5c800) marks the primary interactive element — the MINE/DEPLETED swing button, active nav tabs, equipped pickaxe highlight, cost progress underlines. Use yellow only for the single most important action per screen.

**Neon green for positive numbers.** Ore amounts, credit values, yields, and "can afford" buy buttons use `--neon` (~#39ff6e). This is the reward/abundance signal.

**Sketchy card borders.** Cards use `.sketch-card` — a CSS SVG filter (`#roughen`) gives borders a hand-drawn waviness. Every panel, miner card, and pickaxe row should feel like a notebook sketch, not a polished UI.

## Component patterns

**Props use `number`, not Decimal.** All ore amounts, credits, prices, and costs are plain JS `number`. Use the `fmt()` helper to format large values (1240 → "1.24K", 1200000 → "1.20M").

**Shaft IDs are strings.** `ShaftItem.id`, `OreChannel.id`, `PickaxeItem.id` are all plain string keys matching the content data (e.g. `"coal"`, `"shaft-1"`).

**Status enum drives visual state.** `PickaxeItem.status` ("equipped" | "next" | "available" | "locked") and `MinerTierItem.status` ("owned" | "available" | "locked") drive all visual states — equipped items get a green border, locked items get a dashed border and lock icon, next gets a yellow buy button.

**`costProgress` (0–1) animates the buy underline.** Pass a 0–1 float for the affordability fill animation on buy buttons. Omit when the button is either fully buyable or locked.

**Ore channels carry `eligible` for hit-mode.** `OreChannel.eligible` is `true` when the ore type can be landed in the current swing cycle. Use it to dim ineligible ore rows in VeinPanel.

## Layout notes

**AppShell is the 1280×720 fixed viewport.** The game targets exactly 1280×720 landscape. Do not break this into responsive layouts — it's a fixed game canvas, not a document.

**MineScreen uses a shaft-list / right-panel split.** Left column is the shaft selector; right column stacks VeinPanel on top and SwingButton + controls on the bottom.

**EquipmentScreen uses a two-card hero.** Equipped pickaxe on the left, next upgrade on the right. AutoMinerCards stack below a horizontal rule labeled "AUTOMATION".

## Known rendering notes

- `[TOKENS_MISSING]`: `--font-display`, `--text-secondary`, `--surface-1`, `--text-muted` are used in mine-block-progress CSS but not defined in the shipped theme — these fall back to browser defaults. Non-blocking; components render correctly.
- `[FONT_MISSING]`: "Virgil", "Segoe Print", "Comic Sans MS", "Comic Neue" are fallback fonts in the Excalifont stack. System substitutes are acceptable; Excalifont is always the primary.
- Font file: `fonts/excalifont.woff2` ships with the bundle.
