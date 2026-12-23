# Contract: Offline Settlement Pass (067 Saving & Offline)

**Binding** — the implement step's spec for the settlement mechanic. Do not re-litigate without an
owner decision. Backing research: [R2](../research.md) (helper), [R3](../research.md) (load wiring),
[R4](../research.md) (live wiring), [R5](../research.md) (exhaustion), [R6](../research.md)
(equivalence). Spec: FR-002/003/005/008/009/010, US2, US3, SD1/SD2/SD4.

---

## §1 — The settlement pass (`settleProducers`)

ONE new exported pure helper in `src/engine/power.ts`. It is the "settlement pass" (spec Key
Entities): the EXISTING producer settle functions applied over a production window — the SAME rules,
not a copy of them (SD1 / FR-002 / Principle XI).

```ts
export function settleProducers(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  const windowMs = Math.min(elapsedMs, PRODUCER_OFFLINE_CAP_MS);
  const generatorsSettled = settleGenerators(state, content, windowMs);
  const drillsSettled = settleDrills(generatorsSettled, content, windowMs);
  return settleLabs(drillsSettled, content, windowMs);
}
```

**Contract clauses**:
1. **Reuse, never fork**: the helper adds NO arithmetic beyond `min(elapsedMs, cap)`. The three
   settle functions (`power.ts:46-67`, `:165-190`, `:297-315`) take ZERO diff; the split
   (`labSharePercent`), the floor rule, the rate seam (`rateOverrideValue`), prices, buys and every
   065/066 helper are untouched.
2. **Fan-out order is binding**: `settleGenerators → settleDrills → settleLabs` (the live order —
   `store.ts:501-503`). Generators run FIRST, so coal dug by drills in the same pass does NOT refuel
   the generators within that pass (§3).
3. **The cap is internal**: `windowMs = min(elapsedMs, PRODUCER_OFFLINE_CAP_MS)` lives HERE and
   nowhere else for producers (R2; the 061 "cap in one place" shape — `autoMiner.ts:219/307-313`).
   Callers pass the RAW elapsed; the helper caps.
4. **Pure + clock-free** (Constitution IV / FR-008): `elapsedMs` is a parameter; no `Date.now()`,
   no `Math.random()`, no I/O under `engine/`. `Math.min` on two bounded native integers is not
   engine randomness. `state.rng` is never touched.
5. **Same-reference no-ops inherited**: each settle function returns the input reference on
   `elapsedMs <= 0`, `count <= 0`, or a zero-effect path (`power.ts:54/59/173/177/305/308`). A
   zero/negative window, no producers owned, or a starved state flows through unchanged — the pass
   "adds nothing" (spec Edge Cases).
6. **Decimal throughout** (FR-009 / Constitution III): coal, burn demand, dug coal and science gain
   are `Decimal` via `src/lib/decimal.ts`; counts and the slider are bounded native integers (R9).

## §2 — Load-chain wiring (`loadGame`)

`src/engine/save/storage.ts:38-75`. ONE capped producer pass AFTER the existing furnace settle, then
consume the clock (SD2 / FR-004 / R3).

```ts
const furnaceDone = settleFurnace(settled, content, nowMs);   // EXISTING settle, unchanged
const awayMs = nowMs - furnaceDone.lastTick;                   // the away window (derived)
const produced = settleProducers(furnaceDone, content, awayMs); // capped inside (the helper)
return { ...produced, lastTick: nowMs };                        // consume the clock (no double credit)
```

**Contract clauses**:
1. **Placement**: the producer pass is LAST (after `settleMarket` → per-miner `offlineCatchUpMiner`
   → `settleFurnace`), mirroring the live fan-out (producers last — `store.ts:496-503`). The three
   EXISTING load settles take ZERO diff.
2. **Clock consumption is binding**: `lastTick` advances to `nowMs` (the load moment) so the first
   live tick computes `elapsed ≈ 1 frame` and adds NOTHING producer-side (SC-004 — the 061
   "no double pay" lesson). Production is capped (inside the helper) while the clock consumes the
   FULL away elapsed.
3. **The away window derives from the EXISTING `lastTick`** (`nowMs − lastTick`); NO new clock, NO
   new anchor (SD5 / R3). `settleFurnace` does not touch `lastTick`, so `furnaceDone.lastTick ===`
   the deserialized saved value.
