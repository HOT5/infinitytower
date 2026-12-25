# Contract: Multi-fleet Engine (`src/engine/power.ts` + content + save — fleets extension)

**Feature**: 084 · **Date**: 2026-12-25 · Pure, deterministic, clock-free (Constitution
III/IV): every function takes its time inputs as parameters; no `Math.random()`, no
`Date.now()`, no I/O. Reject/no-op paths return the SAME state reference (store convention).
Content refs are resolved from `MiningContent` — no hard-coded ore/drill ids in engine logic
(Principle II; data-model §1). This contract is the implement step's spec for the multi-fleet
system; the 062/063 contracts remain binding for their surfaces where they still exist, and
are NOT re-litigated here — except where this row deliberately amends them (noted inline).

## §1. Content contract (src/content/mining.ts)

- `content.drills: DrillDef[]` — one entry per ore fleet, **authored order = rationing
  priority (coal first)**; 4 entries per data-model §1.2 (decision-6 numbers verbatim). The
  `DrillDef` interface is unchanged. `content.drills[0]` is the STARTER fleet — the anchor for
  the `starterDrills` seed (§5), the price-curve `k` rule (§4), and the `drillDig` override
  scope (§6). The engine reads order from content only; it never checks WHICH ore is first
  (no hard-coded `"coal"`).
- `content.oreTypes` — coal + iron + copper + gold (data-model §1.1); interface unchanged.
- `tuning` — UNCHANGED (data-model §1.2): `tapYield` stays the default target + flat quantity.
- Validator (FR-011): existing checks stand; ADD one-fleet-per-`digsOreId` uniqueness;
  FIX the :202 message bug (print `drill.digsOreId`, not `drill.id`). Corrupted-copy test
  cases per `mining-content.test.ts`'s established pattern.

## §2. `settleDrills(state, content, elapsedMs): MiningState` — the allocation pass

Chained in the `settleProducers` fan-out AFTER `settleGenerators` with the SAME elapsed input
(unchanged wiring, power.ts:335–357 — FR-010: every fleet settles inside the existing 8 h cap
with unchanged cap semantics). One pure pass (research R3):

