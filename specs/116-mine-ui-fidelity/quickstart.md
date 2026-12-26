# Quickstart Validation: Mine UI Fidelity (116)

Validation guide for the implement step. Contracts live in
[contracts/display-contract.md](./contracts/display-contract.md); entities in
[data-model.md](./data-model.md).

## Prerequisites

- Branch `HOT5/116-mine-ui-fidelity`, node modules installed (`npm install`
  if missing; npm only, never pnpm).
- Frozen designer reference available read-only at
  `C:/Users/danii/orca/workspaces/infinitytower/sabrefish/designs/`
  (`mine-veins.html`, `mine-five.html`, `mine-deposit-120.png`,
  `mine-five-1.png`, `mine-veins-pickaxe.png`).

## Local gates (owner policy: tests run in CI only — do not run the suite locally)

```bash
npm run typecheck
npm run lint
```

## Visual validation (US1 — display contract, SC-001)

1. `npm run dev`; load a steam-cohort save (or the fresh steam flow) and open
   the **Mine** tab.
2. Measure the Mine field box vs the Forest scene box at the same window
   width: both must fill the panel width with the same aspect (400×250),
   crisp pixel edges, 1px border, 8px radius, dark backing, same slot
   position (after the intro text).
3. Resize the window (including narrow widths): scaling stays aspect-
   preserving and pixelated; no smoothing artifacts.
4. Confirm the counter, Discover/Mine-block controls, and discovered-vein
   rows are unchanged from 115 (behavior byte-for-byte, FR-009).

## Pixel validation (US2/US3 — exact art, SC-002/SC-003)

Use the `/web-game-playtest` skill for real-input checks, and delegate
screenshot verdicts to a subagent (text-only verdict; never read images in
the coordinating context).

1. **Backdrop**: capture the field canvas at 400×250 on a fresh field;
   compare against the designer generator's backdrop — open
   `sabrefish/designs/mine-veins.html` in a browser (layout `120`), capture
   its `#deposit` canvas region, and diff: 0 differing pixels expected
   (rim faces, lamp glow at (348,84), speckle pattern).
2. **Mix sprites**: discover veins of several in-game mixes; capture each
   cell and compare against the same sprite rendered from
   `mine-veins.html` (select the mix in the mockup): shape variant, role
   tones, habit accent, glints must match exactly.
3. **Split stone**: discover the Copper vein → cell must equal
   `mine-five-1.png` / the mockup's Chalcopyrite specimen (exact polygon
   palette).
4. **Pickaxe + ring**: stand on a cell → the 25×25 pickaxe (`#17222C`
   silhouette, `#EDB879` handle, `#EFFBFF` head, `#FFFFFF` glint) and the
   `#FFE3A2` 1px ring must match `mine-veins-pickaxe.png` and the mockup's
   selected-cell ring; walk to another cell → the previous cell restores
   exact bare-sprite pixels (re-click contract).
5. **Undiscovered cells**: bare slate only (no sprite, no residue);
   mine out a discovered row → its cells return to bare slate.

## Loop regression (SC-004 — 115 behavior unchanged)

Walk-to-unknown discover flow with 240ms interpolation, reduced-motion
snapping, the 10-block identification threshold, tier gating on Mine block,
extraction, depletion/respawn floor, and the v22 save round-trip (reload the
page → same field state) must all behave exactly as shipped in 115.

## Determinism check (FR-010)

Reloading with the same save renders identical pixels (all sprite/backdrop
streams are seeded per ID; no unseeded randomness). The one runnable check
added by the implement step (Constitution X) covers the ported pure pieces:
FNV-1a `seedFor` golden value, `shadeOf` golden value, and the scanline
`polygon` → recorded `fillRect` golden for a known shape (stub context, no
canvas needed) — runs in CI.