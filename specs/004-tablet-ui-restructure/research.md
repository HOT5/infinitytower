# Phase 0 Research: Tablet UI Restructure

**Feature**: 004-tablet-ui-restructure | **Date**: 2026-06-15 | **Plan**: [plan.md](./plan.md)

This document resolves the technical unknowns for the landscape multi-screen shell. Each entry
is **Decision / Rationale / Alternatives considered**. There were no open `[NEEDS CLARIFICATION]`
markers in the spec (all 3 were resolved in clarification); the research below covers
*implementation* unknowns the spec intentionally left to planning.

---

## 1. Landscape app-shell layout technique

**Decision**: Build the shell with **CSS Grid** for the top-level frame (top bar / nav rail /
active screen) and **Flexbox** inside screens. The shell uses a fixed-position **left icon nav
rail** + a **top bar** (currency left/center, gear right) + a scrollable **screen content** area.
Reuse the feature-002 sketch tokens (`--paper`, `--ink`, `--sketch-radius`, `.sketch-card`,
`.sketch-btn`) so no new visual language is introduced.

**Rationale**: Grid expresses the "rail beside content, bar on top" landscape frame in a few
lines with no JS measurement; it keeps the primary loop visible without scrolling (SC-001). It is
dependency-free and inherits the existing theme.

**Alternatives considered**: A component/router library (e.g., React Router) — rejected: there is
one ephemeral active-screen value; a `useState<Screen>` switch is simpler and adds no dependency.
A CSS framework (Tailwind, etc.) — rejected: the project styles with hand-authored CSS tokens;
adding a framework violates the "no new dependency / reuse 002 language" constraint.

## 2. Screen navigation & active-screen state

**Decision**: Active screen is **ephemeral React state** in `App` (`useState<Screen>("home")`),
never persisted to the save. `NavRail` renders one button per screen with `aria-current="page"`
on the active one; `App` renders the matching screen. Default screen is **Home** (FR-005).

**Rationale**: Matches Constitution V (no save change; active screen is not progress). One-click
reach to any screen (SC-002). `aria-current` gives assistive tech the active state (FR-028).

**Alternatives considered**: Persisting the active screen as a UI preference in `localStorage`
(separate key, not the save) — deferred as out of scope per the spec's assumptions; easy to add
later without touching the save.

## 3. Settings menu behind the top-right gear

**Decision**: A **gear button** in the top-right opens a `SettingsMenu` popover containing
**Export / Import / Reset**, which call the **existing** `store.exportSave()` /
`store.importSave()` / `{ type: "reset" }` (after `window.confirm`) — identical behavior to
today's footer. The old bottom button row is **removed** (FR-011). The popover is **focus-trapped
while open**, closes on **Escape** and on outside-click/explicit close, and returns focus to the
gear (FR-012, FR-028).

**Rationale**: Pure relocation of existing actions; no logic change. Focus trap + Escape is the
standard accessible disclosure pattern.

**Alternatives considered**: A full modal dialog (`<dialog>`) — viable but heavier than needed;
a lightweight popover with focus management suffices. A native `<details>`/`<summary>` — rejected:
weaker focus/Escape control for a menu containing a destructive action.

## 4. Tower screen: per-zone "defeated / remaining" counts

**Decision**: Compute counts in a **pure selector** `zoneProgress(state, floorIndex, zoneIndex,
content)` (in `engine/preview.ts`) from the **actual** state model — the single current
`position` plus the `clearedZones` set:

- **Cleared** zone (`zoneId ∈ clearedZones`) → `defeated = total`, `remaining = 0`, `cleared = true`.
- Else **current** zone (`floorIndex/zoneIndex === position`) → `defeated = position.enemyIndex`,
  `remaining = total − enemyIndex`.
- Else (unlocked-not-current, or locked, and not cleared) → `defeated = 0`, `remaining = total`.

**Rationale**: This is faithful to the engine: per-zone partial progress is **not** persisted for
non-current zones (only one `position` + a cleared-set exist), so the only honest non-zero partial
count is for the current zone. Cleared zones legitimately read "N/N". Deterministic and testable.

**Alternatives considered**: Introducing per-zone progress counters in the save — **rejected**:
that is a save-schema change (violates FR-027) and new gameplay state; out of scope. Showing a
running "defeated in this zone" only for the current zone and a cleared badge elsewhere is exactly
what the state supports.

## 5. Zone preview: recommended stats, average drop, enemy roster

**Decision**: A **pure selector bundle** in `engine/preview.ts`, reusing existing formulas
(`enemyEffectiveStats`, `enemyXp`, `stonesDrop`, `damage`) and `content.tuning`
(`mitigationConstant k = 100`). For a zone with enemies `e₁…eₙ` (effective stats via the existing
`enemyEffectiveStats`):

- **Enemy roster** `zoneEnemyRoster()` — for each **distinct enemy name/type** in the zone, the
  **min–max** of effective HP / Attack / Defence across that type's appearances. (Iterates the
  zone's enemy array; generic over any count — Constitution II.)

- **Average drop** `zoneAverageDrop()` — `avgXp = round(mean(enemyXp(eᵢ)))`,
  `avgStones = round(mean(stonesDrop(eᵢ)))` across all enemies, as `Decimal`. By construction this
  uses the **same** reward formulas the enemies award (FR-019, SC-005 — no contradiction).

