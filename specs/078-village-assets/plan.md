# Implementation Plan: Village Art Assets — Licensed Open-Source Pixel Art (Item 78)

**Branch**: `HOT5/078-village-art-assets` (already created for the specify step; this
plan step adds no branch, no PR, no source edits, no downloads — dispatch constraints
for this step).
**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md) |
**Checklist**: [checklists/requirements.md](./checklists/requirements.md) (all boxes checked)

**Scope decisions binding from the spec** (do not re-litigate in tasks/implement):
top-down 2D only, one consistent Charcoal Forge style; CC0 first, CC-BY second,
OpenGameArt gap-filler, Liberated Pixel Cup CC-BY-SA villagers-only last resort,
Openclipart rejected; original drawing is the fallback, not the plan; assets live
in `public/assets/village/` with `ASSETS.md` ledger beside them; no gameplay,
anchor, slot, or save change; npm only (no pnpm); no new runtime dependency.
Phase 0/1 artefacts are folded into this plan (Technical Context, Constitution
Check, Research, Data Model, Contracts, Quickstart) rather than split into
`research.md` / `data-model.md` / `quickstart.md` — this dispatch asked for
`plan.md` only, and the design is one file, following the 077 precedent.

## Summary

The village view (`src/ui/components/VillageView.tsx`) draws the 640×640 scene
from procedural rectangles and 14×14 colour squares. This feature replaces
those placeholders with licensed open-source pixel-art sprites, acquired under
a strict source ranking and recorded in a license ledger — nothing else
changes. The work splits into three phases, executed by the tasks/implement
steps, **not** by this plan:

1. **Acquire** — download candidate packs in ranked order, re-verify each
   license on its source page at download time (FR-010), reject anything
   unconfirmed, extract only the needed sprites into
   `public/assets/village/{houses,buildings,villagers,props}/`, and write one
   ledger row per file in `public/assets/village/ASSETS.md` *before* any
   sprite is used. If no licensed top-down set survives, draw the set
   originally in Charcoal Forge (first asset owner-approved).
2. **Integrate** — load the sprites into the existing slots/anchors in
   `VillageView.tsx`; missing sprite → current rectangle placeholder (FR-012).
   Anchors, slot positions, job counts, lit/unlit derivation, production, and
   the DOM `+`/`−` fallback stay byte-identical in behaviour (FR-009).
3. **Verify** — ledger audit (every PNG ↔ exactly one row), palette/style
   inspection, seeded-state render checks, existing 076/077 tests unchanged.

This plan step stops after writing this file. No pack is downloaded, no PNG
is committed, no code is edited, no PR is opened (FR-013).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4 ·
`pixi.js` v8 (already installed, 076). Static PNG assets only — no new
package, no runtime dependency, no build-plugin change. `public/` currently
contains only `fonts/`; `public/assets/village/` does not exist yet.

**Primary Dependencies**: none new. Acquisition tooling is the OS shell
(`curl`/`Invoke-WebRequest` for downloads, `unzip`/`tar` for archives) and a
pixel editor for the drawn fallback only (Asesprite or the free
`Piskel`/LÖVE pixel editor — editor choice is left to the implement step;
the output contract is PNG only). npm only, no pnpm.

**Storage / Save**: untouched. `CURRENT_SAVE_VERSION` unchanged; no migration;
`loadGame()` behaviour identical. Art is static files served from `public/`,
never part of save state.

**Testing**: Vitest, **CI-only per owner policy — the suite never runs
locally** (CLAUDE.md). Local gates for the implement step: `npm run
typecheck`, `npm run lint`, `npm run build`. The asset-acquisition itself is
verified by the ledger audit and file-presence checks in Verification (no
test code for PNGs); integration gets the existing 076/077 village tests
plus, if the implement step adds a loader, one minimal load-fallback test.
Tests use npm only, no pnpm.

**Target Platform**: browser, fixed 1280×720 stage scaled to fit
(`src/lib/viewport.ts`); `VillageView` renders a 640×640 PixiJS scene
(background `0x12151d`, ground `0x1e232e`). Sprites are rendered at integer
scale only (villagers ×2, buildings ×1–×2) — non-integer scaling is
forbidden (FR-004).

**Project Type**: web app (idle mining game). Only the `ui/` layer and new
`public/` static assets are touched; `content/` → `engine/` → `state/` are
read-only for this feature.

**Performance Goals**: unchanged. Sprite loading is async and one-shot;
the ticker behaviour (lerp/smoke) is unchanged. ≤ 40 PNGs total (spec
target), most ≤ 96×64 px — negligible bundle cost.

