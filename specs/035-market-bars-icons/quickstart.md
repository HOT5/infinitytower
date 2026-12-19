# Quickstart Validation: 035 — Market BARS Tab: Bar Icons

## Prerequisites

- Node deps installed (`npm install` — already done in this worktree).
- Branch `035-market-bars-icons` checked out, on top of latest `origin/main`.

## Local gates (before push)

```bash
npm run typecheck   # must be green
npm run lint        # must be green
```

Tests run in **CI only** (owner policy — GitHub Actions runs `npm run test`).

## Visual validation (the spec's SC-001/SC-002 check)

```bash
npm run dev
```

1. Open the game → sidebar **Market** → **Bars** tab.
2. **SC-001**: every row (all 9 bars) shows its ingot icon left of the
   name — no row is text-only.
3. **SC-002**: switch to the **Ores** tab and back — icon size, slot, gap
   and drop shadow read as the same treatment (compare with the ore icons
   and the Furnace recipe-row ingots). Long name "Cassiterite Bar" does not
   wrap or overflow the name column at the standard 1280×720 viewport.
4. **Sc.2**: rows with zero held still show the icon and read "none held".
5. **SC-003 / Sc.4**: smelt or seed a bar (or use the admin grant idiom),
   sell one row and "Sell everything" — amounts, labels and disabled states
   behave exactly as before the change.
6. Owner visual sign-off on the "here too" consistency request (item 44).

## CI validation

- `npm run test` green in GitHub Actions, including `tests/smoke/app.test.tsx`
  (combat-regex gate — the icon adds no text) and the new
  `tests/unit/ui/MarketScreen.test.tsx` (one `.ingot-icon` per BARS row,
  count === `content.bars.length`, Sell disabled at zero held).

## Expected diff footprint

`src/ui/screens/MarketScreen.tsx` (1 import + 1 JSX line), new
`tests/unit/ui/MarketScreen.test.tsx`. No CSS, engine, content, state or
save-schema change — verify with `git show --stat` after commit.