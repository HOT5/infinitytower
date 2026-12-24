# 072 — UI Redesign Research (research only, no code changes)

Branch surveyed: `HOT5/070-full-cleanup` @ `6e21378`. Date: 2026-12-24.
Method: read the live UI source, then sampled the four reference sites. The
frontend-design skill was invoked before writing this report.

**Owner constraints folded in mid-research (supersede anything below that
reads like a palette change):**

1. **Palette stays Charcoal Forge as-is.** The goal is prettier/polished, not
   a new color scheme. Only slight adjustments are proposed (§5).
2. **New feature requirement:** a 16×16 grid on the right side of the Mine
   screen where villages/settlements stand; when workers/drills go to work
   they are animated walking into the mine. Researched in §7.
3. **21st.dev tooling installed and used** (§2.1). No account/API key was
   needed beyond the browser sign-in the owner had already authorised.

---

## 1. Current UI — what exists today

### Shell (`src/ui/App.tsx`, `src/ui/styles.css`)

- Fixed **1280×720 stage**, fit-to-window scaled (`src/lib/viewport.ts`).
  Everything is sized for one landscape viewport; no responsive breakpoints.
- Top bar (52px): brand mark + "Infinity Miner" (Excalifont), two wallet
  chips (Coal, Science), gear/settings overlay. No nav — the coal/power
  cleanup (070) left a single screen.
- Tokens (`styles.css:9-65`): Charcoal Forge — surfaces `#0b0d12` /
  `#12151d` / `#181c25` / `#1e232e`, edge `#2a3040`, text `#e9e4d6`,
  muted `#8b93a4` / `#848c9e`; accents gold `#f2b135`, ember `#e8873a`,
  green `#5ec98d`, lime `#a8e05f`, research blue `#6ea8fe`, danger
  `#f27d72`. Type: **Excalifont** (handwritten display, self-hosted
  `public/fonts/excalifont.woff2`) + **Space Grotesk** (body). Radii 8–12px,
  1px borders, `tabular-nums` everywhere. A `prefers-reduced-motion` block
  already exists and must be preserved.
- `styles.css` is 3,934 lines; the 070 cleanup deleted the old gameplay but
  **dead CSS for removed screens remains** (shaft selector, vein panel,
  inventory, equipment, shop, market, furnace — lines ~1495–3934). The
  redesign should delete, not extend, that tail.

### MineScreen (`src/ui/screens/MineScreen.tsx`)

A single vertical stack inside `.mine-screen__bottom` (grid
`minmax(0,1fr) 190px`): hint → `VillagePanel` → `CoalResearchPanel` →
`PowerPanel` → `SwingButton` (Mine). There is **no left/top content area
left** — the old 3-column grid (`232px / 1fr / 268px`) is vestigial; the
screen is one column of flat panels, all `grid-column: 1 / -1`. The
`SwingButton` computes inventory deltas during render to spawn float pops.

### Panels

| Panel | Shape today | Weakness |
|---|---|---|
| `PowerPanel.tsx` | One `<section class="power-strip">`, 4 rows: generators (5 stats + buy), drills, labs, lab-share slider. All read-only presentation over `src/engine/power.ts` helpers — no gameplay math in UI (keep this). | Flat stat dump; no hierarchy between "fuel → power → consumers"; starved/stopped states are inline text, not spatial. |
| `CoalResearchPanel.tsx` | Vertical list of rows: name, desc, current-rate, prereq, buy/Researched badge. `coalResearchViews()` drives status. | No tree/sequence encoding; era-goal row is only a tint. |
| `VillagePanel.tsx` | CSS-only skyline: a row of 16px house boxes (lit/unlit), next-threshold readout, era-goal row, preview/teaser. `villageView()` + `coalResearchViews()`. | The houses are a decorative strip, not a place; no spatial relationship to the mine. |

### Strengths to keep

- Deterministic, read-only panels over engine helpers; dispatch-only actions.
- Focus-visible gold ring, reduced-motion handling, `aria-label`s on panels,
  `role="status"` on starved/stopped states.
- The gold→ember gradient buy CTA and the `forge-breathe` Mine button are
  already characterful. The handwritten Excalifont numerals give the game
  its identity — do not replace with a generic dashboard font.

---

## 2. Reference-site survey

### 2.1 21st.dev — installed and used (CLI)

