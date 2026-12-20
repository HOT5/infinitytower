# Phase 0 Research: Full App Redesign (Mock Set)

**Date**: 2026-12-20 · **Branch**: `HOT5/039-redesign` · **Spec**: [spec.md](./spec.md)

All technical unknowns resolved; no NEEDS CLARIFICATION remains. R2 carries the
binding frontend-design gate decision (Constitution XII, invoked at plan time).

## R1 — Page structure: single self-contained `index.html` with hash-routed sections

**Decision**: the whole mock set is ONE HTML file, `docs/mocks/039/index.html`.
All 11 surfaces are `<section data-surface="...">` elements in the document; a
~30-line hash router shows the matching section. The shell chrome (progression
strip, tab rail / thumb bar, logo) is markup rendered ONCE and visible over
every section. Overlays (settings, dialogs) stack over the last game surface.

**Rationale**:

- **FR-002 is structural, not per-page**: the progression strip must carry the
  same state on every surface. One document = one strip instance = consistency
  by construction; multi-page mocks duplicate the shell in every file and drift.
- **Phone delivery (US4/SC-005)**: the owner reviews from a phone with no
  hosting guarantee. A single file can be sent through chat/mail and opened
  directly; a folder of linked pages cannot. "Self-contained" then means
  literally self-contained.
- **FR-012/SC-002**: hash navigation has no dead inter-file links; the
  automated walk iterates hashes inside one document and asserts per-section
  visibility.
- **Ponytail (Principle X)**: fewest files that work — one HTML, one walk
  script, font build inputs. No build step, no bundler, no shared-asset
  plumbing.

**Alternatives considered**:

- *One page per surface (11 files)*: rejected — shell duplication across
  files, folder transfer needed on phone, cross-page state sync would need a
  shared JS state module (more code, more drift surface).
- *Shared `mock.css` + `mock.js` assets with per-surface pages*: rejected —
  violates the spirit of FR-010 (multiple requests, not truly self-contained),
  same duplication problems as above.
- *Single page WITHOUT hash routing (stacked scroll)*: rejected — FR-012
  requires click/hash navigability, and a persistent rail over a scroll column
  contradicts the spec's "persistent tabbed panels" direction.

**File size envelope**: markup+CSS+JS ≈ 120–180 KB; base64 fonts ≈ 140 KB
(R3); total ≤ ~400 KB — trivially fine for phone browsers and `file://`.

## R2 — Design token system (BINDING frontend-design gate decision)

The spec pins the visual direction (Singularity palette, IBM Plex Mono, ring
gauge, phone-first, dense rows). Per the frontend-design skill: where the
brief pins a direction, follow it exactly. This token system is the concrete
record implement writes code against — implement invents NO unrecorded design.

### Color (hue-locked derivations only — FR-005/FR-008)

Two mandated hues, expressed as HSL so every derivation is provably inside the
family: cyan `#58c4dd` ≈ `hsl(191 66% 61%)`, violet `#9d7bd8` ≈ `hsl(262 54% 66%)`.

| Token | Value | Role |
|---|---|---|
| `--bg` | `#0a0e18` (mandated, exact) | page background |
| `--bg-panel` | `hsl(222 40% 11%)` | raised panels/cards (bg-hue tint) |
| `--bg-inset` | `hsl(222 40% 8%)` | wells, ring track backdrop |
| `--line` | `hsl(222 30% 22%)` | hairline borders, dividers |
| `--txt` | `hsl(210 30% 88%)` | primary text (desaturated — not a "saturated hue") |
| `--txt-mut` | `hsl(215 18% 62%)` | secondary text, units, labels |
| `--cyan` | `hsl(191 66% 61%)` = `#58c4dd` | Mine accent, ring gauge, primary action |
| `--cyan-bright` | `hsl(191 72% 74%)` | economy family: Ore (Inventory), Shop, Market; credits chip; positive delta |
| `--cyan-deep` | `hsl(191 58% 48%)` | processing family: Tools (Equipment), Smelt (Furnace) |
| `--violet` | `hsl(262 54% 66%)` = `#9d7bd8` | Research accent, RP chip |
| `--violet-bright` | `hsl(262 60% 78%)` | level/XP in the strip (progression family) |
| `--neg` | `hsl(215 15% 55%)` | negative market delta + ▼ glyph (desaturated; stays out of saturated hues) |

Per-system accent map (FR-008 — "this color = this system"): Mine = cyan base;
Ore/Shop/Market = cyan-bright; Tools/Smelt = cyan-deep; Research = violet;
progression (level/XP) = violet-bright. Deltas are luminance+glyph coded
(▲ cyan-bright / ▼ `--neg`), never a new hue.

Glow recipe (FR-007): counters get `text-shadow: 0 0 10px <accent at 45%>`;
the ring fill gets `filter: drop-shadow(0 0 6px cyan)`. Glow is decoration on
tabular figures only — never on body text.

