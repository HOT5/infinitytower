# Quickstart — Equipment UI Polish (019)

## Prereqs

```bash
npm install   # if not already
npm run dev   # Vite dev server, default http://localhost:5173
```

## Validate each user story end-to-end

Open the dev build. Navigate to **Equipment** in the sidebar.

### US1 — Tier rank at a glance
- Every pickaxe row shows a circular badge with the integer tier (1 through 7).
- Ranks increase strictly down the list and match the upgrade chain.
- Equipped row is solid-green-bordered; its badge picks up the green accent.

### US2 — Upgrade preview / delta
- Find the immediate next-up row (the one whose Buy button is visible, even if disabled).
- It shows a `Δ` line: yield deltas (`+x–+y/swing`) and any threshold transitions (`H1→H2`, `D1→D2`).
- Rows two-or-more steps ahead in the chain show **no** delta line.

### US3 — Human-readable thresholds
- Every row's threshold area reads as words (e.g. "Soft · Loose", "Hard · Heavy").
- A tiny `H2/D2`-style code follows the words as a small subscript.
- Edit `HARDNESS_LABELS` or `DENSITY_LABELS` in `src/content/mining.ts`, save → HMR — the new word appears everywhere.

### US4 — Cost progress
- With the equipped tier and `credits < nextUp.upgradeCost`, the disabled Buy button shows a 2px ink rule under the label whose width scales with `credits / cost`.
- Click the swing button repeatedly (or sell ore) until you reach 100% — the rule fills, then the button activates (primary green) and the rule visually retires.
- Click Buy — the upgrade applies, the next-up row shifts to the following tier, and the progress restarts at 0%.

### US5 — Locked vs unaffordable
- A tier two-or-more steps ahead has a **dashed** border, 0.7 opacity, a lock glyph in place of the Buy button, and no delta line.
- The immediate next-up row (even if you can't afford it) has a **solid** border, a disabled Buy button with the progress rule, and the Δ line.
- Visual difference between the two is recognisable without reading text.

## Edge cases

- **Max tier equipped**: no next-up row exists; the summary line shows "Max tier" and no other row offers Buy/progress/Δ.
- **Zero credits**: the progress rule is invisible (0% width) but the disabled Buy button and Δ line are present.

## Test commands

```bash
npm run typecheck   # must be green
npm run lint        # must be green
npm test            # must be green; expect +1 test (76 total)
```

## Layout sanity

At 1280×720 the Equipment screen still shows the summary + mine-band + all 7 tier rows without scroll.
