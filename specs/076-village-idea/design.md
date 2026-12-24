# Design: Village view + VillagePanel (Item 76)

Frontend-design gate output (T001–T003). Decision: vanilla PixiJS 8 (exact 8.x pinned at implement time) mounted in `useEffect` against React 18.3; no `@pixi/react`, no React upgrade, no tilemap.

## VillageView (centre column, 640px)

- Flat top-down ground in existing `--panel` / `--panel-2` tones; anchors: campfire (bottom-left), engine house (left), mine entrance (top-left), lab (right), Steelworks plot (top-centre, empty outline), house row/grid (bottom, sized to `houseCount`).
- Procedural `Graphics` sprites only. Villagers are small rects with a job marker: shovel (stoker), pickaxe (miner), flask (researcher). Idle villagers gather at the campfire.
- Smoke particles only while generators are staffed and fuelled; window fill only for lit houses (newest unlit on spare-power shortfall).
- Host: `role="img"` with an aria-label stating population, job counts, and lit houses. Building hit areas dispatch the same `assign` action as the DOM buttons. Init failure degrades to a DOM text fallback (counts + lit state); controls keep working.

## VillagePanel (right column)

- Reuses `.machine-card` tokens; population / beds / houses readout, per-job `+` / `−` buttons with aria-labels naming job and direction, idle count, next-house price + Buy House button, and the era-goal block absorbed from `VillageStatusCard`.
- Stays in the scrollable right column; never blocks the centre canvas.

## Typography

Existing `--sans` / `--excali` faces and `.eyebrow` labels; no new fonts.
