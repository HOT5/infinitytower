# 012 — Mining Pivot · UI Design Notes (T021 frontend-design output)

**Status**: binding for T022–T027 + T030–T032 + T034. Do not edit during
implementation; if a constraint here turns out wrong, stop and amend this file
first, then continue.

**Surface in scope**: `MineScreen` + four panels (`VeinPanel`, `SwingButton`,
`Inventory`, `ToolPanel`) + a slim header. Five UI files total. Settings gear
+ overlay survive from the kept-verbatim shell (just re-pointed at the new
reset/import/export).

**Constraint**: `src/ui/styles.css` is kept verbatim under "extend, never
delete" — the legacy selectors stay orphaned in the file (no churn this pivot).
New mining selectors are appended in a `/* ===== Mining (012) ===== */` block
at the end of the file.

---

## 1. Brief framing

A single rusty pickaxe, a single vein in a single abandoned mine. Every
gameplay loop is one of three verbs — **swing**, **sell**, **upgrade** — and
the swing is repeated 50–100 times per vein. The screen must:

- Make the swing the most obvious affordance, every frame.
- Show the player whether their last tap actually did anything (the floating
  "+N ORE" pop is the receipt).
- Keep the vein, the inventory, and the tool ladder visible at the same time
  so the upgrade decision lives on the same paper as the swing.
- Read as a hand-drawn field notebook from an abandoned mine — not a UI.

**Subject vocabuleach for in copy: *vein, swing, strike, ore, scrap,
crank, depleted, mine, pickaxe, tier*. **Avoid**: *click, action, points,
purchase, item, inventory slot*.

---

## 2. Token system (reuse-first)

Everything below is already in `styles.css` and stays unchanged. The only
additions are the new `.mine-*` selectors enumerated in §6.

| Token            | Value                                | Used for                             |
| ---------------- | ------------------------------------ | ------------------------------------ |
| `--paper`        | `#f7f4ec`                            | Page + every card surface            |
| `--paper-edge`   | `#ece7da`                            | Vein-remaining track + inset rows    |
| `--ink`          | `#1e1e1e`                            | All borders, body type               |
| `--ink-soft`     | `#54514b`                            | Labels, secondary type, depleted tier |
| `--accent-green` | `#2b8a3e`                            | Ore counter, remaining bar fill, OWNED tag |
| `--accent-violet`| `#6741d9`                            | Credits counter, equipped-tier marker, header title |
| `--accent-amber` | `#e8590c`                            | Costs (`BUY · 10 cr`), upgrade CTAs  |
| `--accent-danger`| `#c92a2a`                            | Reset action (in existing settings menu) |
| `--ink-font`     | Excalifont → system fallback         | Everything                            |

**Type scale** (already in file): 1.6rem header title, 1.2rem panel titles,
~1rem body, 0.78–0.85rem meta. The mining UI introduces ONE new scale point:
**3.5rem** for the swing-button label, because the verb deserves it.

**Signature** (the one bold choice): the swing button. See §5.

---