### Type (FR-006 — IBM Plex Mono only, one family, weight/tracking carries hierarchy)

| Role | Spec |
|---|---|
| Big counters (strip credits/RP, swing float) | 700, `font-variant-numeric: tabular-nums`, glow, compact notation (K/M/…/e-notation) |
| Row values | 600 tabular |
| Body / rows | 400, 13px, line-height 1.45 |
| Eyebrow/section labels | 600, 11px, UPPERCASE, `letter-spacing: .08em`, `--txt-mut` |
| Scale | 32 / 20 / 16 / 13 / 11 px (counter / surface title / strip value / row / label) |

### Layout (FR-004/FR-011 — phone-first)

- Single column, `max-width: 600px`, centered at every width; surface padding
  16px; no horizontal scroll at 360px (verified by walk, SC-004).
- Shell rows: **strip** (sticky top: logo left · credits/RP/level+XP/shaft
  chips · gear button right) → **surface section** → **nav** (sticky bottom).
- < 720px: nav = bottom **thumb bar**, 7 tabs (icon 20px + label 9px), each
  slot ≈ 49px wide ≥ 44px touch target (FR-011). Tab labels are the
  loop-role short forms — Mine, Ore, Tools, Shop, Market, Smelt, Research —
  ordered per FR-004; full surface names appear in each section header.
- ≥ 720px: nav = horizontal **tab rail** under the strip (icon + label).
- Ring gauge: SVG 200px (phone) / 240px (desktop column), track stroke 10,
  fill stroke 12 round-caps, `rotate(-90deg)` start at 12 o'clock, fill share
  = active vein remaining % (FR-003). Dominant swing button (≥ 96px tap area)
  centered inside; small "Vein NN%" readout under the button inside the ring.
- Radii: cards 10px, chips 999px, buttons 10px. Hairlines 1px `--line`.

### Signature + the one aesthetic risk

The signature is spec-mandated: the ring-fill gauge wrapping the dominant
swing action — the depletion tension worn by the core action, glowing cyan on
an inset well. The one deliberate risk beyond the brief: a field of faint
concentric "orbit" rings (SVG circles, `--cyan`/`--violet` at ≤ 5% opacity)
behind the Mine hero only, evoking the Singularity name. Quiet, never
competes, zero on other surfaces.

### Motion

Static-mock discipline: no ambient animation. The only motion is swing
feedback — ring `stroke-dashoffset` transition (200ms), "+N Ore" float text
(600ms rise+fade), counter tick. All wrapped in `@media (prefers-reduced-motion:
no-preference)` guards.

### Self-critique pass (skill requirement)

"Near-black bg + single bright accent" is a known AI-default cluster — here
the palette is owner-mandated (spec words win over the anti-default rule).
Distinctiveness comes from brief-specific choices, not the default: mono-only
type with a weight/tracking system, the ring-gauge-as-core-loop signature,
orbit-ring field, and hue-locked per-system accents. Nothing in the token
set is a generic template answer for "an idle game UI".

## R3 — Font strategy (FR-006/FR-010)

**Decision**: IBM Plex Mono (SIL OFL 1.1), latin subset, static weights
**400 / 600 / 700**, downloaded at implement time from the google/fonts
GitHub repo (`ofl/ibmplexmono/`, stable raw URLs). Source `.woff2` files are
committed under `docs/mocks/039/fonts/` (~25–40 KB each) so the set stays
reproducible offline; each is base64-inlined into one `<style>` `@font-face`
block in `index.html`. `docs/mocks/039/fonts/OFL.txt` ships the license text
(redistribution compliance).

**Fallback stack** (spec edge case — graceful degradation):
`"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
Layout must not shift catastrophically without it: fixed chip/row heights via
`min-height`, no width-dependent text fitting.

**Why not system mono only**: FR-006 mandates IBM Plex Mono inlined as
base64; SC-006 audits for it. **Why not a variable font**: 3 static subsets
are smaller than one variable file covering cyrillic+greek; latin-only is
sufficient (mock copy is English, spec assumption).

## R4 — Icons and logo (FR-014)

**Icons**: hand-authored inline SVG `<symbol>` sprite at the top of `index.html`
(24×24 viewBox, stroke 1.75, `currentColor`, round joins). Needed glyphs: 7 tab
icons (pickaxe, ore-chunk, tool/pickaxe-repair, shop-cart, market-chart,
furnace, research-atom), gear, close, arrow, lock, check. No icon library, no
icon font (ladder rungs 1–3: vanilla SVG beats adding a dependency; icon fonts
add weight + license surface). Icons never use combat vocabulary (FR-017).

**Logo concept (implement step)**: FR-014 requires the logo-design skill.
That skill is **not installed** in this environment (checked user and project
skills directories) — recorded as a known gap, not a blocker. Fallback plan,
derived from R2 so it stays inside the gate decision: mark = the ring-gauge
arc (270° cyan arc, violet terminal dot) cradling a minimal pickaxe-head
silhouette — "singularity around the tool"; wordmark = "INFINITY MINER" in
IBM Plex Mono 600, uppercase, `.08em` tracking. Placement: strip left (32px
mark) + admin header. If the logo-design skill becomes available at implement
time, use it; the fallback above is the floor. Inline SVG either way (FR-010).

## R5 — Interactivity approach

**Decision**: vanilla JS in one `<script>` at the end of `index.html`,
~150–200 lines, no frameworks, no build (ladder rungs 3/5: native DOM + CSS
cover everything; adding a library for a mock is the wrong rung).

Live behaviors (each earns its code by selling the loop to a phone reviewer):

1. **Hash router** (~30 lines): `location.hash` → toggle `.is-active` on the
   matching `[data-surface]` section; overlays (`settings`, `dialog-*`) layer
   over the last game section; rail/thumb active state follows. Default
   `#mine`.