1. `elapsedMs ≤ 0` → return `state`. No fleets owned (all `drillCounts` ≤ 0) → return `state`.
2. `remainingMiners = minerCount(state)` (native, bounded); `remainingPower = drillPower(state, content)`
   (`powerMadePerSec − labShare cut`, power.ts:305–313 — UNCHANGED, so 064's share semantics ride).
3. For each fleet `f` in `content.drills` order:
   - `owned_f = drillCounts[f.digsOreId] ?? 0`; `cap_f = min(owned_f, remainingMiners)`.
   - `capacity_f = remainingPower.div(f.powerDrawPerSec).floor()`;
     `running_f = capacity_f.lt(cap_f) ? capacity_f.toNumber() : cap_f` — the 063 §2 step-3
     crossing idiom, per fleet (native crossing only when capacity < owned).
   - `remainingPower = remainingPower.sub(d(running_f).mul(f.powerDrawPerSec))`;
     `remainingMiners -= running_f`.
   - `digRate_f = (f === content.drills[0]) ? (rateOverrideValue("drillDig", …) ?? f.digPerSec) : f.digPerSec` (§6).
   - `dug_f = d(running_f).mul(digRate_f).mul(d(elapsedMs)).div(d(1000))` — ms→s inside Decimal.
   - deposit `dug_f` into `inventory[f.digsOreId]` (graceful `?? ZERO`; NEVER clamped —
     FR-012 / 063 §2 rule).
4. All `running_f = 0` → return `state` (same reference). Otherwise one reconstructed state.

**Nothing else is read or touched**: no vein, site, backpack, robot, durability, market or RNG
state; `state.rng` stays byte-identical (FR-015 — this feature adds no randomness). **Auto-restart
is derivation** (063 §2 rule carried over): no per-fleet enabled/stopped flag exists, is stored,
or may be added — running counts are recomputed from supply every settle (SC-004: restoring
coal resumes every fleet with no manual restart).

## §3. Derived surface — `fleetViews` replaces the scalar drill helpers

```ts
export interface FleetView {
  oreId: string;          // f.digsOreId
  displayName: string;    // f.displayName
  owned: number;          // drillCounts[oreId] ?? 0
  running: number;        // running_f from the §2 pass
  stopped: number;        // max(0, owned − running)
  stopReason: "starved" | "unstaffed" | "diverted" | "power-short" | null;  // null when nothing stopped
  digPerSec: Decimal;     // running_f × digRate_f (§2 step 3)
  nextPrice: Decimal;     // §4 curve
}
export function fleetViews(state: MiningState, content: MiningContent): FleetView[];
```

- ONE authored-order pass computes the allocation + the per-fleet reason trace (the §2 loop
  and this view share the same internal allocation helper — one implementation, two callers;
  no duplicated rationing math).
- `stopReason_f` derivation order (FR-004, research R4): `isGeneratorStarved` → `"starved"`;
  else `remainingMiners` at f's turn ≤ 0 → `"unstaffed"`; else `labSharePercent > 0` →
  `"diverted"`; else → `"power-short"`. `null` when `stopped_f = 0` (including `owned = 0` —
  no copy for unowned machines, the 063 §3 rule).
- Degrades gracefully: absent slice / no fleets / invalid content → empty array or zeros;
  no throws.
- **Retired exports (no shims)**: `drillsRunning`, `drillsStopped`, `drillStopReason`,
  `drillDigPerSec`, `drillPrice` — replaced by `fleetViews` + §4. **Kept names/signatures,
  generalized internals**: `powerUsedPerSec` (`Σ running_f × draw_f + labsRunning × labDraw`),
  `powerUnusedPerSec` (unchanged formula). **New**: `totalDrillsOwned(state, content): number`
  (sum over `drillCounts` — the miner machine cap for `assignVillager` :512, the village
  display, and the fixture).

## §4. `fleetPrice(content, oreId, owned): Decimal` and `buyDrill(state, content, oreId): MiningState`

- Price curve (FR-002; the 062 R4 idiom — Decimal `.pow()` through the wrapper, no native
  `Math.pow`): `k = max(0, owned − (oreId === content.drills[0]?.digsOreId ? tuning.starterDrills : 0))`;
  `price = f.basePrice.mul(d(f.priceGrowth).pow(k))`. Authored bases ⇒ first purchase costs
  EXACTLY 10 / 25 / 40 / 60 coal for coal / iron / copper / gold (tests assert exact Decimals).
- `buyDrill` reject paths (same reference, nothing spent): unknown `oreId` (no fleet —
  validator-gated unique, but the store is a trust boundary); `inventory[f.priceOreId]`
  strictly below price (`lt` — **affordable at equality**, Decimal comparison, no float drift;
  the 062 §4 pattern).
- Success: deduct the price EXACTLY from `inventory[f.priceOreId]`; `drillCounts[oreId] += 1`;
  the WHOLE power slice is rebuilt via `powerSlice` (power.ts:287–303) — the 063 §4
  preservation rule is structural now: one record carries every fleet, so no sibling counter
  can be lost. `generatorCount`/`labCount`/village fields preserved as today.

## §5. `applyTap` (generalized) + `setTapTarget` (new) + seeding

- `applyTap(state, content)` — signature UNCHANGED; target read becomes
  `state.mine.power?.tapOreId ?? content.tuning.tapYield.oreId`; quantity stays the flat
  `tuning.tapYield.qty`. Guarantees carried over verbatim: always succeeds (no reject path),
  no RNG consumption (`state.rng` byte-identical), no clamp, no site contact. Coal-target
  behavior is byte-identical to today (US2 scenario 1).
- `setTapTarget(state, content, oreId)` — `oreId` ∈ `content.oreTypes` AND different from the
  current value → `{ ...state, mine: { ...state.mine, power: { ...powerSlice, tapOreId: oreId } } }`;
  otherwise SAME reference (trust-boundary membership check + no-op on no change).
- `createInitialMiningState` (state.ts) seeds `drillCounts = { [content.drills[0].digsOreId]:
  content.tuning.starterDrills }` and `tapOreId = content.tuning.tapYield.oreId`; the
  all-oreTypes ZERO inventory seeding (state.ts:8–9) now covers four channels.

## §6. `drillDig` override scope (FR-013 — research R5)

The researched `rateOverride` targeting `"drillDig"` (better-drill-bit, value 5) applies ONLY
to the starter fleet `content.drills[0]`: other fleets dig at their authored `digPerSec`.
Rationale: FR-013 keeps the trio's effects as they are today — today's effect is the coal
drill at 5/s (the item description says coal); a global override would silently re-author the
new fleets' paced rates. `rateOverrideValue`'s researched-ids plumbing (:431–441) is
UNCHANGED; only the call sites scope. The `"generatorPower"` override is untouched (generators
are not fleets).

## §7. Save slice contract (src/engine/save/schema.ts — research R7)

- `CURRENT_SAVE_VERSION` stays **21**; `SAVE_KEY` unchanged; `migrate.ts` UNTOUCHED (FR-009 —
  the 076 optional-fields precedent; no bump, no migration).
- `SerializedPowerState`: `drillCount` → optional (legacy read only); NEW optional
  `drillCounts?: Record<string, number>` and `tapOreId?: string`.
- `parsePower`: prefer `drillCounts` — per-key the existing `count()` idiom (finite ≥ 0 →
  `Math.trunc`, else 0), keys FILTERED to authored `digsOreId`s; absent → legacy mapping
  `{ [content.drills[0].digsOreId]: count(obj.drillCount, tuning.starterDrills) }` (content
  read — no hard-coded ore id); both absent/malformed → seeded default + `console.warn` (never
  throws). `tapOreId`: string ∈ oreTypes ? value : default (the researchedIds filter idiom).
- **`deserializeMine` (:155–157): missing `oreTypes` inventory keys seed ZERO + one
  `console.warn` instead of throwing** — THE load-loss fix (research R7): without it, adding
  ores to `oreTypes` makes every existing v21 save throw inside `deserialize` → `loadGame`
  starts fresh → total progress loss (Constitution V / SC-005 violation). Malformed values for
  PRESENT keys keep throwing (the corrupt-save path is unchanged by design).
- `serialize`: explicit mapping (024 lesson) — writes `drillCounts` (copied) + `tapOreId`;
  `drillCount` leaves the write path.
- `loadGame` never throws to the UI (storage.ts boundary unchanged — its catch-and-reseed is
  the safety net, not the mechanism).

## §8. Store wiring (src/state/store.ts — research R8)

- `{ type: "buyDrill" }` → `{ type: "buyDrill"; oreId: string }`; case delegates to
  `buyDrill(state, content, oreId)` (one line, existing case idiom).
- NEW `{ type: "setTapTarget"; oreId: string }` → `setTapTarget(state, content, oreId)`.
- UNCHANGED: `swing` → `applyTap` call site; `tick` → `settleProducers` fan-out;
  `buyGenerator`/`buyLab`/`setLabSharePercent`/`assign`/`buyHouse`/`reset`.
- **Do-not-touch list**: `rng.ts`, `save/migrate.ts`, `save/storage.ts`, `settleGenerators` /
  `settleLabs` / village settlement inside power.ts, research effects + `CoalResearchPanel`
  (FR-013), village behavior (FR-014), resolver/stages (none exist on this build), any sell /
  market surface (none exist — FR-006; do not add one).

## §9. Determinism & test contract (FR-018; CI-only per owner policy)

Seeded states reproduce exact outcomes; elapsed is an INPUT everywhere; no wall-clock or
`Math.random()` under `src/engine/`. Suites UPDATED (not parallel-added — research R10),
fixtures pattern (`fresh`/`withFuel`/`withCount`/`withDrills` + `staffAll` → `totalDrillsOwned`)
preserved:

- **`tests/unit/mining/drills.test.ts`** — fleet rationing: coal-first order under short power
  (coal fleet takes its share before iron/copper/gold — US1 scenario 5 / decision 5); three
  fleets running with power + miners → all stocks grow simultaneously at authored rates (US1
  scenario 3); global miner pool caps total running (decision 7); per-fleet prices exactly
  10 / 25 / 40 / 60 (k=0), growth steps exact; purchases deduct exactly, affordable at
  equality, same-reference rejects (unknown oreId, below price); per-fleet stop reasons in the
  R4 order (starved / unstaffed / diverted / power-short — SC-004, US1 scenario 2); auto-restart
  (starved → tap coal → settle → fleets resume, no per-fleet action — the 063 recovery-loop
  case extended to fleets); legacy-isolation probes (`rng.counter`, untouched state).
- **`tests/unit/mining/power.test.ts`** — `applyTap` target cases (US2): default coal
  byte-identical (scenario 1); switched target rises, coal unmoved (scenario 2); always
  succeeds, `rng.counter` unchanged, nothing negative (scenario 3); `setTapTarget` validation
  (unknown ore → same reference; no-op on same value); fuel-critical invariant: coal 0 →
  every fleet stopped, restoring coal resumes (SC-004 engine side).
- **`tests/unit/mining/save.storage.test.ts`** — SC-005: a v21-shaped legacy save (scalar
  `drillCount`, coal-only inventory) loads losslessly — scalar maps to the coal fleet, missing
  iron/copper/gold keys seed ZERO + warn, `tapOreId` defaults coal, no throw, no progress lost;
  new-field round-trip (serialize→deserialize preserves `drillCounts` + `tapOreId`); malformed
  `drillCounts`/`tapOreId` degrade with warns, never throw; offline: fleets settle inside the
  unchanged 8 h cap (FR-010 — the existing cap describes stay green).
- **`tests/unit/content/mining-content.test.ts`** — uniqueness rule (duplicate `digsOreId`
  rejected), :202 message fix, corrupted-copy cases per the file's pattern.
- **`tests/unit/ui/PowerPanel.test.tsx`** — overview information content (FR-007/SC-002/SC-003):
  every channel's stock + rate renders; a stopped fleet renders its reason; NO selling control,
  market surface, or price display anywhere (SC-003); combat-regex smoke gate stays green
  (FR-016). Presentation is the `/frontend-design` gate's call — assert information, not layout.
- **Unchanged-system guarantee**: village suite (`village.test.ts`), labs suite, coal-research
  suite stay green unmodified except where a signature they call changed (§3 retirements —
  `coal-research.test.ts` asserts the override effect: update its drill expectations to the
  §6 starter-fleet scope).