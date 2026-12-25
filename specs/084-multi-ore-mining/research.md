# Research: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Feature**: 084 · **Branch**: `HOT5/multi-ore-mining` · **Date**: 2026-12-25
**Spec**: [spec.md](./spec.md) (revised per owner decision 2026-12-25 — no selling, stockpile semantics; decisions accepted, ready for plan)

Every unknown below was resolved against the branch code (verified at tip `2607bcf`, base
`a7510b4` = latest `origin/main`). No NEEDS CLARIFICATION remains — the spec closed all owner
questions before this step; the plan-tuning numbers (decision 6) are adopted verbatim (R9).

## R1. Fleets are `content.drills` entries — the keyed-slice precondition is now met

**Decision**: the drill seam generalizes by data, not by engine surgery. `content.drills`
grows from one entry to one `DrillDef` per ore fleet, in authored order with **coal first**
(the order IS the rationing priority — decision 5). Three new entries adopt the decision-6
first guesses unchanged:

```ts
// appended to content.drills, after the existing coal-drill entry (:114–125, unchanged)
{ id: "iron-drill",   displayName: "Iron Drill",   digsOreId: "iron",   priceOreId: "coal", powerDrawPerSec: d(1), digPerSec: d(2), basePrice: d(25), priceGrowth: 1.15 },
{ id: "copper-drill", displayName: "Copper Drill", digsOreId: "copper", priceOreId: "coal", powerDrawPerSec: d(1), digPerSec: d(2), basePrice: d(40), priceGrowth: 1.15 },
{ id: "gold-drill",   displayName: "Gold Drill",   digsOreId: "gold",   priceOreId: "coal", powerDrawPerSec: d(1), digPerSec: d(2), basePrice: d(60), priceGrowth: 1.15 },
```

`content.oreTypes` gains `{ id: "iron", displayName: "Iron" }`, copper, gold (decision 1 set).
The `DrillDef` interface (mining.ts:28–37) already carries every field a fleet needs — no
interface change. The engine's `theDrill(content) = content.drills[0]` scalar read
(power.ts:172–174) is the documented ceiling ("a second authored type is out of contract
until the slice becomes keyed" — 063 contract §1); this row lifts that ceiling by making the
slice keyed (R2).

**Validator (FR-011)**: the existing checks already cover the spec's rejection list —
`digsOreId`/`priceOreId` ∈ oreTypes (:202–203), positive draw/dig/price (:204–206),
growth > 1 (:207), `drills.length >= 1` (:191), tap-ref known (:185). Two validator edits:
(a) NEW rule — one fleet per `digsOreId` (uniqueness across `content.drills`; the keyed state
of R2 depends on it); (b) fix the message bug at :202 — it prints `drill.id` where it means
`drill.digsOreId` (a fleet whose ref is unknown would report the wrong id; the row touches
this loop anyway).

**Rationale**: Constitution II — adding a fleet is one data entry; the engine keeps reading
ore ids only from content (the header invariant of power.ts: "ore id strings appear in NO
engine file"). Authored order as priority is the smallest possible expression of decision 5
(no new priority field, no ordering machinery).

**Alternatives considered**: (a) a new `fleets[]` content array beside `drills` — rejected:
pure duplication of the drill seam, two systems to settle; (b) per-fleet `priority: number`
field — rejected: an ordering knob for a value that never changes (ponytail rung 1); authored
array order is the idiom the generator/lab slices already use.

## R2. State: `drillCounts: Record<string, number>` keyed by dug ore id + `tapOreId: string`

**Decision**: `PowerState.drillCount: number` (model.ts:10) becomes
`drillCounts: Record<string, number>` keyed by `digsOreId`; `PowerState` gains
`tapOreId: string`. Both are in-memory REQUIRED fields (the model.ts pattern — every field
required, optionality lives only in the serialized shape and the defensive runtime reads);
both are seeded in `createInitialMiningState` (state.ts:16–28):
`drillCounts = { [content.drills[0].digsOreId]: content.tuning.starterDrills }` (authored
`starterDrills: 0` ⇒ identical to today's seed; the knob keeps its meaning for the starter
fleet) and `tapOreId = content.tuning.tapYield.oreId` (coal default — FR-005/US2 scenario 1).

Keyed by ORE id, not fleet id: one fleet per dug ore (R1 uniqueness) makes the two equivalent
as keys, but ore-id keys align with `inventory`'s keying (one lookup id for stock, rate, and
fleet) and with the save-side legacy mapping (R7). Bounded native counters stay native
(FR-008; the 062 R9 precedent).

Reads that used the scalar become sums/lookups — the full consumer list, verified by grep at
`2607bcf`: `powerSlice` (power.ts:291), `assignVillager`'s miner machine cap (power.ts:512 —
total owned across fleets), `VillageView.tsx:194` (miner machine count display),
`fixtures.ts:7` (`staffAll` miners), `PowerPanel.tsx:74`, `schema.ts:96/138/174`. An exported
`totalDrillsOwned(state, content): number` (sum over the record) serves the engine cap, the
village display, and the fixture — one helper, three call sites.

