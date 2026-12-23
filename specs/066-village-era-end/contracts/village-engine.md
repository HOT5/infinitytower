# Contract: Village & Era-End Engine + Presentation (`src/engine/power.ts` derivations; `src/ui/components/VillagePanel.tsx`)

**Feature**: 066 · **Branch**: `coal-era` · **Binding for the implement step.**
Decisions: [research.md](../research.md) R1/R3/R4/R5/R6/R7/R9; state: [data-model.md](../data-model.md) §2.
Anchors verified against `coal-era` @ `1a6de73`. The 062–065 contracts stay binding for their
surfaces; this contract amends `powerMadePerSec`'s EXPRESSION only where §3 says so (behavior
identical).

## §1. Module placement (research R1)

Everything derivation-side lives in `src/engine/power.ts`, beside the helpers it composes:
`totalPowerCapacity` (module-private), `villageView` + `VillageView`/`VillageMilestoneView`
(exported), and the `powerMadePerSec` delegation (§3). No new engine module; no export of the
private `powerSlice`/`generatorCount`/`rateOverrideValue` helpers. Pure and clock-free
throughout (Constitution IV): no `Math.random()`, no `Date.now()`, no I/O; `state.rng` is
never touched. NO code comments in any code this row writes (FR-014 — owner rule).

## §2. Capacity read + village view (research R3; FR-001/FR-002/FR-010)

```ts
function totalPowerCapacity(state: MiningState, content: MiningContent): Decimal {
  const gen = theGenerator(content);
  if (!gen) return ZERO;
  return d(generatorCount(state, content)).mul(
    rateOverrideValue("generatorPower", state, content) ?? gen.powerPerSec,
  );
}

export interface VillageMilestoneView {
  threshold: Decimal;
  houses: number;
  lit: boolean;
}

export interface VillageView {
  totalPower: Decimal;
  milestones: VillageMilestoneView[];
  litHouses: number;
  nextThreshold: Decimal | null;
}

export function villageView(state: MiningState, content: MiningContent): VillageView {
  const totalPower = totalPowerCapacity(state, content);
  let litHouses = 0;
  const milestones = content.villageMilestones.map((milestone): VillageMilestoneView => {
    const lit = !totalPower.lt(milestone.totalPowerThreshold);
    if (lit) litHouses += milestone.houses;
    return {
      threshold: milestone.totalPowerThreshold,
      houses: milestone.houses,
      lit,
    };
  });
  const next = milestones.find((milestone) => !milestone.lit);
  return { totalPower, milestones, litHouses, nextThreshold: next?.threshold ?? null };
}
```

Binding semantics:

- **Capacity, not flow**: the read is `generatorCount × effective rate` — it NEVER calls
  `powerMadePerSec` (the flow reads ZERO when starved). Starvation cannot darken the village;
  the slider cannot move a house (Scope decision 1; US1 scenario 5).
- **Lighting at equality**: `!totalPower.lt(threshold)` — Decimal `≥` (the affordability
  precedent); no float drift (FR-009).
- **Cumulative + monotone**: `litHouses` sums the reached milestones' houses; capacity is
  monotone (purchase-only counts — no sell-generator action exists, `store.ts:76-105` — and
  the rate override only improves), so a lit house never darkens across purchases, research
  mid-climb, starvation, slider movement or reload.
- **Invalid content**: the `theGenerator` guard returns ZERO capacity → nothing lit, same
  defensive-read convention as every `power.ts` helper (validator-gated; unreachable in
  valid content). Empty `villageMilestones` → empty view (`litHouses` 0, `nextThreshold`
  null) — the UI must not render "fully lit" chrome on an empty milestone list (validator-gated).
- **Determinism**: no RNG consumption — `state.rng` byte-identical across derivation calls
  (asserted, §6 case 6).

## §3. `powerMadePerSec` delegation — behavior-identical (research R7)

The existing function keeps its guard shape and delegates the expression:

```ts
export function powerMadePerSec(state: MiningState, content: MiningContent): Decimal {
  if (!theGenerator(content) || isGeneratorStarved(state, content)) return ZERO;
  return totalPowerCapacity(state, content);
}
```

- The starvation check stays BEFORE the capacity read (065's precedence — starved wins over
  any override; US1 scenario 5 / research-engine §2).
- The 065 contract's amended-read expression moves into `totalPowerCapacity`; the contract's
  BEHAVIOR is untouched — at default `[]` flags the values are byte-identical to shipped
  (SC-003 lock, §6 case 5).
- The other two 065 amended reads (`settleDrills` `power.ts:181-184`, `drillDigPerSec`
  `power.ts:235-237`) take ZERO diff — the drill side is not a village input.

