# Quickstart Validation: Mine Discoverability

Validation guide for implement (FR-013, SC-001–SC-005). Owner rules: tests run in CI
only (targeted local runs allowed); playtest verification is text-only (screenshots last
resort — pixel counts via DOM eval return numbers, the 118 fix-round-2 precedent).
Contracts referenced: [contracts/mine-ui.md](./contracts/mine-ui.md); data shapes:
[data-model.md](./data-model.md).

## Prerequisites

- Branch `HOT5/119-mine-discoverability`, dependencies installed (`npm install` if needed;
  npm only).
- `/frontend-design` gate cleared BEFORE any visual code (Constitution XII, FR-013).
- Do not touch the owner's dev server or other worktrees.

## V1 — Local gates (every commit)

```bash
npm run typecheck   # tsc --noEmit — catches the DECOR_TONE/unused-import deletions
npm run lint        # eslint
```

Targeted Vitest runs are allowed (not the suite):

```bash
npx vitest run tests/unit/vein-field-art.test.ts tests/unit/vein/engine.test.ts \
  tests/unit/ui/SteamMvpScreen.test.tsx tests/smoke/steam-mvp.test.tsx \
  tests/smoke/app.test.tsx tests/unit/mining/vein-save.test.ts
```

Expected: all green — the four swept files retargeted (research R8), `app.test.tsx`
combat gate clean on the new mine-panel copy (R9), `vein-save.test.ts` untouched and
still green (guard inert on its `pickaxesOwned:[1]` state).

## V2 — Fresh profile shows no ore art (SC-001, US1)

Playtest (text-only): fresh profile → Mine tab → count coin-host tone pixels
(`#68777b`/`#56646c`) on the vein-field canvas via page-context `getImageData`:
**zero** before any identification. Prospect + identify one vein → host-tone pixels
present, confined to that one cell's 25×25 area; all other cells plain rock. Deplete
that vein → its cell respawns and the art is gone again (US1 scenario 3).

## V3 — Prospect lock before the first pickaxe (SC-004, US4)

Playtest: fresh bare-hands profile → Mine tab → `#discover-vein` carries
`aria-disabled="true"`, reason reads "Craft a pickaxe first in the Workshop."; clicking
announces the same and dispatches nothing. After crafting the tier-1 Flint pickaxe
(Workshop) → control unlocks. Engine-level denial (SC-004) is covered by the retargeted
`tests/unit/vein/engine.test.ts` tier-0 case (tool-gap, state unchanged) — targeted run
in V1.

## V4 — Identification readout (SC-002, US2)

Playtest: bare-hands → readout hidden (FR-005). Craft pickaxe → prospect a vein →
"Identifying: 0/10 blocks" appears under the counter. Break k successful blocks on the
target → readout shows k/10 within one render (compare against
`store.getVein().state.cells[characterCell].discoveredProgress` in page context). 10th
block → readout gone, vein row + coin art appear. Persisted-progress case: reload
mid-identification → readout shows the saved X (FR-010, no reset).

## V5 — Prospect wording sweep (SC-003, US3)

Playtest: visit all six tabs (Forest, Mine, Workshop, Power, Tower, Inventory) on a
fresh profile; sweep rendered text (`innerText`) + all `aria-label`/`aria-describedby`
target texts for `/discover/i` → **zero occurrences** (ids and engine internals exempt —
contract §1). Contract §1 strings spot-checked verbatim.

## V6 — Responsive + no regression (SC-005, FR-011)

Playtest: 1280 desktop + 390/365 widths — readout adds one wrapped text line near the
counter, no overflow at 365 (118 rules hold); six tabs, 65/35 split, scene column,
chrome unchanged; zero console errors across page loads.

## V7 — Save integrity (FR-010)

A v2 vein save written mid-identification loads unchanged (targeted
`tests/unit/mining/vein-save.test.ts` green in V1); a bare-hands prospect denial leaves
the stored envelope byte-identical (denial path persists nothing — store identity check).

## Done when

V1–V7 green, `/ponytail-debt` run (zero markers introduced), Feature Ledger updated
(FR-002 supersession + the 117 tier-0-reason reversal recorded in the decision log),
commit + push on the branch.