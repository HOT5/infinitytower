# Contract: Mock Page Structure + Playwright Walk

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20

This contract binds the implement step: every page follows the same shell DOM,
navigation mechanics, and hook attributes, and the walk script
(`scripts/mocks-walk.mjs`) asserts exactly what is listed here. Class names and
`data-*` hooks are the stable interface between pages and the walk — changing
one side requires changing the other.

## §1 File layout

```text
docs/mocks/040/
├── index.html        # Mine (home, default tab)
├── haul.html         # Haul — Inventory + Market merged
├── tools.html        # Tools — Equipment + Shop merged
├── furnace.html      # Furnace
├── research.html     # Research
├── settings.html     # Settings (4 sections)
├── dialogs.html      # Reset confirm / export / import states
├── admin.html        # Dev-only grant console
├── logo.html         # Logo concept sheet (not part of the 5-tab nav)
└── assets/
    ├── mocks.css     # tokens (§3 data-model), base64 @font-face, shell + shared components
    ├── mocks.js      # shell renderer, inner-tab hash logic, mock interactions
    └── fonts/        # source woff2 files (embedded base64 into mocks.css; kept for regeneration)
scripts/
└── mocks-walk.mjs    # Playwright walk (research R8)
```

## §2 Page skeleton (every page)

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mine — Infinity Miner</title>          <!-- "<Surface> — Infinity Miner" -->
  <link rel="stylesheet" href="assets/mocks.css">
  <style>/* page-specific styles only */</style>
</head>
<body data-page="mine">                          <!-- mine | haul | tools | furnace | research | settings | dialogs | admin | logo -->
  <div id="shell"></div>                         <!-- mocks.js renders brand slot + status strip + tab bar -->
  <main class="page" data-surface="mine">…</main>
  <script src="assets/mocks.js"></script>
</body>
</html>
```

Rules: no inline event handlers; no `style` attributes except one-off layout
nudges; zero external references (no CDN, no remote font, no network image, no
`fetch`/XHR); every page opens from `file://` with no server.

## §3 Shell DOM contract (rendered by mocks.js into `#shell`)

| Hook | Element | Contract |
|------|---------|----------|
| `[data-shell="brand"]` | brand slot | logo mark inline SVG + wordmark; links to `index.html` |
| `[data-shell="credits"]` | status strip | compact-notation counter, cyan glow class `glow-cyan` |
| `[data-shell="rp"]` | status strip | RP counter, violet glow class `glow-violet` |
| `[data-shell="backpack"]` | status strip | `95 / 100` headroom; class `is-full` when at capacity |
| `[data-shell="settings-gear"]` | status strip | `<a href="settings.html">`, ≥44 px tap target |
| `[data-nav]` | tab bar container | five `<a data-tab="mine|haul|tools|furnace|research">` links |
| `[data-tab].is-active` | tab bar | exactly one active tab per page, matching `body[data-page]` |
| `.tabbar` placement | layout | bottom bar ≤ 900 px wide viewport; left rail above (FR-004) |

## §4 Navigation contract (FR-005, FR-010)

- Top-level: `href` to the sibling page file. Click navigates; no JS required.
- Inner tabs (haul: `#ores` default, `#bars`, `#storage`; tools: `#pickaxes`
  default, `#rigs`): sections carry `data-panel="ores"` etc.; `mocks.js` toggles
  `.is-active` on `hashchange`; unknown/absent hash falls back to the first tab.
- Cross-links: settings → `dialogs.html#reset|#export|#import`, → `admin.html`;
  backpack-full card → `haul.html`; brand slot → `index.html`. Every surface
  reachable from every other by following links (no dead ends, SC-005).

## §5 Mock interaction contract (decorative only — no game logic)

| Interaction | Behaviour | Hook |
|-------------|-----------|------|
| MINE button click | strike animation + floating ore pop + ring gauge step-down + vein/channel counters decrement + backpack increment; scripted deterministic sequence, no `Math.random` | `[data-action="mine"]`, pops in `[data-pops]` |
| Sell button click | row qty decrement + credits counter glow pulse | `[data-action="sell"]` |
| Craft / repair / upgrade click | button disabled state flips or row marks done; no economy math | `[data-action]` |
| Inner tab click | hash + panel toggle (§4) | `a[href^="#"]` |
| Reduced motion | every animation collapsed under `prefers-reduced-motion: reduce` | CSS media query in mocks.css |

Counters use compact notation identical in behavior to `src/lib/format.ts`
(`< 1000` plain, `K/M/B/T…` suffixes, trimmed zeros).

## §6 Walk assertions (`scripts/mocks-walk.mjs`, chromium via file://)

For **every page** at viewport 390×844:

1. `document.scrollWidth <= window.innerWidth` (no horizontal scroll; SC-003).
2. Zero requests with `http:`/`https:` scheme (SC-002); `file:` allowed.
3. Shell present: brand, credits, rp, backpack, gear, five `[data-tab]` links;
   exactly one `.is-active`.
4. Tap targets: every interactive control bounding box ≥ 44 px on the narrow
   axis (SC-003).
5. `getComputedStyle(document.body).backgroundColor === "rgb(10, 14, 24)"` (SC-006).

Navigation walk: from `index.html`, click each tab → assert `location` ends with
the expected file and the clicked tab is `.is-active`; on haul/tools click inner
tabs and hashes → assert the matching `data-panel` is visible and others hidden.

Per-page content assertions (strings from data-model §1, exact game terms —
SC-007):

| Page | Asserts |
|------|---------|
| index | "MINE" button with ring gauge element; "Chalcopyrite", "Pyrite", "Surface Shafts", "Iron Shafts", "Gold Shafts"; locked-chip hint "Earn 2500 cr"; level "2"; Resurvey |
| haul | "Copper", "Iron", "Coal" rows with prices; "Copper Bar" @ "30"; "95 / 100"; "Backpack Capacity" |
| tools | "Iron Pickaxe", "Steel Pickaxe", "40" / "25" have-need; "Crawler Drone"; "Mining Bot" "500"; "Requires Mining Bot" |
| furnace | "Basic Furnace"; "23s"; "Copper Bar"; "Requires Gold Smelting"; "Requires Redstone Smelting"; "500" upgrade cost |
| research | "Efficient Mining", "Gold Smelting", "Deep Drilling", "Redstone Smelting", "Neutronium Forging"; "10,000" conversion; statuses researched/available/locked |
| settings | four section headers "Display", "Save", "Danger", "Dev"; danger item carries danger class |
| dialogs | three panels `#reset`/`#export`/`#import`; reset copy states consequence; import error state visible |
| admin | "dev" badge; six grant section headers: Currency, Ores, Equipment, Backpack, Robots, Shafts |
| logo | three concept SVGs + size ladder (64/32/16 px) + recommendation marker |

Copy audit: walk scans all page text for banned filler (unslop list:
"delve", "enhance", "foster", "landscape", "pivotal", "showcase", "testament",
"underscore", "vibrant", "Welcome to", exclamation marks in UI copy) → zero hits.

Exit code 0 = all assertions pass; any failure prints page + assertion id.

## §7 CI contract

`.github/workflows/pr-checks.yml` gains one step after `npm ci`:

```yaml
- run: npx playwright install --with-deps chromium
- run: npm run mocks:walk
```

(`build.yml` unchanged — PR gate is enough for mocks; revisit if mocks ship to
main without a PR.) New npm script: `"mocks:walk": "node scripts/mocks-walk.mjs"`.
Vitest suite untouched (standing rule: CI-only).