Unamended and load-bearing (the do-not-diff list for this row): `settleGenerators`,
burn/draw math, `settleLabs`/`labsRunning`/reasons, the 064 split (`labPower`/`drillPower`),
the floor rule, purchase order, price curves, `buyGenerator`/`buyDrill`/`buyLab`,
`setLabSharePercent`, `buyCoalResearch`, `coalResearchViews`, `powerSlice` — all zero diff
(FR-007). The village is NOT a power consumer: no allocation, rationing, stop-reason or
price change anywhere.

## §4. Zero store / schema surface (research R6; FR-006)

- `src/state/store.ts`: ZERO diff — no new action, no new reducer case, tick chain untouched.
  The era trigger is 065's existing `buyCoalResearch` (FR-012); the village dispatches nothing.
- `src/engine/model.ts`, `src/engine/state.ts`, `src/engine/save/schema.ts`: ZERO diff — no
  `PowerState` field, no seed change, no `parsePower` branch, no serialize change,
  `CURRENT_SAVE_VERSION` stays 20, `migrate.ts` untouched. The save-migration suites must
  NOT be re-pointed.
- The optional celebration (if the gate adds it, Scope decision 4) is component-local
  transient state via the level-up-toast ref pattern (`MineScreen.tsx:116-122`) — never
  persisted, never dispatched.

## §5. UI component contract — `VillagePanel` (research R4/R5; FR-002/FR-003/FR-004/FR-013)

One new component `src/ui/components/VillagePanel.tsx` (working name — the gate decides the
final name, composition and pixels; the gate runs BEFORE any UI edit, FR-013), mounted in the
Mine screen's bottom zone (`MineScreen.tsx:179-218`, beside `CoalResearchPanel`/`PowerPanel`;
the gate decides the slot order). It renders as its OWN `<section>` OUTSIDE the `.power-strip`
and `.coal-research` markup (the 065 boundary assertions and the strip row indices stay
intact — research R5/R9).

Reads (the UI computes no gameplay — the standing rule since 062):

```tsx
const village = villageView(state, content);
const goalView = coalResearchViews(state, content).find(
  (view) => view.item.effect.kind === "eraGoal",
);
if (!goalView) return null;
const science = state.mine.power?.science ?? ZERO;
const achieved = goalView.status === "researched";
```

The era-goal item is found by its effect KIND — no hardcoded item id (Principle II); the
guard mirrors the panels' invalid-content idiom (`CoalResearchPanel.tsx:12`,
`PowerPanel.tsx:45`).

Information content (fixed by the spec; the gate composes the visuals):

1. **Skyline** — the house groups per `village.milestones` entry (lit vs unlit class);
   total houses = Σ `houses`; the fully-lit state when every milestone is lit.
2. **Progress line** — `village.totalPower` against `village.nextThreshold` (the
   `formatPair` helper, `format.ts:74-76`); chrome copy for the fully-lit state when
   `nextThreshold` is null AND the milestone list is non-empty.
3. **Goal line** (from the first frame, never gated on research state — FR-003) —
   `goalView.item.displayName` (Steelworks), `formatInt(goalView.item.scienceCost)` (40K),
   `formatPair(science, goalView.item.scienceCost)`, and `content.eraEndPreview.teaserLine`.
4. **Era-end presentation** (when `achieved` — FR-004) — the goal line flips to achieved
   chrome copy AND `content.eraEndPreview.eraName` + `previewLines` render. The 065 in-panel
   marker ("Coal era complete") stays as shipped; this is the era-level surface beside it.

Constraints: no new store dispatches; no new buttons in the required design (the celebration
dismiss, if the gate adds one, gets an accessible name colliding with nothing — the
063/064/065 label lesson); no cross-surface CSS selector coupling (the 065 gate decision 5
precedent — own `village-panel__*` classes or whatever the gate names); no combat-vocabulary
copy (standing smoke gate); nothing derived is persisted.

## §6. Test contract (CI-only per owner policy — the suite never runs locally)

### §6.1 NEW `tests/unit/mining/village.test.ts` — the engine derivation

Seeded engine runs only (no browser); the 065 fixture idiom (`createInitialMiningState` +
spread helpers — `coal-research.test.ts:35-49`). Required cases (spec US1 + Edge Cases):

1. Capacity boundaries at the base rate (2/s): count 12 → capacity 24 → `litHouses` 0,
   `nextThreshold` 25; count 13 → 26 → 1 lit, next 50; count 24 → 48 → 1 lit; count 25 →
   **50 AT equality → 2 lit** (the `≥` proof at a reachable threshold); count 49 → 98 → 2;
   count 50 → **100 AT equality → 3 lit, fully lit, `nextThreshold` null**.