**Constraints**: no `Math.random()` / `Date.now()` added; no engine, store,
content, or save edits; no combat vocabulary anywhere (standing smoke-gate
regex — job markers are shovel/pickaxe/flask tools only, never weapons);
no 3D, isometric, or side-view art; no anti-aliasing or smooth shading in
accepted art; no asset committed without a ledger row (FR-006).

**Scale/Scope**: 1 new directory tree (`public/assets/village/`), 1 ledger
file, ≤ 40 PNGs, and — in the integrate phase only — sprite loading inside
the one component that owns the scene (`VillageView.tsx`). Minimum viable
set: spec items 1–9 (houses, three workplaces, campfire, three job
villager sets). Steelworks plot marker (item 6) and props (item 11) are
desirable, not blocking.

## Constitution Check

*GATE: evaluated pre-design; re-evaluated after the design below — all pass.*

| Principle | Check |
|---|---|
| I. Spec-Driven | Spec exists (`spec.md` + requirements checklist, all boxes checked); this plan follows it. No implementation before tasks. |
| II. Data-Driven | No content change. The asset set is declarative file data (paths + ledger rows), consumed by the existing view; no engine/content edit. |
| III. Decimal Everywhere | Untouched — art touches no gameplay quantity. |
| IV. Deterministic Engine | Untouched — no engine edit; sprite loading is presentation. No `Math.random()` / `Date.now()` added. |
| V. Save Compatibility | Untouched — no schema, version, or migration change; `loadGame()` identical. |
| VI. Independent Slices | P1 slices: buildings (Story 1), villagers (Story 2), licensing (Story 3) each independently testable; P2 style consistency (Story 4) gates the set as a whole. |
| VII. Player-Respecting | No dark patterns; art only. |
| VIII. RETIRED | N/A. |
| IX. Model-Tiered Delegation | Plan authored at orchestration tier; download/verification routed per matrix at dispatch time. |
| X. Ponytail | Ladder rung 2/4: reuse licensed packs instead of drawing; reuse the existing Pixi scene, slots, and fallback instead of a new renderer. No new dependency, no abstraction. No `ponytail:` shortcut is introduced by this plan, so no debt is created. |
| XI. Composable Extraction | No resolver change; no combat code anywhere; job markers are tools only. |
| XII. Frontend-Design Gate | **Mandatory pre-implement gate**: the implement step must invoke `/frontend-design` before touching `VillageView.tsx` / adding sprites — the gate sets the Charcoal Forge visual decision for the integration. This plan does not satisfy the gate; it schedules it. (Acquisition/ledger work alone does not need it.) |
| XIII. Power Allocated | Untouched — lit/unlit derivation (`powerUnusedPerSec`) is already correct; art renders it, never recomputes it. Goals remain visible. |

**Complexity Tracking**: none — no constitution violations requiring
justification.

## Research (Phase 0 — decisions)

**R1 — Source ranking (binding, from spec).** Kenney.nl CC0 first; itch.io
CC0/CC-BY second; OpenGameArt gap-filler only; Liberated Pixel Cup CC-BY-SA
villagers-only last resort with explicit owner approval; Openclipart
rejected. Rationale: CC0 removes the attribution burden for a published
game; a single consistent pack beats a collage; share-alike terms are the
only license that complicates the game's own license. **No pack name is
endorsed by this plan** — the worker environment returned 403/DNS for
OpenGameArt and Kenney.nl on 2026-12-24, so license facts below are
established knowledge re-verified at download (FR-010).

**R2 — Download procedure when the canonical site is unreachable.**
Try in this order, stopping at the first working route; record the route
actually used in the ledger's source URL:

1. **Canonical site, normal browser/agent fetch.** Kenney pack pages:
   `https://kenney.nl/assets` (search `top-down`, `house`, `character`);
   pack download links resolve to `https://kenney.nl/media/pages/download/<slug>/...`
   (`.zip`). itch.io: `https://itch.io/game-assets/free` and the pack page
   itself (license is read on the pack page, never assumed from search
   tags). OpenGameArt: `https://opengameart.org/` asset page.
2. **GitHub-hosted mirrors (Kenney).** Kenney publishes packs on GitHub
   under the `KenneyNL` organisation (`https://github.com/KenneyNL` —
   e.g. `kenney.nl` asset repos and the `Kenney-Game-Assets` collection
   mirrors seen in the wild). Fetch the pack `.zip` from the repo's
   `Releases` page or via `https://github.com/KenneyNL/<repo>/releases`
   with `curl -L -O <release-asset-url>`; the release notes / repo README
   carry the CC0 statement. If the mirror's license text differs from the
   canonical page, the canonical page wins — and if neither can be read,
   the pack is rejected (FR-010).
