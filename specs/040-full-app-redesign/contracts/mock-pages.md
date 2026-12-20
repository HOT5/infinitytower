# Contract: One-Scroll-Canvas Mock Page + Playwright Walk (v2)

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20 | **Revision**: 2 (one-scroll-canvas paradigm; supersedes the v1 multi-page contract)

This contract binds the implement step: the canvas follows the same section
DOM, navigation mechanics, and hook attributes, and the walk script
(`docs/mocks/040/mocks-walk.mjs`) asserts exactly what is listed here. Class
names and `data-*` hooks are the stable interface between the page source and
the walk — changing one side requires changing the other.

## §1 File layout

```text
docs/mocks/040/
├── _pages/
│   ├── index.html       # THE canvas source: sticky header + 7 sections + dialog overlays
│   └── logo.html        # logo concept sheet (unchanged from v1)
├── _shared/
│   ├── tokens.css       # design tokens (data-model §3) — unchanged
│   ├── shell.css        # sticky header, chip row, canvas sections, shared components
│   ├── shell.js         # scrollspy, dialogs, micro-sim helpers (name kept for build.mjs)
│   └── logo.svg         # recommended mark, pasted into the brand slot at authoring time
├── fonts/               # 3× IBM Plex Mono woff2 (on disk, base64-inlined by build)
├── build.mjs            # UNCHANGED — inlines _shared blocks into each _pages/*.html
├── mocks-walk.mjs       # Playwright walk (rewritten for the single canvas)
├── index.html           # built deliverable — the canvas
└── logo.html            # built deliverable — unchanged
```

Deleted at implement time (research R13): `_pages/{haul,tools,furnace,research,settings,dialogs,admin}.html` and their seven built outputs. No other page files exist in v2 — per-surface pages are forbidden (FR-005).

## §2 Canvas skeleton (`_pages/index.html`)

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Infinity Miner</title>
  <style>/*@SHARED_CSS@*/
  /* canvas-local styles only (section-specific tweaks) */</style>
</head>
<body>
  <header class="canvas-header">…static markup, §3…</header>
  <main class="canvas">
    <section id="mine"     data-section="mine">…</section>
    <section id="haul"     data-section="haul">…</section>
    <section id="tools"    data-section="tools">…</section>
    <section id="furnace"  data-section="furnace">…</section>
    <section id="research" data-section="research">…</section>
    <section id="settings" data-section="settings">…</section>
    <section id="admin"    data-section="admin">…</section>
  </main>
  <dialog id="dlg-reset">…</dialog>
  <dialog id="dlg-export">…</dialog>
  <dialog id="dlg-import">…</dialog>
  <script>
//@SHARED_JS@
/* canvas-local script: micro-sim wiring */</script>
</body>
</html>
```

Rules: header markup is static (one page — no shell renderer, R3 superseded);
no inline event handlers; no `style` attributes except one-off layout nudges;
zero external or relative subresource references (the build inlines everything);
the page opens from `file://` with no server.

## §3 Sticky header contract (FR-004)

Two rows, `position: fixed` (or sticky) at top, total height `--header-h`:

| Hook | Element | Contract |
|------|---------|----------|
| `.canvas-header` | header container | two rows: status strip + chip row; never wraps to three rows |
| `[data-shell="brand"]` | status strip | logo mark inline SVG + wordmark (wordmark hidden < 600 px, as v1) |
| `[data-shell="credits"]` | status strip | compact-notation counter `420`, glow class `glow-cyan` |
| `[data-shell="rp"]` | status strip | RP counter `50`, glow class `glow-violet` |
| `[data-shell="backpack"]` | status strip | `95 / 100` headroom; class `is-full` at capacity |
| `[data-chip]` row | chip row container | six `<a class="nav-chip" data-chip="mine\|haul\|tools\|furnace\|research\|settings" href="#<id>">` links; the row scrolls horizontally within itself; NO gear link (v1's gear is dropped — the Settings chip replaces it) |
| `[data-chip].is-active` | chip row | exactly one chip highlighted for the section in view (scrollspy, passive indicator — not a mode switch, no `aria-current="page"`, no tab roles) |

## §4 Section + anchor navigation contract (FR-005, FR-010, R14)

- Sections are `<section id data-section>` in fixed DOM order: `mine → haul →
  tools → furnace → research → settings → admin`.
- Each section carries `scroll-margin-top: var(--header-h)` (plus breathing
  room) so an anchor jump lands with the eyebrow fully visible below the header.
- Jump mechanics are CSS-only: `html { scroll-behavior: smooth }`, collapsed to
  `auto` under `prefers-reduced-motion`. No JS jump code.
- The scrollspy (IntersectionObserver, rootMargin accounting for `--header-h`)
  toggles `.is-active` on the chip of the section in view. Highlight is
  decorative: no `role="tab"`, `role="tablist"`, `aria-selected`, or
  `[data-tab]`/`[data-panel]`/`[data-inner-tab]` anywhere (SC-009).
- In-section controls are NOT navigation and keep their v1 classes: shaft
  chips inside `#mine` are `<span class="chip">` (non-link, state indicator).
- Cross-section direction links are in-page anchors (`href="#haul"` etc.):
  backpack-full variant → `#haul`, conversion-row direction → `#haul`,
  field-summary rows → `#haul`/`#tools`, Dev row → `#admin`. No dead ends (SC-005).

## §5 Overlay, disclosure, and micro-sim contract (decorative — no game logic)

| Interaction | Behaviour | Hook |
|-------------|-----------|------|
| Dialog open | Settings-row buttons call `showModal()` on `<dialog id="dlg-reset\|dlg-export\|dlg-import">` (R15); native backdrop, Esc, focus containment | `[data-dialog-open="reset\|export\|import"]` |
| Dialog close | Cancel/Close buttons + backdrop click (native); returns to canvas | `[data-dialog-close]` |
| Tap-opened detail | `<details>/<summary>` disclosures for v1 hover-only detail (price bands, multipliers) (R16); no `:hover`-gated visibility anywhere | `details` / `summary` |
| MINE button click | strike animation + floating ore pop + ring step-down + vein/channel decrement + backpack increment; scripted deterministic sequence, no `Math.random` (port of v1 behaviour) | `[data-action="mine"]`, pops in `[data-pops]` |
| Sell button click | row qty decrement + credits counter glow pulse | `[data-action="sell"]` |
| Craft / repair / upgrade click | disabled state flips or row marks done; no economy math | `[data-action]` |
| Reduced motion | every animation collapsed; anchor jumps instant | CSS media query in shell.css |

Counters use compact notation identical in behavior to `src/lib/format.ts`
(`< 1000` plain, `K/M/B/T…` suffixes, trimmed zeros).

## §6 Walk assertions (`docs/mocks/040/mocks-walk.mjs`, chromium via file://)

Run: `node docs/mocks/040/mocks-walk.mjs` from the repo root (after
`node docs/mocks/040/build.mjs`). Exit 0 = all pass; any failure prints
`[assertion-id] message`. Viewport 390×844. No screenshots (owner policy).

**Layout / self-containment (both deliverables)**:

1. `document.documentElement.scrollWidth <= window.innerWidth` (SC-003).
2. Zero `http:`/`https:` requests; zero relative subresource refs
   (`link[href]`, `script[src]`, `img[src]`, …) — only `data:`/`#` allowed (SC-002).
3. Tap targets: every visible interactive control ≥ 44 px on the narrow axis (SC-003).
4. `getComputedStyle(document.body).backgroundColor === "rgb(10, 14, 24)"` (SC-006).

**Header (index.html)**: brand, credits, rp, backpack hooks present; six
`[data-chip]` links in section order; no `[data-shell="settings-gear"]`.

**Paradigm audit (SC-009)**: zero elements matching
`[role="tab"], [role="tablist"], [role="tabpanel"], [data-tab], [data-inner-tab],
[data-panel], .tabbar`; the inlined `<style>` text contains no `:hover` rule
that toggles `display`/`visibility`/opacity-on-detail (detail is `<details>` or
always-visible); section DOM order is exactly
`mine,haul,tools,furnace,research,settings,admin` (FR-017).

**Anchor walk**: for each of the six chips — click → `location.hash === "#<id>"`;
the target section's top is at or below the header bottom (eyebrow fully
visible, edge case: anchor-jump offset); the clicked chip gains `.is-active`
(within scrollspy settle time).

**Free-scroll walk**: scroll through the page (chip jumps + programmatic
scroll); every section becomes visible in order; the sticky header remains at
viewport top while scrolled (position check).

**Per-section content strings** (data-model §1, exact game terms — SC-007):

| Section | Asserts |
|---------|---------|
| `#mine` | MINE button + `.ring-fill` element; "Chalcopyrite", "Pyrite", "Surface Shafts", "Iron Shafts", "Gold Shafts"; locked hint "Earn 2500 cr"; level "2"; "Resurvey" |
| `#haul` | "Copper", "Iron", "Coal" rows with "@ 1.6 / @ 2.4 / @ 0.8"; "Copper Bar" "@ 30"; "95 / 100"; "Backpack Capacity"; a `<details>` disclosure exists and opens on summary click |
| `#tools` | "Iron Pickaxe", "Steel Pickaxe", "41 / 40", "30 / 25"; "Crawler Drone"; "Mining Bot" "500"; "Requires Mining Bot" |
| `#furnace` | "Basic Furnace"; "23s"; "Copper Bar"; "Requires Gold Smelting"; "Requires Redstone Smelting"; "500" |
| `#research` | five node names; "10,000"; statuses Researched/Available/Locked |
| `#settings` | four block headers "Display", "Save", "Danger", "Dev"; danger item carries danger class |
| `#admin` | dev badge; six grant headers: Currency, Ores, Equipment, Backpack, Robots, Shafts |

**Dialog walk**: click each `[data-dialog-open]` → matching `<dialog>` `.open === true`;
reset copy states the consequence; export shows a save code; import shows its
error state; click `[data-dialog-close]` → `.open === false`.

**Micro-sim walk**: click `[data-action="mine"]` → a pop appears in `[data-pops]`,
the ring `stroke-dashoffset` changes, the vein channel counter decrements, and
the backpack counter increments (deterministic sequence).

**logo.html (unchanged from v1)**: three `.concept` marks, size ladder
`.s64/.s32/.s16`, recommendation badge.

**Copy audit**: scan all canvas text for banned filler (unslop list: "delve",
"enhance", "foster", "landscape", "pivotal", "showcase", "testament",
"underscore", "vibrant", "welcome to") and exclamation marks → zero hits.

## §7 Run contract

The walk is a manual verification gate: `node docs/mocks/040/build.mjs` then
`node docs/mocks/040/mocks-walk.mjs`. No npm script and no CI step is added
(v1 never wired them; nothing needs them — research R8 note). `typecheck` and
`lint` stay green with zero changes under `src/` (SC-008). Vitest untouched
(standing rule: CI-only).