2. The effective-rate override (Better engine researched): count 8 → 24 → 0 lit; count 9 →
   27 → 1 lit; count 33 → 99 → 2 lit (99 < 100 stays short of full); count 34 → 102 → fully
   lit. Research mid-climb re-derives immediately — the same count flips lit when the flag
   is set, no transition state.
3. Equality at the odd 25 boundary: a mutated-content clone (first threshold cloned to a
   reachable capacity, e.g. 24) lights AT equality — capacity 25 itself is unreachable at
   integer counts × {2, 3} (research R3); the clone proves the `≥` comparison is
   threshold-generic.
4. Multi-crossing: one capacity jump crossing two thresholds lights both groups at once
   (the rate jump 2→3 at a count whose base capacity sits below 25 and override capacity
   above 50, or a clone-thresholds fixture).
5. Monotonicity: starved state (coal 0, `powerMadePerSec` reads 0) leaves `litHouses`
   intact; `setLabSharePercent` 0 ↔ 100 leaves the whole view identical; the view is a pure
   function of (count, flags) — re-derivation is stable.
6. Determinism + delegation identity: `state.rng` byte-identical across `villageView` calls;
   at default `[]` flags `powerMadePerSec` equals the shipped expression's values byte-for-
   byte (count × `override ?? base`), starved → ZERO (the R7 refactor lock — SC-003).

### §6.2 NEW `tests/unit/ui/VillagePanel.test.tsx` (name follows the component — the gate may rename both)

The 065 fixture shape (fake timers, `store.dispatch({ type: "reset" })`, `adminGrant` +
dispatch seeding — `CoalResearchPanel.test.tsx:22-39`). Required cases:

1. Fresh render at science 0: zero houses lit + the progress read toward 25; the goal
   presentation present — Steelworks named, 40K cost, zero progress, the teaser line — and
   the surface is OUTSIDE `.coal-research` and `.power-strip` markup.
2. Seeded purchase run: `adminGrant` coal + `buyGenerator` dispatches light the groups at
   the boundaries (12 dark / 13 lit through the store).
3. Era end: seed science, research the trio through the store → the goal line flips to
   achieved and the Industry preview (eraName + previewLines) appears; survives
   `exportSave` → `reset` → `importSave`; production keeps running after the purchase (a
   settle window still moves coal/science — nothing halted, US2 scenario 3).
4. Monotonicity through the UI: a fuel run-out (starved strip) leaves the houses lit; a
   slider dispatch leaves them lit.
5. Copy + labels: the rendered text carries no `COMBAT_FORBIDDEN` token (the standing regex);
   no accessible-name collision — `getAllByRole("button", { name: /Buy a (generator|drill|lab)/i })`
   length 1 each, the Research names length 1 each, and any gate-added celebration dismiss
   is unique.

### §6.3 Stale audit verdicts (the implement step's sweep — verified against the shipped files)

| Suite | Verdict | Why |
|---|---|---|
| `CoalResearchPanel.test.tsx` (065) | green UNMODIFIED | the panel component takes zero diff; the new copy renders outside `.coal-research` AND carries no "village"/"next era" phrasing (:125-126 hold); the fresh-render (:45-64) and era-marker round-trip (:104-139) assertions are untouched; its gating-order fix (commit `14a3b79`) is not disturbed |
| `coal-research.test.ts` (065 engine) | green UNMODIFIED | zero diff to the helpers it imports; the §3 delegation is behavior-identical, so the rate-propagation and default-identity cases still pass |
| `PowerPanel.test.tsx` (064) | green UNMODIFIED (preferred shape) | a sibling `<section>` adds no `.power-strip__row` elements; strip row indices stay 0/1/2. RE-POINTS only if the gate folds the surface into the strip markup (last resort, named in the spec's audit) |
| `mining-content.test.ts` | additive only | §4 branches; no existing case edited |
| `save.storage.test.ts`, `save-migration-v20.test.ts` | ZERO diff by construction | no new fields (§4); must NOT be re-pointed |
| `power.test.ts`, `drills.test.ts`, `labs.test.ts`, `fuel-bound-sell.test.ts` | zero diff expected | allocation math untouched (FR-007); the delegation is identity-locked (§6.1 case 6); the 065 key-list adaptations (`drills.test.ts:343`, `labs.test.ts:521-527`) stay as shipped — 066 adds no seed fields |
| `tests/smoke/app.test.tsx` | additive copy audit | the combat-regex gate (:22) passes with the new copy (§2 of village-content.md); no label collision — the required design adds no buttons |