4. **The no-save path is untouched** (US2 scenario 5): `raw === null` returns
   `createInitialMiningState(content, nowMs)` (which seeds `lastTick: nowMs` — `state.ts:124`); no
   settlement runs. The producer pass executes ONLY on the has-save path.
5. **Never-throws inherited** (FR-010 / Constitution V): the pass runs inside `loadGame`'s
   try/catch (`storage.ts:39/71-74`). A malformed/absent power slice degrades to authored defaults
   in `deserialize` (`parsePower` — `schema.ts:494-590`), then the pass settles whatever the seeded
   state says; `loadGame` never throws to the UI.
6. **`importSave` keeps its shipped shape** (SD2 / Flag 2): `storage.ts:151-160` (market + furnace
   only, no producer pass, no miner catch-up — the legacy asymmetry) takes ZERO diff. The live cap
   (§3) makes the first settle after an import safe, so the observable done-when holds on every path
   with no import-path settlement code.

## §3 — Live fan-out guard (`store.ts` tick)

`src/state/store.ts:475-504`. The inline three-call producer chain routes through the helper (R4).

```ts
const elapsedMs = action.nowMs - state.lastTick;        // EXISTING (:478), unchanged
let next = { ...state, lastTick: action.nowMs };        // EXISTING (:479), FULL consumption, unchanged
// ... miner fan-out + settleFurnace (EXISTING, unchanged) ...
const furnaceSettled = settleFurnace(next, content, action.nowMs);   // EXISTING
return settleProducers(furnaceSettled, content, elapsedMs);          // CHANGED: was the inline 3 calls
```

**Contract clauses**:
1. **The cap bites here too** (FR-004 / US3): a hidden-tab/sleeping-device gap (one giant `tick` on
   resume) credits at most `PRODUCER_OFFLINE_CAP_MS` while `lastTick` consumes the FULL elapsed
   (`:479` unchanged). The 061 robot precedent ("the SAME uniform cap guard applies here" —
   `autoMiner.ts:254-256`) extended to the producers.
2. **Semantically neutral for ≤ 8 h windows**: `settleProducers` runs the same three settles with
   `windowMs = elapsedMs` (the cap does not bite) → byte-identical to the prior inline chain. A
   fresh session's first ticks (tiny elapsed) are unaffected; only > 8 h windows change (capped —
   the intended fix). The smoke tick-path baseline arithmetic holds (R9).
3. **Clock consumption unchanged**: `lastTick: action.nowMs` (`:479`) already consumes the full
   elapsed — the row does NOT touch it. The helper caps PRODUCTION only; the clock is the caller's.
4. **Import**: add `settleProducers` to the existing `../engine/power` import (`store.ts:45-55`).
   `settleGenerators`/`settleDrills`/`settleLabs` may be dropped from that import IF no other case
   uses them (the implement step verifies — they are used only in the `tick` fan-out today).
5. **All other actions take ZERO diff**: `swing`/`sellAll`/`buyGenerator`/`buyDrill`/`buyLab`/
   `setLabSharePercent`/`buyCoalResearch`/`buyAutoMiner`/`reset`/etc. are untouched.

## §4 — Fuel-exhaustion semantics (single-window, reused — SD4 / FR-003 / R5)

When coal exhausts inside the window, the engine's EXISTING semantics decide the boundary — NO new
branch, NO fine-grained replay:

1. **Generators burn the remainder and starve**: `settleGenerators` clamps demand to the balance
   (`power.ts:55-59`: `burned = min(demand, max(balance, 0))`) — coal NEVER negative; a settle that
   cannot cover demand burns all of it and reports starved (062 clamp, continuous — no cliff).
2. **Drills/labs stop for the post-exhaustion remainder**: after the burn, `isGeneratorStarved`
   (`power.ts:89-95`) is TRUE (balance ≤ 0) → `powerMadePerSec` = ZERO (`:110-113`) →
   `drillPower`/`labPower` = 0 → `capacity` = 0 → `running` = 0 → `settleDrills`/`settleLabs`
   return the SAME reference (no production). This is 063's post-burn read, locked by
   `drills.test.ts:132`.