- **Recommended stats** `zoneRecommendedStats()` — derived **target player** Attack / Defence / HP
  from the zone's **toughest enemy** `eₜ` (the enemy with the greatest effective HP; ties broken by
  greatest effective Attack, then highest index — deterministic):
  - `recommendedAttack  = ceil( (HPₜ / TARGET_HITS) · (k + DEFₜ) / k )`
    — from `damage ≈ A·k/(k+DEF)`, enough Attack to defeat `eₜ` in ~`TARGET_HITS` punches.
  - `recommendedDefence = DEFₜ`
    — match the toughest enemy's Defence ("be as armored as what you fight").
  - `recommendedHp = ceil( damage(ATKₜ, recommendedDefence) · SURVIVE_HITS )`
    — survive the full ~`TARGET_HITS`-exchange fight at the recommended Defence.
  - Advisory constants **`TARGET_HITS = 5`**, **`SURVIVE_HITS = 5`** are **presentation tuning**
    (named constants in `engine/preview.ts`) — they shape only the recommendation, never gameplay
    state, and are documented in [contracts/preview-selectors.md](./contracts/preview-selectors.md).

**Rationale**: "Recommended" means "what *you* should have to take this on" (the clarified
answer), so deriving target player stats from the toughest enemy is the most useful readiness
signal, while the roster min–max gives the requested "all zone info". Every value reuses an
existing formula, so the preview matches what the player actually experiences (FR-019). Keeping it
in a pure engine module honors Constitution IV (no math in the UI) and makes it unit-testable.

**Alternatives considered**: (a) Showing only raw enemy stat ranges — rejected: the clarification
asked for derived *target player* guidance **plus** the roster, not ranges alone. (c) A single
"recommended power/level" number — rejected: less actionable than explicit ATK/DEF/HP and would
require inventing a power metric. Putting these derivations in the UI — rejected: violates
Constitution IV; the engine is the correct, testable home.

## 6. Zone preview interaction (hover, focus, and touch)

**Decision**: The preview is triggered by **hover** (`mouseenter`) **and** keyboard **focus**
(`focus`/`focusin`) on the zone control, and is reachable by **tap** on touch devices (the zone is
a focusable button; tapping focuses/selects it and surfaces the same preview). Content is rendered
in the DOM (not a CSS-only `:hover` tooltip) so it is available to focus and touch and to
assistive tech (FR-020, FR-028). Locked zones still show the preview but remain non-selectable
(FR-015, US4 scenario 5).

**Rationale**: Hover-only tooltips fail keyboard and touch users; a React-state-driven popover
keyed to the focused/hovered zone works for all input modes and reduced-motion.

**Alternatives considered**: Pure CSS `:hover` tooltip — rejected (not keyboard/touch
accessible). A separate "details" screen per zone — rejected as heavier than the requested inline
preview.

## 7. Landscape-only behavior + reduced motion

**Decision**: Target landscape; below a **minimum width/orientation** a CSS media query
(`@media (max-width / orientation: portrait)`) shows a **"rotate your device"** hint overlay while
keeping the shell mounted and all controls reachable (no permanent hiding) — no portrait reflow
(FR-025, clarified). All screen-transition/popover motion is wrapped in
`@media (prefers-reduced-motion: reduce)` to disable non-essential animation (FR-029) — the same
approach feature 002 used.

**Rationale**: Matches the clarified landscape-only scope with the smallest footprint; reuses the
established reduced-motion pattern.

**Alternatives considered**: A full responsive portrait layout — explicitly out of scope per the
clarification. JS-based orientation detection — rejected: a CSS media query is sufficient and
jank-free.

## 8. Testing strategy & smoke-test update

**Decision**: Add `tests/unit/preview.test.ts` covering the pure selectors (zone progress for
cleared/current/other zones; average drop equals the mean of the existing reward formulas; the
recommended-stat closed forms; roster min–max). **Update** `tests/smoke/app.test.tsx`: the default
**Home** screen now shows a *compact* status, so the existing `getByLabelText("Character")`
assertion moves behind a **navigate-to-Stats** step (click the Stats nav icon, then assert the
full sheet / XP). The title `Infinity Tower`, the `Spirit Stones` label (top bar), and the
`Combat` region + `Punch` button remain present on initial render, so those assertions stay. All
existing engine/economy/save unit tests pass **unchanged**.

**Rationale**: Unlike the 002 reskin (which preserved the DOM), this restructure intentionally
changes which content is on the default screen, so the smoke test must follow the new navigation —
using the **stable ARIA anchors** defined in [contracts/ui-shell.md](./contracts/ui-shell.md) so it
is robust to styling.

**Alternatives considered**: Forcing the full character sheet onto Home to avoid touching the test
— rejected: it contradicts the "Home is compact / Stats is full" design (US1, US5) and the
clarified intent. Weakening the assertion — rejected: the updated test should still verify XP
growth, just on the Stats screen.

---

## Resolved unknowns summary

| # | Unknown | Decision |
|---|---------|----------|
| 1 | Landscape layout technique | CSS Grid shell + Flexbox screens, reuse 002 tokens; no new dep |
| 2 | Active-screen state | Ephemeral `useState<Screen>`, default Home, `aria-current`; not saved |
| 3 | Settings affordance | Top-right gear → focus-trapped popover (Export/Import/Reset); bottom bar removed |
| 4 | Per-zone defeated/remaining | Pure `zoneProgress()` from `position` + `clearedZones` (no new save state) |
| 5 | Preview derivations & formulas | Pure selectors reuse existing formulas; recommended stats from toughest enemy; constants `TARGET_HITS=SURVIVE_HITS=5` |
| 6 | Preview interaction | Hover + focus + tap; DOM-rendered popover (not hover-only) |
| 7 | Landscape-only + motion | Media-query "rotate device" hint; `prefers-reduced-motion` disables motion |
| 8 | Tests | New `preview.test.ts`; update smoke test to navigate to Stats; engine tests unchanged |

All decisions preserve Constitution II–V & VII and introduce **no** change to existing
combat/economy/content/state code or the save `version`.
