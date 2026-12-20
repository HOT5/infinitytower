# Contract: Mock Page Invariants

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20 · **Revised**: 2026-12-20 (v2 — hub-map paradigm)

The invariants every committed mock page MUST satisfy. `verify.mjs` asserts
them mechanically (quickstart.md); the implement step fixes any failure before
"done". This is the binding reference for later adoption (US5): a reviewer can
point at a view + invariant and say "build this".

## C1. Self-containment (FR-001, binding phone-review constraint)

- Zero subresource references to external or relative URLs: no `<link href>`,
  no `<script src>`, no `<img src>`, no `url(...)` pointing outside the file.
  Allowed: `data:` URIs (fonts), inline `<style>`, `<script>`, `<svg>`.
- Navigation between surfaces uses hash routes only — never cross-file links.
- The page renders fully under `file://` with the network disabled
  (SC-002, edge case "No network").
- **Assert**: playwright request interception — every request URL during load
  and walk is `file:` or `data:`; any other request fails the run. Also a
  static scan of the committed HTML for `src=`/`href=`/`url(` outside the
  allowed forms.

## C2. Routes, map navigation, and walkability (FR-003/008/009, US1, US5 SA1, SC-001)

- `index.html` routes: `#map` (default) · `#mine` `#inventory` `#equipment`
  `#shop` `#market` `#furnace` `#research` (zone panels) · `#settings`
  (overlay sheet) · `#dialogs` · `#admin`. Empty or unknown hash resolves to
  `#map`.
- **Home is the hub map**: `#map` renders 7 connected zone nodes (badge +
  label + state hint), the SVG edge layer, and the status strip; no tab rail
  (C9). Nodes show state at a glance; node badges agree with the panels
  (FR-008/014).
- **Tap-to-open**: clicking a node opens its zone panel (panel visible, map
  hidden, status strip still visible, back control present). The back control
  returns to `#map`. A panel deep link (`index.html#market`) opens that panel
  directly with strip + back control intact.
- Click-only walk: from the map, every node reaches its panel and back; gear
  reaches `#settings`; settings entries reach their dialogs and `#admin`. No
  view requires keyboard or hover.
- **Assert**: `goto(file#index)` per route — the right view is visible, the
  strip is visible, every other view section is hidden. Click walk: click each
  node → panel assertions → click back → map visible; deep-link each panel
  route.

## C3. Phone layout (FR-004, SC-003, edge case "Very narrow phone")

- At 390×844 and 320×568 viewports: `document.scrollWidth <= clientWidth` on
  the map and every panel/overlay view (no horizontal overflow); no clipped or
  overlapping map nodes at 320 px.
- Every interactive element (map nodes, back control, buttons, popover
  triggers, gear, dialog controls) has a bounding box ≥ 44 px in its smallest
  dimension.
- Desktop-width rendering (1280 px) does not break: no overflow, map centered,
  strip intact (not the review target — FR-004).
- **Assert**: overflow check per view at both phone viewports; target-size
  check over all interactive elements including nodes.

## C4. Singularity tokens (FR-015/016/017/018, US3, SC-004)

- Computed backdrop of every view (map, panel, overlay) resolves to `#0a0e18`
  or a tint/shade of it (US3 SA1).
- Computed font family on all rendered text is IBM Plex Mono (US3 SA5);
  `document.fonts` reports the inlined faces loaded.
- Anchors present: `#58c4dd` and `#9d7bd8` appear as computed values on the
  sampled view set (US3 SA4: each zone carries its own system accent derived
  from the anchors, visible on its map node AND inside its panel — FR-018).
- Key numbers (wallet, yields, prices, counters, timers) render with the glow
  + tabular-nums recipe in compact notation (FR-017, SC-004 sampling).
- **Assert**: computed-style sampling per view (backdrop color, font family);
  counter-class presence check; font-load check.

## C5. Ring gauge (FR-009, SC-005, US3 SA2)

- The Mine zone panel's hero action carries a visible ring-fill gauge (relocated
  from the v1 shell — v2 keeps the motif inside the Mine panel) whose fill
  state matches the depicted vein remainder (the micro-sim's starting value).
- Tapping MINE decreases the remainder, moves the ring fill, floats ore yield
  labels, ticks XP/backpack (wallet frozen — game-faithful per v1 tasks
  Note B); at zero remainder the depleted state shows the Resurvey exit
  guidance and the hero action is blocked.
- **Assert**: ring element present in the Mine panel (opened via `#mine` deep
  link and via node tap); fill attribute/style bound to the depicted
  remainder; one simulated swing changes remainder + ring.

## C6. Interaction and a11y floor (FR-010/011/022, SC-008, US1 SA2/SA4)

- **Forbidden patterns — structural check (SC-008)**: no `role="tablist"`, no
  tab-strip or mode-switch-strip element in the rendered DOM of any view; the
  Market panel presents its ore rows and bar rows as **stacked sections in one
  scroll** (both visible simultaneously — no sub-tab switch); no hover-only
  information affordances anywhere.
- Row detail opens via tap (popover toggles, closes on tap-outside/✕).
- Visible keyboard focus on every interactive element (`:focus-visible`
  styling exists and is not `outline: none` without replacement).
- Reduced motion: with `prefers-reduced-motion: reduce` emulated, no
  animation/transition runs and all content stays readable.
- **Assert**: DOM query for tablist/tab-strip patterns across all views
  returns empty; Market panel shows both sections at once; popover opens on
  trigger click; focus style present on a sample of controls; reduced-motion
  emulation → no running animations.

## C7. Copy gates (FR-020/022, SC-006/SC-007, US2, FR-012/013)

- Rendered text of every view is clean of the combat-gate regex — mirrored
  from `tests/smoke/app.test.tsx`:
  `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i`.
- Rendered text is clean of unslop banned vocabulary (skill rule 7 list and
  related tells: additionally, crucial, delve, enhance, foster, landscape,
  pivotal, showcase, testament, underscore, vibrant; "serves as"/"stands as"/
  "boasts"/"features"; "not just X, but Y"; chatbot phrases).
- Every depicted blocked/locked/depleted/empty state carries exit guidance
  text naming what unblocks it (FR-012; US2 SA2–SA5: locked research node
  names prerequisites, short recipe states the shortfall, research-locked
  pickaxe tier is not advertised as craftable).
- No placeholder/lorem copy; names and numbers trace to `src/content/mining.ts`
  and the current screens (FR-013).
- **v2 note — the combat regex includes `zone`**: the paradigm's internal
  vocabulary ("hub map", "zone panel", "zone node") must never appear in
  *rendered* copy. Rendered labels are surface names (MINE, INVENTORY, …) and
  map/map-home wording; "zone" lives in docs only.
- **Assert**: regex scan of `document.body.textContent` per view (map + each
  panel + overlays); guidance presence check on the depicted blocked states
  (sampled per surface).

## C8. Build provenance

- `index.html` and `logo.html` are byte-for-byte outputs of
  `node docs/mocks/041/_shared/build.mjs` from `_shared/` sources — pages are
  never hand-edited post-build; copy fixes land in blocks, then rebuild.
- The committed diff contains zero changes under `src/` (SC-010).
- **Assert**: rerun build into a temp file and compare against the committed
  page; `git diff --name-only` filtered for `src/` is empty.