3. **GitHub-hosted mirrors (itch.io packs).** Many itch.io CC0/CC-BY packs
   are re-hosted on GitHub (search `github.com <pack-name> pixel`); only
   accept a mirror whose README links back to the itch.io pack page and
   reproduces its license; the itch.io page remains the ledger source URL.
4. **Direct archive hosts.** If a pack page offers a direct `.zip` on a
   CDN (e.g. `cdn.itch.io` for itch.io downloads after the free-download
   flow, or `opengameart.org/sites/default/files/...` for OpenGameArt),
   download from that host with `curl -L` and record the pack page URL,
   not the CDN URL, in the ledger.
5. **No route works → fallback.** If every route above fails for a class
   (houses, workplaces, villagers), go to the drawn fallback (R4) for
   that class only; do not retry the same dead route repeatedly.

Download hygiene: unpack each archive into its own fresh, empty staging
directory (never run scripts from inside an unpacked archive), inspect
contents by listing only, and copy out PNGs + license text only. Record
download date (ISO `YYYY-MM-DD`) at the moment of download.

**R3 — License re-verification checklist (per pack, at download time).**
All of these must pass before a single PNG is copied; any failure rejects
the pack:

- [ ] The source page (canonical URL above) was opened and its license
      field read in the same session as the download — not from memory,
      not from a search snippet, not from the spec.
- [ ] License is CC0 (Kenney default — confirm the pack page says CC0, as
      some Kenney packs are "CC0" while a few are other; do not assume),
      or CC-BY with author name and version recorded verbatim.
- [ ] No restrictive clause: not CC-BY-NC, not GPL, not "free for
      personal use", not paid, not "free with credit" ambiguity.
- [ ] For CC-BY-SA (Liberated Pixel Cup only): owner approval obtained
      and recorded; villagers only; buildings never from this source.
- [ ] The archive itself contains a license file / license text (e.g.
      `license.txt`, `CC0` notice, `LICENSE`) whose terms match the page.
      If the archive's license contradicts the page, the archive loses —
      reject.
- [ ] Author, pack name, source URL, and download date are written down
      *before* extraction into `public/`.
- [ ] Style check: top-down pixel art, hard pixels, no anti-aliasing,
      no 3D/isometric/side-view. A pack failing style is rejected even
      with a perfect license.
- [ ] Palette check: if the pack's hues fall outside Charcoal Forge,
      recolouring is allowed only where the license permits (CC0 always;
      CC-BY with attribution) and the ledger records
      `recoloured to Charcoal Forge`. If recolouring would destroy the
      art, reject the pack instead.

**R4 — Drawn fallback (only if the licensed route fails a class).**
Drawn assets are original, in Charcoal Forge, at the FR-004 native sizes,
hard pixels, one light direction (top-left), no anti-aliasing. Procedure:

1. Draw **one** house (variant A, lit) first; show it to the owner for
   style approval before drawing anything else (FR-011). No approval →
   no further drawing.
2. Then draw the remaining set in order: house B/C + unlit variants →
   engine house, mine, lab, campfire, Steelworks plot → villager sets
   (idle first, then stoker/miner/researcher with tint + tool marker) →
   props only if time permits.
3. Ledger every drawn file as `Original` with author (the drawer) and
   date. Drawn assets meet the same size/palette/frame rules as licensed
   art (villagers: 4 frames × 4 directions target, 2 minimum).
4. Drawing tool: Asesprite (paid, optional) or Piskel (free, web) — the
   implement step picks; output is PNG with transparency only.

**R5 — One pack per class, never a collage.** Houses, workplaces, and
villagers each come from a single pack (or are drawn) so the style is
coherent (Story 4). OpenGameArt fills a single missing class only, and
only if its style visibly matches the rest; otherwise that class is
drawn. If two individually-passing packs clash, the set is re-sourced or
re-drawn, not mixed.

## Data Model (Phase 1)

No game data-model change. The new entities are asset records:

- **Asset**: one PNG sprite. Attributes: file path
  (`public/assets/village/<class>/<file>.png`), native size (FR-004),
  asset class (house/building/villager/prop), source URL, author,
  license (CC0 / CC-BY / Original / CC-BY-SA-approved), download date
  (or draw date for Original), recolour flag, frame grid (for
  frame-sheets: rows × columns + frame size + direction order).
- **License ledger (`ASSETS.md`)**: one row per asset; the audit record
  for the whole set. Format below.
- **House variant**: one of 3 house designs, each in lit and unlit
  states; cycled across all 12 house slots.