## 3. Layout (ASCII wireframe, 1280×720 stage)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  [Abandoned Mine]                       [ 0 cr · 0 ore ]            [⚙]   │  ← .top-bar (existing)
├────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────┐  ┌────────────────────────────────────────┐    │
│  │  VEIN PANEL            │  │  TOOL PANEL                            │    │
│  │  ORE VEIN              │  │  ┌──────────────────────────────────┐  │    │
│  │  ┌──────────────────┐  │  │  │ ✓ Rusty Pickaxe   1–2/swing       │  │    │
│  │  │ █████░░░░░░░░░░  │  │  │  │   (equipped)                       │  │    │
│  │  └──────────────────┘  │  │  └──────────────────────────────────┘  │    │
│  │  108 / 150 ore left    │  │  ┌──────────────────────────────────┐  │    │
│  │                        │  │  │   Iron Pickaxe    3–5/swing       │  │    │
│  │  (asymm sketch card)   │  │  │             [ BUY · 10 cr ]      │  │    │
│  │                        │  │  └──────────────────────────────────┘  │    │
│  │                        │  │  ┌──────────────────────────────────┐  │    │
│  │                        │  │  │ - Steel Pickaxe   8–12/swing      │  │    │
│  │                        │  │  │           [ BUY · 30 cr ]        │  │    │
│  │                        │  │  │   (dashed, locked until Iron)    │  │    │
│  │                        │  │  └──────────────────────────────────┘  │    │
│  └────────────────────────┘  └────────────────────────────────────────┘    │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                            +2 ORE  ↑ (float-pop)                      │  │
│  │                                                                       │  │
│  │                       ╔═══════════════════════╗                       │  │
│  │                       ║       ⛏  SWING        ║   ← hero, 320×140    │  │
│  │                       ╚═══════════════════════╝                       │  │
│  │                                                                       │  │
│  │  ┌──────────────────────────┐         ┌────────────────────────────┐  │
│  │  │  ORE: 42                 │         │  CREDITS: 117              │  │
│  │  │  (green amber-ish big)   │         │  (violet big)            │  │
│  │  │                          │         │    [ SELL ALL · +42 cr ]   │  │
│  │  └──────────────────────────┘         └────────────────────────────┘  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

**Grid**: `.mine-screen` is a 2-row grid — `auto 1fr` — top row is the
context strip (vein + tools side-by-side), bottom row is the swing
workspace (centered button + inventory beneath). No NavRail in MVP (only one
screen exists).

**Header**: re-uses `.top-bar` + `.top-bar__title` + `.top-bar__actions` +
`.gear-btn` markup verbatim. The title becomes the active mine's displayName
(MVP: "Abandoned Mine"). The top-bar gets a new compact summary chip
(`.mine-tally`) that mirrors the inventory totals — present at all times so the
upgrade decision is one glance away even when scrolled into the swing flow.

---

## 4. Component contracts

Five files, all under `src/ui/`:

```
src/ui/
├── App.tsx                 (rewritten — T026)
├── MineScreen.tsx          (new — T026)
├── components/
│   ├── VeinPanel.tsx       (new — T022)
│   ├── SwingButton.tsx     (new — T023)
│   ├── Inventory.tsx       (new — T024)
│   └── ToolPanel.tsx       (new — T025)
└── (settings/gear stay in App.tsx)
```

### 4.1 `<VeinPanel>` — T022

Renders the active site: node-type name + visual remaining + numeric remaining.
The visual is a `<progress>` element themed with `.xp-bar` so we inherit the
existing sketch-bar styles for free.

```tsx
<section className="mine-vein sketch-card" aria-label="Vein">
  <h2 className="mine-vein__title">Ore Vein</h2>
  <progress
    className="xp-bar mine-vein__bar"
    max={Number(startingRemaining.toString())}
    value={Number(remaining.toString())}
    aria-label="Ore remaining"
  />
  <p className="mine-vein__count">
    <span className="mine-vein__remaining">{formatDecimal(remaining)}</span>
    {" / "}
    {formatDecimal(startingRemaining)} ore left
  </p>
  {remaining.lte(0) && (
    <p className="mine-vein__depleted" role="status">Vein depleted.</p>
  )}
</section>
```

ARIA: `aria-label="Vein"` so the smoke test asserts on it.

### 4.2 `<SwingButton>` — T023 (HERO)

A standalone button with the verb + pickaxe glyph + a transient `+N ORE`
float-up positioned absolutely above it. The button is `aria-label="Swing"`
exactly so the smoke test can click it by role+name.

```tsx
<div className="mine-swing-wrap">
  <button
    type="button"
    className="mine-swing sketch-btn"
    onClick={onSwing}
    disabled={depleted}
    aria-label="Swing"
    aria-disabled={depleted}
  >
    <svg className="mine-swing__icon" aria-hidden="true" /* pickaxe glyph */ />
    <span className="mine-swing__label">{depleted ? "Depleted" : "Swing"}</span>
  </button>
  {lastYield && lastYield.gt(0) && (
    <span className="float-pop" key={floatKey} aria-hidden="true">
      +{formatDecimal(lastYield)} ore
    </span>
  )}
</div>
```