2. **Swing micro-loop** (~40 lines + small state object): tap the dominant
   button → vein remaining % steps down, "+N Ore" float, ring dash-offset
   transitions, strip ore/credits chips tick. This is the ONE simulated
   game flow — it is what US1 exists to judge.
3. **Settings overlay + 3 dialogs** (~30 lines): open/close from strip gear
   and settings rows; export/import dialogs carry static representative save
   JSON; reset dialog carries the destructive-confirm copy. Actions are
   no-ops with a toast line ("Reset is disabled in this preview.") — honest,
   plain-verb copy per FR-013.
4. **Row multiplier tooltips** (FR-009, ~20 lines): CSS `:hover` reveal for
   pointer devices + click-toggle class for touch. Content: base yield ×
   research bonus × tool tier breakdown, numbers from R7 content.
5. **Shaft selector** (~15 lines): tapping a shaft row swaps the active
   highlight and re-labels the ring readout with that shaft's static
   remaining % — sells "active shaft" without simulating deposits.

**Explicitly not built** (ponytail ceilings — `ponytail:` comments in code):
no cross-surface state sync (strip values are static except the swing chips),
no timers/market walk simulation, no persistence, no real save import/export.
Upgrade path if the owner wants more life: port the swing loop into the real
app (separate future feature per spec assumptions).

## R6 — Validation strategy (FR-012/SC-002/SC-003/SC-004/SC-006/SC-017-gate)

**Decision**: standalone Playwright walk script `docs/mocks/039/walk.mjs`,
run as `node docs/mocks/039/walk.mjs` from the repo root. Playwright
`^1.61.1` is already a devDependency (ladder rung 4 — no new dep) and
chromium browsers are installed on this machine (verified:
`%LOCALAPPDATA%/ms-playwright/chromium-*`). The script opens `index.html`
via `file://` URL, then asserts per surface:

1. **Navigation** (SC-001): every hash in the contract (`contracts/hash-navigation.md`)
   renders its section + the shell chrome (strip, rail/thumb bar).
2. **Console** (SC-002): zero `console.error` / page errors across the walk.
3. **Offline** (SC-003): zero non-`file://` requests (request listener).
4. **Phone geometry** (SC-004): at 360×800 viewport — `scrollWidth <=
   clientWidth` per section; every `button`/`a`/tap-target bounding box
   ≥ 44×44 px (nav slots, swing button, rows with actions).
5. **Combat gate** (FR-017): rendered text of every section matched against
   `/\b(enem(y|ies)|HP|attack|defen[cs]e|fight|combat)\b/i` — must not match.
6. **Color/type audit** (SC-006): computed `background-color` of `body` =
   `rgb(10, 14, 24)`; computed `font-family` of body text starts with
   IBM Plex Mono (or the walk reports the fallback used); mandated hexes
   present in the CSS source (static grep of the file).

Exits non-zero on any failure, prints a per-surface pass table. **Not** a
vitest test and **not** wired into CI: the owner's "no local tests" rule
targets the repo test suite (`npm test`); this script is the spec-mandated
artifact validation tool (FR-012 requires the automated walk to exist and
pass), run ad hoc like the phone review itself. The app's existing smoke +
combat-regex gate (`tests/smoke/app.test.tsx`) is untouched — FR-015 freezes
`src/` and `tests/`.

**Manual remainder**: SC-005 (owner phone review) and SC-007 (copy pass, R8)
are human checks; quickstart.md carries their checklists.

## R7 — Content sourcing and representative state

**Decision**: every number, name, and row in the mocks is transcribed from
`src/content/mining.ts` (the authoritative authored content — read-only;
FR-015 forbids changing it, not reading it). No invented game data. The mock
snapshot is an **early-mid run** chosen so every surface shows a different
state class (affordable / locked / in-progress / empty-with-direction, spec
edge cases):

