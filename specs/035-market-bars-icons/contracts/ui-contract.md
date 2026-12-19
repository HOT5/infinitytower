# Contract: Market BARS Row — Icon Slot (035)

UI-surface contract delta on top of
`specs/031-furnace-market-bars/contracts/market-bars-ui.md` §1. Every 031 §1
clause stays in force; **exactly one clause is amended** — the Bars row
composition gains the icon slot:

```tsx
<div className="mkt-row" key={bar.id}>
  <div className="mkt-row__who">
    <IngotIcon barId={bar.id} size={40} />   {/* NEW — first child */}
    <div>
      <span className="mkt-row__name">{bar.displayName}</span>
      <span className="mkt-row__held">…</span>
    </div>
  </div>
  {/* price / value / Sell button: byte-identical to 031 §1 */}
</div>
```

Invariants:

- **Slot & size (FR-001/FR-002)**: the icon is the first child of
  `.mkt-row__who`, `size={40}` — the same slot, size, `gap:11px` treatment
  and drop-shadow idiom as the Ores rows (`MarketPanel.tsx:105`,
  `.ore-icon`) and the Furnace ingot rows (`FurnaceScreen.tsx:216`,
  `.ingot-icon`). No CSS change: the existing `.mkt-row__who` /
  `.ingot-icon` rules already provide it.
- **Fallback (FR-003)**: `IngotIcon` renders `null` for ids outside
  `SMELTABLE_BAR_ORES` → the row degrades to the text-only 031 §1 shape; no
  placeholder, no broken artifact, sibling rows unaffected.
- **Content-driven (FR-005)**: one row per `content.bars` entry; a future
  bar needs no Market UI edit to get its icon or fallback.
- **Display-only (FR-004)**: prices, values, held wording, Sell button
  (`mkt-row__sell` / `--no`, `aria-label`, disabled state), dispatches
  (`sellBar` / `sellBars`), the 4-column grid and tab state are unchanged.
- **Accessibility (FR-006)**: the icon SVG is `aria-hidden`; row and
  Sell-button accessible names unchanged.
- **Out of scope**: Inventory held-bars strip (031 §2 "NO OreIcon" clause),
  Furnace rows (already iconed since 033), Ores tab (`MarketPanel.tsx`
  never edited).