The `lastYield` + `floatKey` come from a tiny per-render React state that
records the swing's yield + a monotonically-increasing key so each new swing
re-mounts the float element and re-triggers the keyframe animation. The keyframe
is the new `float-pop` rule (clone of `essence-float`, neutral name).

### 4.3 `<Inventory>` — T024

Two big tallies + a SELL ALL CTA. The CTA's subtitle shows the credits about
to be received (live preview = ore × sellPrice).

```tsx
<section className="mine-inventory sketch-card" aria-label="Inventory">
  <dl className="mine-inventory__tally">
    <div>
      <dt>Ore</dt>
      <dd className="mine-inventory__ore">{formatDecimal(ore)}</dd>
    </div>
    <div>
      <dt>Credits</dt>
      <dd className="mine-inventory__credits">{formatDecimal(credits)}</dd>
    </div>
  </dl>
  <button
    type="button"
    className="mine-inventory__sell sketch-btn"
    onClick={onSellAll}
    disabled={ore.lte(0)}
    aria-label="Sell all ore"
  >
    Sell All{ore.gt(0) ? <> · +{formatDecimal(ore.mul(sellPrice))} cr</> : null}
  </button>
</section>
```

### 4.4 `<ToolPanel>` — T025

A vertical list of every pickaxe tier. Each tier is one row showing
displayName + yield range + state-dependent action:

- **Equipped** (`tier.id === equippedPickaxeId`) → green border + "(equipped)" label, no button
- **Buyable** (next in chain AND `credits >= cost`) → amber `[BUY · N cr]` button enabled
- **Affordable but not next** (prereq not yet owned) → dashed border, button disabled with reason
- **Unaffordable next** → dashed border, button disabled with cost still shown
- **Already-owned-but-not-equipped** (Tier 1+ only; MVP has linear ownership = equip) → not shown in MVP

```tsx
<section className="mine-tools sketch-card" aria-label="Pickaxes">
  <h2 className="mine-tools__title">Pickaxes</h2>
  <ul className="mine-tools__list">
    {pickaxes.map((tier) => (
      <li
        key={tier.id}
        className={
          "mine-tools__item " +
          (tier.id === equippedPickaxeId
            ? "mine-tools__item--equipped"
            : canBuy(tier) ? "" : "mine-tools__item--locked")
        }
      >
        <div className="mine-tools__info">
          <span className="mine-tools__name">{tier.displayName}</span>
          <span className="mine-tools__yield">
            {formatDecimal(tier.yieldMin)}–{formatDecimal(tier.yieldMax)}/swing
          </span>
        </div>
        {tier.id === equippedPickaxeId ? (
          <span className="mine-tools__equipped-tag">Equipped</span>
        ) : tier.upgradeCost ? (
          <button
            type="button"
            className="mine-tools__buy sketch-btn"
            onClick={() => onBuy(tier.id)}
            disabled={!canBuy(tier)}
            aria-label={`Buy ${tier.displayName}`}
          >
            Buy · {formatDecimal(tier.upgradeCost)} cr
          </button>
        ) : null}
      </li>
    ))}
  </ul>
</section>
```

`canBuy(tier)` checks: prereqTierId matches equipped (chain-walk) AND
`credits.gte(tier.upgradeCost)`. Implemented inline in ToolPanel as a pure
predicate over props — no separate selector module (ponytail rung 3 / 4).

### 4.5 `<MineScreen>` — T026

The composition root inside `App.tsx`. It wires the four panels to the
store via `useSyncExternalStore` so each panel takes plain props (testable
in isolation, no store coupling).

