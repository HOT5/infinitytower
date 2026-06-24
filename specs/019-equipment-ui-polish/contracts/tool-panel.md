# Contract — `ToolPanel` (Equipment UI Polish, 019)

## Props (unchanged)

```ts
interface ToolPanelProps {
  pickaxes: PickaxeTier[];
  equippedPickaxeId: string;
  credits: Decimal;
  onBuy: () => void;
}
```

No prop additions. The component derives everything new (rank, deltas, progress, locked-vs-unaffordable) from the props it already receives plus the new label maps imported from `src/content/mining.ts`.

## DOM contract (new + changed BEM modifiers)

Existing classes preserved (`.mine-tools`, `.mine-tools__list`, `.mine-tools__item`, `.mine-tools__item--equipped`, `.mine-tools__item--locked`, `.mine-tools__info`, `.mine-tools__name`, `.mine-tools__meta`, `.mine-tools__yield`, `.mine-tools__thresholds`, `.mine-tools__equipped-tag`, `.mine-tools__buy`).

Added:

| Class | Element | Purpose |
|-------|---------|---------|
| `.mine-tools__rank` | `<span>` inside `.mine-tools__info` (first child) | Tier number badge. `aria-label="Tier {n}"`. |
| `.mine-tools__thresholds` | existing — content changes only | Now renders `{HARDNESS_LABELS[h]} · {DENSITY_LABELS[d]}` with a `<sub>H{h}/D{d}</sub>` after. |
| `.mine-tools__delta` | `<p>` inside `.mine-tools__info` (after `.mine-tools__meta`) | Rendered ONLY on the next-up row. Text format: `Δ +{dyMin}–+{dyMax}/swing · H{a}→{b} · D{c}→{d}` with zero-delta segments omitted. |
| `.mine-tools__lock` | `<span>` replacing the Buy slot on locked rows | Inline SVG lock glyph. `aria-label="Locked"`. |

Inline style (one var, on the disabled Buy button only):
```tsx
style={{ ['--progress' as string]: ratio.toFixed(3) }}
```
where `ratio = clamp(0, 1, credits.div(cost).toNumber())`.

## Row variants — visual + semantic

| Row | Border | Buy slot | Δ line | Progress bar |
|-----|--------|----------|--------|--------------|
| Equipped | `--accent-green` solid + box-shadow | "Equipped" tag | absent | absent |
| Next-up affordable | solid ink | active primary button | present (delta vs equipped) | absent |
| Next-up unaffordable | solid ink | disabled button | present | `::after` scaled to ratio |
| Locked (chain prereq unmet) | dashed ink + 0.7 opacity | lock glyph span | absent | absent |
| Max tier (no next-up beyond equipped) | normal | none | absent | absent |

## ARIA

- `<section aria-label="Equipment">` preserved.
- Rank badge: `aria-label="Tier {n}"`.
- Lock span: `aria-label="Locked"`.
- Buy button: `aria-label="Buy {displayName}"` preserved.
- Progress bar is decorative (`::after`); no `role="progressbar"`. The disabled state of the button + the visible cost text + the player's visible credit balance already communicate the gate to assistive tech.

## Behavioural contract

- `onBuy` is dispatched ONLY when the user clicks an enabled Buy button. The engine still derives "which tier to buy" from `state.mine.equippedPickaxeId`; the panel passes intent only.
- A row is "next-up" iff `tier.prereqTierId === equippedPickaxeId` and `tier.upgradeCost` is defined.
- A row is "locked" iff it is not equipped and not next-up.
- Out-of-range label lookup falls back to the bare code (`H{n}` / `D{n}`) — no exception, no console noise.

## Non-goals

- No new prop, no new callback.
- No keyboard handlers beyond the existing button's native behaviour.
- No motion/transition.
- No tooltip library.
