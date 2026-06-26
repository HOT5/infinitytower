# Handoff: Infinity Miner — Modern UI Redesign

## Overview
A modern reskin of the *Infinity Miner* idle/clicker game. Five fully interactive screens — **Mine, Inventory, Equipment, Shop, Market** — all driven by one shared game-economy state. The visual direction is **"Emerald Glass"**: a near-black underground gradient, frosted translucent surfaces, emerald→lime as the primary action color, and the hand-drawn **Excalifont** retained for display headings/values (the brand's signature). Replaces the previous hand-sketched "notebook" theme.

## About the Design Files
The file in this bundle (`Infinity Miner - Modern UI.html`) is a **design reference created in HTML** — a working prototype showing intended look and behavior. It is **not production code to copy directly**. The task is to **recreate this design in the target codebase's existing environment** (the project already ships a React design system, `infinity-miner-ds`, exposed on `window.InfinityMinerDS` with components: `AppShell`, `MineScreen`, `Inventory`, `EquipmentScreen`, `ShopScreen`, `MarketPanel`, `VeinPanel`, `SwingButton`, `Sidebar`, `ToolPanel`, `AutoMinerCard`). Implement the new visual direction by restyling/extending those existing components and their CSS tokens — do not fork the prototype's vanilla JS into the app.

## Fidelity
**High-fidelity (hifi).** Final colors, typography, spacing, and interactions are specified below and should be matched closely. Recreate pixel-for-pixel using the codebase's existing component structure and React patterns.

## Canvas
- Fixed game viewport: **1280 × 720**, letterboxed and scaled to fit via `transform: scale(min(vw/1280, vh/720))` from center. Not responsive — it's a fixed game canvas.
- Root layout: `grid-template-rows: auto 1fr` → persistent **topbar** + swappable **view**.

---

## Design Tokens

### Colors
| Token | Hex | Use |
|---|---|---|
| `--em` | `#34d399` | Primary action (emerald), gradient start |
| `--lime` | `#a3e635` | Primary action gradient end, progress fill, hit count |
| `--gold` | `#fcd34d` | Credits value, prices |
| `--txt` | `#e7f3ec` | Primary text |
| `--mut` | `#7e9389` | Muted/secondary text |
| `--mut2` | `#6f857b` | Section labels, tertiary |
| ore-positive | `#7ee8a6` | Ore amounts |
| down/negative | `#f59ca0` | Falling market trend |
| `--line` | `rgba(255,255,255,.06)` | Hairline borders/dividers |
| `--surf` | `rgba(255,255,255,.03)` | Translucent surface |
| `--surf2` | `rgba(255,255,255,.05)` | Hover / stronger surface |

### Background (canvas)
```
radial-gradient(1100px 600px at 78% -10%, rgba(52,211,153,.10), transparent 60%),
radial-gradient(800px 500px at 5% 110%, rgba(132,204,22,.07), transparent 55%),
linear-gradient(180deg,#08130e 0%,#06100c 100%)
```

### Card surface
`linear-gradient(180deg, rgba(255,255,255,.04), rgba(255,255,255,.015))`, `1px solid --line`, `border-radius: 18px`.

### Primary action gradient (buttons)
`linear-gradient(135deg, #3ee08a 0%, #a3e635 100%)`, text color `#06140d`.

### Typography
- **Display / headings / values / button labels:** **Excalifont** (hand-drawn). Fallbacks: `"Virgil", ui-rounded, system-ui`.
- **Body / labels / nav:** **Space Grotesk** (400/500/600/700). Fallbacks: `ui-sans-serif, system-ui, "Segoe UI"`.
- Scale: screen H2 `34px`, card titles `19–26px`, big amounts `32px`, MINE button `40px`, body `13–15px`, uppercase micro-labels `11px` (letter-spacing `.06–.08em`).

### Radii
Buttons/chips `10–13px`, cards `16–18px`, big panels/MINE `22px`, pills `7px`.

### Shadows
- MINE button (breathing): `0 14px 40px -8px rgba(94,219,120,.55), inset 0 1px 0 rgba(255,255,255,.4)`.
- Equipped pickaxe glow: `0 0 30px -10px rgba(52,211,153,.4)`.
- Sell-all: `0 10px 30px -10px rgba(94,219,120,.5)`.

---

## Topbar (persistent)
- Left: brand mark (30px rounded square, emerald→lime gradient, white pickaxe SVG) + "Infinity Miner" in Excalifont 24px.
- Nav: `Mine · Inventory · Equipment · Shop · Market`. Inactive = muted text; **active = filled emerald→lime pill, dark text, weight 600**. Padding `9px 16px`, radius `11px`.
- Right wallet: three chips (Credits / Coal / Gold). Each chip: surface bg, `1px --line`, radius `13px`, uppercase micro-label + Excalifont value. Credits gold, ores `#7ee8a6`. Values **bump** (translateY(-2px) scale(1.1), 200ms) when they change.

---

## Screens / Views

### 1. Mine
- **Layout:** `grid-template-columns: 300px 1fr; gap:24px`. Left = shaft list; right = `grid-template-rows: 1fr auto` (vein panel above, control row below).
- **Shaft list:** stacked cards. Selected card = emerald-tinted bg `linear-gradient(135deg,rgba(52,211,153,.16),rgba(132,204,22,.06))`, emerald border, and a 3px emerald→lime accent bar on the left edge (`::before`). Each shows name (Excalifont 19px), a tier pill (Common=emerald, Rich=gold `tier rich`, Epic=violet `tier epic`), and a dominance label. Locked shaft = `opacity:.5`, `cursor:not-allowed`, lock SVG + "Reach 10,000 cr to unlock".
- **Vein panel (card):** `grid-template-columns: 1fr 300px`. Left: H2 "`<Ore>` Seam" (34px) + sub line "`<Shaft>` · `<Tier>` richness · resurveyed 2×". Block-progress row: label + "`hits` / `req` hits" (lime), then a 10px track with emerald→lime fill (`transition: width .35s cubic-bezier(.2,.7,.2,1)`). Then "Equipped · `<Pickaxe>`". Right column = ore channels: each a row with gradient ore icon, name + "ELIGIBLE" micro-label, amount (Excalifont 20px, `#7ee8a6`). Ineligible channels get `.dim` (`opacity:.4`).
- **Control row:** MINE button (`flex:1`, height 104px, radius 22px, primary gradient, Excalifont 40px, pickaxe SVG + "MINE") + Resurvey button (200px, dashed border, "Resurvey / Free / Reroll the vein").

### 2. Inventory
- **Layout:** `repeat(4, 1fr); gap:16px`.
- **Ore card:** top row = ore name (Excalifont 20px) + gradient ore icon (46px rounded square). Below: amount (Excalifont 32px, `#7ee8a6`) and "≈ `<n>` cr at market" (held × current price).
- **Undiscovered card:** dashed border, `opacity:.45`, centered "?" (Excalifont 34px) + "Undiscovered ore".

### 3. Equipment
- **Hero:** `grid-template-columns: 1fr 1fr; gap:20px`. Left = **equipped** pickaxe card (emerald border + glow, "EQUIPPED" badge = filled emerald pill). Right = **next** upgrade card ("NEXT UPGRADE" badge = gold-tinted). Each card: name (Excalifont 26px), sub, then stat rows (`Mining power`, `Yield`, `Cost`) — label left muted, value right (Excalifont, lime). 
- **Buy button (next card):** full width, 48px, radius 13px. Affordable → primary gradient "Buy & equip · `<cost>` cr"; already owned → "Equip `<name>`"; unaffordable → muted disabled "Need `<n>` more cr".
- **Automation section:** "AUTOMATION" rule divider (`.hr`), then `repeat(3,1fr)` auto-miner cards. Owned card: name + rate + "Assigned to `<select>`" (shaft dropdown, includes "— Idle —"). Locked card: `opacity:.5`, "🔒 Buy in shop · `<cost>` cr".

### 4. Shop
- **Layout:** `grid-template-columns: 1fr 1fr; gap:24px`. Left column "PICKAXES", right "AUTO-MINERS", each under a `.hr` divider.
- **Shop row:** gradient icon (42px) + info (name Excalifont 17px / description) + price (Excalifont 18px gold) + buy button. Affordable → emerald "Buy"; unaffordable → muted "Locked". When a list is empty → centered muted "All … owned".

### 5. Market
- **Layout:** `grid-template-rows: auto 1fr auto` — header / rows / sell-all.
- **Header:** "MARKET" label + "Next price tick in `<n>`s" (countdown, lime value).
- **Row:** `grid-template-columns: 2fr 1.4fr 1.2fr 1fr auto`. Ore icon+name+"`<n>` held" · price "`<n>` cr" with trend (▲ green / ▼ `#f59ca0` + %) · est value (held×price, gold) · "Sell all" button (disabled muted if 0 held).
- **Sell everything bar:** full-width 52px primary gradient "Sell everything · +`<total>` cr".

---

## Interactions & Behavior
- **Nav:** clicking a tab sets `screen` and re-renders the view; topbar persists.
- **MINE:** each click increments `hits`; pickaxe SVG plays a `.32s` swing rotation, button has `:active` press. When `hits > shaft.req`: reset to 1, award `ore = equippedPower × (4–7 random)` to the shaft's ore, add `credits += round(yield × orePrice × 0.4)`, float a "+N ore" pop (rises 46px, fades, .7s), bump affected wallet chips. Progress fill width = `(hits-1)/req*100 + 6%`.
- **Resurvey:** resets block progress.
- **Shaft select:** sets active shaft, resets hits, re-renders vein (title, ore channels, req all change).
- **Equipment buy/equip:** if owned → equip; else if affordable → deduct credits, mark owned, equip.
- **Shop buy:** deduct credits, mark owned (auto-miners auto-assign to first unlocked shaft).
- **Market sell (per-ore / all):** add held×price to credits, zero the ore.
- **Market tick:** 1s countdown from 18; at 0, each price drifts ±8% (`round(price × (1 ± rand·.08))`, min 1), trend arrow updates, re-render.
- **Reduced motion:** MINE breathing animation disabled under `prefers-reduced-motion: reduce`.

### Animations / timing
- Wallet/ore value bump: 200ms.
- Progress bar fill: 350ms `cubic-bezier(.2,.7,.2,1)`.
- MINE breathing glow: 3.4s ease-in-out infinite (shadow pulse).
- MINE swing: 320ms ease (`rotate 0 → -26° → 8° → 0`).
- Reward pop: 700ms ease.

---

## State Management
Single game-state object; all screens are pure functions of it.
- `screen` — active tab.
- `credits: number`.
- `ores: { [oreId]: number }` (coal, iron, gold, copper, silver, ruby).
- `prices: { [oreId]: number }`, `trends: { [oreId]: +1 | -1 }`.
- `shafts[]` — `{id, name, tier, dom, ore, req, unlocked, cost?}`; `activeShaft`, `hits`.
- `pickaxes[]` — `{id, name, power, yield, cost?, owned}`; `equipped`.
- `miners[]` — `{id, name, rate, cost?, owned, shaft}`.
- `secondsUntilTick`.
Numbers are plain JS `number` (per DS convention); format large values with a `fmt()` helper (locale grouping; DS ships `fmt`: 1240→"1.24K", etc.).

## Assets
- **Fonts:** Excalifont (ships in DS at `fonts/excalifont.woff2`), Space Grotesk (Google Fonts).
- **Icons:** all inline SVG — ore "gem" (3-facet polygon, per-ore color triplets), pickaxe (curved head + diagonal handle), lock, auto-miner (briefcase). No external image assets. Reproduce with the codebase's icon system or inline SVG.
- No raster/photographic assets.

## Files
- `Infinity Miner - Modern UI.html` — the complete interactive prototype (all five screens + economy logic). Self-contained except the DS font/CSS links.
- Reference DS components live on `window.InfinityMinerDS` and under the bound design-system folder; restyle those to match the tokens above.
