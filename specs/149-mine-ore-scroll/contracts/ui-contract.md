# UI Contract: Mine — Ore List Scroll

Binding DOM/CSS contract for the implement step. Read alongside [data-model.md](../data-model.md) (metrics) and [research.md](../research.md) (decisions D1–D5).

## C1 — DOM invariance (the diff is CSS-only)

- `#vein-list` keeps its id, position (below `#mine-controls`, `SteamMvpScreen.tsx:1628`), and children (`.compact-row` per identified cell, ids `mine-vein-<index>`, unchanged order).
- **No new ids anywhere** (smoke id-uniqueness assertion, `steam-mvp.test.tsx:131-132`).
- **No new attributes on the container** in the shipped path — no `tabindex`, no `role`, no `aria-*`, no inline `style` (research D3 ships native focus auto-scroll; the D3 fallback is decision-from-measurement only). If the fallback ever fires, the only permitted additions are `tabindex="0"` on `#vein-list` plus an accessible name reusing the on-screen "prospected veins" wording.
- No inline animation/transition styles (smoke reduced-motion, `:163-174`).

## C2 — CSS contract (the addition)

Two rules in `src/ui/styles.css`, house-style id selectors grouped beside the existing `#mine-controls`/`#vein-counter` rules (`:1220-1222`), zero code comments:

```css
.steam-screen #vein-list { max-height: <bound>; overflow-y: auto; scrollbar-width: thin; }
@media (min-width: 660px) {
  .steam-screen #vein-list { max-height: <bound-wide>; }
}
```

- `<bound>` / `<bound-wide>`: px constants per research D2 — 3 × measured row height + slack ≤2px, base measured at 320 (worst wrapping), override at 1440 (two-column copy).
- Scrollbar treatment consistent with the `.summary` precedent (`scrollbar-width: thin`, FR-007).
- `overflow-y: auto` computes `overflow-x` to auto — rows must not overflow horizontally at reference widths (grid `minmax(0,…)` + `overflow-wrap: anywhere` verified today; re-verified in FR-010).

## C3 — Frozen contracts (must pass unchanged)

| Contract | Assertion | Status |
|---|---|---|
| 145 dig stone | `#mine-actions` holds exactly one button at any row count (`SteamMvpScreen.test.tsx:411-413`) | outside the region, untouched |
| 116 scene display-only | `canvas.vein-field` attributes/interactive count unchanged (`:433-441`, scoped to `.scene-surface`) | untouched |
| 118 tab order | six-tab order and arrow routing unchanged (`:42-53`) | untouched |
| 143/144 | ore icons, quest book overlay | untouched |
| 108 responsive grid | reference widths 320/390/1440 + contract widths 959/470/365; 44px targets; no horizontal overflow | re-verified, not changed |
| Vein flow (116/145) | prospect/mine-block/row-press gating, reason texts, counters, dispatches, announcements (`:339-373`, smoke `:77-110`) | untouched |
| Other tabs | Forest six buttons, Workshop rows, Power/Tower, Inventory lane, Workshop smelting groups | untouched — out of scope |
| Save schema | steam v22 / coal v21, no migration, no version bump; round-trip identical | untouched |
| Combat regex gate | no combat words in any new string | zero new strings |

## C4 — Behavior outcomes (measured, FR-010)

- ≤3 rows: no scrollbar, no reserved space, layout identical to pre-change.
- 4 rows: `scrollHeight > clientHeight`; fourth row reachable by scrolling and by Tab (focus auto-scroll brings it into view).
- ≥10 rows: `offsetHeight` within bound + tolerance; `section#mine` height stops scaling with row count.
- `#mine-controls` and `#mine-actions` outside the region, visible and operable in normal flow.
- Zero console errors; scrolling is native/instant (no `scroll-behavior: smooth` introduced).