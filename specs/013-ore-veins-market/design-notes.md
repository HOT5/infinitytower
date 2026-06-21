# 013 — Ore Veins & Market · UI Design Notes (T022 frontend-design output)

**Status**: binding for T023–T029 + T035 + T038 + T042. Do not edit during
implementation; if a constraint here turns out wrong, stop and amend this file
first, then continue.

**Surface in scope**: the four existing panels (`VeinPanel`, `Inventory`,
`SwingButton`, `ToolPanel`) need multi-channel rewrites + one new panel
(`MarketPanel`) needs to land. The header gains a per-channel mini-tally
line. `MineScreen` composes the new shape.

**Relationship to 012**: this file is the **delta** over `specs/012-mining-pivot/
design-notes.md`. Tokens (paper/ink/accent palette, sketch filter, font scale),
the asymmetric sketch-card frame, the `<SwingButton>` hero treatment,
`.float-pop` animation, the settings overlay, the 1280×720 stage scaffolding,
and the `.top-bar` shell are all **reused verbatim** (FR-029). Anything not
called out below stays exactly as 012 shipped it.

**Constraint**: `src/ui/styles.css` is appended-to in a single new block
`/* ===== Ore Veins & Market (013) ===== */`; legacy + 012 selectors stay
unchanged (FR-029). The new selectors are namespaced `.market-*`,
`.vein-channel-*`, `.inventory-channel-*` to avoid collision with the 012
namespace.

---

## 1. Brief framing

The MVP loop is now **three** ore channels per swing instead of one, and the
sell button now answers the question *"sell now or wait for the next tick?"*
The screen has to:

- Surface the per-channel composition of the vein so the player sees **what**
  came out, not just **how much** — copper / tin / iron-ore are now first-class.
- Make the periodic market visible without making it loud (it's a 30-minute
  cadence; a live `MM:SS` countdown is enough — no flashing, no toasts).
- Reuse the swing receipt verbatim from 012 except for one word: the
  channel name (`+3 COPPER` instead of `+3 ORE`).

**Vocabulary to use** (extends 012): *channel, mix, regen, resurvey, price,
tick, settle*. **Avoid**: *commodity, market depth, spread, listing, order,
asset* — this is the field notebook, not a trading floor.

---

## 2. Token system (no new tokens)

Every value below is already in `styles.css` from spec 002. The three new
selectors below reuse them 1:1.

| Reused token        | Used for (new in 013)                          |
| ------------------- | ---------------------------------------------- |
| `--accent-green`    | Per-channel remaining numbers + Sell All CTA   |
| `--accent-violet`   | Per-channel price numbers + countdown timer    |
| `--accent-amber`    | Sell All button label (cost-style, same as 012)|
| `--ink-soft`        | Per-channel display names + `resurveyed × N`   |
| `--paper-edge`      | Composition-bar track + per-row alternate rows |
| `--num-features`    | All price/balance/countdown numerals           |

**No new colour, no new font, no new motion timing.** The per-channel
composition bar is just a stacked `<div>` that splits an existing
`--paper-edge` track into three coloured segments using the same three
accent tokens (copper → amber, tin → ink-soft, iron-ore → violet —
arbitrary but consistent in every panel).

---

## 3. Layout (ASCII wireframe, 1280×720 stage)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  [Abandoned Mine]   [ 117 cr · 42 cu · 18 tn · 7 fe ]              [⚙]      │  ← .top-bar (per-channel mini-tally)
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────┐  ┌────────────────────────────────────────┐     │
│  │  VEIN PANEL            │  │  TOOL PANEL                            │     │
│  │  ORE VEIN              │  │  (unchanged from 012 — pickaxes ladder)│     │
│  │  resurveyed × 3 (badge)│  │                                        │     │
│  │  ┌──────────────────┐  │  │                                        │     │
│  │  │ ███▒▒░░          │  │  │                                        │     │
│  │  └──────────────────┘  │  │                                        │     │
│  │  COPPER       54        │  │                                        │     │
│  │  ───────────────        │  │                                        │     │
│  │  TIN          22        │  │                                        │     │
│  │  ───────────────        │  │                                        │     │
│  │  IRON ORE     11        │  │                                        │     │
│  └────────────────────────┘  └────────────────────────────────────────┘     │
│                                                                             │
│  ┌────────────────────────┐  ┌────────────────────────────────────────┐     │
│  │  INVENTORY (new shape) │  │  MARKET (new panel)                    │     │
│  │  COPPER       42        │  │  COPPER    1 cr                        │     │
│  │  TIN          18        │  │  TIN       2 cr                        │     │
│  │  IRON ORE     7         │  │  IRON ORE  5 cr                        │     │
│  │                        │  │  Next update in 23:14                  │     │
│  │                        │  │  [ SELL ALL · +93 cr ]                 │     │
│  └────────────────────────┘  └────────────────────────────────────────┘     │
│                                                                             │
│                       ╔═══════════════════════╗                             │
│                       ║       ⛏  SWING        ║   ← hero (012 verbatim)    │
│                       ╚═══════════════════════╝                             │
│                              +3 COPPER ↑   ← receipt (one word change)     │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Grid change vs 012**: the 012 layout was two rows (top: vein + tools;
bottom: hero + inventory). 013 makes the bottom a 2×2 — left column gets
Inventory **above** the swing hero, right column gets the new MarketPanel
**above** an empty cell (the swing hero spans the bottom-row width
centered). The Sell All button moves OUT of `Inventory` and INTO
`MarketPanel` (FR-024). The hero stays the largest interactive surface on
the page.

