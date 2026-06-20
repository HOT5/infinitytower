# Implementation Plan: Static-Size Play HUD

**Branch**: `007-static-hud-layout` | **Date**: 2026-06-20 | **Spec**: [spec.md](./spec.md)

## Summary

A **presentation-only** rework of the play HUD (no engine, content, or save changes). Five
slices: (1) stop layout reflow when numbers change digit count — fixed-width Home columns +
`tabular-nums` (already on) + reserved `min-width` on numeric cells, CSS only; (2) move the
existing `SkillsPanel` onto a new **Skills** nav destination; (3) a center-top **zone banner**
(zone name + enemies remaining) read from existing state; (4) expand the player panel to show
derived ATK/DEF and the **total "Your Attack"** (moved off the enemy panel); (5) a native
`<progress>` **XP bar** filling `xp ÷ xpRequired(level)`, live on XP gain. The UI keeps doing
what the architecture mandates — render state, derive via existing pure selectors
(`deriveStats`, `totalAttack`, `xpRequired`), format for display.

## Technical Context

**Language/Version**: TypeScript (strict), React + Vite (existing).
**Primary Dependencies**: none added. Native HTML `<progress>` for the XP bar (ladder rung 3),
CSS for static sizing (rung 3) — no JS measuring, no new libs.
**Numbers**: `Decimal` via `src/lib/decimal.ts`; XP-fill ratio computed with `Decimal` then
`toNumber()` for display only (Constitution III — UI formats, never computes gameplay).
**Storage**: localStorage JSON save — **unchanged**; no new fields, no version bump, no migration.
**Testing**: Vitest. Extend `tests/smoke/app.test.tsx` (Skills tab, zone banner, Your Attack on
the player panel); one focused unit test for the XP-fill helper in `tests/unit/format.test.ts`.
**Target Platform**: web (landscape tablet shell), existing.
**Project Type**: single web app (existing 4-layer `content → engine → state → ui`).
**Performance Goals**: 60 fps; this change adds only cheap reads/derivations already on the
1 s cosmetic refresh in `App`.
**Constraints**: presentation-only; accessibility baseline (labeled, keyboard-operable,
not color-only); no layout shift as digits change.
**Scale/Scope**: ~9 UI files + CSS; 2 new components, 1 new screen; no engine files touched.

## Constitution Check

*GATE: must pass before and after design.*

- **I. Spec-Driven**: spec approved (`spec.md`, checklist 16/16 ✅) before any code. ✅
- **II. Data-Driven Content**: no content added; zone name/roster come from existing
  `content.tower` + `state.activeRun`. No per-item logic. ✅
- **III. Decimal Everywhere**: HP/MP/XP/attack stay `Decimal`; only display formatting converts
  to string/number (XP-fill % via `Decimal.div(...).toNumber()`, clamped). No gameplay math in
  the UI. ✅
- **IV. Deterministic Pure Engine**: **no engine changes.** UI reads state and existing pure
  selectors; `totalAttack(state, content, nowMs)` already takes time as an input. Zone name and
  enemies-left are pure reads of state. No RNG, no new clock reads in `engine/`. ✅
- **V. Save Compatibility**: no new persisted state, no schema/version change, no migration. ✅
- **VI. Incremental Slices**: P1 (static sizing) ships alone; US2–US5 each independently
  testable and shippable. ✅
- **VII. Player-Respecting**: clearer orientation/progress, honest numbers, no dark patterns. ✅
- **VIII. Obsidian Vault**: `kb/click-kb` work note + any decisions updated on completion
  (post-impl gate); `after_plan` `obsidian-mind.log-plan` hook available now. ⏳
- **IX. Model-Tiered Delegation**: contained UI change orchestrated directly; implementation is
  Sonnet-tier, verification (typecheck/lint/test) Haiku-tier. ✅
- **X. Ponytail (NON-NEGOTIABLE)**: skill active (`full`). Laziest working path: CSS-only static
  sizing (no JS), native `<progress>` (no custom bar/lib), reuse the existing `SkillsPanel`
  verbatim behind a new route, fewest files, smallest diff. One runnable check per non-trivial
  bit (smoke + `xpFillPercent` unit). `ponytail:` comments on the absolute-centered banner and
  the `min-width` reservation ceilings. ✅