`npx -y @21st-dev/cli@latest setup` completed: CLI 2.0.2, Claude Code +
VS Code plugins detected, browser sign-in as **daniil.ikol**, no API key
required. Skill installed at
`~/.config/21st/plugin/plugins/21st/skills/21st/SKILL.md`; binary at
`~/.config/21st/bin/21st.cmd`. A `/reload-plugins` (or new session) is
needed before MCP tools appear in chat; the CLI works now.

Queries run:

- `21st find "dark dashboard data panel" --limit 5` — Chart Panel
  (dashblocks), Card Dashboard Analytic, Underwater Dashboard, Creator
  Dashboard, Cairn template. Pattern: **one metric per card**, header row
  with label + delta, chart area below; cards are independent units in a
  grid, not one long strip.
- `21st find "game dashboard stat cards" --limit 4` — Stats cards, Data
  Card, KPI Stat Card (has motion). Pattern: **KPI card = big tabular
  number + small uppercase label + trend/sparkline slot**; motion used on
  value change, not ambient decoration.
- `21st taste recall --json` → `not_initialized` ("Run `21st init --taste
  --project <name>` first"). **Not initialised** — left for the owner to
  decide; no project was created.

WebFetch of 21st.dev itself returned only workflow copy (12k+ React
components, "Taste" store, side-by-side variants, Design Bug Bot) — the
gallery is JS-rendered, so the CLI was the usable surface. That is itself
the takeaway: use 21st as a *variant canvas + component source* during
implementation, not as a static reference.

### 2.2 godly.design

WebFetch returned only the gallery index (cards labelled Website / OG
Image / Logo / Post, command-palette hints `↑↓ navigate ↵ open ⌘J preview`,
sections Trending / Websites / Posts / Tools / Resources / Templates /
Apps). No featured site's visual system was exposed. Transferable pattern:
**uniform, image-first cards with a single-letter initial and bold title**
— i.e. a taxonomy, not templates. Nothing concrete on type/color/grid
could be extracted; do not cite godly for tokens.

### 2.3 ref.design (`www.ref.design`)

WebFetch returned a single token ("ref") — the page is JS-rendered and
exposed no content. **No patterns extracted.** Recorded as attempted,
unusable via WebFetch; revisit via a browser/Playwright pass during the
plan phase if the owner wants it, or drop it.

### 2.4 deck.gallery

**403 Forbidden on the single attempt allowed.** Skipped, as instructed.
No patterns extracted.

### 2.5 What the references actually support

Only 21st.dev yielded usable structure, and it converges on three
dashboard idioms worth borrowing:

1. **Metric-per-card grids** over one long stat strip (KPI card: label,
   big tabular value, optional delta/sparkline).
2. **Header strip + scrollable body** for list panels (header pinned,
   rows scroll inside) — already an idiom in the dead CSS, worth reviving
   for research.
3. **Motion on state change only** (value ticks, status flips) rather than
   constant ambient animation — matches the existing reduced-motion
   discipline.

Everything else below is derived from the current codebase's own strengths
(Charcoal Forge, Excalifont numerals, gold/ember CTA) plus the frontend-
design skill's brief: one memorable signature, disciplined surroundings.

---

## 3. Redesign directions (3)

All three keep Charcoal Forge, Excalifont + Space Grotesk, the 1280×720
stage, and the read-only-panel architecture. They differ in layout
philosophy. **Direction A is the recommendation.**

### Direction A — "Control Room" (RECOMMENDED)

Three zones in the stage, replacing the single stack:

```
┌ top bar ─────────────────────────────────────────────┐
│ Coal │ Science │ Power made/s  (live KPI chips)      │
├───────────────┬──────────────────────┬───────────────┤
│ LEFT: Plant    │ CENTRE: Mine face    │ RIGHT: 16×16  │
│  • Generators  │  • big Mine button   │ village grid  │
│  • Drills      │  • float pops        │  + walking    │
│  • Labs        │  • starved banner    │  workers      │
│  • share slider│                      │               │
├───────────────┴──────────────────────┴───────────────┤
│ BOTTOM: Research rail (tree rows) + Village status   │
└───────────────────────────────────────────────────────┘
```

- PowerPanel becomes three stacked **machine cards** (one per producer),
  each: header (name ×count · running/stopped), 2–3 KPI numbers, buy CTA.
  The fuel→power→consumers flow reads top-down; the lab-share slider sits
  as a dedicated "split" card between drills and labs.
- Centre keeps the Mine button as the hero — the only saturated element.
  Starved state becomes a banner above it, not inline text.
- Right column is the new 16×16 village grid (§7); VillagePanel's skyline
  and era-goal row move into the bottom rail / grid header.
- Research becomes a horizontal rail of **sequence cards** (prereq chain
  encoded by left-edge connector, era goal as the final, larger card).
- Why recommended: it gives every panel a spatial home, preserves all
  data and dispatch wiring (only markup/CSS changes), and the grid needs
  a real column — which only this direction provides.

### Direction B — "Ledger" (single-column, refined)

Keep the current stack, but: panel headers gain a `panel-face` head strip
(title + right-aligned total), stats become 2-column KPI grids, research
rows gain a left status rail, village skyline becomes a proper card with
a progress bar. Lowest risk, smallest diff — but the 16×16 grid would
have to squeeze into a full-width row, weakening the spatial story.

### Direction C — "Survey Map" (thematic)

The whole screen becomes a drawn map: mine face as a cross-section
illustration, panels as pinned survey cards, village grid as a settlement
map. Most distinctive, but the most work and the riskiest against the
fixed 720px height; illustration assets would be new scope. Not
recommended for the first redesign pass.

---

## 4. Component plan (Direction A)

| Component | Change | Data source (unchanged) |
|---|---|---|
| `MineScreen.tsx` | Restructure to 3-column grid: left plant column, centre action, right village grid; bottom rail for research. Keep hint + float-pop delta logic as-is. | `store` subscribe; `SwingButton` floats |
| `PowerPanel.tsx` | Split into `GeneratorCard`, `DrillCard`, `LabCard` + `PowerSplitCard` (slider). Each card: header, KPI row(s), buy button, status line. Starved banner hoisted to MineScreen above the button. | Existing `engine/power.ts` helpers only |
| `CoalResearchPanel.tsx` | Rows → sequence cards in a horizontal rail; connector line between prereqs; era-goal card enlarged with gold wash. Keep `coalResearchViews()` statuses. | `coalResearchViews`, `content.coalResearch` |
| `VillagePanel.tsx` | Becomes `VillageGrid` (16×16, §7) + header row (next threshold / fully lit) + era-goal strip. Houses render as grid cells, not a CSS skyline. | `villageView`, `coalResearchViews` |
| `SwingButton.tsx` | Unchanged API; centre column only. Float pops keep `float-pop` keyframes. | `store.dispatch({type:"swing"})` |
| `App.tsx` | Top bar: add a live "Power made/s" KPI chip (read from `powerMadePerSec`). Settings overlay unchanged. | `powerMadePerSec` |
| `styles.css` | Delete dead tail (~line 1495–3934) in the same pass; add new tokens §5, card/grid styles, keyframes for worker walk + lit flicker. Preserve reduced-motion block. | — |

New component: **`VillageGrid.tsx`** (16×16) and a tiny **`WorkerSprite`**
inside it (§7). No engine changes: worker motion is presentational,
driven by counts already exposed (`drillsRunning`, `labsRunning`).

---

## 5. Design tokens (Charcoal Forge, kept — slight adjustments only)

Keep every base value. Proposed deltas are refinements, not a new scheme:

| Token | Current | Proposed | Why |
|---|---|---|---|
| `--bg-deep` | `#0b0d12` | keep | — |
| `--panel` | `#181c25` | keep | — |
| `--panel-2` | `#1e232e` | keep | — |
| `--edge` | `#2a3040` | keep | — |
| `--txt` | `#e9e4d6` | keep | — |
| `--mut` | `#8b93a4` | keep | — |
| `--gold` | `#f2b135` | keep | — |
| `--ember` | `#e8873a` | keep | — |
| `--em` | `#5ec98d` | keep | — |
| `--res` | `#6ea8fe` | keep | — |
| `--accent-danger` | `#f27d72` | keep | — |
| `--line` | `rgba(255,255,255,0.07)` | add `--line-strong: rgba(255,255,255,0.14)` | grid + card separators need one stronger hairline |
| `--surf` / `--surf2` | as-is | keep | — |
| `--glow-gold` | — | `rgba(242,177,53,0.35)` | lit-house / active-card glow, replaces ad-hoc rgba literals |
| `--glow-ember` | — | `rgba(232,135,58,0.5)` | Mine-button halo (already inline; promote to token) |

Type scale (Space Grotesk body; Excalifont for display/numerals only):

| Role | Size / weight | Use |
|---|---|---|
| Display | Excalifont 28–34px | Mine button, hero numbers |
| Card title | Excalifont 15–17px | machine cards, research names |
| KPI number | Space Grotesk 600, 16–20px, `tabular-nums` | all rates/costs |
| Label / eyebrow | 10–11px, 600, uppercase, `letter-spacing: 0.1em` | existing `.eyebrow` |
| Body | 12–13px, 400 | descriptions, status lines |

Spacing: base 4px; card padding 12px; panel gaps 12–14px (existing
rhythm). Radii: cards 10px, inner chips 7–8px, pills 999px (existing).
Motion: 0.15s hover, 0.35s bar fills, 0.45s float pop (existing
`--motion-float`); worker walk §7. All under the existing
`prefers-reduced-motion` collapse.

---

## 6. Micro-interactions worth adding (and skipping)

- **Add:** KPI numbers tick with a brief gold flash on change (CSS class
  swap on value change); buy buttons do a 1px press + brightness, already
  the house idiom; lit houses get a slow flicker (opacity 0.85–1, 3s).
- **Add:** starved banner pulses the danger border (subtle, 2s) — only
  while starved, so it reads as a state, not decoration.
- **Skip:** ambient background animation, parallax, particle effects.
  The stage is a control room, not a screensaver; the Mine button's
  `forge-breathe` already owns the ambient budget.

---

## 7. The 16×16 village grid + walking workers (new feature)

### Placement

Right column of Direction A (~360px wide, ~560px tall at stage size):
a 16×16 cell grid (cells ~22px) above a compact status strip (next
threshold / fully lit / era goal). The grid is a **place**, replacing the
decorative skyline: settlements stand in cells.

### Cell states

| State | Rendering | Source |
|---|---|---|
| Empty | faint cell, hairline border | — |
| Settlement | house glyph (CSS/SVG, reuse the existing house shape) | milestone `houses` count |
| Lit | gold fill + `--glow-gold` halo, flicker | milestone `lit` |
| Unlit | muted outline | milestone `!lit` |
| Mine shaft entrance | ember-marked cell at the grid's mine edge | fixed anchor cell (e.g. bottom-right) |
| Path | faint dotted route from settlements to the shaft | fixed layout, computed once |

Layout rule: settlements fill cells in a deterministic order (row-major
from the top-left, or a fixed authored layout per milestone) so the
village grows visibly as `villageView` milestones unlock. Determinism
matters: the engine is deterministic and the grid is presentation of
`villageView` data, not new state.

### Worker walking animation

- **What moves:** small worker sprites (pickaxe silhouette, reusing the
  brand-mark SVG path) that walk along the path from a settlement cell
  to the shaft entrance when a drill/lab starts work, and return when
  it stops. Count = `drillsRunning + labsRunning` (capped for legibility,
  e.g. max 6 visible walkers).
- **How:** pure CSS keyframes on absolutely-positioned sprites whose
  start/end are cell coordinates; a `walk` keyframe translates the sprite
  along the path with a two-frame bob (translateY ±1px) — no JS
  animation loop, no engine tick. Stagger each walker by a fixed delay
  offset so they don't march in lockstep. Reduced-motion: sprites render
  statically at the shaft (state still readable: lit house = working).
- **Trigger:** presentational only — derive "working" from the same
  running counts the PowerPanel already reads. No new actions, no save
  changes, no `engine/` edits.
- **Ceiling:** if a future feature wants workers to *do* things (carry
  coal, queue at doors), promote this to a small presentational state
  machine in `VillageGrid`; the CSS keyframe version is deliberately the
  cheapest thing that reads well.

### Research questions left open for the plan phase

1. Do walkers represent drills only, labs only, or both? (Proposed: both,
   drill = pickaxe sprite, lab = flask/gear sprite.)
2. Should a worker pause at the shaft while a drill is "digging" (bob in
   place)? Cheap to add; decide in plan.
3. Cell layout: authored per milestone, or pure row-major fill? (Proposed:
   row-major with the shaft anchored bottom-right; revisit if it looks
   like a parking lot.)

---

## 8. What was NOT done

- No source files edited; no branches or PRs created. Only this report
  (`specs/072-redesign/research.md`) was written.
- `21st init --taste` was not run and no 21st project was created — the
  owner decides whether to link this folder.
- godly.design and ref.design exposed no usable visual data via
  WebFetch; deck.gallery 403'd. Their absence is recorded, not papered
  over.

## 9. Recommended next step

Owner picks Direction A (or B). Then: `/speckit.specify` for 072 with
this report as research input → plan (constitution check, 13 principles)
→ tasks → implement. During implementation, use the installed 21st CLI
(`21st find` for dashboard references, `21st create canvas` to show the
current screen beside two variants before building) and invoke
`/frontend-design` again at implementation time per Principle XII.