**Header change vs 012**: `.mine-tally` widens from `{credits} cr · {ore} ore`
(two chips) to `{credits} cr · {cu} cu · {tn} tn · {fe} fe` (four chips,
short two-letter ore abbreviations to keep the line tight). Same
`.mine-tally` selector — no new CSS, just more spans inside.

---

## 4. Component contracts

Five files touched + one new file:

```
src/ui/
├── App.tsx                      (header mini-tally widened — T028)
├── components/
│   ├── VeinPanel.tsx            (rewritten multi-channel — T023 + T035)
│   ├── Inventory.tsx            (rewritten multi-channel — T024)
│   ├── SwingButton.tsx          (receipt word swap — T025)
│   ├── ToolPanel.tsx            (unchanged from 012)
│   └── MarketPanel.tsx          (NEW — T026 + T038)
└── screens/MineScreen.tsx       (composes the new shape — T027)
```

### 4.1 `<VeinPanel>` — T023 + T035

Renders per-channel rows + a single composition bar across the top. The
"vein depleted" indicator from 012 is **removed** (FR-022) — depleted veins
auto-regen on the next swing under US2, so the player never sees a sustained
depleted state. A subtle `regenCount` badge replaces it.

```tsx
<section className="mine-vein sketch-card" aria-label="Vein">
  <h2 className="mine-vein__title">{nodeType.displayName}</h2>
  {regenCount > 0 && (
    <span className="mine-vein__regen-badge" aria-label={`Resurveyed ${regenCount} times`}>
      resurveyed × {regenCount}
    </span>
  )}
  <div className="vein-channel-bar" aria-hidden="true">
    {oreIds.map((id, i) => (
      <div
        key={id}
        className={`vein-channel-bar__seg vein-channel-bar__seg--${id}`}
        style={{ flexGrow: Number(remaining[id].toString()) }}
      />
    ))}
  </div>
  <dl className="vein-channel-list">
    {content.oreTypes.map((ore) => (
      <div key={ore.id} className="vein-channel">
        <dt className="vein-channel__name">{ore.displayName}</dt>
        <dd className="vein-channel__remaining">{formatInt(remaining[ore.id])}</dd>
      </div>
    ))}
  </dl>
</section>
```

The composition bar is `display: flex` with `flex-grow` set to each
channel's remaining — proportionally splits the bar without any JS math.
At Σremaining = 0 every segment collapses to zero width (visually empty,
which is fine because the next swing will trigger regen and the badge bump).

The `regenCount` badge is laid out as `position: absolute; top: …; right: …`
inside `.mine-vein` so it doesn't reflow the rest. Hidden when
`regenCount === 0` (no first-impression noise on a fresh game).

### 4.2 `<Inventory>` — T024

Three rows (one per channel) — display name + balance. The Sell All button
**moves out** of this component into `MarketPanel` (FR-024). The optional
total-credits-value row called out in FR-023 as permitted is **skipped**
(ponytail rung 3: MarketPanel already shows the live Sell All payout).

```tsx
<section className="mine-inventory sketch-card" aria-label="Inventory">
  <h2 className="mine-inventory__title">Inventory</h2>
  <dl className="inventory-channel-list">
    {content.oreTypes.map((ore) => (
      <div key={ore.id} className="inventory-channel">
        <dt className="inventory-channel__name">{ore.displayName}</dt>
        <dd className={`inventory-channel__bal inventory-channel__bal--${ore.id}`}>
          {formatInt(inventory[ore.id])}
        </dd>
      </div>
    ))}
  </dl>
</section>
```

