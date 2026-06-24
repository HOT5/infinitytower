# Design Notes — Responsive UI Redesign (017)

**T003 design-gate output (Constitution Principle XII / FR-021).** Binding source of
truth for every icon/CSS/component decision in US1–US3. Produced by invoking the
`impeccable` (frontend-design) skill: ran `context.mjs` (→ `NO_PRODUCT_MD`), read the
**product** register reference + `adapt.md`, and read the existing design system
(`src/ui/styles.css`, all `ui/components/*`).

## 0. Skill verdict on identity (the one decision that gates everything)

impeccable's absolute bans flag "hand-drawn/sketchy SVG + `feTurbulence` paper-grain"
as amateur tells **for new projects reaching for sketch as a fallback**. This project's
committed brand *is* the whiteboard/sketch theme (feature 002, documented tokens). The
skill's own rule — *"identity-preservation wins when committed brand colors exist"* — and
Constitution XII both require preserving it. **Decision: keep the sketch identity intact.**
Apply only impeccable's transferable product-register principles below. We do **not** run
the full PRODUCT.md `init` interview: it is scaffolding for a brand that already exists
(YAGNI for a design-direction gate over an established aesthetic).

## 1. Scaling model (US1) — no visual redesign, one uniform factor

The three sizes are the **same surface** at `0.75× / 1.0× / 1.25×`. The internal stage
stays `1280×720`; nothing is re-laid-out per size. Default (`1.0×`) is byte-identical to
today. No distortion (one factor both axes). This is the whole of FR-003/004.

## 2. Icon system (US3) — binding

One consistent style, matching the existing gear (`App.tsx`) and pickaxe (`SwingButton.tsx`):

- `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.8"`,
  `stroke-linecap="round"`, `stroke-linejoin="round"`. Inherits `currentColor` (ink) and
  the `--sketch-filter` roughen on hover. **Inline SVG only — no new dependency, font, or raster.**
- Sizes: **nav 22px**, **inline-in-button 18px** (`.sketch-btn__icon`).

**Nav glyphs** (`Sidebar.tsx`, icon **+** existing label, so `aria-hidden`):
| Entry | Glyph | Rationale |
|---|---|---|
| Mine | pickaxe (reuse SwingButton path) | same verb as the swing action |
| Inventory | open crate / box | stored goods |
| Equipment | anvil | upgrades/forging; distinct from Mine's pickaxe |
| Market | price tag | buying/selling, credits |

**Primary-action glyphs:**
| Action | Component | Glyph |
|---|---|---|
| Mine / swing | `SwingButton.tsx` | pickaxe (already present — keep) |
| Buy / upgrade | `ToolPanel.tsx` | up-chevron (upgrade) |
| Sell All | `MarketPanel.tsx` | coin (circle + center stroke) |

## 3. Emphasis & hierarchy (US3) — `.sketch-btn--primary`

Primary actions get **more ink weight, not a new hue** (impeccable: emphasis via weight,
accent for primary action only). Mirrors the existing violet active-nav affordance.

```
.sketch-btn--primary {
  border-color: var(--accent-green);          /* "go" action; AA ≥4.5:1 on paper */
  box-shadow: 3px 3px 0 0 var(--accent-green); /* heavier than the 2px default */
  font-weight: 700;
}
```
Applies to swing, Buy (enabled), Sell All (enabled). Secondary/utility controls
(Refresh, settings items, nav) keep the default `sketch-btn`. Disabled state unchanged
(dashed + 0.45 opacity). Icon+label gap `0.4rem`, icon `flex-shrink:0`.

## 4. Spacing / density

Reuse the existing rem scale **as-is** — it already fits at `1280×720` and scales with the
stage. No new spacing tokens. Icons add one `.sketch-btn__icon` flex utility (inline-flex,
18px svg). Nav reuses the already-present `.nav-rail__icon svg` rule.

## 5. UI-size control (US1) — Settings overlay

