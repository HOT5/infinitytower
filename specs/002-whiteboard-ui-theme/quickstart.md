# Quickstart: Validate the Whiteboard UI Theme

**Feature**: 002-whiteboard-ui-theme | **Date**: 2026-06-15

A run-and-verify guide proving the reskin delivers the whiteboard look **with zero
regressions**. It references [contracts/](./contracts/) and [data-model.md](./data-model.md)
rather than restating them. No implementation code lives here.

## Prerequisites

- Node.js (per project toolchain) and the repo dependencies installed:

```bash
npm install
```

## Run

```bash
npm run dev        # start Vite dev server, open the printed localhost URL
```

## Automated checks (must stay green)

```bash
npm test           # Vitest: unit + smoke — MUST pass unchanged (SC-002)
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + vite build
```

The smoke test is the regression guard: it asserts the `Essence` text, the
`Channel Essence` button, and the `1`/`2` counter values still exist after the reskin
(see [contracts/ui-states.md](./contracts/ui-states.md) §B1).

---

## Manual validation scenarios

Each row maps to spec acceptance criteria / success criteria.

### V1 — Core-loop whiteboard look (US1 · FR-001/011/012/013)

1. Clear storage (DevTools → Application → Local Storage → clear) and reload.
2. **Expect**: light **paper** background with faint texture; the title and Essence counter
   render in the **hand-drawn** font; the Tower is a rough-bordered **sketch** button with a
   hand-drawn tower icon (no `🗼` emoji).
3. Click the Tower N times. **Expect**: Essence = N × click value, formatted compactly within
   the sketch styling; the `aria-live` region announces updates.

### V2 — Large numbers stay readable (FR-006 · edge case)

1. Import a save with a very large balance (e.g. ~`1.00e12`) via the footer **Import**.
2. **Expect**: counter and any costs show compact notation, tabular alignment, no clipping /
   overflow / `NaN` / `Infinity`, no horizontal scroll.

### V3 — Floors & Skills cards (US2 · FR-004/005)

1. With Essence available, view the **Tower Floors** and **Skills** panels.
2. **Expect**: each item is a sketched sticky-note card; Buy/Unlock are hand-drawn buttons;
   affordable vs unaffordable is distinct by **outline + opacity, not color alone**; an
   already-unlocked skill shows a hand-drawn "✓ unlocked" mark.
3. Buy a floor and unlock a skill. **Expect**: actions still work; owned count and `/s` update.
4. Check a long generator/skill name. **Expect**: text wraps; numbers/layout do not break.

### V4 — Footer ghost buttons (US3 · FR-002)

1. **Expect**: Export / Import / Reset render as hand-drawn ghost buttons; Reset is visibly
   destructive.
2. Exercise each: Export shows the save code; Import loads a code; Reset confirms then clears.

### V5 — Click feedback & reduced motion (US3 · FR-009)

1. With motion allowed, click the Tower. **Expect**: a hand-drawn `+N` briefly floats and
   fades; hover/press shows subtle sketch motion.
2. Enable OS/browser **reduced motion** (DevTools → Rendering → "Emulate
   prefers-reduced-motion") and repeat. **Expect**: floats/wobble suppressed; static sketch
   look remains legible.

### V6 — Responsive to 360px (FR-010 · SC-006)

1. Set the viewport to 360px wide (DevTools device toolbar).
2. **Expect**: single-column poster stays usable; no horizontal scroll; no clipped numbers.

### V7 — WCAG AA contrast (FR-007 · SC-003)

1. Using a contrast checker / DevTools, sample body text, meta text, the green rate, costs,
   and Reset against the paper background.
2. **Expect**: every text/label pairing ≥ **4.5:1** (values in
   [contracts/design-tokens.md](./contracts/design-tokens.md)).

### V8 — Font fallback (FR-007 · edge case)

1. In DevTools, block `*/fonts/excalifont.woff2` (Network → block request URL) and reload.
2. **Expect**: text falls back to a readable system font from the stack with **no layout
   break**; the app stays fully usable.

### V9 — Save compatibility / no migration (FR-003 · SC-005)

1. On a build **before** the reskin, play briefly and **Export** the save code.
2. On the reskinned build, **Import** that code (or reuse the same `localStorage`).
3. **Expect**: it loads with **no migration prompt**, no error, and no data loss; the save
   `version` is unchanged.

### V10 — Keyboard & focus (FR-008)

1. Tab through Tower, Buy/Unlock, and footer buttons.
2. **Expect**: every control is reachable and shows a **visible** focus outline; activating
   with Enter/Space performs the action.

---

## Done when

- [ ] `npm test`, `npm run typecheck`, `npm run build` all pass (suite unchanged).
- [ ] V1–V10 pass.
- [ ] No files changed outside `src/ui/**` and `public/fonts/**` (verify with `git diff --stat`).
- [ ] A pre-reskin save loads post-reskin with no migration (V9).