### 4.3 `<SwingButton>` — T025

The button itself is unchanged from 012. The float-pop receipt swaps one
word: `"+N ore"` → `"+N CHANNEL"` where `CHANNEL` is the display name of
the picked ore (e.g. `"+3 COPPER"`). The component already takes
`lastYield: Decimal | null` + `floatKey: number`; it gains a
`lastChannelName: string | null` prop scanning the resolver's yields map
in `MineScreen` for the single positive entry.

```tsx
{lastYield && lastYield.gt(0) && lastChannelName && (
  <span className="float-pop" key={floatKey} aria-hidden="true">
    +{formatInt(lastYield)} {lastChannelName.toUpperCase()}
  </span>
)}
```

Reuses the existing `.float-pop` rule verbatim (FR-025).

### 4.4 `<MarketPanel>` — T026 + T038

New file. Three rows (one per channel) + countdown + Sell All. The
countdown is a `useEffect` rAF loop in T038; T026 ships a static "30:00"
placeholder.

```tsx
import { useEffect, useState } from "react";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";
import type { MarketState } from "../../engine/model";

/**
 * Colocated MM:SS helper — display-only, ~3 lines, no new dep (Principle X
 * rung 5). Negative input clamps to "00:00" so the cross-zero render shows
 * "00:00" for the one frame before the settleMarket dispatch fires.
 */
export function formatCountdown(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export interface MarketPanelProps {
  oreTypes: OreType[];
  market: MarketState;
  tickIntervalMs: number;
  inventory: Record<string, Decimal>;
  payoutTotal: Decimal;
  canSell: boolean;
  onSellAll: () => void;
  onSettle: (nowMs: number) => void;  // T038 wire
}

export function MarketPanel(props: MarketPanelProps) {
  // T026: static placeholder; T038 replaces with rAF + cross-zero dispatch.
  const remainingMs = props.market.lastTickMs + props.tickIntervalMs - Date.now();

  return (
    <section className="mine-market sketch-card" aria-label="Market">
      <h2 className="mine-market__title">Market</h2>
      <dl className="market-channel-list">
        {props.oreTypes.map((ore) => (
          <div key={ore.id} className="market-channel">
            <dt className="market-channel__name">{ore.displayName}</dt>
            <dd className={`market-channel__price market-channel__price--${ore.id}`}>
              {formatInt(props.market.prices[ore.id])} cr
            </dd>
          </div>
        ))}
      </dl>
      <p className="mine-market__countdown" aria-label="Next market update">
        Next update in <span className="mine-market__countdown-time">{formatCountdown(remainingMs)}</span>
      </p>
      <button
        type="button"
        className="mine-market__sell sketch-btn"
        onClick={props.onSellAll}
        disabled={!props.canSell}
        aria-label="Sell all ore"
      >
        {props.canSell ? `Sell All · +${formatInt(props.payoutTotal)} cr` : "Sell All"}
      </button>
    </section>
  );
}
```

T038 then wires the rAF (no extra component file, no new dep). Keep the
loop inside `MarketPanel.tsx` — colocated with the only place the countdown
is rendered. The `onSettle(nowMs)` callback is the binding seam to the
store's `settleMarket` action (T037).

### 4.5 Composition (`<MineScreen>`) — T027

The 2×2 bottom block + the swing hero **centered below**:

```tsx
return (
  <div className="mine-screen">
    <div className="mine-screen__top">
      <VeinPanel ... />
      <ToolPanel ... />
    </div>
    <div className="mine-screen__mid">     {/* NEW row: inventory + market side-by-side */}
      <Inventory ... />
      <MarketPanel ... />
    </div>
    <div className="mine-screen__bottom">  {/* hero centered below */}
      <SwingButton ... />
    </div>
  </div>
);
```

`.mine-screen` becomes a 3-row grid (`auto auto 1fr`) instead of 012's
2-row (`auto 1fr`). The hero owns the whole bottom row so it stays the
visual anchor — moving Inventory + Market into a middle row keeps the
swing on the same paper as the receipt.

### 4.6 `App.tsx` header — T028

The single-chip `{credits} cr · {ore} ore` mini-tally widens to:

```tsx
<span className="mine-tally" aria-label="Totals">
  <span className="mine-tally__credits">{formatInt(state.mine.credits)} cr</span>
  {content.oreTypes.map((ore) => (
    <span key={ore.id} className="mine-tally__sep">·</span>
    <span key={`${ore.id}-bal`} className={`mine-tally__ore mine-tally__ore--${ore.id}`}>
      {formatInt(state.mine.inventory[ore.id])} {ore.id === "iron-ore" ? "fe" : ore.id.slice(0, 2)}
    </span>
  ))}
</span>
```

Short two-letter suffix per channel (`cu`, `tn`, `fe`) so the chip stays
glanceable at narrow widths. The mapping `iron-ore → fe` is hardcoded for
the MVP authored content; a future spec that adds a fourth channel will
need a `shortCode` field on `OreType` (NOT this spec — YAGNI).

---

## 5. CSS additions (appended to `src/ui/styles.css`)

Append once, at end of file, in a single labeled block (FR-029):

```css
/* ============================================================
   Ore Veins & Market (013-ore-veins-market) — per-channel rows,
   composition bar, new MarketPanel, regen badge. All tokens
   reused from spec 002; new selectors namespaced .market-*,
   .vein-channel-*, .inventory-channel-* per FR-029.
   ============================================================ */

/* ---------- Mid-row grid (Inventory + Market side-by-side) ---------- */
.mine-screen {
  grid-template-rows: auto auto 1fr;  /* extend 012's 2-row to 3-row */
}
.mine-screen__mid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

/* ---------- Vein: per-channel composition bar ---------- */
.vein-channel-bar {
  display: flex;
  height: 1.1rem;
  background: var(--paper-edge);
  border: var(--sketch-stroke) solid var(--ink);
  border-radius: var(--sketch-radius);
  overflow: hidden;
}
.vein-channel-bar__seg { transition: flex-grow 200ms ease-out; }
.vein-channel-bar__seg--copper    { background: var(--accent-amber); }
.vein-channel-bar__seg--tin       { background: var(--ink-soft); }
.vein-channel-bar__seg--iron-ore  { background: var(--accent-violet); }

/* ---------- Vein: per-channel list (rows) ---------- */
.vein-channel-list,
.inventory-channel-list,
.market-channel-list {
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.vein-channel,
.inventory-channel,
.market-channel {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: baseline;
  gap: 1rem;
  padding: 0.3rem 0.5rem;
}
.vein-channel:nth-child(even),
.inventory-channel:nth-child(even),
.market-channel:nth-child(even) {
  background: var(--paper-edge);
  border-radius: var(--sketch-radius-alt);
}
.vein-channel__name,
.inventory-channel__name,
.market-channel__name {
  margin: 0;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-soft);
}
.vein-channel__remaining,
.inventory-channel__bal,
.market-channel__price {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  font-variant-numeric: var(--num-features);
}
.vein-channel__remaining   { color: var(--accent-green); }
.inventory-channel__bal    { color: var(--accent-green); }
.market-channel__price     { color: var(--accent-violet); }

/* ---------- Vein: regen badge ---------- */
.mine-vein { position: relative; }
.mine-vein__regen-badge {
  position: absolute;
  top: 1rem;
  right: 1.1rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}

/* ---------- Inventory (multi-channel; no more Sell All here) ---------- */
.mine-inventory {
  padding: 1rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  grid-template-columns: none;       /* override 012's 2-column grid */
  max-width: none;
}
.mine-inventory__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink);
}

/* ---------- Market panel (new) ---------- */
.mine-market {
  padding: 1rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.mine-market__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink);
}
.mine-market__countdown {
  margin: 0.2rem 0 0;
  font-size: 0.85rem;
  color: var(--ink-soft);
  font-variant-numeric: var(--num-features);
}
.mine-market__countdown-time {
  font-weight: 700;
  color: var(--accent-violet);
}
.mine-market__sell {
  padding: 0.7rem 1.1rem;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--accent-amber);
  font-variant-numeric: var(--num-features);
  white-space: nowrap;
  align-self: stretch;
}

/* ---------- Top-bar mini-tally per-channel chips ---------- */
.mine-tally__ore--copper    { color: var(--accent-amber); }
.mine-tally__ore--tin       { color: var(--ink-soft); }
.mine-tally__ore--iron-ore  { color: var(--accent-violet); }
```

**Override note**: 012's `.mine-inventory` used a 2-column grid because it
held an inline Sell All. 013's version is a flex column (Sell All has
moved). The override is one-line (`grid-template-columns: none;
max-width: none;`) so the 012 file stays untouched.

---

## 6. Written content (copy table — 013 additions only)

