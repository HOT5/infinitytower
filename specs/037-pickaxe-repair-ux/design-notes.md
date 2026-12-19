# Design Notes — Pickaxe Repair Discoverability UX (037, T002 gate)

**Constitution Principle XII (frontend-design gate) output.** Binding source of
truth for every visual decision in US1–US2. Run 2026-12-19 BEFORE any UI edit
(research R8). Identity-preservation rule: the Charcoal Forge system is fixed —
charcoal panels, gold/ember/emerald tokens, Excali display face, fixed
1280×720 viewport. **No new colors, fonts, or components** beyond what the
existing tool-state visual language provides (FR-008); reuse of `.dur-readout`,
`.dur-chip`, `.mat-row`, `.sketch-btn` idioms only.

## Layout facts the decisions derive from (measured from styles.css)

- Mine screen: `.mine-screen` grid `232px | 1fr | 268px` → vein center column
  ≈ 750px; `.mine-vein` grid `1fr | 330px` + padding 18/20 + gap 22 →
  **left column ≈ 360px**. The `.mine-vein__equipped` row (icon 15 + "Equipped ·"
  + name + gaps ≈ 223px worst case, "Neutronium Pickaxe") leaves ≈ 137px.
- Full `DurabilityReadout` worn-state min width ≈ 161–169px (bar min 48 + pair
  ≈ 54 + chip ≈ 43 + gaps) → **does not fit** the equipped row at play density,
  and the Mine screen already carries two progress bars (mining XP, block
  progress) — a third in the footer row is visual noise.
- Compact indication (pair + chip, no bar) ≈ 102–105px → fits with room.
- Equipment hero card: `.eq-screen` column 1 = 380px, `.eq-hero` padding 16/18
  → inner ≈ 342px. `.eq-hero__dur` is an existing flex row (gap 10) — a
  MaterialsRow slots in with no structural change.
- Ladder card: 4-col grid in the 1fr column → card ≈ 196px, inner ≈ 174px.
  Chips + Repair button fit one entry (≈ 121px) and nearly fill two entries
  (≈ 177px worst case — degrades via the existing `.mat-row` flex-wrap).

## Binding decisions

### D1 — Mine-screen indication: COMPACT variant of `DurabilityReadout` (R1 open question resolved)

Add a `compact?: boolean` prop to `DurabilityReadout` (`src/ui/components/ToolBits.tsx`):
when set, the `.bar` node is omitted; the `.dur-readout__pair` + conditional
`.dur-chip` render exactly as today (same worn rule, same `formatPair`). One
prop, one conditional — no second component, no duplicated worn math.

Placement: inside the existing `.mine-vein__equipped` row, after the pickaxe
name, **right-aligned** via `margin-left: auto` (scoped rule
`.mine-vein__equipped .dur-readout`). The row then reads
`⛏ Equipped · <name> ·——— <pair> [WORN]` — identity left, live state right,
matching the `.eq-card__stat` space-between idiom used across the Equipment
cards. Visible at ALL durability levels (FR-001); non-interactive (contract
§1.5 — the Mine click loop is untouched).

Size/type: inherits the existing `.dur-readout__pair` (11px, `--mut`,
tabular-nums) and `.dur-chip` (10px uppercase, ember tint) tokens — no new
typography. Screen-reader context rides the row itself ("Equipped · Wooden
Pickaxe 195 / 200 Worn") — no extra aria needed; the full progressbar
semantics stay on the Equipment screen.

### D2 — Worn-band escalation: the ember chip IS the escalation

The existing `.dur-chip` (ember on charcoal, appears only below
`wornThresholdFraction × max`) is the worn indication on both surfaces. No
additional escalation styling, no pulse/animation: the worn state is persistent
(noticeable on sight, not transient), R6 puts escalation animation out of
scope, and the play screen carries no ambient motion today (reduced-motion
floor). The yield penalty itself is engine-side and unchanged (FR-009).

### D3 — Disabled-reason affordance: NONE (no title/aria reason string)

FR-005's "communicate why without a click" is satisfied by the always-visible
surfaces in the card's own voice: full state → `200 / 200` pair at max with no
Worn chip (the game's established full-state language); shortfall → red
`--short` have/need chips (SC-002: legible "I have 3 of 5", explicitly
"no tooltips-as-guesswork"). A `title` string was rejected: hover-only (fails
on touch — the 019 gate's ban on tooltips for primary info) and unreliable on
disabled controls across browsers. The button keeps its existing
`aria-label={Repair <tier>}`; the native `disabled` attribute carries the
state to AT.

### D4 — Materials-row placement: chips immediately LEFT of the Repair button

Consistent rule on both owned-tool surfaces — the requirement sits adjacent to
the action it explains:

- **Hero card**: insert `MaterialsRow entries={pick.repairCost}` into the
  existing `.eq-hero__dur` flex row between the `DurabilityReadout` and the
  Repair button. No new wrapper, no structural change; the full row (never
  `shortOnly`) renders at every state (contract §2.5, US2 scenario 3).
- **Ladder cards**: wrap the Repair button + `MaterialsRow entries={p.repairCost}`
  in one new row `.eq-ladder-card__repair-row` (flex, gap 8,
  `justify-content: space-between` → chips left, button right edge), directly
  below `.eq-ladder-card__dur` and above the Equip button. Unowned cards keep
  no repair surface (lock silhouette only).
- Density ceiling (recorded, graceful): worn + 2-entry repair cost (iron+
  tiers: ≈ 177px of content in a ≈ 174px ladder card; ≈ 350px in the 342px
  hero row) degrades through the existing `.mat-row` flex-wrap — chips stack
  to two lines instead of overflowing. No layout change needed for the common
  single-entry starter cost (≈ 121px ladder / ≈ 294px hero).

### D5 — CSS additions (the complete list — 2 scoped rules)

```css
/* Mine-screen compact indication: right-align the state in the identity row */
.mine-vein__equipped .dur-readout { margin-left: auto; }

/* Ladder repair row: materials chips left, Repair button at the right edge */
.eq-ladder-card__repair-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
```

Nothing else: hero row, chips, button, and worn-chip styles all exist today.

## Skipped / ceilings

- Skipped a bespoke compact gauge or text-only chip — `DurabilityReadout` +
  chip reuse IS the FR-008 mandate; a new pattern would fragment the
  tool-state language. Add only if a future surface needs bar-less gauges
  elsewhere (then promote `compact` to a first-class variant).
- Skipped a disabled-reason tooltip system (D3) — add only if playtests show
  the visible surfaces alone don't read as "why disabled".
- Skipped worn-band animation escalation (D2) — add only with an owner ask;
  the chip already distinguishes the state at a glance.