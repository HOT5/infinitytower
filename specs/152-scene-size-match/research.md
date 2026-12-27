# Phase 0 Research: Scene Size Match to Forest Frame

All unknowns from the specify step resolved by direct inspection of `src/ui/styles.css` (at commit 39c49b5), `src/ui/screens/SteamMvpScreen.tsx`, `src/ui/components/VeinField.tsx`, and `src/ui/components/OutpostMap.tsx`.

## R1 — What exactly sizes the Forest frame (the target)

**Decision**: Forest frame = `.scene-surface.forest-frame` div (`SteamMvpScreen.tsx:1559`) inside `.compact-worksite#forest` inside `main > .work`.
**Verified facts**:
- `.steam-screen .forest-frame` (styles.css:1487–1491): `aspect-ratio: auto; height: clamp(128px, 38vw, 230px); overflow: hidden`. Canvas: `object-fit: cover; object-position: 50% 56%` (line 1492).
- Forest tab sets `data-compact-worksite` on the root (`compactWorksite = tab === "forest" || tab === "workshop"`, line 1395) → `main` gets `max-width: 980px; padding-inline: 16px` (lines 1453–1457), flipping to `10px` below 660px (lines 1518–1521); `main` is single-column (line 1458–1462).
- Therefore the Forest frame's width = `min(vw, 980px) − 2·padding(regime)` — e.g. 948px at a 1280px window; height = `clamp(128px, 38vw, 230px)` — viewport-derived, never a fixed constant.
- Global `* { box-sizing: border-box }` (styles.css:67) and the shared `.scene-surface` 1px border (line 1361) mean border-box rects compare cleanly between frame and scene.

**Rationale**: The target is a pair of viewport-driven formulas (width from container metrics, height from `vw` clamp). Parity is therefore achievable by making the scene's container share the compact-main metrics and giving the scene box the same height rule — no magic numbers needed.

## R2 — Where the Mine and Workshop scenes live and why they mismatch

**Decision**: Both non-forest scenes render as `<div className="scene-surface">` inside `aside.summary > .side-ledger` (`SteamMvpScreen.tsx:1804–1812`), containing the `VeinField` canvas (500×500 internal buffer, `SQUARE`) or `OutpostMap` canvas (192×192, `MAP_W`/`MAP_H`). Visible size comes only from CSS: `.scene-surface { aspect-ratio: 1/1 }` (line 1143) + `canvas { width/height: 100%; object-fit: contain }` (line 1144).
**Verified mismatch arithmetic** (Forest width − scene width):
- Workshop (compact): `aside.summary` capped at `width: min(100%, 420px)` (line 1469) → 420px vs Forest 948px at 1280px window; gap ≈528px.
- Mine (NOT compact — `data-compact-worksite` is absent): `main` is `max-width: 1320px; padding-inline: 24px` (line 1036) with a 65fr/35fr two-column grid at ≥960px (lines 1049, 1119–1123) → sidebar ≈426px vs Forest 948px; gap ≈522px. Below 960px `main` is single-column and `.summary` is `display: contents` (lines 1124–1129), so the scene is a direct `main` child at `min(vw, 1320px) − 48px` vs Forest `min(vw, 980px) − 32px` — still a 16px structural gap that no scene-level rule can close.

**Alternatives considered for width parity**:
1. *Scene-level fixed width formula (`min(100vw, 980px) − 32px` etc.)*: rejected — `100vw` includes the classic scrollbar while the Forest frame derives from the real container, so the two diverge by the scrollbar width (>2px) whenever the page scrolls; and an over-wide child overflows/clips its narrower sidebar container.
2. *Keep the Mine scene in the sidebar and widen only the sidebar column*: rejected — the sidebar would need ~948px of a ~1232px content width, crushing the Mine panel into ~270px; that is a redesign of the Mine screen, violating "no redesign".
3. *JSX move of the scene into the work column*: rejected — owner constraint is CSS/sizing-only; the task brief requires container treatment to stay CSS.

