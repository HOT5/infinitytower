# Component Contract: SwingButton (modified)

> `src/ui/components/SwingButton.tsx` — modified for feature 014

## Interface (unchanged shape, updated semantics)

```typescript
interface SwingButtonProps {
  depleted: boolean;
  lastYield: Decimal | null;
  lastChannelName: string | null;
  floatKey: number;
  onSwing: () => void;
}
```

## Behaviour changes vs 013

| Property | Before (013) | After (014) |
|----------|-------------|-------------|
| `disabled` | `disabled={depleted}` | Always `false` — never disabled |
| `aria-label` | Always `"Swing"` | `"Mine"` when active, `"Depleted"` when depleted |
| Button label text | `"Swing"` / `"Depleted"` | `"Mine"` / `"Depleted"` |
| Depleted click | No-op (button disabled) | Dispatches `{ type: "swing" }` → `ensureRegen` handles regen |

## Behaviour contracts

- **BC-SB1**: Button is **never** rendered with `disabled` attribute set to `true` (FR-008: Depleted indicator is interactive).
- **BC-SB2**: `aria-label` is `"Mine"` when `depleted === false`, `"Depleted"` when `depleted === true`.
- **BC-SB3**: Visual label text is `"Mine"` when active, `"Depleted"` when depleted.
- **BC-SB4**: `onSwing` is called on click regardless of `depleted` state.
- **BC-SB5**: Float receipt (`+N CHANNEL`) still appears after a non-depleted swing with `lastYield > 0` and `lastChannelName` set — behaviour unchanged.
- **BC-SB6**: Float receipt is suppressed when `lastYield` is null or `≤ 0` or `lastChannelName` is null — behaviour unchanged.

## Engine behaviour (reference only — no code change required)

When `depleted === true` and `onSwing` is called:
1. Store dispatches `{ type: "swing" }`
2. `resolver.ts` runs `ensureRegen` stage first: detects `Σremaining = 0`, rolls a fresh vein, increments `regenCount`
3. `extract` stage then runs on the fresh vein, yields ore
4. State updates → `MineScreen` re-renders with `remainingTotal.gt(0)` → `depleted = false` → button shows "Mine"

The UI change is removing `disabled={depleted}`. The engine already handles this correctly.

## Smoke test impact

```typescript
// Before
screen.getByRole("button", { name: "Swing" })

// After
screen.getByRole("button", { name: "Mine" })
```

The `"Sell all ore"` aria-label on `MarketPanel`'s button is **unchanged** (verified: `MarketPanel.tsx` line 110 uses `aria-label="Sell all ore"` — this is not on `SwingButton`).
