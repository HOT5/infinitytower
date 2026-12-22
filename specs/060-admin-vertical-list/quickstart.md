# Quickstart: Validating the Admin Vertical List (060)

Validation guide — binding rules in
[contracts/admin-vertical-list.md](./contracts/admin-vertical-list.md) (§1–§7);
DOM contract in [data-model.md](./data-model.md) §2; design decisions in
[research.md](./research.md) R1–R2. No implementation code here; that lives in
`tasks.md` + the implement step.

## Prerequisites

- Repo on branch `HOT5/060-admin-panel-scroll` (base: merged main `6cf2fd0`).
- `npm install` (npm only — never pnpm).
- Dev server on localhost (the `ADMIN_ENABLED` gate requires a localhost
  hostname: `localhost`, `127.0.0.1`, or `[::1]`).
- **Tests run in CI only** (owner policy): never invoke Vitest locally.
- **No screenshots** (owner policy): layout verification is programmatic DOM
  probing on the running dev server (repo precedent: 033/043 probes).

## Automated validation (CI, on the PR)

```bash
npm run typecheck   # comment-only JSX edit + CSS compile clean
npm run lint        # ESLint green
npm run test        # full Vitest suite green — NO new tests (research R5);
                    # the suite has no admin-layout assertions, so it must be
                    # byte-for-byte as green as before
```

## Manual layout probes (dev server)

```bash
npm run dev         # then open http://localhost:5173, Settings → Admin panel
```

Run these as programmatic DOM checks (Playwright `evaluate` or equivalent —
`tests/probes/` precedent), not by eye:

1. **Single column (FR-001/SC-001, contract §1)** — with the admin screen
   open: every `section.admin-card` has the SAME `left` and `width`
   (getBoundingClientRect), and their `top` values are strictly increasing in
   DOM order; `.admin-flow` computed `column-count` is `auto`/`1` (no
   multi-column). Expect six cards: Currency, Ores, Equipment, Backpack,
   Robots, Shafts (contract §2 order).
2. **Vertical-only reachability (SC-001)** — `.admin-flow` `scrollHeight` >
   `clientHeight` (the list scrolls, ~76 rows today); after
   `scrollTop = scrollHeight`, the Shafts card is fully inside the container
   rect; no horizontal overflow anywhere (`.admin-flow` `scrollWidth` ==
   `clientWidth`, and document `scrollWidth` <= stage width).
3. **Centered 800px column (SC-003, contract §3)** — `.admin-screen`
   computed `max-width` = 800px and is horizontally centered inside
   `.screen-area` (equal left/right gaps > 0); header strip and first/last
   cards share the same left edge.
4. **Grant behavior parity (FR-003–FR-005, SC-002, contract §4)** — exercise
   at least one button per section and assert state deltas through the store:
   credits +100 (readout moves by 100); an ore +1/+2/+100 (that ore's readout
   moves); an unowned pickaxe Grant (row flips to Owned, Grant button gone);
   a backpack upgrade +1 (Lv readout moves, button disabled at max — pin by
   granting to max); a robot Grant then an upgrade +1 (sub-rows appear
   indented); Unlock all shafts (meta count disappears, button disables with
   "All unlocked").
5. **Header + Back (FR-006)** — DEV ONLY stamp visible; ← Back returns to the
   originating screen (open admin from Settings over another screen, verify
   the return target).
6. **Narrow window (FR-010, contract §3)** — shrink the browser window so the
   stage scales down: no clipped rows, no horizontal overflow, all grant
   buttons remain visible and clickable (the column scales proportionally —
   same as every other screen).
7. **Clean tree before commit (contract §7, research R8)** —
   `git status --porcelain` shows only intended paths (060 artifacts +
   `styles.css` + `AdminScreen.tsx` comment); no untracked lockfiles/junk
   (the forced `git add -A` commit must not sweep anything else).

## Production-bundle verification (FR-007/SC-004)

```bash
npm run build
grep -c "Admin panel\|admin-grant-btn\|Dev only" dist/assets/*.js   # expect 0 hits
```

The admin JSX tree-shakes out (`import.meta.env.DEV` → false) and the
`adminGrant` reducer case folds to a no-op; the `.admin-*` CSS rules may still
ship inert (pre-existing Vite behavior, ledger-acknowledged) — the JS grep is
the guarantee.

## Expected outcomes

- Probes 1–3 pass ⇒ US1 (single vertical list, scroll-down-and-pick) and SC-001/SC-003.
- Probe 4–5 pass ⇒ US2 (zero behavior regression) and SC-002.
- Probe 6 passes ⇒ US4 (narrow-window no-regress).
- CI green + bundle grep 0 ⇒ FR-007/FR-011, SC-004.
- Contract §6/§7 review checks ⇒ US3 (extensibility pattern held) and a clean
  forced commit.

**Revision 1 note (2026-12-22)**: probe 3 is superseded — the centered
800px column is rejected (owner override); verification now checks
full-width rows, downward wrap at narrow widths (no clipping / no
horizontal overflow), and the internal scroll cap on tall section bodies
(`.admin-card__body` max-height 320px — Ores/Robots scroll inside, short
cards untouched). Probes 1–2, 4–6 semantics unchanged.

**Revision 2 note (2026-12-22)**: probe 1 is superseded — short section
cards may now tile side by side (wrapping flex row: Equipment+Backpack
pair; tall Ores/Robots on own full-width rows). Check instead: no row
ends in a trailing gap (every card grows — a lone card is the stretched
one), narrow widths wrap to one card per row with no clipping, and
Ores/Robots keep the internal scroll. Probes 2, 4–6 semantics unchanged.

**Revision 3 note (2026-12-22)**: expected row composition at stage
width (basis 480px) — Currency (stretched lone), Ores (full width,
internal scroll), Equipment|Backpack (tiled pair), Robots|Shafts
(tiled pair, ~610px each). Probe 2 (vertical-only reachability) and
the rev-2 gap/wrap checks are unchanged.