Native `radiogroup` (`<fieldset>` + 3 `<label><input type=radio>`), accessible name
"UI size", options in order **Small (960×540) / Default (1280×720) / Large (1600×900)**,
active radio checked. Styled with existing sketch tokens; active option shown via the
checked radio + bold label (state by structure, not color alone). Presentation-only —
dispatches no gameplay action.

## 6. Color / contrast (US2/US3)

All existing accents are documented AA ≥4.5:1 on `--paper`. New primary uses
`--accent-green` (already AA). No muted-gray-on-tint introduced. Body text unchanged.

## 7. Motion

No new motion. Existing wobble/float (120–700ms) already honor
`prefers-reduced-motion`. Icons are static; hover picks up the existing roughen only.

## 8. Overflow audit (US2) — findings at the 1280×720 surface

Method (T011): Vite dev build driven via Playwright at viewport **1366×768** so
`--stage-scale` resolves to exactly `1` → 1 CSS px == 1 internal stage px (research R2:
the 3 presets are one surface scaled uniformly, so auditing once at scale=1 covers all
sizes). Per surface, measured `.screen-area` and each panel for `scrollHeight − clientHeight`
and compared each card's `getBoundingClientRect().bottom` against the stage bottom (`744`).
Screen-area content box = **620px** tall; stage = 1280×720 at `x=43,y=24`.

> **Correction to §4:** the "_already fits at 1280×720_" assumption was **false** for the two
> longest lists. The full authored content is **15 ore channels** and **7 pickaxe tiers** —
> more than the early-game saves the prior specs were eyeballed against. Fixes below tighten
> density within the existing rem scale (no token redesign, no information removed — FR-019).

| Surface | Finding at scale=1 | Verdict | Task |
|---|---|---|---|
| **Mine** (shaft selector + vein + swing) | `.screen-area` yOver **0**; all panels yOver 0; DEPLETED swing fully visible; header mini-tally right edge `1048` < gear | **Fits** — no change | T013 |
| **Equipment** (full pickaxe ladder) | `.screen-area` yOver **+167px**; 7 tiers Rusty→Quantum, card bottom **854** > 744 → Plasma/Quantum below the fold, their Buy buttons unreachable | **Overflow** | T012 |
| **Market** (15 prices + countdown + Sell All) | `.screen-area` yOver **+98px**; card bottom **816** > 744 → countdown + **"Sell all ore" primary CTA below the fold (unreachable)** | **Overflow (critical)** | T014 |
| **Inventory** (15 balance rows) | `.screen-area` yOver **+13px**; card bottom **731** < 744 (fits today) but only ~13px of slack → overflows once near the worst-case row heights | **Borderline** | T015 |
| **Settings overlay** (export/import/reset/close **+ new UI-size control**) | menu `100→505` within stage, yOver **0**; UI-size `<fieldset>` fits (content 127 < box 141); right edge `1299` < 1323 | **Fits** — no change | T016 |

### Fixes applied (T012 / T014 / T015)

- **T012 Equipment** — `ToolPanel.tsx`: collapse the per-tier `yield` + `H/D thresholds`
  from two stacked lines into one `.mine-tools__meta` row (3 lines/item → 2). CSS: item
  padding `0.7→0.5rem`, list gap `0.55→0.4rem`, card gap `0.7→0.5rem`, and tighten the
  `.mine-tools__summary` / `.equipment-screen__mine-band` `<p>` default margins. → card
  ≈530px, bottom well inside 744.
- **T014 Market + T015 Inventory** (shared `.{vein,inventory,market}-channel` rows, fixed
  once): row padding `0.3→0.2rem`, list gap `0.35→0.25rem`, balance/price font `1.1→1.0rem`.
  Market also: `.mine-market` gap `0.6→0.45rem`, `.mine-market__sell` padding `0.7→0.55rem`.
  → Market card ≈590px (Sell All visible); Inventory ≈508px (comfortable). Vein rows on the
  Mine screen inherit the tighter density harmlessly (≤3 rows there).
- **T013 Mine / T016 Settings** — already fit; no change. (Post-fix re-measure in T017.)