```tsx
export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const lastYieldRef = useLastYield(state);   // tracks delta from prev state
  return (
    <div className="mine-screen">
      <div className="mine-screen__top">
        <VeinPanel
          site={state.mine.sites[firstSiteId(state)]}
          startingRemaining={content.mines[0].sites[0].startingRemaining}
          nodeType={content.nodeTypes[0]}
        />
        <ToolPanel
          pickaxes={content.pickaxes}
          equippedPickaxeId={state.mine.equippedPickaxeId}
          credits={state.mine.credits}
          onBuy={(id) => store.dispatch({ type: "buyUpgrade", pickaxeId: id })}
        />
      </div>
      <div className="mine-screen__bottom">
        <SwingButton
          depleted={vein.remaining.lte(0)}
          lastYield={lastYieldRef.value}
          floatKey={lastYieldRef.key}
          onSwing={() => store.dispatch({ type: "swing" })}
        />
        <Inventory
          ore={state.mine.inventory.ore}
          credits={state.mine.credits}
          sellPrice={content.tuning.sellPrice}
          onSellAll={() => store.dispatch({ type: "sellAll" })}
        />
      </div>
    </div>
  );
}
```

### 4.6 `App.tsx` (header + settings + stage) — T026

Drops NavRail (one screen), drops `setInterval(tick)` (research §R8, MVP has
no idle accumulation), keeps `viewport-backdrop` + `stage` + `sketch-frame` +
the SVG `roughen` filter + the gear button + the `SettingsMenu` overlay (for
reset / export / import — these still ship in MVP via the gear).

```tsx
<div className="viewport-backdrop">
  <div className="stage">
    <main className="app-shell sketch-frame">
      <svg className="sketch-defs" /* roughen filter */ />
      <div className="rotate-hint" role="note">↺ Rotate your device to landscape for the best view.</div>
      <header className="top-bar">
        <h1 className="top-bar__title">Abandoned Mine</h1>
        <span className="mine-tally" aria-label="Totals">
          <span className="mine-tally__credits">{formatDecimal(state.mine.credits)} cr</span>
          <span className="mine-tally__sep">·</span>
          <span className="mine-tally__ore">{formatDecimal(state.mine.inventory.ore)} ore</span>
        </span>
        <div className="top-bar__actions">
          <button ref={gearRef} type="button" className="gear-btn sketch-btn" aria-label="Settings" /* …gear svg… */ />
        </div>
      </header>
      <MineScreen />
      {settingsOpen && <SettingsMenu /* … */ />}
    </main>
  </div>
</div>
```

The `SettingsMenu` from the legacy shell is re-used; in the legacy codebase it
called `store.dispatch({type:"reset"})` + `store.exportSave()` / `importSave()`
— those entry points are preserved in the new store, so the menu drops in
unchanged (one fewer thing to design + test).

---

## 5. The signature element — Swing as tool-in-hand

The swing button is the ONE place the design "spends its boldness". Everything
else is quiet sketch furniture.

- 320 px wide × 140 px tall (the largest interactive element on the page by 4×)
- Asymmetric `var(--sketch-radius)` (wonky paper card, not a pill)
- 56px hand-drawn pickaxe SVG glyph at left, then 3.5rem "SWING" label
- `font-weight: 700`, letter-spacing 0.04em, all-caps via CSS so the text reads
  as a stamp/etching, not body copy
- Hover: tilts -1.2° + shifts shadow (extends existing `.sketch-btn:hover`)
- Active: in addition to the existing 1px shift + shadow collapse, rotates -3°
  and applies `filter: var(--sketch-filter)` for a one-frame "wobble strike"
- Disabled (depleted): dashed border, label becomes "Depleted", pickaxe icon
  drops to 40% opacity, no hover
- Reduced motion: keeps the 1px press shift only — no rotation, no filter

The float-pop ("+N ore") appears above the button each swing, drifting up and
fading over 700ms. Reduced motion suppresses it (just like the existing
`essence-float`).

This is the one place that reads as illustration rather than UI. Everywhere
else, the design is restrained sketch furniture.

---

## 6. CSS additions (appended to `src/ui/styles.css`)

Append at the end of the file, in a single block:

```css
/* ============================================================
   Mining (012-mining-pivot) — MineScreen layout + four panels.
   Tokens reused verbatim from above; selectors namespaced under
   .mine-* so legacy selectors stay orphaned without collision.
   ============================================================ */

.mine-screen {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 1rem;
  height: 100%;
  min-height: 0;
}

.mine-screen__top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 1rem;
  align-items: start;
}

.mine-screen__bottom {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: center;
  justify-items: center;
}

/* ---------- Top-bar mini-tally (mirrors Inventory totals) ---------- */
.mine-tally {
  display: inline-flex;
  align-items: baseline;
  gap: 0.4rem;
  padding: 0.3rem 0.8rem;
  font-size: 0.95rem;
  font-weight: 700;
  font-variant-numeric: var(--num-features);
}
.mine-tally__credits { color: var(--accent-violet); }
.mine-tally__ore { color: var(--accent-green); }
.mine-tally__sep { color: var(--ink-soft); }

/* ---------- Vein panel ---------- */
.mine-vein {
  padding: 1rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.mine-vein__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink);
}
.mine-vein__bar { height: 1.1rem; }   /* taller than the XP bar; this vein is the journey */
.mine-vein__count {
  margin: 0;
  font-size: 0.95rem;
  font-variant-numeric: var(--num-features);
  color: var(--ink-soft);
}
.mine-vein__remaining {
  font-weight: 700;
  color: var(--accent-green);
}
.mine-vein__depleted {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--accent-amber);
}

/* ---------- Tool panel ---------- */
.mine-tools {
  padding: 1rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}
.mine-tools__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.mine-tools__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.mine-tools__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  padding: 0.7rem 0.85rem;
  background: var(--paper-edge);
  border: var(--sketch-stroke) solid var(--ink);
  border-radius: var(--sketch-radius-alt);
}
.mine-tools__item--equipped {
  border-color: var(--accent-green);
  box-shadow: 2px 2px 0 0 var(--accent-green);
}
.mine-tools__item--locked {
  border-style: dashed;
  opacity: 0.7;
}
.mine-tools__info { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
.mine-tools__name { font-weight: 700; font-size: 0.95rem; color: var(--ink); }
.mine-tools__yield {
  font-size: 0.8rem;
  color: var(--ink-soft);
  font-variant-numeric: var(--num-features);
}
.mine-tools__equipped-tag {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent-green);
}
.mine-tools__buy {
  padding: 0.45rem 0.85rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--accent-amber);
  font-variant-numeric: var(--num-features);
  white-space: nowrap;
}

/* ---------- Swing button (the hero) ---------- */
.mine-swing-wrap {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 2rem;            /* room for the float-pop to drift up into */
}
.mine-swing {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  min-width: 20rem;
  min-height: 8.75rem;
  padding: 1.25rem 2rem;
  font-size: 3.5rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink);
}
.mine-swing__icon {
  width: 56px;
  height: 56px;
  color: var(--ink);
  filter: var(--sketch-filter);
}
.mine-swing__icon svg { width: 100%; height: 100%; }
.mine-swing:hover:not(:disabled) { transform: rotate(-1.2deg); }
.mine-swing:active:not(:disabled) {
  transform: translate(1px, 1px) rotate(-3deg);
  box-shadow: 1px 1px 0 0 var(--ink);
  filter: var(--sketch-filter);
}

/* ---------- Inventory (under the hero, left+right tally) ---------- */
.mine-inventory {
  padding: 0.9rem 1.1rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem 1.5rem;
  align-items: center;
  width: 100%;
  max-width: 38rem;
}
.mine-inventory__tally {
  margin: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem 1.25rem;
}
.mine-inventory__tally > div { display: flex; flex-direction: column; gap: 0.05rem; }
.mine-inventory__tally dt {
  margin: 0;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}
.mine-inventory__tally dd {
  margin: 0;
  font-size: 2rem;
  font-weight: 700;
  font-variant-numeric: var(--num-features);
  line-height: 1.05;
}
.mine-inventory__ore { color: var(--accent-green); }
.mine-inventory__credits { color: var(--accent-violet); }
.mine-inventory__sell {
  padding: 0.7rem 1.1rem;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--accent-amber);
  font-variant-numeric: var(--num-features);
  white-space: nowrap;
}

/* ---------- Float pop (clone of essence-float, neutral name) ---------- */
@keyframes float-pop {
  from { opacity: 1; transform: translate(-50%, 0) rotate(-3deg); }
  to   { opacity: 0; transform: translate(-50%, -56px) rotate(4deg); }
}
.float-pop {
  position: absolute;
  left: 50%;
  top: 0;
  font-family: var(--ink-font);
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--accent-green);
  font-variant-numeric: var(--num-features);
  pointer-events: none;
  white-space: nowrap;
  animation: float-pop var(--motion-float) ease-out forwards;
}
@media (prefers-reduced-motion: reduce) {
  .float-pop { display: none; }
  .mine-swing:hover:not(:disabled),
  .mine-swing:active:not(:disabled) {
    transform: none;
    filter: none;
  }
}
```