| Surface                  | Copy                                                                |
| ------------------------ | ------------------------------------------------------------------- |
| Vein regen badge         | `resurveyed × {N}` (lowercase; only when `N > 0`)                   |
| Vein channel row         | `{displayName}` (left) `{formatInt(remaining[id])}` (right)        |
| Inventory title          | `Inventory`                                                         |
| Inventory channel row    | `{displayName}` / `{formatInt(inventory[id])}`                      |
| Market title             | `Market`                                                            |
| Market channel row       | `{displayName}` / `{formatInt(price)} cr`                           |
| Market countdown         | `Next update in {MM:SS}`                                            |
| Sell All (live, market)  | `Sell All · +{formatInt(payoutTotal)} cr`                           |
| Sell All (empty)         | `Sell All` (disabled)                                               |
| Float-pop (013)          | `+{formatInt(lastYield)} {CHANNEL.toUpperCase()}` (e.g. `+3 COPPER`)|

**Voice rules (unchanged from 012)**: active verbs, sentence case in body,
ALL CAPS only inside the float-pop receipt (the receipt IS a stamp).

---

## 7. Smoke-test contract (binding for T030 + T042)

The smoke test in `tests/smoke/app.test.tsx` MUST now also assert:

- `aria-label="Market"` exists (the new MarketPanel)
- Sell All is reachable by `aria-label="Sell all ore"` — **same label, new
  location** (it moved out of Inventory into MarketPanel)
- Inventory renders ≥ 2 channel rows (multi-channel proof; assert via
  `.inventory-channel` count `≥ 2`)
- VeinPanel renders ≥ 2 channel rows (`.vein-channel` count `≥ 2`)
- Swing receipt text matches `/^\+\d+\s+[A-Z][A-Z\s-]+$/` after one swing
  (channel-name uppercase, with allowance for `IRON ORE`)
- "Next update in MM:SS" text present in MarketPanel
- **Combat regex gate** (012 verbatim): the rendered DOM matches none of
  `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i`

The viewport scaffolding tests + the existing four ARIA mount assertions
remain — they're verbatim from 012's smoke contract.

---

## 8. Self-critique pass (resolved before implementation)

1. **"Is the composition bar worth the 12 lines of CSS?"** Yes. The whole
   013 pivot is *"every vein is now multiple channels"* — without a visual,
   the rows look like a stat block. The bar takes one paper-edge track and
   one flex split. Cheap signal, large payoff.

2. **"Why not use a chart library for the price history?"** YAGNI hard.
   Prices update every 30 min. A single "current price" number per channel
   is the entire MVP requirement (FR-024). A chart would be a different
   spec, not this one.

3. **"Why not pull the per-channel display-name → colour mapping into a
   config table?"** Three channels, three colours, all already authored.
   A `Record<oreId, cssClass>` would be three lines longer than the inline
   `--${id}` class suffix and force a content edit + a CSS edit instead of
   just a CSS edit when the fourth channel lands. Inline class suffix is
   ponytail-correct here.

4. **"Did the move-Sell-All-into-Market introduce churn?"** Yes, deliberate:
   the player MUST sell at post-settlement prices (R8 ordering). Keeping
   the button on the same panel as the price display makes the "sell at
   current rate" mental model obvious. Splitting it from Inventory was the
   right call before this spec (cosmetic), and is the right call AFTER
   (semantic).

5. **"What's the one accessory I cut?"** A separate "Recent prices" mini-
   chart in the Market panel — proposed by an earlier draft. Removed:
   FR-024 says "current price per channel" only. The countdown is enough
   anticipation cue.

6. **"Could I have done less?"** I could have skipped the composition bar
   (rows alone tell the story) but FR-022 mandates a per-channel
   composition bar. Couldn't drop.

7. **"Accessibility check"** Sell All keeps `aria-label="Sell all ore"`
   (smoke test target). Countdown has `aria-label="Next market update"`.
   Regen badge has `aria-label="Resurveyed N times"` so the visual ×
   doesn't get read as "X". Composition bar is `aria-hidden="true"` (the
   numeric rows below convey the data; the bar is decoration).

---

## 9. Out of scope (for this spec — flagged so future specs find them)

- A "sell only copper" per-row button (intentionally cut for click-count
  parity with 012's single Sell All).
- A market price history sparkline / chart.
- Player-set "auto sell when price ≥ N" rules (Tier 2+ automation).
- A multi-currency display (credits stays single-Decimal per data-model §1).
- Animated countdown digit-flip (`MM:SS` text-only is enough).
