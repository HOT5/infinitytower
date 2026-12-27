# Implementation Plan: Scene Size Match to Forest Frame

**Branch**: `HOT5/152-scene-size-match` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Make the Mine VeinField scene and the Workshop outpost-map scene render at the same visible dimensions as the Forest frame (width and height within 2px) in both layout regimes, as a CSS/sizing-only change in `src/ui/styles.css`. Approach: (1) give the non-forest scene surfaces the Forest frame's own sizing rules (`aspect-ratio: auto`, `height: clamp(128px, 38vw, 230px)`, canvas `object-fit: cover`), (2) widen the Workshop sidebar container to the full compact-main content width (drop the 420px cap), and (3) apply compact container metrics to the Mine tab's `main` via a `:has(#mine:not([hidden]))` selector and let its sidebar scene stack full-width, since the Mine scene's 35fr sidebar column (~426px at 1280px) is structurally narrower than the Forest frame's work-column width (~948px at 1280px) and no scene-level tweak can bridge that gap.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, plain CSS (no CSS framework, no preprocessor)

**Primary Dependencies**: Vite (dev server), Playwright ^1.61.1 (already a devDependency; chromium build installed locally) for headless DOM measurement. No new dependencies.

**Storage**: N/A (no state changes)

**Testing**: Vitest (CI-only per owner policy; locally targeted `npm run typecheck` / `npm run lint` / `npm run build`). Verification is a standalone headless Playwright measurement script run outside the repo (chat-scratch dir), per the no-vision owner rule.

**Target Platform**: Desktop/mobile browsers; steam screen is a full-window responsive layout (real media queries, `vw`/`dvh`; the 1280×720 fit-scale stage is not applied to it)

**Project Type**: Web app (Vite + React), single stylesheet `src/ui/styles.css`

**Performance Goals**: N/A — static layout rules only

**Constraints**: CSS/sizing-only. No canvas redraw, no art changes, no new components, no behavior changes, no redesign, no designer. No code comments. Minimal diff. Tolerance ±2px. Zero console errors in the headless run.

**Scale/Scope**: One file (`src/ui/styles.css`), 3 rule groups (~25 lines). No JSX, engine, or content changes.

## Constitution Check

*Gates determined against Constitution v3.1.1, Principles I–XIII.*