---

## 7. Written content (copy table)

| Surface              | Copy                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Header title         | `Abandoned Mine` (from `content.mines[0].displayName`)                                                   |
| Mini-tally           | `{credits} cr · {ore} ore`                                                                               |
| Vein title           | `ORE VEIN`                                                                                               |
| Vein count           | `{remaining} / {starting} ore left`                                                                      |
| Vein depleted note   | `Vein depleted.`                                                                                         |
| Swing button (alive) | `SWING`                                                                                                  |
| Swing button (dead)  | `Depleted`                                                                                               |
| Float-pop            | `+{n} ore`                                                                                               |
| Inventory tally dt   | `Ore`, `Credits`                                                                                         |
| Sell All (idle)      | `Sell All`                                                                                               |
| Sell All (live)      | `Sell All · +{credits} cr`                                                                               |
| Tool panel title     | `PICKAXES`                                                                                               |
| Tier info            | `{displayName}`  /  `{yieldMin}–{yieldMax}/swing`                                                        |
| Equipped tag         | `Equipped`                                                                                               |
| Buy button           | `Buy · {cost} cr`                                                                                        |
| Settings menu items  | (reused verbatim from kept-verbatim shell — `Export save`, `Import save`, `Reset progress` (danger))     |

**Voice rules**: active verbs, sentence case, no filler. The button label
becomes its own past-tense state (no toast needed): tap **Sell All** → ore
goes to zero, credits jump, the button's subtitle disappears = receipt.

---

## 8. Smoke-test contract (binding for T027)

The rewritten `tests/smoke/app.test.tsx` MUST assert:

- Title `Abandoned Mine` is visible
- An element with `aria-label="Swing"` exists
- An element with `aria-label="Vein"` exists
- An element with `aria-label="Inventory"` exists
- An element with `aria-label="Pickaxes"` exists
- Clicking the Swing button (a) increments the ore counter (numeric value in
  `.mine-inventory__ore`), (b) decrements the vein-remaining numeric value
- After clearing localStorage and re-mounting, the vein shows `150 / 150`
  and the ore counter shows `0`
- **Combat regex gate** (the hard reset): the rendered DOM matches none of
  `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i`
  (case-insensitive). This locks in the deletion.

The viewport scaffolding test (`.viewport-backdrop`, `.stage`,
`.app-shell`) is preserved verbatim — that surface is kept-verbatim.

---

## 9. Self-critique pass (skill demands it; resolved before implementation)

1. **"Is the swing-button risk worth it?"** Yes. The whole MVP is a single
   click target repeated 100× per vein. If the click doesn't feel like a tool,
   the game has no texture. Cost: ~30 lines of CSS, one SVG glyph. Reward: the
   only memorable thing in a screen of sketch boxes.

2. **"Is the layout templated?"** The header-strip + two-column-top + hero-+-
   inventory-bottom shape IS conventional for clicker games. The deliberate
   bit is the vein panel being equal-billed with the tools, not buried in a
   side rail — because the upgrade decision and the swing decision are
   inseparable in MVP. Keeping them on one paper is intentional, not default.