3. **Dug coal does not refuel within the same pass**: the fan-out order is generators-FIRST (§1.2),
   mirroring the live chain — coal the drills dig during the window is NOT generator fuel for that
   window's generator pass.
4. **Boundary instant**: "starved at the boundary" and "fueled to the boundary" are identical at the
   instant (the existing clamp decides it — spec Edge Cases). "Coal exhausts exactly at the window
   end" needs no new branch.

The pass simply runs the three functions over the window; the exhaustion falls out of their shipped
arithmetic. A boundary-exact piecewise offline model is EXPLICITLY NOT built (SD1/Flag 4 — a new
formula for a boundary the live engine does not model at sub-window granularity).

## §5 — Equivalence requirements (FR-005 / SC-002 / R6)

| Window shape | Required property | Proof shape |
|--------------|-------------------|-------------|
| Constant-rate (fuel-sufficient), ≤ 8 h | byte-identity to chunked step-by-step replay | 4-h load pass == eight 30-min fan-out chunks, Decimal `.toString()` equal (the SC-008 pattern extended — `save.storage.test.ts:59`) |
| > 8 h (cap bites) | credits EXACTLY 8 h per producer | burn/dig/science each pinned to their 8-h totals (NOT compared to an uncapped 10-h replay — that differs by design, the done-when's "no more than 8 hours") |
| Exhaustion (coal runs out mid-window) | the engine's single-window semantics (§4) | generators starve, drills/labs zero for the remainder, coal exactly 0 — never negative |

The settle functions are LINEAR in `elapsedMs` for constant-rate windows (demand/dig/gain ∝ elapsed;
`running` is elapsed-independent), so a chunked sum equals the single-window value when `running` is
constant (fuel-sufficient ⟹ not starved throughout). Test values are chosen so the Decimal
arithmetic is EXACT (clean integers — the `drills.test.ts:119` "ten 1-s windows" precedent). At
exhaustion boundaries or fractional rates the identity is NOT required (the spec binds it only for
constant-rate windows).

## §6 — Test contract (US2 / US3 → `save.storage.test.ts`, extended)

New `describe` blocks + a new producer-state fixture builder (the existing `buildSavedV6` + the two
market tests `:48`/`:59` stay UNMODIFIED — legacy isolation, FR-007):

1. **4-h equivalence (SC-002)**: fueled generators + drills + labs at a slider split p; `loadGame`
   at `nowMs = lastTick + 4 h`; coal/dig/science equal the same window stepped through the fan-out
   in eight 30-min chunks (`.toString()` byte-identity).
2. **Split applies offline (US2 scenario 2)**: the persisted `labSharePercent` drives the
   drills/labs allocation over the away window (p = 0 → drills the whole supply; p = 100 → labs).
3. **Exhaustion (SC-003)**: coal stock < the window's burn demand → generators burn the whole stock
   and starve, Made/s reads zero, drills/labs produce nothing for the remainder, coal exactly 0.
4. **10-h cap (SC-002b)**: a 10-h away window credits exactly 8 h of burn/dig/science per producer.
5. **No-double-credit after load (SC-004)**: after `loadGame` of a save older than the cap, the
   first `tick` with a near-zero elapsed changes NO producer value (the clock was consumed at load).
6. **Hidden-tab gap (US3 scenario 1 / SC-004)**: one `tick` with a 10-h elapsed credits exactly 8 h
   and `lastTick` advanced by the FULL elapsed (the 061 clock-consumption semantics).
7. **Fresh-boot inert (US2 scenario 5)**: a never-saved game loads with no settlement, the starter
   state seeded exactly as today (the no-save path untouched).
8. **Legacy isolation (US3 scenario 3 / SC-007)**: the robot fill + market catch-up over the same
   10-h load are byte-identical to pre-row behavior (the storage SC-008 test unmodified;
   `autoMiner.ts` zero diff).

Fixture shape (the repo convention — spec Assumptions): windows are PARAMETERS to the settle
functions (the engine is clock-free); the load tests write `toEnvelope(state, nowMs)` to
`localStorage` under `SAVE_KEY` and call the real `loadGame` (the SC-008 shape); `beforeEach`
`localStorage.clear()`; deterministic seeded values.