No violations → Complexity Tracking empty.

### Phase-1 artifacts (research/data-model/contracts/quickstart): intentionally skipped

`ponytail:` Presentation-only feature — zero `NEEDS CLARIFICATION` (so no `research.md`), **no new
entities or persisted data** (so no `data-model.md`), **no new external interfaces** (so no
`contracts/`; the UI contract is the spec's acceptance scenarios). Validation lives in the
existing Vitest harness, not a separate `quickstart.md`. This mirrors feature 006's lean plan.
Upgrade path: add these files if the feature later grows new state or a public surface.

## Project Structure

```text
src/ui/
├── screens/types.ts            # add "skills" to Screen + NAV_ITEMS
├── screens/HomeScreen.tsx      # drop SkillsPanel + onBuySkill prop
├── screens/SkillsScreen.tsx    # NEW: renders existing SkillsPanel
├── components/NavRail.tsx      # add Skills icon (decorative svg)
├── components/ZoneBanner.tsx   # NEW: zone name + enemies-left (hides when no enemy)
├── components/CompactPlayerStatus.tsx  # + XP <progress>, derived ATK/DEF, Your Attack (total)
├── components/CombatView.tsx   # remove the "Your Attack" line (+ unused import)
├── App.tsx                     # route screen==="skills"; render <ZoneBanner> in header
└── styles.css                  # fixed Home left column, numeric min-widths, banner, xp bar

src/lib/format.ts               # + xpFillPercent(current,max): clamped 0–100 (display helper)

tests/
├── smoke/app.test.tsx          # + Skills tab, zone banner, Your Attack on player panel
└── unit/format.test.ts         # + xpFillPercent edge cases (0, half, full, need=0)
```

**Structure Decision**: extend the existing `ui/` layer only; no engine/state/content/save
changes. New work = 2 components + 1 screen + 1 tiny display helper; everything else is edits.

### Approach notes (the non-obvious bits)

- **Static sizing (US1, CSS only)**: root cause is the Home grid left column
  `minmax(11rem, 16rem)` resizing with content. Fix: pin it to a constant width; add
  `min-width` (ch-based) + right-align to the numeric value spans (`.stat-bar__value`,
  `.combat-view__hp`, XP value). `tabular-nums` is already set via `--num-features`.
  `ponytail:` min-width sized to the compact (suffixed) format; astronomically long values may
  still grow — acceptable, revisit only if it shows.
- **Zone banner (US3)**: `content.tower.floors[floorIndex].zones[zoneIndex].name`;
  enemies-left = `roster.length − position.enemyIndex`; return `null` when no zone/enemy;
  singular/plural on `=== 1`. `ponytail:` absolute-centered in the top bar (`position:absolute;
  left:50%; translateX(-50%)`) — switch to a 3-column top-bar grid if it ever collides with the
  title on narrow widths.
- **Your Attack + stats (US4)**: `deriveStats` for ATK/DEF, `totalAttack(state, content,
  Date.now())` for the total; both already re-render on the existing 1 s clock + on dispatch.
  Delete the duplicate line from `CombatView`.
- **XP bar (US5)**: native `<progress value max>`; `xpFillPercent(player.xp,
  xpRequired(player.level, content))` clamps to 0–100 and guards `need ≤ 0`. Updates on the
  store re-render that already follows an XP gain.

## Phases

1. **Skills tab**: `types.ts`, `NavRail.tsx`, `SkillsScreen.tsx`, `HomeScreen.tsx`, `App.tsx`.
2. **Zone banner**: `ZoneBanner.tsx`, `App.tsx` header, `styles.css`.
3. **Player panel**: `format.xpFillPercent`, `CompactPlayerStatus.tsx` (stats + Your Attack +
   XP bar), `CombatView.tsx` (remove line), `styles.css`.
4. **Static sizing**: `styles.css` (fixed left column + numeric `min-width`s).
5. **Verify**: extend smoke + format unit tests, then
   `npm run typecheck && npm run lint && npm test && npm run build`.

## Complexity Tracking

None — no constitution violations.