**Rationale**: the record is the minimal generalization of the scalar (one field, same
bounded-counter semantics); `tapOreId` is the persisted player choice FR-005 demands. Nothing
else in `PowerState` moves — science, share, research, village fields are untouched (FR-013/
FR-014).

**Alternatives considered**: (a) `Record<fleetId, number>` — rejected: same information,
extra id↔ore mapping at every read; (b) per-fleet sub-objects `{ count, enabled }` — rejected:
`enabled` flags are explicitly forbidden by the 063 contract §2 (auto-restart is derivation);
(c) keeping `drillCount` as the coal fleet and adding sibling fields per ore — rejected:
hard-codes the ore set into the type (Principle II violation) and does not scale to the
follow-on slices.

## R3. Rationing: one allocation loop in authored order, Decimal remainder threaded through

**Decision**: `settleDrills` (and the derived views) run ONE pure allocation pass over
`content.drills` in authored order, threading two remainders:

```
remainingMiners = minerCount(state)                       // native, bounded (decision 7: global pool)
remainingPower  = drillPower(state, content)              // Decimal — powerMade − labShare cut (power.ts:305–313, unchanged)
for each fleet f in content.drills order:
  owned_f      = drillCounts[f.digsOreId] ?? 0
  cap_f        = min(owned_f, remainingMiners)
  capacity_f   = remainingPower.div(f.powerDrawPerSec).floor()
  running_f    = capacity_f.lt(cap_f) ? capacity_f.toNumber() : cap_f   // the 063 §2 step-3 idiom, per fleet
  remainingPower  = remainingPower.sub(d(running_f).mul(f.powerDrawPerSec))
  remainingMiners -= running_f
  dug_f = d(running_f).mul(digRate_f).mul(d(elapsedMs)).div(d(1000))    // ms→s inside Decimal
  inventory[f.digsOreId] += dug_f                                        // never clamped (FR-012/063 §2)
```

With one fleet this reduces EXACTLY to the shipped 063 behavior (same idiom, same floor
crossing, same same-reference no-ops: `elapsed ≤ 0`, no fleets owned, or every `running_f = 0`
⇒ return the input state unchanged). Coal-first order (decision 5) means the coal fleet
always takes its share before iron/copper/gold see any power — the fuel line is protected by
construction. Auto-restart stays derivation (063 contract §2 rule carried over: no per-fleet
enabled flag exists, is stored, or may be added).

**Rationale**: extends 063's purchase-order rationing to fleets with the smallest possible
diff — the loop body IS the shipped scalar formula; the remainder threading is three lines.
The `drillPower` computation (lab-share subtraction) is untouched, so the share slider keeps
its accepted 064 semantics.

**Alternatives considered**: (a) equal split across owned fleets — rejected: the owner
explicitly accepted coal-first at review (decision 5); (b) per-fleet settle passes each
recomputing global power — rejected: O(fleets²) Decimal work per tick and an ambiguous
"who consumed the power" story for the stop reasons (R4); (c) a power ledger/stock — rejected:
power is a flow by design (062 R6); rationing an allocation claim on the flow is the established
model (063 §3).

