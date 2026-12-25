# Contract: Production Overview & Fleet UI (FR-007 / FR-002 / FR-005 — information content)

**Feature**: 084 · **Date**: 2026-12-25 · This contract binds INFORMATION CONTENT and WIRING
only. Presentation — layout, placement, component structure, styling, motion, copy tone — is
the `/frontend-design` gate's decision (FR-017 / Principle XII): the gate runs BEFORE any UI
edit at implement time and may restructure anything named here within these content bounds.
The UI computes no gameplay (Technical Standards): every value reads an engine derived helper
or `format.ts`; state reads use the existing `?? ZERO` / `?? default` idioms.

## §1. Production overview (FR-007 / SC-002 — the parallel-track dashboard)

One surface on the MINE SCREEN, visible without navigation, showing EVERY ore channel
simultaneously — the whole operation at one glance:

| Per channel (all four ores, authored order) | Source | Notes |
|---|---|---|
| ore display name | `content.oreTypes[*].displayName` via the fleet view | |
| stock | `state.mine.inventory[oreId] ?? ZERO`, `formatInt` | the existing read idiom (GeneratorCard/LabCard) |
| rate per second | `fleetViews[*].digPerSec` | tap income is manual — the fleet rate is THE rate readout |
| fleet status | `owned` / `running` / `stopped` + `stopReason` | stopped copy per §3; nothing stops silently (FR-004) |

- Beside the existing power made/used and science readouts (spec FR-007 wording); exact
  placement (new component vs. restructuring the left column vs. a dedicated strip) is the
  gate's call. Default file if one is created: `src/ui/components/ProductionOverview.tsx`.
- Empty channels read 0 from frame one — no hidden gating (US1 scenario 4 / decision 4).
- A channel whose fleet stops shows its reason IN ITS OWN ROW (US1 scenario 2) — e.g. coal
  zero ⇒ every fleet's row shows the starved reason (SC-004), not one global banner only
  (the existing `StarvedBanner` may stay as well — gate's call).

## §2. Fleet purchase controls (FR-002)

- Per fleet: owned count, next price in coal (`fleetViews[*].nextPrice`), buy button disabled
  while `stock.lt(price)` (the `machine-card__buy` idiom, PowerPanel.tsx:62/90), dispatching
  `{ type: "buyDrill"; oreId }`.
- The existing scalar `DrillCard` (PowerPanel.tsx:69–95) becomes fleet-aware — per-fleet cards,
  one fleet panel with a target selector, or buy rows inside the overview: the gate's call.
  Whatever the shape, all four fleets are purchasable from the mine screen and every price is
  coal-denominated (decision 4 pacing).
- Affordable-at-equality enablement (the engine's `lt` reject is the authority; the UI mirrors
  it with the same Decimal comparison — no float drift).

## §3. Stop-reason copy (FR-004)

Per stopped fleet, one visible reason from the engine's `stopReason` — never a silent stall:

| Engine reason | Copy direction (gate finalizes wording) |
|---|---|
| `starved` | generators starved — no power made (the existing starved copy family) |
| `unstaffed` | no miner assigned (existing unstaffed copy) |
| `diverted` | power diverted to labs (existing diverted copy, 064) |
| `power-short` | power supply exhausted / lost the rationing race (replaces 063's "supply" copy — FR-004 names it) |

Counts per fleet (`stopped`), not global. No combat vocabulary in any new copy (FR-016 —
the smoke-test combat-regex gate stays green).

## §4. Tap-target selector (FR-005 / US2)

- A selector over `content.oreTypes` (all four, no gating — decision 4) near the swing
  surface; default/current = `power.tapOreId`; dispatches `{ type: "setTapTarget"; oreId }`.
- The swing button itself is UNCHANGED in behavior (always succeeds); its float-pops already
  render per-ore gains (MineScreen.tsx:40–49 diffs inventory across `oreTypes`) — no change
  needed to show any target's gains.
- The first-run hint copy (MineScreen.tsx:55) describes tapping coal; if the gate refreshes it
  for target awareness, it must stay truthful to the flat +1 mechanic. `App.tsx:92–93` reads
  `tapYield.oreId` (still coal) — untouched unless the gate says otherwise.

## §5. Hard prohibitions (FR-006 / SC-003 / FR-014 / FR-016)

- NO selling control, NO market surface, NO trade action, NO dynamic-price or trend display
  anywhere in the slice (owner decision 2026-12-25). Stockpiles are display-only goods this row.
- NO village/settlement-scene change (FR-014) beyond the one miner machine-count read
  (`VillageView.tsx:194` → `totalDrillsOwned`, contract multi-fleet-engine §3).
- NO combat vocabulary in engine or rendered UI (FR-016).
- The research panel, power-split slider, generator card, and lab card keep their current
  information (FR-013/FR-012 surfaces unchanged).