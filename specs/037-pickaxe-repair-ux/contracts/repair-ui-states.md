# UI-State Contract: Pickaxe Repair Discoverability (037)

**Feature**: 037-pickaxe-repair-ux | **Date**: 2026-12-19
**Status**: FINAL — the `/frontend-design` gate (research R8, design record
`../design-notes.md`) ran in the implement pass and finalized the class names
and the two open decisions (D1 compact form, D3 no disabled-reason string);
the invariants below are binding.

## Gate-recorded class names (design-notes D1–D5)

- Mine-screen indication: the existing `DurabilityReadout` in **compact form**
  (`compact` prop — `.bar` node omitted): `.dur-readout` container →
  `.dur-readout__pair` + `.dur-chip` (worn only), right-aligned in the
  `.mine-vein__equipped` row via `margin-left: auto` (D1).
- Disabled-reason affordance: **NONE** — no `title`/aria reason string; the
  always-visible pair-at-max / red `--short` chips carry the reason (D3).
- Materials-row placement: chips immediately LEFT of the Repair button on both
  surfaces — hero: inside the existing `.eq-hero__dur` row between the
  readout and the button; ladder: new `.eq-ladder-card__repair-row`
  (space-between → chips left, button right) below `.eq-ladder-card__dur` (D4).

## §1 — Mine screen: equipped-pickaxe durability indication (US1, FR-001–FR-003)

Container: the existing `.mine-vein__equipped` row in `VeinPanel` (rendered only
when a pickaxe is equipped, as today).

1. The row shows the pickaxe name (as today) PLUS a durability indication for
   the equipped tier, visible at **all** durability levels (full included —
   FR-001 / US1 scenario 1).
2. The indication **distinguishes worn from full**: the "Worn" chip (or the
   gate-approved equivalent) is present iff
   `durability < durabilityMax × wornThresholdFraction` band is exceeded — i.e.
   exactly the `DurabilityReadout` worn rule; at full durability no warning
   element is rendered (US1 scenarios 2–3).
3. The indication **updates live** with store state: a dispatched player swing
   that decrements durability re-renders the row with no reload (US1 scenario
   4); auto-miner production leaves it unchanged (FR-003 / US1 scenario 5 —
   guaranteed by the engine, asserted in tests).
4. The displayed pair is `formatPair(current, durabilityMax)` with the existing
   `?? durabilityMax` fallback for missing `pickaxeDurability` entries (save
   v19 load path — spec edge case "save/load").
5. Zero interaction surface added: the indication is non-interactive (no
   button/link), so the Mine click loop is untouched.

## §2 — Equipment screen: always-visible Repair control (US2, FR-004–FR-006)

Both owned-tool surfaces follow the same three rules:

- **Equipped hero card** (`.eq-hero__dur` region)
- **Owned ladder cards** (`.eq-ladder-card__dur` region)

### Control visibility & state

1. For every **owned** pickaxe the Repair control is **rendered unconditionally**
   (FR-004): no `durability < max` render guard remains (the 028 conditional is
   deleted, not wrapped).
2. Enabled iff `durability < durabilityMax AND coversCost(repairCost, inventory)`;
   otherwise present with the `disabled` attribute (FR-005). Unowned tiers keep
   no repair surface (spec edge case "tools not owned").
3. The disabled reason is legible **without a click** (FR-005 / SC-002),
   composed from existing surfaces: full state → `current / max` pair at max
   with no Worn chip; shortfall → red `--short` chips in the materials row
   (item 4). Gate decision (D3): **no** `title`/aria reason string is added —
   hover-only tooltips are banned for primary info (019 gate) and unreliable
   on disabled controls; the button keeps its existing
   `aria-label={Repair <tier>}`.
4. Activation dispatches the **unchanged** action
   `{ type: "repairPickaxe", tierId }` (US2 scenario 5 — restore-to-max + flat
   cost + reject paths consume nothing, per `contracts/tool-economy.md` §2).

### Materials requirement row

5. Beside the control, `MaterialsRow entries={tier.repairCost}` renders
   have/need chips per entry (FR-006): `--ok` (green) iff held ≥ required,
   `--short` (red) otherwise; each chip carries the ore icon +
   `formatInt(have)/formatInt(need)`. The full row (not `shortOnly`) is shown at
   every state so the requirement is visible next to the ENABLED control too
   (US2 scenario 3).
6. Multi-entry costs (iron+: copper + coal) render one chip per entry; each
   owned card computes its own state independently (US2 scenario 6).

### Preserved behavior (regression guards)

7. Craft-card Materials stat row, Equip button, lock silhouettes, tooltip
   content, and the Automation section: byte-identical (FR-007/FR-009).
8. No engine/content/state/save diff; `ToolPanel.tsx` untouched.

## §3 — Test mapping (CI-only, Vitest)

| Contract item | Test |
|---------------|------|
| §1.1–1.2 full vs worn | VeinPanel/MineScreen test: indication present at `200/200` with no worn chip; worn after swings below the band |
| §1.3 live update | dispatch swing → pair decrements without remount |
| §2.1–2.2 visibility + enablement | `EquipmentScreen.test.tsx`: full → visible+disabled; short → visible+disabled+red chips; covered → enabled |
| §2.5 have/need | chip counts/colors vs `repairCost` (e.g. lignite `0/5` → `5/5`) |
| §2.4 repair action | worn+covered → click → max restored, cost consumed (reducer already tested; UI-level smoke) |