## R4. Stop reasons: per-fleet taxonomy `starved | unstaffed | diverted | power-short`; `supply` retires

**Decision**: the reason is derived per fleet during the R3 pass (for fleets with
`stopped_f > 0`), in the SAME derivation order as the shipped scalar taxonomy
(power.ts:219–227):

1. `"starved"` — `isGeneratorStarved` (no power made at all; fuel line dead — FR-004/SC-004);
2. `"unstaffed"` — no miners remained for this fleet at its turn in the R3 pass (covers both
   an empty pool and a pool exhausted by fleets ahead — the shipped rule's label, per-fleet
   granularity);
3. `"diverted"` — `labSharePercent > 0` and the fleet's power share fell short (064's
   semantics preserved byte-identically for the single-fleet case: share > 0 ⇒ diverted);
4. `"power-short"` — the fleet lost the allocation race (fleets ahead consumed the power, or
   supply is below one draw) with labs taking nothing.

`"supply"` (063) is RETIRED, replaced by `"power-short"` — FR-004 names the new reason
("power-short reason for a fleet that loses the allocation race") and per-fleet granularity
makes the old label ambiguous (which supply? whose race?). One taxonomy, not a scalar/fleet
pair. Reasons are derived, never persisted (062 §2.5 rule).

**Rationale**: derivation order starved → unstaffed → diverted → power-short keeps every
shipped single-fleet outcome identical (only-fleet + share>0 → diverted; only-fleet +
share=0 → power-short, formerly "supply"), while multi-fleet states get the per-fleet reason
FR-004/US1 scenario 5 demand. No silent stalls: every stopped fleet carries a reason.

**Alternatives considered**: (a) keep `"supply"` alongside `"power-short"` — rejected: two
labels for one cause; (b) attribute the loss to specific fleets ahead ("blocked-by") —
rejected: a fleet-to-fleet blame graph is settlement-management polish (follow-on slice 5),
not this slice's visible-reason requirement.

## R5. Better drill bit's `drillDig` override scopes to the first authored fleet

**Decision**: the researched `rateOverride` targeting `"drillDig"` (coal-research
"better-drill-bit", value 5 — mining.ts:146–153) applies ONLY to `content.drills[0]` (the
starter fleet, coal): `digRate_f = (f === content.drills[0]) ? (rateOverrideValue("drillDig", state, content) ?? f.digPerSec) : f.digPerSec`.
The engine anchors on `content.drills[0]` — the same anchor the shipped behavior used
(`theDrill`) — never on a hard-coded ore id (Principle II).

**Rationale**: FR-013 keeps the trio's effects AS THEY ARE TODAY; today's effect is "the coal
drill digs 5 coal per second" (the item's own description text says coal). A global override
would silently re-author the new fleets' paced rates (iron 2/s → 5/s post-research), an
out-of-scope rebalance that also makes the authored fleet rates meaningless. Scoping to the
first fleet preserves the shipped experience exactly and leaves the new fleets' numbers
authored.

**Alternatives considered**: (a) global override — rejected above; (b) per-fleet override
mapping in content (e.g. `overrides: Record<target, value>` per fleet) — rejected: a content
machinery for one authored override (ponytail rung 1); when a follow-on slice wants per-fleet
research effects, that slice authors the shape; (c) scope by `tapYield.oreId` instead of
array order — rejected: contrived coupling between two unrelated knobs; array order is the
documented starter-fleet anchor (R1).

## R6. Tap target: persisted `tapOreId`, any ore selectable, flat quantity unchanged

**Decision**: `applyTap` (power.ts:92–97) reads the target as
`state.mine.power?.tapOreId ?? content.tuning.tapYield.oreId` and adds the flat
`tuning.tapYield.qty` to that channel — quantity stays ONE global knob (no per-target qty
field; decision 6 "+1 any target"; YAGNI rung 1). New engine fn
`setTapTarget(state, content, oreId)`: `oreId` ∈ `content.oreTypes` and different from the
current value → set; otherwise SAME-reference no-op (the store's trust-boundary guard is this
one membership check — UI only offers authored ores). New store action
`{ type: "setTapTarget"; oreId: string }`. The guarantees are unchanged and carried over:
always succeeds, no RNG consumption (`state.rng` byte-identical), no clamp, no reject path on
the tap itself (US2 scenario 3). The selection persists in the save (R7); default coal
(US2 scenario 1 — coal behavior byte-identical to today).

