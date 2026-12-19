# Phase 0 Research: Pickaxe Repair Discoverability UX Fix

**Feature**: 037-pickaxe-repair-ux | **Date**: 2026-12-19

All NEEDS CLARIFICATION items from the spec are already resolved (owner-approved
minimal scope on Item 47 + the investigation findings). This research records the
technical decisions the plan/implement steps build on. Established facts from the
Item 47 investigation are NOT re-investigated.

## R1 — Mine-screen durability indication: reuse `DurabilityReadout`

- **Decision**: render the existing `DurabilityReadout` component
  (`src/ui/components/ToolBits.tsx` — fill bar + `current / max` pair + "Worn"
  chip) inside VeinPanel's `.mine-vein__equipped` row, next to the pickaxe name.
- **Rationale**: ponytail ladder rung 4 — the component already exists, already
  encodes the game's tool-state visual language (FR-008), already distinguishes
  full vs. worn (chip appears only in the `< 25%` band), and reactively updates
  through the store subscription (US1 scenario 4). Zero new display code for the
  common case.
- **Alternatives considered**: (a) text-only `195 / 200` chip — rejected: a new
  display pattern, violates the FR-008 reuse mandate; (b) a bespoke compact
  gauge — rejected: reinvents `DurabilityReadout`. **Open design question for the
  `/frontend-design` gate** (not a spec clarification): whether the full readout
  fits the vein panel's left column at play-screen density, or the gate wants a
  compact variant (e.g. pair + chip without the bar) — the gate's output is
  binding and may add one small variant to `ToolBits.tsx`.

## R2 — VeinPanel prop surface: replace `equippedPickaxeName`, not add props

- **Decision**: `VeinPanel`'s `equippedPickaxeName?: string | null` prop becomes
  `equippedPickaxe?: PickaxeTier | null` plus `equippedDurability?: Decimal`;
  the name is derived from `equippedPickaxe.displayName` inside VeinPanel.
- **Rationale**: `DurabilityReadout` needs the tier (for `durabilityMax` + worn
  band) and the current value — the string prop cannot feed it. MineScreen
  already holds the `equippedPickaxe` object (`MineScreen.tsx:46`), so passing it
  is a one-line change; swapping the prop keeps VeinPanel's surface from growing
  (deletion over addition). **Verified**: no test or other caller references
  `equippedPickaxeName` (grep over `tests/` — zero matches; only MineScreen
  passes it).
- **Alternatives considered**: adding two optional props alongside the existing
  name prop — rejected: prop bloat, two sources for the same name.

## R3 — Equipment screen: always-visible Repair, disabled never hidden

- **Decision**: remove the `(durability < max)` render conditional around both
  Repair buttons — the equipped hero card (`EquipmentScreen.tsx` ~line 67) and
  each owned ladder card (~line 164) — and render the control whenever the tool
  is owned. Enablement becomes: enabled iff `durability < max && coversCost(repairCost, inventory)`;
  otherwise `disabled` (the `coversCost` predicate stays the single enablement
  helper).
- **Rationale**: FR-004/FR-005 — visibility is the fix; the dispatch and the
  reducer's reject paths are already correct (a click on a disabled control does
  nothing; even an accidental dispatch on full/short rejects same-reference and
  consumes nothing — `economy.repairPickaxe`).
- **Reason communication (FR-005)**: no new tooltip system. The card already
  communicates both causes without a click: full durability shows `200 / 200`
  with no "Worn" chip in `DurabilityReadout`; material shortfall shows red
  `have/need` chips in the new `MaterialsRow` (R4). The `/frontend-design` gate
  MAY add a `title`/aria reason string to the disabled button — its output is
  binding; the contract (§ below) records whatever the gate decides.
- **Alternatives considered**: enabling the button on full durability and letting
  the reducer reject — rejected: a clickable control that silently does nothing
  is exactly the pattern the owner reported; disabled-with-visible-reason is the
  honest form (Principle VII).

## R4 — Repair have/need row: reuse `MaterialsRow` with `repairCost`

- **Decision**: render `MaterialsRow entries={tier.repairCost} inventory={...}`
  beside the Repair control on both surfaces (hero + owned ladder cards) — the
  exact component the Craft card uses (`eq-card__stat` Materials row).
- **Rationale**: FR-006 mirrors the Craft card pattern; `MaterialsRow` already
  renders `OreIcon` + green `--ok` / red `--short` `have/need` chips per entry
  (SC-002: "I have 3 of 5 lignite" legible at a glance). Zero new UI code.
- **Alternatives considered**: `shortOnly` variant — rejected: the full row shows
  the requirement even when covered (US2 scenario 3 asks for have/need beside
  the ENABLED control too); `shortOnly` would hide the requirement exactly when
  it is not needed to explain a shortfall. Placement beside the button vs. inside
  a stat row = `/frontend-design` gate decision.

## R5 — Zero engine/economy/save diff (FR-007/FR-009 regression guard)

- **Decision**: `src/engine/**`, `src/content/**`, `src/state/**`, and the save
  schema are untouched. The displays read state through the existing fallback
  idiom `state.mine.pickaxeDurability?.[id] ?? tier.durabilityMax` (already used
  by the current Equipment screen). Wear values (1/swing), `durabilityMax`
  (200…2000), repair costs (5 lignite starter), and the 25% worn band are authored
  data — read, never written, by this feature.
- **Rationale**: the spec's regression guards; the repair feature itself shipped
  correct in 028 and has reducer tests. CI re-runs them unchanged.

## R6 — Out of scope

- `ToolPanel.tsx` (shipped-but-unmounted shop tool list) — untouched, including
  its `shortOnly` usage; `ToolPanel.test.tsx` untouched.
- No new screens, dialogs, or toasts (spec assumption); no escalation animation
  for the worn band beyond what `DurabilityReadout` already does (escalated
  styling is a `/frontend-design` gate decision, spec edge case).
- Auto-miner display behavior needs no code: durability simply never changes
  without a player swing (`toolWear.applyWear` is called only from the swing
  reducer) — the display naturally stays put (US1 scenario 5 / FR-003).

## R7 — Testing & verification strategy (CI-only per owner policy)

- **Decision**: extend `tests/unit/ui/EquipmentScreen.test.tsx` (established
  seed idiom: fake timers + reset + `adminGrant` dispatches) with US2 states —
  full durability → Repair visible + disabled, no Worn chip; worn + short →
  visible + disabled + red `have/need` chips; worn + covered → enabled + ok
  chips + repair restores max and consumes cost; ladder-card parity. Add a
  VeinPanel/MineScreen test for US1 — full vs worn indication and live update on
  a dispatched swing. **Never run Vitest locally** — CI is the counting
  authority.
- **Runtime verification**: programmatic Playwright DOM checks against the dev
  server (owner policy: DOM/state, no screenshots; do NOT restart/kill a server
  the owner may be running). Quickstart scenarios below.
- **Local gates**: `npm run typecheck` + `npm run lint` green before push.

## R8 — `/frontend-design` gate placement (Principle XII)

- **Decision**: the gate runs as the FIRST implement task (T-gate), before any
  UI file is edited, covering: (1) Mine-screen indication form/placement/size
  (R1 compact question), (2) worn-band escalation styling (spec edge case),
  (3) disabled-reason affordance on the Repair button (R3), (4) materials-row
  placement beside the control (R4). Binding output recorded in
  `specs/037-pickaxe-repair-ux/design-notes.md`; the ui-states contract is
  finalized against the gate output in the same pass.
- **Rationale**: Constitution XII — UI code written before the gate MUST be
  reconsidered; scheduling it first keeps the gate meaningful.