3. **"Did I introduce any new tokens unnecessarily?"** Just the 3.5rem type
   size for the swing label and one new `--*` value? No — even that is just
   `font-size: 3.5rem` inline; no new CSS custom property. Color and font
   tokens stay 1-for-1 with the existing system.

4. **"Could I have done less?"** Yes — I could have inlined everything into
   `App.tsx`. But four small panel files makes them testable in isolation and
   matches the spec's component breakdown (T022–T025). The split is the spec,
   not an abstraction I invented.

5. **"Did I cut any decoration?"** Cut: a "swings counter" stat in the header
   (not in any FR; YAGNI). Cut: an "ore vein" SVG illustration in the vein
   panel (the progress bar + count already tells the story; an extra glyph
   would be noise). Cut: tier-2 background hue swap on the equipped pickaxe
   (the green ✓ border carries the signal alone).

6. **"Accessibility check"** All buttons have explicit `aria-label`s the smoke
   test asserts on. State is communicated by border-style (dashed = locked,
   solid green = equipped) AND text label AND opacity — never colour alone.
   Reduced motion suppresses the float and the swing-strike rotation. Focus
   ring inherited from the existing `:focus-visible` rule.

7. **"What's the one accessory to remove?"** The mini-tally in the top bar
   duplicates the Inventory tally. Keep both: the top-bar one is glanceable
   while the player is focused on swinging; the bottom one is the source of
   truth when they're about to sell. Different jobs, both warranted. (Not
   removed.)

---

## 10. Out of scope (do NOT design or build in 012)

- Multiple mines / multiple veins per mine (Tier 1)
- Refining / smelting (Tier 1)
- Automation / idle accumulation (Tier 1; tick seam exists, no UI)
- Hazards / luck / cave-ins (Tier 1)
- Onboarding tutorial overlay (post-MVP polish)
- Sound (no audio engine planned)

---

## T041 — /ponytail-debt ledger (gate clearance)

**Swept**: 2026-06-21 at end of 012-mining-pivot implementation.
**Scope**: every file under src/ and 	ests/ (the entire surface this
feature touched or created).
**Method**: `grep -rnE '(#|//|/\*|\*) ?ponytail:' src/ tests/`

**Result**: **No ponytail: debt. Clean ledger.**

  markers, 0 with no trigger.

This is the spec-sanctioned outcome: the only ponytail: references anywhere
in the repository live inside specs/012-mining-pivot/ itself (	asks.md,
quickstart.md, plan.md) where they describe the convention, not in code.
Every deliberate ponytail shortcut taken during this feature was either
collapsed into a normal comment or designed away rather than parked behind a
marker:

- **Migration chain-collapse** — migrateV{1,2,3,4}toV5 all point at the same
  `discardAndSeed` function. Documented in the module-level docstring of
  `src/engine/save/migrate.ts` rather than as a deferral, because there is no
  upgrade path: legacy combat saves have no v5-compatible fields by design.
- **No offline accumulation in MVP** — `startAutosave` in
  `src/engine/save/storage.ts` saves but doesn't settle; the `tick` action
  in `src/state/store.ts` is a documented forward-compat seam for Tier 1
  automation (research §R8). Comment is descriptive, not debt.
- **`<progress>` consumes `Number(remaining.toString())`** —
  `src/ui/components/VeinPanel.tsx`. Comment notes the Tier 1+ upgrade path
  (custom bar when remaining exceeds Number.MAX_SAFE_INTEGER) but the
  conversion itself is sound for MVP O(100) veins, so no `ponytail:` tag.
- **CSS extend-never-delete** — legacy combat selectors remain orphaned in
  `src/ui/styles.css` per the kept-verbatim contract. This is a spec-level
  decision (Phase 2 boundary), not a per-line `ponytail:` deferral.

Gate cleared: implementation closed with zero unresolved `ponytail:`
markers; nothing promoted to a tracked TODO because nothing was deferred
silently.