- Lifetime credits earned **300 cr** → tier-2 shaft unlocked, tier-5 locked
  (shaft selector shows the lock state honestly; unlock hints from content).
- Balance **12.4K cr** (compact notation), RP **30** → Efficient Mining (25 RP)
  affordable; Deep Drilling (60) and the smelting unlocks locked-but-visible.
- Mining **level 12**, XP bar ~42% (RuneScape-curve plausible mid values).
- Active shaft tier-2 "Iron Shafts", active vein **62% remaining** (ring gauge).
- Equipped **Iron Pickaxe**, durability 68% (above the 25% worn threshold);
  ladder shows Wooden (owned), Iron (equipped), Steel (craftable — materials
  listed from `recipe`), Tungsten+ (locked, prereq chain).
- Inventory: Copper 240, Iron 85, Cassiterite 12, one **depleted** vein row
  ("Regrowing…"), backpack 250/400 capacity row.
- Shop: Crawler Drone owned ×2 with upgrade rows (costs from content),
  Mining Bot affordable, Industrial Rig locked (prereq), Backpack Capacity
  upgrade row.
- Market: prices inside authored bands (Copper 1–2, Iron 1–3, Gold 80–160
  shown as locked-ore hint row), two trend deltas (▲/▼ per R2), bars section
  with flat sell prices (30/45/70/130/850/1700 cr from `bars`).
- Furnace: Copper batch **running** (progress bar, 60s recipe), Iron queued,
  Gold/Redstone rows research-locked, furnace rung Basic → Improved (500 cr
  affordable row).
- Research: 5 nodes from content in display order, RP-conversion row
  (10,000 cr → 25 RP).
- Settings: UI size presets (3 rows, matching `UI_SIZE_PRESETS` intent),
  cloud save ("Not connected in preview."), export/import/reset rows, admin
  entry.
- Admin: developer-only banner, currency/vein/research grant rows mirroring
  the real AdminScreen's section-row structure (read for structure only).

Exact per-surface row tables live in `data-model.md` §4.

## R8 — Copy polish: unslop pass timing and checklist

**Decision**: run the unslop pass ONCE, after all sections are drafted,
before the feature commit — copy is spread across one file, so a per-page
pass would re-read the whole file repeatedly. Drafting follows the
frontend-design writing rules from the start (plain verbs, sentence case,
name what the player controls, direction in empty states), so the pass is
verification, not rewrite.

Pass = three checks over `index.html`:

1. **Scripted filler grep** — visible text vs. the pattern list:
   `seamless|robust|leverage|dive into|embark|elevate|unleash|game-changer|
   next level|take your|welcome to|simply|easy-to-use|cutting-edge|
   state-of-the-art|powerful|awesome|amazing|blazing|lightning-fast|
   unlock the power|in today's world|whether you're`, plus `!` exclamation
   marks and rhetorical `?` in UI copy.
2. **Combat regex** (FR-017) — same pattern the walk enforces, run at source
   level too.
3. **Manual read** of every label, button, tooltip, toast, empty/locked
   state: each names what the player controls; locked states say what unlocks
   them and where (e.g. "Locked — research Gold Smelting", "Locked — earn
   2,500 cr"); no hedging, no praise of the design.

Fixes land in one edit pass; the walk re-runs after.

## R9 — FR-016 isolation (other redesign efforts)

The repo contains prior/parallel design artifacts: `design_handoff_infinity_miner_redesign/`
(an "Emerald Glass" handoff bundle), `ds-lib/` (the current React design
system), `shop-redesign.md` (earlier critique notes), and the 038 mock work
(item 52/53 family, branches 040/041). **None of these are referenced, read
as source material, or copied by this feature.** The spec's Singularity
direction (cyan/violet, IBM Plex Mono) is independent of the Emerald Glass
palette; the only content source is `src/content/mining.ts` (game data, not a
design artifact) plus `spec.md`. Disclosure: the plan-step worker skimmed the
handoff README's overview lines while scoping the repo before FR-016's
boundary was re-checked; no emerald tokens, component structure, or mock
markup from those artifacts appears anywhere in this plan or its contracts —
every design decision traces to spec.md + R2. The implement worker must not
open those paths.

## R10 — Delivery location and tooling

**Decision**: `docs/mocks/039/` — `index.html` (the set), `walk.mjs`
(validation), `fonts/` (build inputs + OFL.txt). No `package.json` script
entries, no vite involvement, no npm scripts added (ponytail: `node
docs/mocks/039/walk.mjs` is the whole toolchain). The existing `docs/`
directory already holds feature reference material; mocks sit beside it under
`docs/mocks/`. Owner delivery: send `index.html` as one attachment, or serve
the folder from any static host — both satisfy FR-010.