**Rationale**: FR-005's three clauses map to three one-line changes (read target, persist
field, validate choice). Any-ore selectable follows decision 4 (no gating — breadth from
frame one) and the spec's Key Entities ("the player-selected ore the manual tap yields").

**Alternatives considered**: (a) restrict targets to drilled ores — rejected: no gating rule
exists in the spec; coal tap is also the manual fuel line, and hand-targeting iron toward the
next drill is US2's stated play; (b) per-target tap quantities — rejected: a tuning field for
a value the spec fixes flat (decision 6).

## R7. Save compatibility: optional fields + graceful defaults (076 precedent), NO version bump — and one load-loss trap fixed

**Decision** (FR-009's plan-time call under Principle V): ship as OPTIONAL serialized fields
with graceful defaults; `CURRENT_SAVE_VERSION` stays **21**; `migrate.ts` untouched. The
076 precedent (village fields optional in `SerializedPowerState`, schema.ts:20–25, parsed via
the `count(v, fallback)` idiom at :114–115) is the established pattern for additive state on
v21 — a bump would force a migration for data that degrades gracefully anyway. Three edits to
`src/engine/save/schema.ts`:

1. **THE TRAP — `deserializeMine` must stop throwing on missing ore keys** (:155–157). Today
   it throws `Missing oreType "${ore.id}" in mine.inventory` for any `oreTypes` id absent from
   the save. Adding iron/copper/gold to `oreTypes` would make EVERY existing v21 save throw
   inside `deserialize` → caught by `loadGame` (storage.ts:24–27) → **fresh start = total
   progress loss** — a direct Constitution V / FR-009 / SC-005 violation. Fix: seed missing
   keys with `ZERO` (+ one `console.warn`, the parsePower idiom) instead of throwing;
   genuinely MALFORMED values for present keys keep throwing (the corrupt-save path is
   unchanged — `loadGame` still starts fresh, by design). This is the single most important
   line change of the row.
2. **`drillCounts`**: `SerializedPowerState.drillCount: number` (:14) becomes optional
   (legacy read) and the shape gains `drillCounts?: Record<string, number>` +
   `tapOreId?: string`. `parsePower` prefers `drillCounts` (each value via the existing
   `count()` idiom — finite ≥ 0 → `Math.trunc`, else 0; keys filtered to authored
   `digsOreId`s so garbage cannot accumulate); when absent, the legacy scalar maps to the
   starter fleet — `{ [content.drills[0].digsOreId]: count(obj.drillCount, tuning.starterDrills) }`
   (content-read, no hard-coded ore id — Principle II); both absent/malformed → the seeded
   default. `tapOreId`: string ∈ oreTypes ? value : `tuning.tapYield.oreId` (the researchedIds
   filter idiom, :124–131 — silent fallback for unknown ids).
3. **`serialize`** (:167–189): explicit mapping (024 lesson) — write `drillCounts` (copied)
   and `tapOreId`; `drillCount` is no longer WRITTEN (the read path stays for legacy saves).
   `createInitialMiningState` and `powerSlice` (power.ts:287–303) seed/read both new fields
   with graceful defaults, preserving the slice on every buy path (the 063 §4 preservation
   rule now covers `drillCounts` as one record — the record makes per-fleet preservation
   structural: a buy rebuilds the whole record).

Round-trip, legacy-load, and malformed-degradation cases are test-mapped in the contract §7
(SC-005). `loadGame` never throws to the UI (Constitution V invariant stands).

**Rationale**: the 076 precedent is proven on this exact schema version; optional-fields
keeps the migration machinery (`migrate.ts`) out of the row entirely. The missing-key throw is
not optional to fix — it is the difference between "old saves load" and "old saves die" the
moment `oreTypes` grows.

**Alternatives considered**: (a) bump to v22 + a migration mapping scalar→record — rejected:
a version bump for data that parses gracefully is ceremony (the 076 row set the precedent the
other way); migrations also can't fix the missing-inventory-key throw, which is content-driven,
not version-driven; (b) seed new ores into old saves as ZERO silently — adopted as part of
(1), with the warn for observability.

## R8. Store + engine wiring: one action gains a param, one action is added, the fan-out is untouched

**Decision** (`src/state/store.ts`, verified at :28/:39/:46–47):

- `{ type: "buyDrill" }` → `{ type: "buyDrill"; oreId: string }` (the selected fleet's
  `digsOreId`); the case delegates to `buyDrill(state, content, oreId)` — one line, the
  existing case idiom.
- NEW `{ type: "setTapTarget"; oreId: string }` → `setTapTarget(state, content, oreId)`.
- `swing` → `applyTap(state, content)` is UNCHANGED at the call site (the engine reads the
  persisted target internally — R6).
- `tick` → `settleProducers(state, content, elapsedMs)` is UNCHANGED: `settleProducers`
  (power.ts:335–357) already fans out `settleVillage(settleLabs(settleDrills(settleGenerators(...))))`
  inside the 8 h cap (`PRODUCER_OFFLINE_CAP_MS`) with 1 s steps — generalizing `settleDrills`
  (R3) carries every fleet through the offline path automatically (FR-010; cap semantics
  untouched — the 061/067 lesson: the offline path owns the cap end-to-end).
- `createInitialMiningState` seeds the two new fields (R2).

**Retirements (no back-compat shims — single build, tests updated in the same row)**:
`drillsRunning`, `drillsStopped`, `drillStopReason`, `drillDigPerSec`, `drillPrice` (scalar
signatures) are replaced by the fleet-keyed derived surface (contract §3); `powerUsedPerSec` /
`powerUnusedPerSec` KEEP their names and signatures, generalized internally (sum over fleets +
labs). `buyGenerator`, `buyLab`, `setLabSharePercent`, `assign`, `buyHouse`, `reset` are
untouched.

**Do-not-touch list (verified consumers)**: `rng.ts`, `save/migrate.ts`, `save/storage.ts`
(the load boundary — its catch-and-reseed behavior is the SC-005 safety net, unchanged),
`settleGenerators`/`settleLabs`/village settlement inside power.ts, `rateOverrideValue`'s
researched-ids plumbing (:431–441 — only its drillDig CALL SITES scope per R5),
`CoalResearchPanel`/research effects (FR-013), `VillagePanel`/`VillageView` staffing UI
beyond the one machine-count read (R2), `App.tsx:92–93` (reads `tapYield.oreId` — still the
coal default; any hint-copy refresh is the FR-017 gate's call).

## R9. Pacing numbers and the fuel-critical invariant: adopted verbatim; the invariant holds structurally

**Decision**: decision 6's first guesses are adopted as the authored values (R1 table): new
fleets draw 1 power/s, dig 2/s, base prices 25 / 40 / 60 coal at the existing 1.15 growth;
the coal fleet is unchanged (draw 1, dig 3, base 10); flat tap +1. No simulation is run —
the house convention treats ledger numbers as first guesses tuned in spec/plan, and the
binding constraint is the invariant, not the numbers.

**The invariant is structural, not tuned** (decision 6: "no tuned configuration may make coal
mining optional while generators run"): coal is the ONLY generator fuel (`fuelOreId`), the
ONLY machine/house price channel, and — with no market, no selling, and no other coal source
anywhere in the build (FR-006) — obtainable ONLY by tapping coal or running the coal fleet.
Coal at zero ⇒ `settleGenerators` burns nothing ⇒ `isGeneratorStarved` ⇒ `powerMadePerSec`
= 0 ⇒ every fleet's `capacity_f` = 0 ⇒ all fleets stop with visible reasons (SC-004) ⇒ the
player must mine coal (tap or coal fleet) to resume. No allocation order, slider position, or
fleet mix can route around it: labs and non-coal fleets draw from the same `drillPower`/
`powerMade` pool the fuel line depends on. SC-004's test proves the stop/resume path; the
argument above is why no balance tuning can break it.

**SC-001 feasibility arithmetic** (two stocks growing within 5 minutes, fresh save): 20 coal
grant → buy a coal drill (exactly 10) → 10 left; assign 1 stoker + 1 miner (population 2);
generator burns 1/s, coal drill digs 3/s → net +2 coal/s → ~8 s to afford the iron drill's 25;
second miner staffs the iron fleet → iron grows at 2/s beside coal. Comfortably inside the
window; the pacing lever if playtests disagree is the coal drill's 10-base or the new fleets'
25-base — one data edit each (R1).

## R10. UI surface: the plan fixes information content; `/frontend-design` decides pixels (FR-017)

**Decision**: the gate runs FIRST at implement time (FR-017 — before any UI edit). What this
plan binds is the INFORMATION CONTENT and the wiring, in [contracts/production-overview-ui.md](./contracts/production-overview-ui.md):

- **Production overview (FR-007/SC-002)** — every ore channel simultaneously on the mine
  screen, no navigation: per-ore stock (read from `inventory`, the existing idiom) + per-second
  rate + fleet status (owned / running / stopped-with-reason, R4) beside the existing power
  made/used and science readouts. One derived source (`fleetViews`, contract §3) feeds it; the
  UI computes no gameplay.
- **Fleet purchase (FR-002)** — per-fleet buy control with the next price in coal, disabled
  below price (the `machine-card__buy` idiom, PowerPanel.tsx:62/90); dispatches
  `buyDrill { oreId }`.
- **Tap target (FR-005/US2)** — a selector over `content.oreTypes` near the swing surface,
  default coal, dispatching `setTapTarget`; `SwingButton`'s float-pops already render
  per-ore gains (MineScreen.tsx:40–49 iterates `oreTypes` and diffs inventory) — they need NO
  change to show any target's gains.
- Existing `DrillCard` (PowerPanel.tsx:69–95) becomes fleet-aware (per-fleet cards or one
  fleet panel — the gate's call); `StarvedBanner`, `PowerSplitCard`, `GeneratorCard`,
  `LabCard` keep their information; the first-run hint copy (MineScreen.tsx:55) may need a
  target-aware refresh — gate's call. Default new file if one is needed:
  `src/ui/components/ProductionOverview.tsx`.
- No selling control, market surface, or price display anywhere (SC-003/FR-006); combat-regex
  smoke gate stays green (FR-016) — new copy (ore names, reasons) must not introduce combat
  vocabulary.

**Test strategy (FR-018 — CI-only per owner policy; local gates typecheck + lint + build)**:
update the five existing suites rather than adding parallel ones (the fixtures/suite layout
maps by system): `tests/unit/mining/drills.test.ts` (fleet rationing, per-fleet reasons,
per-fleet prices/purchases, legacy-save mapping at the engine level), `power.test.ts`
(tap-target cases beside the existing `applyTap` describe, :51), `save.storage.test.ts`
(v21 legacy save loads losslessly; missing-key seeding; new-field round-trip),
`tests/unit/content/mining-content.test.ts` (uniqueness rule + message-fix branches),
`tests/unit/ui/PowerPanel.test.tsx` (overview information content — reasons render, no
selling affordance), `fixtures.ts` (`staffAll` → `totalDrillsOwned`, R2). Every acceptance
scenario maps in [quickstart.md](./quickstart.md) §2; SC-006 is an owner playtest, not a test.

**Rationale**: five updated suites beat five new ones — the systems under test are unchanged
in identity (drills gained fleets; the drill suite owns them), and the fixtures pattern
(`fresh`/`withFuel`/`withCount`/`withDrills`) already parameterizes state.

**Alternatives considered**: a dedicated `multi-fleet.test.ts` — deferred to the tasks step if
the updated drills suite grows unwieldy; the suite map above is the default.