**Chosen approach** (documented in plan.md E1–E3): give the scene boxes the Forest height rule (E1), drop the Workshop sidebar cap so its width is container-derived and exactly equal to the Forest frame's (E2), and for the Mine tab adopt compact-main metrics + single-column stacking via `:has(#mine:not([hidden]))` so the scene's track width equals the Forest frame's by construction (E3). Parity is exact (0px expected, 2px tolerance absorbs sub-pixel rounding) because both boxes then derive width from identical container rules and height from the identical clamp.

## R3 — Canvas fit inside the wide short box: cover or contain?

**Decision**: `object-fit: cover; object-position: 50% 56%` — identical to the Forest frame's canvas treatment.
**Rationale**: `getBoundingClientRect` on the canvas element equals the wrapper box under either fit, so `contain` would also pass FR-002 as literally measured; but the owner asked for the scenes to "look the same way" as the Forest frame, and Forest uses cover-cropping. Cover also makes parity robust under any stricter reading (drawn-image size fills the frame). `image-rendering: pixelated` (line 1144) is already in place, so the upscaled 192×192 map crop stays in the game's pixel aesthetic.
**Alternatives considered**: `contain` (letterboxed square inside the wide frame) — rejected for the reason above; it preserves the full square scene but visibly differs from the Forest look.

## R4 — Scope guard: other tabs keep current treatment

**Decision**: Power/Tower/Inventory tabs also mount the sidebar scene (`tab !== "forest"`), but the spec's FRs cover only Mine and Workshop. The E1 selectors are scoped per tab (`:has(#mine:not([hidden]))`, `[data-compact-worksite] .summary`) so those tabs keep their 1:1 sidebar scenes.
**Rationale**: touching them would be an unrequested redesign; the spec's non-goals say "just reduce to the same sizes" for the two named scenes.

## R5 — Headless measurement mechanics

**Decision**: Use the already-installed `playwright` ^1.61.1 devDependency (chromium builds present in `%LOCALAPPDATA%/ms-playwright`) in a standalone measurement script kept OUTSIDE the repo (Orca chat-scratch dir) — no new dependency, no repo diff beyond `styles.css`.
**Verified facts**: no Playwright config or e2e suite exists in the repo (smoke tests are Vitest component tests); the repo runs CI-only tests per owner policy, so local verification is a one-shot script, not a committed test.
**Method**: serve with `npm run dev -- --port <non-5173> --strictPort` detached via `Invoke-CimMethod Win32_Process Create`, logging to `%TEMP%\it-dev-155.log`, kill after; per tab click the route button (`#tab-forest`, `#tab-mine`, `#tab-workshop`), wait one animation frame, `getBoundingClientRect()` the frame/scene; viewports 1280×800 (wide) and 400×800 (base) plus boundary widths 960/959 and 660/659 per the spec edge cases; collect `console` (error type) and `pageerror` events, assert zero. No screenshots, no vision — DOM numbers only.
**Rationale**: scenes only mount on their own tab (hidden sections are `display: none`), so measurement must switch tabs per pass, exactly as the spec's edge case requires.

## R6 — Flagged tension resolution (container treatment inside non-goals)

The specify step flagged that exact parity "may need container/sizing-rule treatment beyond the scene elements themselves". Resolved as follows, all CSS-only, no redesign:
- Workshop: one token — sidebar width cap removal (E2). The sidebar becomes full compact-main width; only the caption + scene live in it.
- Mine: container treatment (E3) — the Mine tab's `main` adopts the same compact metrics as the compact tabs and the scene leaves the 35fr sidebar for a full-width stacked row. **Explicit consequence** (must be stated to the owner at review): on the Mine tab, content narrows from ~1232px to ~948px at wide windows and the scene appears below the Mine panel instead of beside it. This is the minimum CSS-only treatment that yields exact parity; every alternative either overflows, mismatches by structural gaps (16–528px), or redesigns the Mine screen.