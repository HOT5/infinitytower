# Design Notes — Equipment UI Polish (019)

**Constitution Principle XII (frontend-design gate) output.** Binding source of truth for every visual decision in US1–US5. Identity-preservation rule applies — keep the established sketch/whiteboard theme (feature 002). No new dependencies. Inline SVG only. All colours from existing tokens (`--ink`, `--ink-soft`, `--paper-edge`, `--accent-green`, `--accent-amber`, `--accent-violet`).

## 0. Bans and identity

- **No new dep.** No icon font, no chart lib, no progress-bar package. CSS + a few inline SVG paths cover everything below.
- **No new colour.** Reuse existing accent tokens. Locked state already uses dashed border + opacity — extend, don't replace.
- **No row-height growth.** New affordances slot inside the current `.mine-tools__item` padding envelope so the 7 shipped tiers + summary + mine-band still fit at 720h.
- **No tooltips for primary info.** Hover is unreliable on touch; primary threshold label is always-visible text. Raw `H1/D1` code becomes a tiny secondary subscript.

## 1. Tier rank indicator (US1) — number badge in the left gutter

A small circular badge holding the integer `tier.tier` (already authored, 1–7). Placed before `.mine-tools__name` inside `.mine-tools__info`, no new flex parent needed.

```
<span class="mine-tools__rank" aria-label="Tier {n}">{n}</span>
```

- 22×22 circle, sketch border (`var(--sketch-stroke) solid var(--ink)`, `border-radius: 50%`), monospace numeral.
- Equipped row: badge inherits `--accent-green` border + bg-tint via `.mine-tools__item--equipped .mine-tools__rank`.
- Locked row: badge inherits the row's dashed treatment via `opacity: inherit`.

Skipped: stars or colour ramp. Number is unambiguous, scales infinitely, needs no legend.

## 2. Upgrade preview / deltas (US2) — one-line meta on the next-up row only

Render under the existing meta line on the row where `tier.prereqTierId === equipped.id` AND `tier.upgradeCost` exists. Pure prop-derived; no engine touch.

Format (single line, `font-size: 0.78rem`, `color: var(--accent-amber)`):

```
Δ +{dyMin}–+{dyMax}/swing · H{a}→{b} · D{c}→{d}
```

Rules:
- Omit a delta segment when its value is zero (don't render `H1→H1`).
- Omit the entire line if every segment is zero (degenerate authored data — won't happen in shipped content, but cheap to guard).
- The `Δ` glyph is the marker; no icon needed.

Skipped: a separate "Preview" panel or modal. The row is the natural place; a panel duplicates the row.

## 3. Human-readable thresholds (US3) — single authored map in content

Add to `src/content/mining.ts`:

```ts
export const HARDNESS_LABELS: Record<number, string> = {
  1: "Soft", 2: "Firm", 3: "Hard", 4: "Stony",
  5: "Rocky", 6: "Dense", 7: "Compact", 8: "Adamant",
};
export const DENSITY_LABELS: Record<number, string> = {
  1: "Loose", 2: "Packed", 3: "Heavy", 4: "Solid",
  5: "Cored", 6: "Massive", 7: "Leaden", 8: "Plumb",
};
```

Coverage: 1–8 covers every shipped `maxHardnessTier` / `maxDensityTier` (max is 7 today). Spec FR-007 satisfied — single source of truth, no per-component literals. UI looks up by integer; out-of-range falls back to the bare code (defensive, one-line, no throw).

Row meta becomes:

```
{HARDNESS_LABELS[h]} · {DENSITY_LABELS[d]}   <sub>H{h}/D{d}</sub>
```

The `<sub>` keeps the original code as a quiet reference for veterans. `font-size: 0.7rem; color: var(--ink-soft); margin-left: 0.35rem;`.

`ponytail: literal Record map keyed by tier; 8 entries covers v6's max. New tiers append entries — same file.`

## 4. Cost progress (US4) — thin sketch bar inside the disabled Buy button

When the next-up row is unaffordable, replace the Buy button's flat disabled face with a horizontal progress affordance underneath the label. Same button element — no layout shift between unaffordable and affordable states.

```
[ Buy · 100 cr ]
[ ████░░░░░░  ]   ← 1px-thick sketch bar, width = clamp(0, credits/cost, 1)
```

CSS:
```css
.mine-tools__buy[disabled] { position: relative; }
.mine-tools__buy[disabled]::after {
  content: "";
  position: absolute; left: 0.6rem; right: 0.6rem; bottom: 0.25rem;
  height: 2px;
  background: var(--ink);
  transform: scaleX(var(--progress, 0));
  transform-origin: left;
  opacity: 0.55;
}
```

The component sets `style={{ "--progress": ratio }}` on the button when disabled. No new DOM node, no extra wrapper.

Affordable: button shows the existing primary state; `::after` is suppressed by removing `disabled`. Zero competition.

Skipped: animated fill, percentage text, ARIA progressbar role. Bar is decorative emphasis on top of the existing affordance text "Buy · 100 cr"; the disabled `<button>` already communicates the gate to assistive tech.

`ponytail: visual-only progress via ::after + CSS var. If a screen reader user asks for the % text, add aria-valuenow then.`

## 5. Locked vs unaffordable (US5) — keep existing dashed style, add a lock glyph

Existing CSS already gives locked rows `border-style: dashed; opacity: 0.7`. Keep it. Add a small lock SVG (same `viewBox="0 0 24 24"`, `stroke="currentColor"`, `stroke-width="1.8"` family as the existing icon set) in place of the Buy button slot:

```
<span class="mine-tools__lock" aria-label="Locked">{lockSvg}</span>
```

Lock path (one path, no fill): `M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z`.

Unaffordable row: button + progress bar (no lock glyph).
Locked row: lock glyph, no button, no progress, no Δ line.

Visual diff at a glance:
- **Equipped**: solid green border, green-tinted badge, "Equipped" tag.
- **Next-up affordable**: solid border, primary Buy (green).
- **Next-up unaffordable**: solid border, disabled Buy + amber progress bar, Δ line in amber.
- **Locked**: dashed border, 0.7 opacity, lock glyph, no Δ, no progress.

## 6. Accessibility floor

- Tier badge has `aria-label="Tier {n}"`.
- Lock glyph has `aria-label="Locked"`.
- The Buy button retains its `aria-label="Buy {name}"`. Progress bar is decorative; the visible cost text already conveys the gate.
- Equipped row keeps the "Equipped" text tag — colour is not the sole signal.
- All threshold labels are real text — readable by assistive tech, translatable later by changing the content map.

## 7. What the plan must NOT do

- No new component file. Everything lives in `ToolPanel.tsx` + the new content labels + appended CSS. (`EquipmentScreen.tsx` is unchanged.)
- No new store action, no new state field, no save migration.
- No motion / transition library.
- No restructuring of the existing `mine-tools__*` BEM block — append modifiers and one new element class (`__rank`, `__delta`, `__lock`).

## 8. Test budget (constitution gate)

One additive unit test on `ToolPanel`:
- Given equipped = rusty, credits = 60, cost = 100 → next-up row's button has `--progress: 0.6`, Δ line present.
- Given equipped = rusty, third-tier row → dashed-locked class, no Δ, no Buy, has lock element.

That's the smallest runnable check that fails if any of US2/US4/US5 regress. US1 (badge) and US3 (labels) are pure text-presence checks — fold into the same test.

Existing 75 tests stay green; this one is additive → target 76.