- **I. Spec-Driven Development**: PASS — spec committed (39c49b5); this plan follows the specify → plan → tasks → implement flow.
- **II. Data-Driven Content**: N/A — no game content involved; pure stylesheet edit.
- **III. Decimal Everywhere**: N/A — no quantities touched.
- **IV. Deterministic Engine**: PASS — `src/engine/` untouched.
- **V. Save Versioning**: PASS — no state shape change; no migration needed.
- **VI. Composable Extraction Resolver / No Combat**: PASS — engine untouched; no combat vocabulary introduced.
- **VII–IX**: N/A (no new UI surface beyond sizing, no engine/save changes).
- **X. Ponytail Minimalism**: PASS — smallest change that holds: broaden existing Forest rules, one width token, one `:has()`-scoped container block. No new files, no new dependencies, no JS changes.
- **XI. Composable Resolver**: PASS — untouched.
- **XII. Frontend-Design Skill Gate**: TRIGGERED — this change touches the visual surface. The implement step MUST invoke `/frontend-design` before implementation begins (skill guidance, not a designer person; owner's "no designer" excludes designer chats/agents, not the skill gate).
- **XIII. Power Is Allocated**: N/A — no gameplay change.

No violations → Complexity Tracking table not required.

## Project Structure

### Documentation (this feature)

```text
specs/152-scene-size-match/
├── spec.md            # committed (39c49b5)
├── plan.md            # this file
├── research.md        # Phase 0 output
├── quickstart.md      # Phase 1 output (headless verification guide)
└── tasks.md           # Phase 2 output (/speckit-tasks — NOT created here)
```

No `data-model.md`: the feature has no entities, state, or validation rules — it is a static-stylesheet change (deliberately skipped, ponytail). No `contracts/`: no external interface is added or changed.

### Source Code (repository root)

```text
src/ui/
└── styles.css    # the ONLY file changed — scene sizing, sidebar width, Mine-tab container metrics
```

No component files change. `VeinField.tsx` (canvas buffer 500×500, `SQUARE`) and `OutpostMap.tsx` (canvas buffer 192×192, `MAP_W`/`MAP_H`) stay untouched; only their CSS-rendered box changes.

## Planned Edits (pinned by file and selector)

All in `src/ui/styles.css`. Exact line numbers refer to the file at commit 39c49b5.

### E1 — Forest sizing treatment applies to Mine/Workshop scenes (lines 1487–1492)

Broaden the two existing `.forest-frame` rules so the Mine and Workshop scene surfaces get identical treatment (they are already `.scene-surface` wrappers):

```css
.steam-screen .forest-frame,
.steam-screen:has(#mine:not([hidden])) .scene-surface,
.steam-screen[data-compact-worksite] .summary .scene-surface {
  aspect-ratio: auto;
  height: clamp(128px, 38vw, 230px);
  overflow: hidden;
}

.steam-screen .forest-frame canvas,
.steam-screen:has(#mine:not([hidden])) .scene-surface canvas,
.steam-screen[data-compact-worksite] .summary .scene-surface canvas { object-fit: cover; object-position: 50% 56%; }
```

Why this is scoped (not a blanket `.scene-surface` rewrite): Power/Tower/Inventory tabs also mount a sidebar scene; the spec covers only Mine and Workshop, so those tabs must stay untouched. Selectors are deliberately scoped per tab; on the Mine tab the only visible `.scene-surface` is the sidebar one (the hidden Forest section's frame gets the same values its own rule already gives it — no conflict).

Heights then match everywhere by construction: both boxes use the same viewport-clamped `height` and the same 1px `.scene-surface` border under the global `border-box` rule (styles.css:67).

### E2 — Workshop sidebar spans the compact main content width (line 1469)

In `.steam-screen[data-compact-worksite] .summary`: change `width: min(100%, 420px);` to `width: 100%;`. The Workshop `aside.summary` sits in the same single-column compact `main` track as the Forest `main > .work` column, so its content width becomes exactly the Forest frame's width (`min(vw, 980px) − 2·padding`, padding 16px ≥660px / 10px <660px per lines 1453–1457 and 1518–1521). `justify-self: center` becomes inert at `width: 100%` and is left in place (minimal diff).

### E3 — Mine-tab container treatment (new rules near the compact-worksite block, after line 1521)

The Mine tab is NOT compact: `main` is `max-width: 1320px; padding-inline: 24px`, and at ≥960px the scene sits in the 35fr sidebar column (~426px wide at 1280px) vs the Forest frame's ~948px. Parity requires the Mine tab's scene container to adopt the compact-main metrics and to leave the narrow column:

```css
.steam-screen:has(#mine:not([hidden])) > main {
  max-width: 980px;
  padding-inline: 16px;
  grid-template-columns: minmax(0, 1fr);
}
.steam-screen:has(#mine:not([hidden])) .summary {
  position: static;
  grid-column: auto;
  grid-row: auto;
  height: auto;
  max-height: none;
  overflow: visible;
}
@media (max-width: 659px) {
  .steam-screen:has(#mine:not([hidden])) > main { padding-inline: 10px; }
}
```

- `:has(#mine:not([hidden]))` scopes every rule to the Mine tab only (tab sections are always in the DOM with the `hidden` attribute — SteamMvpScreen.tsx:1580).
- The `:has()` selector carries ID specificity, so it overrides the base rules (styles.css:1036, 1049, 1119–1129, 1140, 1164–1166, 1172–1175) without `!important`.
- Below 960px `.summary` is already `display: contents` (line 1126), so the scene becomes a direct child of the single-column `main` and its width equals the track automatically; the `.summary` override is inert there.
- At ≥960px the summary resets out of its sticky sidebar role and stacks as a full-width row under the Mine panel (natural DOM order — work row 1, summary row 2). The scene then stretches to the track = `min(vw, 980px) − 2·padding` = the Forest frame width, exactly.
- Explicitly flagged layout consequence (inside the owner non-goals, per the task brief): the Mine tab's content column narrows from ~1232px to ~948px at 1280px windows and the scene moves from the right sidebar to below the Mine panel. This is the minimum container treatment that reaches exact parity; scene-level CSS alone cannot (structural width gap ≈522px at 1280px). The header bar/routes are intentionally left at 1320px metrics (not part of scene parity; minimal diff).

### Explicitly not changed

- No JSX/TSX edits of any kind (no new components, no className changes).
- `VeinField.tsx`, `OutpostMap.tsx`, `forestSceneArt.ts`, `veinFieldArt.ts`, `outpostMapArt.ts` — untouched; canvas internal buffers (500, 192) are not rendered sizes.
- Power/Tower/Inventory sidebar scenes keep their current 1:1 sidebar treatment.
- `designs/` untouched. No new dependencies; `package.json` unchanged.

## Verification (summary — details in quickstart.md)

Headless Playwright (installed devDependency, chromium present): dev server detached on a non-5173 temp port logging to `%TEMP%\it-dev-155.log`, killed after. Per tab, `getBoundingClientRect()` on `.forest-frame` (Forest pass), then on `aside.summary .scene-surface` (Mine and Workshop passes — scenes only mount on their own tab). Assert |Δwidth| ≤ 2px and |Δheight| ≤ 2px at viewports 1280×800 and 400×800 plus boundary widths 960/959 and 660/659; assert zero console errors. No screenshots, no vision.

## Constitution Check (post-design re-evaluation)

Unchanged from pre-design: all gates pass, Principle XII gate noted for the implement step, Ponytail minimal diff holds (one file, three rule groups, no JS). No violations added by the design.

## Owner follow-up (2026-12-27, post-implement)

The owner reviewed the implemented stacked Forest-parity layout and decided: keep it exactly as implemented, but make the Mine and Workshop scenes taller than the Forest frame. Amendment to E1: the shared height rule is split — the Forest frame keeps `clamp(128px, 38vw, 230px)`, while the two per-tab scoped scene selectors (`.steam-screen:has(#mine:not([hidden])) .scene-surface` and `.steam-screen[data-compact-worksite] .summary .scene-surface`) use `clamp(128px, 38vw, 280px)` (up to +50px taller at wide viewports; identical below the 230px bound). Width parity (0–2px) and all other plan decisions (E2, E3) are unchanged. Height parity is intentionally broken by owner request; spec FR-002/FR-003 and SC-001–SC-003 reworded accordingly.