- **Villager job set**: walk frames for one job (idle/stoker/miner/
  researcher), distinguished by tint and tool marker.
- **Charcoal Forge palette**: the fixed hue table every sprite must use
  (spec, Target art style).

## Contracts (Phase 1)

Internal, presentation-only. The binding contracts are:

| Contract | Shape |
|---|---|
| Asset location | `public/assets/village/{houses,buildings,villagers,props}/<name>.png`, served at `/assets/village/...` (Vite `public/` passthrough — no import, no bundling) |
| Ledger | `public/assets/village/ASSETS.md` — one row per file, format in Project Structure below |
| Scene integration | Sprites drop into existing slots/anchors in `VillageView.tsx`; anchors, counts, lit/unlit derivation, production, and DOM `+`/`−` fallback unchanged (FR-009) |
| Load failure | A sprite that fails to load falls back to the current rectangle placeholder for its slot; the game stays playable (FR-012) |
| Render scale | Integer scale only: villagers ×2, buildings ×1–×2 (FR-004) |

## Project Structure

```text
specs/078-village-assets/
├── spec.md                 # Done
├── checklists/requirements.md  # Done
└── plan.md                 # This file

public/assets/village/      # NEW — created by the acquire phase
├── ASSETS.md               # License ledger (beside the assets)
├── houses/                 # house-a-lit.png, house-a-unlit.png, house-b-*, house-c-* (6 files)
├── buildings/              # engine-house.png, mine.png, lab.png, steelworks-plot.png, campfire.png
├── villagers/              # idle-*.png / stoker-*.png / miner-*.png / researcher-*.png (per direction/frame or frame-sheet)
└── props/                  # fence.png, crate.png, barrel.png, tree.png (optional)
```

**Ledger format** (`public/assets/village/ASSETS.md`): a header naming
the feature, date, and the rule "no asset without a row", then a table
with one row per file:

```markdown
| File | Source URL | Author | License | Date | Notes |
|---|---|---|---|---|---|
| houses/house-a-lit.png | https://kenney.nl/assets/<pack-slug> | Kenney | CC0 | 2026-12-24 | native 64x48; recoloured to Charcoal Forge |
| villagers/stoker-s-1.png | https://itch.io/p/<pack-slug> | <author> | CC-BY 4.0 | 2026-12-24 | frame-sheet 4x4, 24x24 frames; attribution in credits |
| houses/house-b-lit.png | Original | <drawer> | Original | 2026-12-24 | drawn fallback; owner-approved first asset |
```

Rules for the ledger: every PNG on disk has exactly one row and every
row names an existing file; `Date` is the download date (or draw date
for `Original`); `Notes` records native size, recolouring, frame-grid
for sheets, incomplete-frame flags (FR-003 degraded fallback), and
owner approval for any CC-BY-SA row; CC-BY attributions are mirrored in
the game's credits (FR-008).

## Naming and Sizing Rules

- **Naming**: lowercase, hyphen-separated, no spaces, no pack-internal
  names. Houses: `house-{a|b|c}-{lit|unlit}.png`. Buildings:
  `engine-house.png`, `mine.png`, `lab.png`, `steelworks-plot.png`,
  `campfire.png`. Villagers, single files per frame:
  `{job}-{dir}-{frame}.png` where `job` ∈ `idle|stoker|miner|researcher`,
  `dir` ∈ `n|s|e|w`, `frame` is 1-based (`stoker-s-2.png`). Frame-sheets
  (preferred for villagers): `{job}-{dir}.png` containing the frame
  grid, with the grid recorded in the ledger Notes.
- **Sizing** (FR-004): houses 64×48, buildings 96×64, campfire 48×48,
  props 32×32, villagers 16×16 or 24×24 — native resolution only, never
  pre-scaled. PNG with transparency (alpha) for every sprite.
- **Frame rule** (FR-003): villagers target 4 frames per direction
  (N/S/E/W), minimum 2; a single static frame per direction is the
  degraded fallback and must be flagged `incomplete` in the ledger.
- **Palette rule**: only Charcoal Forge hues (spec table); hard pixels,
  no anti-aliasing, 1–2 px darker-shade outlines, one light direction
  (top-left).

## Acquisition Procedure (tasks/implement — not this step)

1. Work through the source ranking R1 in order; for each candidate pack,
   follow the download routes R2 and the re-verification checklist R3.
2. Extract into a fresh staging directory; copy only the needed PNGs and
   the license text into `public/assets/village/<class>/` under the
   naming rules above. Keep the license text file beside the ledger
   (e.g. `public/assets/village/licenses/<pack-slug>.txt`) for CC-BY
   packs.
