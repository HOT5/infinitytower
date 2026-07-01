# Design Brief: Player Base Stats & Upgrade Bonuses (022)

**Register**: product · **Design system**: existing whiteboard/sketch (identity-preserving).
This is the binding Principle XII design decision recorded before UI implementation.
Reference: [PRODUCT.md](../../PRODUCT.md) · [plan.md](./plan.md).

## 1. Feature summary

The mining rebuild makes the player own **base stats** and every upgrade a
**stacking bonus**. Three UI surfaces must make `base + bonus = effective` legible
and honest: a stat table (Equipment), per-pickaxe modifier deltas (Equipment +
Shop), and a new Stat Upgrades purchase column (Shop). No new visual system —
extend the committed sketch vocabulary (`sketch-card`, `sketch-btn`, marker
accents, Excalifont).

## 2. Primary user action

**Read a stat's origin and decide the next purchase.** The player must see, per
stat, what their baseline is, what their gear/upgrades add, and the effective
number the mine actually uses — then buy the upgrade that moves the number they
care about.

## 3. Design direction

- **Color strategy**: Restrained (existing default). Paper ground, ink text, one
  marker accent per meaning — green for the effective/positive value and buy
  affordance, violet for the active/equipped state, amber sparingly for luck.
  No new palette; identity-preservation wins.
- **Scene sentence**: A tinkerer at a desk reading a hand-drawn stat sheet in
  daylight, comparing "what I have now" to "what this upgrade adds" before
  spending — calm, unhurried, legible. → light theme (already the app's theme).
- **Anchor references**: the app's own existing Equipment card and Shop rows
  (consistency is the point); a tabletop character **stat sheet** (base +
  modifiers columns); a spreadsheet **delta preview** (before → after on hover).
- No visual-direction probes: this refines existing surfaces in a committed
  system, not a net-new lane.

## 4. Scope

Production-ready. Three surfaces (Equipment stat table, pickaxe modifier deltas,
Shop Stat Upgrades column). Shipped-quality React components + CSS in the existing
files. Responsive within the fixed 1280×720 stage and the UI-size presets.

## 5. Layout strategy

### 5a. Equipment — stat table (confirmed home)
Replace the equipped card's 3 ad-hoc stats (Yield/Hardness/Density) with a full
**stat sheet**: one row per stat — **Hit Power, Yield (min–max), Luck, Hardness
cap, Density cap**. Columns per row: **Label · Base · Bonus · Effective**.
- Effective is the visual anchor (largest, ink-bold; green when bonus > 0).
- Base is muted (`--ink-soft`). Bonus shows the signed delta (e.g. `+2`, `+50%`,
  `→ H3`); renders as an em-dash `—` when zero (edge case: no upgrades → every
  effective == base, bonus column all dashes — this is the honest baseline, not
  an error).
- The existing "Next Upgrade" preview card stays, but its stat lines switch to the
  same **Δ modifier** vocabulary (what equipping it changes on the table).

### 5b. Pickaxe modifier deltas (Equipment ToolPanel + Shop pickaxe rows)
Each non-equipped pickaxe shows the **modifiers it contributes** as a compact delta
string (adapt the existing `deltaLine`): e.g. `+2 hit · +50% yield · H2→H3`.
Capability changes render as `cap→newcap`; additive as signed values/percent.
Equipped row shows `Equipped`; locked shows the lock glyph (unchanged pattern).

### 5c. Shop — Stat Upgrades column (confirmed home)
Add a **third column** beside Pickaxes and Auto Miners, titled **Stat Upgrades**,
using the existing `shop-col` / `shop-row` structure. Each row:
- Icon (reuse an existing sketch icon; no new hand-drawn illustration — banned).
- Name + one-line effect (`+0.1 luck / level`, `+1 hit / level`).
- **Level pip**: `Lv 3 / 8` (current / max).
- Price of the **next** level (`baseCost × costGrowth^level`), or `Maxed`.
- Buy button (`shop-row__buy--ok` when affordable and below max, else `--no`).

Three shop columns must fit the fixed width — columns flex-equal; if cramped at the
smallest UI-size preset, allow the row content to wrap the effect line under the
name rather than truncating the price/level.

## 6. Key states

| Surface | States |
|---|---|
| Stat table | **zero-bonus** (all bonus cells `—`, effective == base — the honest floor); **bonus present** (green effective, signed bonus); **hit-power floored** (base+mods < 1 → shows effective `1` with a small "min" hint); **capability best-of** (bonus shows `→ H3`, not additive). |
| Pickaxe deltas | equipped; next-up (buyable / not-yet-affordable with cost-progress rule, existing); locked (dashed + lock glyph). |
| Stat Upgrades | affordable (green Buy); unaffordable (muted, `Need N more cr` affordance consistent with Equipment); **maxed** (`Maxed` tag, no button); level 0 (shows what level 1 will add). |
| Empty | no stat upgrades authored → column shows a sketch empty line ("No stat upgrades yet") — but MVP authors ≥ 2, so this is a defensive state. |

## 7. Interaction model

- **Buy stat upgrade** → `dispatch({ type: "buyStatUpgrade", upgradeId })`; on
  success the level pip increments, the next-level cost rises, and the Equipment
  stat table's Bonus/Effective for that stat updates live (single store, both
  screens subscribe). No modal, no confirm — honest, reversible-feeling, immediate
  (matches pickaxe/miner buys).
- **Hover/focus a purchasable pickaxe or stat upgrade** → its delta string is the
  preview; the stat table optionally reflects a "would-be" effective on hover
  (nice-to-have, not required for the gate).
- All feedback respects the existing wobble/offset affordances and reduced-motion.

## 8. Content requirements

- Stat labels: **Hit Power, Yield, Luck, Hardness, Density**. Units: hit = integer
  hits/swing; yield = `min–max ore`; luck = one-decimal (0–1); caps = tier words
  via existing `HARDNESS_LABELS` / `DENSITY_LABELS` with `H#`/`D#` fallback.
- Bonus formatting: `+N` (flat), `+N%` (pct, show as whole percent), `→ H3`
  (capability). Zero → `—`.
- Stat-upgrade copy: `displayName` + effect line from `stat` + `valuePerLevel` +
  `op`; level `Lv c / max`; price `formatInt(cost) cr` or `Maxed`.
- No new illustrations. Reuse `PickaxeIcon` and existing icon set; a single new
  small inline SVG per stat is acceptable **only** if it's a clean glyph (no
  sketchy `feTurbulence`/doodle filters — banned).

## 9. Recommended references (for implementation)

- `layout.md` — three-column Shop fit + stat-table column rhythm.
- `clarify.md` — bonus/effective labels and the "Need N more cr" microcopy.
- `typeset.md` — numeric hierarchy (effective as the anchor; tabular-nums already
  tokenized as `--num-features`).

## 10. Open questions

None blocking. Decided defaults: hover "would-be" preview on the stat table is a
nice-to-have (ship without it if it complicates the gate); stat-upgrade icons reuse
the existing set (no new art).
