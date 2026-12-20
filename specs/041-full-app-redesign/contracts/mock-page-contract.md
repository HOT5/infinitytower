# Contract: Mock Page Invariants

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20

The invariants every committed mock page MUST satisfy. `verify.mjs` asserts
them mechanically (quickstart.md); the implement step fixes any failure before
"done". This is the binding reference for later adoption (US5): a reviewer can
point at a route + invariant and say "build this".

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

## C2. Routes and walkability (FR-003, US1 SA3, US5 SA1, SC-001)

- `index.html` routes: `#mine` `#inventory` `#equipment` `#shop` `#market`
  `#furnace` `#research` `#settings` `#dialogs` `#admin`. Empty or unknown
  hash resolves to `#mine`.
- Each route, opened directly by hash, renders exactly that surface's mock
  with the persistent shell (status strip + tab strip) intact.
- Click-only walk: from any route, the tab strip reaches all 7 gameplay
  surfaces; gear reaches `#settings`; settings entries reach their dialogs and
  `#admin`. No route requires keyboard or hover.
- **Assert**: for each route — `goto(file#index)`, the route section is
  visible, the shell is visible, every other route section is hidden. Click
  walk: click each tab, assert the hash and visible section change correctly.

## C3. Phone layout (FR-004, SC-003, edge case "Very narrow phone")

- At 390×844 and 320×568 viewports: `document.scrollWidth <= clientWidth` on
  every route (no horizontal overflow); no clipped labels.
- Every interactive element (tabs, buttons, popover triggers, gear, dialog
  controls) has a bounding box ≥ 44 px in its smallest dimension.
- Desktop-width rendering (1280 px) does not break: no overflow, shell
  intact (not the review target — FR-004).
- **Assert**: overflow check per route at both phone viewports; target-size
  check over all interactive elements.

## C4. Singularity tokens (FR-015/016/017/018, US3, SC-004)

- Computed backdrop of every surface resolves to `#0a0e18` or a tint/shade of
  it (US3 SA1).
- Computed font family on all rendered text is IBM Plex Mono (US3 SA5);
  `document.fonts` reports the inlined faces loaded.
- Anchors present: `#58c4dd` and `#9d7bd8` appear as computed values on the
  sampled surface set (US3 SA4: each gameplay surface carries its own system
  accent derived from the anchors).
- Key numbers (wallet, yields, prices, counters, timers) render with the glow
  + tabular-nums recipe in compact notation (FR-017, SC-004 sampling).
- **Assert**: computed-style sampling per route (backdrop color, font family);
  counter-class presence check; font-load check.

## C5. Ring gauge (FR-009, SC-005, US3 SA2)

- The Mine hero action carries a visible ring-fill gauge whose fill state
  matches the depicted vein remainder (the micro-sim's starting value).
- Tapping MINE decreases the remainder, moves the ring fill, floats a yield
  label, ticks credits + XP; at zero remainder the depleted state shows the
  Resurvey exit guidance and the hero action is blocked.
- **Assert**: ring element present on `#mine`; fill attribute/style bound to
  the depicted remainder; one simulated swing changes remainder + ring.

## C6. Interaction and a11y floor (FR-011/022, US1 SA2/SA4)

- Hover-only affordances: none. Row detail opens via tap (popover toggles,
  closes on tap-outside/✕).
- Visible keyboard focus on every interactive element (`:focus-visible`
  styling exists and is not `outline: none` without replacement).
- Reduced motion: with `prefers-reduced-motion: reduce` emulated, no
  animation/transition runs and all content stays readable.
- **Assert**: popover opens on trigger click; focus style present on a sample
  of controls; reduced-motion emulation → no running animations.

## C7. Copy gates (FR-020/022, SC-006/SC-007, US2, FR-012/013)

- Rendered text of every route is clean of the combat-gate regex — mirrored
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
- **Assert**: regex scan of `document.body.textContent` per route; guidance
  presence check on the depicted blocked states (sampled per surface).

## C8. Build provenance

- `index.html` and `logo.html` are byte-for-byte outputs of
  `node docs/mocks/041/_shared/build.mjs` from `_shared/` sources — pages are
  never hand-edited post-build; copy fixes land in blocks, then rebuild.
- The committed diff contains zero changes under `src/` (SC-009).
- **Assert**: rerun build into a temp file and compare against the committed
  page; `git diff --name-only` filtered for `src/` is empty.