3. Write the `ASSETS.md` row **before** the sprite is used anywhere.
   No row → no commit.
4. If a class has no surviving licensed pack after all five sources,
   switch that class to the drawn fallback R4 (first asset owner-
   approved).
5. Run the Verification ledger audit before moving to integration.

## Integration Procedure (tasks/implement — not this step)

1. `/frontend-design` gate first (Principle XII), then load sprites in
   `VillageView.tsx` into the existing slots/anchors (house grid,
   engine house, mine, lab, campfire, Steelworks plot; villager job
   anchors). Replace rectangles with sprites only; keep the rectangle
   code path as the load-failure fallback (FR-012).
2. Render at integer scale (villagers ×2, buildings ×1–×2); animate
   villager walk frames cosmetically only — production never waits for
   animation (FR-009, 076 FR-011 precedent).
3. House variant cycling (A/B/C) and lit/unlit derivation stay as-is.
4. No engine, store, content, save, or `MineScreen`/`VillagePanel`
   changes.

## Risks & Mitigations

- **Source pages stay unreachable (403/DNS).** Mitigation: R2 route
  order — canonical site, then GitHub mirrors, then direct archive
  hosts; if all routes fail for a class, that class goes to the drawn
  fallback R4. The license is never taken on faith: no readable source
  page, no pack (FR-010).
- **License drift between page and archive.** Mitigation: R3 requires
  the archive's license text to match the page; contradiction rejects
  the pack.
- **Style collage.** Mitigation: one pack per class (R5); palette and
  top-down checks in R3; Story 4 inspection before integration.
- **CC-BY-SA creep.** Mitigation: Liberated Pixel Cup is villagers-only,
  last resort, explicit owner approval recorded in the ledger; buildings
  never from a share-alike source.
- **Frame shortfall.** Mitigation: 2 frames per direction is acceptable;
  1 static frame is flagged `incomplete` in the ledger, never silently
  presented as complete (FR-003).
- **Sprite load failure in the scene.** Mitigation: FR-012 rectangle
  fallback per slot; the game stays playable and controls work.
- **Scope creep into gameplay.** Mitigation: integration touches only
  `VillageView.tsx` presentation; anchors/counts/derivation unchanged
  (FR-009). If a second cause appears, record it in the plan before
  fixing.
- **Frontend-Design gate (XII).** UI code before `/frontend-design` is
  unreviewed by definition; implement must run the gate first.

## Verification (Phase 1 — quickstart)

**Local gates (implement step, before CI):** `npm run typecheck`,
`npm run lint`, `npm run build`. No `npm run test` locally — CI only.
npm only, no pnpm.

**Ledger audit (acquire phase, before integration):** list every PNG
under `public/assets/village/` and diff against `ASSETS.md` — every
file has exactly one row, every row names an existing file, every row
has a CC0/CC-BY/Original (or owner-approved CC-BY-SA) license, source
URL, author, and date; no file with an unconfirmed, NC, paid, or
unapproved share-alike license (SC-003). Verify native sizes and frame
grids against FR-003/FR-004.

**Style inspection:** render/inspect the full set — only Charcoal Forge
hues, top-down angle, hard pixels, one light direction (SC-004).

**Browser check (implement step, `npm run dev`):** seeded state (1
house lit, 1 unlit, all workplaces, 1 stoker/miner/researcher/idle) —
houses show lit/unlit sprites in the existing slots; villagers animate
with correct tint/tool marker at the four anchors; generators starved →
windows dark, no smoke; Steelworks plot marker shows, no building;
DOM `+`/`−` still dispatches assignment. Assertions stay DOM/count-
level, never pixel-level.

**CI (Vitest):** existing 076/077 village suites pass unchanged
(SC-005); if a loader is added, one minimal test asserts a missing
sprite falls back to the rectangle placeholder without blocking play.

## Out of Scope (do not build)

Download/integration in this plan step (FR-013 — plan only); new
buildings, eras, jobs, or gameplay (076/066 scope); side-view,
isometric, or 3D art; sound, UI chrome, and non-village screens;
recolouring beyond what a license permits; engine/store/content/save
changes of any kind.

## Sequencing for the Tasks Step

1. Acquire in ranked order (R1/R2/R3); ledger row before any use.
2. Fallback decision per class if no licensed pack survives (R4).
3. `/frontend-design` gate (Principle XII).
4. Integrate sprites into `VillageView.tsx` only (FR-009/FR-012).
5. Verification: ledger audit, style inspection, browser check.
6. `/ponytail-debt` (expected no-op — no `ponytail:` comments
   introduced), Feature Ledger update, commit/push per workflow.
