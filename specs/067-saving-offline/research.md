# Phase 0 Research: Saving & Offline (MVP Step 6 — coal era)

**Feature**: 067 Saving & offline · **Branch**: `coal-era` · **Date**: 2026-12-23
**Spec**: [spec.md](./spec.md) (commit `b2e26f0`) · **Constitution**: v3.1.0 (Principles I–XIII)

The spec carried NO `[NEEDS CLARIFICATION]` markers (NO QUESTIONS RULE). This research resolves the
IMPLEMENTATION unknowns the spec leaves to the plan step — where the cap constant lives, how the
settlement pass is orchestrated and wired, how the clock is consumed, how equivalence is proven,
and how the stale-test audit is pre-verdicted. Every decision is verified against the shipped code
on `coal-era` @ `4007143` (the 066 squash merge) / `b2e26f0` (the spec commit); anchors were
re-checked, not trusted from line numbers alone.

The five ADOPTED scope decisions (spec "Scope decisions" 1–7, flagged 1–5) are binding inputs,
restated here as verified facts:

- **SD1** — offline settlement REUSES the live settle functions; no separate offline formula.
- **SD2** — the load chain settles away time + consumes `lastTick`; the live fan-out carries the
  same 8 h guard; `importSave` keeps its shipped shape.
- **SD3** — the 8 h cap value is MIRRORED in one new non-legacy constant; `autoMiner.ts` untouched.
- **SD4** — fuel-exhaustion boundaries follow the engine's single-window semantics (063 post-burn
  read), not a boundary-exact piecewise model.
- **SD5** — ZERO new persisted state; schema stays v20; no migration.

---

## R1 — Where the cap constant lives, its name, and the upgrade path

**Decision**: define `export const PRODUCER_OFFLINE_CAP_MS = 8 * 3600 * 1000;` in
`src/engine/power.ts`. It is value-identical to the legacy `OFFLINE_CAP_MS` (`autoMiner.ts:23`)
but is a SEPARATE definition — `autoMiner.ts` is never imported for it and never edited.

**Rationale**:
- `power.ts` is the power engine module and the natural home for a producer-settlement concern;
  it is NOT on the do-not-touch list (`autoMiner.ts`, resolver/stages, shafts/veins/backpacks,
  `migrate.ts`) and is an active extension point (066 added `totalPowerCapacity`/`villageView`
  there). Both consumer modules already import from it: `store.ts:45-55` imports the three settle
  functions; `storage.ts` will add the helper import.
- SD3 / Flag 3 bind the mirroring: the do-not-touch list is ABSOLUTE, so the new settlement cannot
  export or import `OFFLINE_CAP_MS` from `autoMiner.ts`. A single new definition on the new side
  is the minimum the list forces.
- Ponytail rung 1: a NEW module (`offline.ts`) for one constant + one helper is over-abstraction —
  fewest files win; `power.ts` already exists and already owns the settle functions.

**Alternatives considered**:
- *Hoist `OFFLINE_CAP_MS` to a shared module and import it in both `autoMiner.ts` and `power.ts`*
  — REJECTED: editing `autoMiner.ts` violates the absolute do-not-touch list (SD3/Flag 3: "the list
  wins over DRY here"). Recorded as the MERGE-TIME upgrade path: when the coal-era-to-main
  reconciliation allows touching `autoMiner.ts`, hoist the constant to a shared module and have
  both the robot fill core and `settleProducers` import it, deleting the mirror.
- *Put the constant in `schema.ts` or `state.ts`* — REJECTED: those are persistence/store layers;
  the cap is a producer-settlement concern and `power.ts` owns the settlement. They also take zero
  diff (FR-006).
- *Put it in `content/mining.ts` (tuning)* — REJECTED: the cap is an engine/persistence constant,
  not authored content; `content/` takes zero diff (Principle II — no new content).

**Documentation note (FR-012 — no code comments)**: the constant carries NO code comment. The
"mirrors the legacy `OFFLINE_CAP_MS`" fact is recorded HERE (research) and in
[contracts/cap-guard.md](./contracts/cap-guard.md); the name `PRODUCER_OFFLINE_CAP_MS` is
self-documenting. A `ponytail:` comment naming the ceiling + upgrade path is also NOT added — the
mirror is a deliberate, owner-adopted choice (SD3), not a deferred shortcut, and the upgrade path
lives in this research + the Feature Ledger decision log, per the spec's Flag 3.

## R2 — Settlement orchestration: the `settleProducers` helper

**Decision**: add ONE exported pure helper to `power.ts`:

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

It applies the cap INTERNALLY (`windowMs = min(elapsedMs, PRODUCER_OFFLINE_CAP_MS)`) and runs the
THREE shipped settle functions in live fan-out order, threading state. It adds NO arithmetic of its
own beyond the `min` — the settlement rules live in the settle functions, which are reused (SD1).

**Rationale**:
- The fan-out order (`settleGenerators → settleDrills → settleLabs`) is a BINDING invariant (SD1:
  "in the live order"; FR-002). A single definition eliminates drift risk across the TWO call sites
  (load pass + live fan-out) — duplicating a binding order in two places is exactly the failure
  class the ledger warns about.
- It matches the spec's Key Entity "Settlement pass (behavior): the existing producer settle
  functions applied once over the production window … the SAME rules, not a copy of them."
- The cap-inside-helper shape mirrors the 061 robot precedent EXACTLY: `advanceRobotMiner`
  (`autoMiner.ts:219`) holds the single `windowMs = Math.min(elapsedMs, OFFLINE_CAP_MS)`, and both
  `tickMiner` (online) and `offlineCatchUpMiner` (offline) delegate to it — "the 8-h cap lives in
  exactly ONE place" (`autoMiner.ts:307-313`). One helper = one cap location for producers.
- Both call sites become one-liners (R3/R4), keeping `storage.ts` clean (one import + one call
  instead of four imports + three calls).

**Alternatives considered**:
- *Inline the three calls at both call sites (no helper)* — REJECTED: duplicates the binding
  fan-out order (drift risk); more imports in `storage.ts`. Viable but not DRY.
- *A helper WITHOUT the internal cap (callers pass a pre-capped window)* — REJECTED: the cap would
  then be duplicated at two call sites, against the 061 "one place" lesson. The helper owns the cap.
- *A helper that also consumes the clock* — REJECTED: clock consumption differs per path (load
  advances `lastTick` to `nowMs`; live already does at `store.ts:479`) and is the CALLER's job, not
  the settlement's. The helper is pure settlement over a window.

**Purity (Constitution IV)**: `settleProducers` reads no wall clock — `elapsedMs` is a parameter;
`Math.min` on two bounded native integers is not engine randomness. It is byte-deterministic and
unit-testable with explicit window parameters (the repo fixture shape).

## R3 — Load-chain wiring: the away pass + clock consumption

**Decision**: in `loadGame` (`storage.ts:38-75`), AFTER the existing furnace settle and BEFORE the
`return`, insert the producer pass and consume the clock:

```ts
const furnaceDone = settleFurnace(settled, content, nowMs);
const awayMs = nowMs - furnaceDone.lastTick;
const produced = settleProducers(furnaceDone, content, awayMs);
return { ...produced, lastTick: nowMs };
```

(`settled` is the post-miner-catch-up state; `settleFurnace` does not touch `lastTick`, so
`furnaceDone.lastTick === settled.lastTick ===` the deserialized saved value.)

**Rationale**:
- SD2 / FR-004: "the load chain MUST consume `lastTick` when it settles the away window so the
  first live tick cannot re-credit." The away window `nowMs − lastTick` is the elapsed between the
  persisted tick anchor and the load moment (the spec's "Away window" Key Entity).
- The producer pass is LAST (after market/miner/furnace), mirroring the live fan-out order
  (producers are last there too — `store.ts:496-503`). Ordering is immaterial for correctness (the
  producer window is independent of the miner/furnace/market clocks) but consistency aids review.
- The clock consumption (`lastTick: nowMs`) is the 061 full-clock semantics: production is capped
  (inside the helper) while the clock advances by the FULL away elapsed — so the first live tick
  computes `elapsed ≈ 1 frame` and adds nothing (SC-004).
- The no-save path (`raw === null` → `createInitialMiningState(content, nowMs)`, which seeds
  `lastTick: nowMs` — `state.ts:124`) is UNCHANGED (US2 scenario 5: a fresh game runs no settlement).
  The producer pass runs ONLY on the has-save path.
- `loadGame`'s try/catch never-throws boundary (`storage.ts:39/71-74`) is inherited by the new pass
  (FR-010): a malformed/absent power slice degrades to authored defaults in `deserialize`
  (`parsePower`), then the pass settles whatever the seeded state says.

**Alternatives considered**:
- *Settle producers BEFORE the furnace* — REJECTED: the live fan-out order is producers-last;
  consistency. (Correctness is order-independent — the windows are disjoint.)
- *Consume `lastTick` but do NOT settle at load (cap only at the first live tick)* — REJECTED
  (Flag 2 alternative A): the ledger names the offline path as the cap's owner ("the offline path
  owns the cap end-to-end"), and the legacy pattern settles at load (market/miner/furnace all do).
  Settling only at the first tick would credit the away window on the live path's first frame —
  observable but inconsistent with the legacy shape, and it would make the load pass's
  `awayMs` computation moot.
- *Add a producer pass to `importSave` too* — REJECTED (Flag 2 alternative B): `importSave`
  (`storage.ts:151-160`) keeps its shipped shape (market + furnace only, no miner catch-up — the
  legacy asymmetry). The live cap (R4) makes the first settle after an import safe, so the
  observable done-when holds on every path with no import-path change (SD2).

## R4 — Live fan-out guard

**Decision**: in the `tick` case (`store.ts:475-504`), replace the inline three-call producer chain
with ONE helper call:

```ts
const furnaceSettled = settleFurnace(next, content, action.nowMs);
return settleProducers(furnaceSettled, content, elapsedMs);
```

`elapsedMs = action.nowMs − state.lastTick` (`store.ts:478`) and `lastTick: action.nowMs`
(`store.ts:479`, FULL clock consumption) are UNCHANGED. The helper caps the production window
internally (R2). Add `settleProducers` to the existing `../engine/power` import (`store.ts:45-55`);
`settleGenerators`/`settleDrills`/`settleLabs` may be dropped from that import if no other case
uses them (the implement step verifies — they are used only in the `tick` fan-out).

**Rationale**:
- FR-004 / US3: a hidden-tab/sleeping-device gap inside a session (rAF stalls, one giant `tick` on
  resume) must credit at most 8 hours while the clock consumes the full elapsed — the 061 robot
  precedent ("the SAME uniform cap guard applies here", `autoMiner.ts:254-256`) extended to the
  producers.
- The refactor is SEMANTICALLY NEUTRAL for ≤ 8 h windows: `settleProducers` runs the same three
  settles with `windowMs = elapsedMs` (the cap does not bite) → byte-identical to the inline chain.
  Only > 8 h windows change (capped — the intended fix). A fresh session's first ticks (tiny
  elapsed) are unaffected, so the smoke test's tick-path baseline arithmetic holds (R9).
- Routing through the helper keeps the fan-out DRY with the load pass (one settlement definition —
  R2) and makes the live cap implicit-but-single (the 061 "one place" shape).

**Alternatives considered**:
- *Keep the inline three calls, wrap each argument in `Math.min(elapsedMs, CAP)`* — REJECTED:
  duplicates the cap + order across the helper's two consumers; the helper is DRY-er and matches
  the 061 single-core shape. (Minimal-churn alternative if the implement step prefers not to
  refactor the fan-out structure — recorded, but the helper is the planned shape.)
- *Cap inside each settle function* — REJECTED: the settle functions are reused unchanged (FR-002 /
  SD1) and are also called by per-field suites; adding a cap inside them would change their
  contract and risk the 062–066 suites. The cap belongs to the settlement PASS, not the primitives.

## R5 — Fuel-exhaustion semantics (single-window, reused)

**Decision**: adopt the engine's EXISTING single-window semantics for a window whose coal stock
runs out mid-way — NO new branch, NO fine-grained replay. When coal exhausts inside the away
window:
1. `settleGenerators` burns the remainder and starves — demand is clamped to the balance
   (`power.ts:55-59`: `burned = min(demand, max(balance, 0))`; coal NEVER negative, 062 clamp).
2. `settleDrills` / `settleLabs` then read `powerMadePerSec` = ZERO, because `isGeneratorStarved`
   (`power.ts:89-95`) is now TRUE (the post-burn balance is ≤ 0) → `drillPower`/`labPower` = 0 →
   `capacity` = 0 → `running` = 0 → both return the SAME reference (no production for the
   post-exhaustion remainder). This is 063's post-burn read, locked by `drills.test.ts:132`.
3. Coal the drills dig during the window does NOT become generator fuel within the SAME pass —
   the fan-out order is generators-FIRST (`store.ts:501-503`, `settleProducers` R2), mirroring the
   live chain.

**Rationale**: SD4 / FR-003 bind the boundary behavior to the engine's own window semantics. The
fan-out threading (`generatorsSettled → drillsSettled → labsSettled`) makes the post-burn read
happen AUTOMATICALLY — each function sees the prior function's output. Inventing a boundary-exact
offline model would be a new formula (SD1 rejects it) for a boundary the live engine itself does not
model at sub-window granularity. This is reused behavior, not new code: `settleProducers` simply
runs the three functions over the window, and the exhaustion falls out of their shipped arithmetic.

**Verification**: `drills.test.ts:132-140` ("a single window that burns the whole stock stops the
drills in that window") proves the post-burn read for the 063 two-function chain; the 067 producer
test extends it to the three-function chain (labs also stop). The spec's Edge Cases ("coal exhausts
exactly at the window end", "starved at load time") are covered by the existing clamp + no-op
semantics (`elapsedMs <= 0` / `balance <= 0` → same reference) — no new branch.

## R6 — Equivalence proof strategy

**Decision**: byte-identity to step-by-step replay is required and proven ONLY for CONSTANT-RATE
(fuel-sufficient) windows, by extending the SC-008 market pattern (`save.storage.test.ts:59`) to
the producers:
- A 4-hour away window with fueled producers, settled in ONE load pass, equals the same window
  stepped through the fan-out in eight 30-minute chunks — compared via Decimal `.toString()`.
- A 10-hour window credits EXACTLY 8 hours per producer (burn, dig, science each pinned to their
  8-hour totals) — the cap bites; it is NOT compared to an uncapped 10-hour replay (which differs
  by design — that is the done-when's "no more than 8 hours").
- An exhaustion window follows the single-window semantics (R5), not byte-identity with fine-grained
  replay.

**Rationale**:
- The settle functions are LINEAR in `elapsedMs` for constant-rate windows: generator demand =
  `count × burnPerSec × elapsed/1000` (`power.ts:55`); drill dig = `running × digPerSec ×
  elapsed/1000` (`power.ts:178-181`); lab gain = `running × sciencePerSec × elapsed/1000`
  (`power.ts:309`). The `running` counts are derived from `powerMadePerSec`, which is
  elapsed-INDEPENDENT (it reads counts + the rate seam, not time). So a chunked sum equals the
  single-window value WHEN `running` is constant across chunks.
- `running` is constant across chunks in a fuel-sufficient window: coal stays > 0 throughout
  (fuel-sufficient ⟹ `isGeneratorStarved` false at every drill/lab call ⟹ `powerMadePerSec`
  constant ⟹ `running` constant). The final coal = `initial − burn(total) + dug(total)` and science
  = `initial + gain(total)` — identical whether computed in one pass or eight (the 063
  `drills.test.ts:119` "ten 1-s windows totalling 10_000 ms" precedent proves this for the
  two-function chain).
- Test values are chosen so the Decimal arithmetic is EXACT (clean integers — the market SC-008 and
  063 precedents). At exhaustion boundaries or with fractional rates, chunked-sum and single-window
  can differ in the last Decimal place; the spec binds equivalence only for constant-rate windows,
  so the test avoids those values for the identity assertion.

**Alternatives considered**:
- *A boundary-exact piecewise offline model* — REJECTED (SD1/Flag 4): a new formula for a boundary
  the live engine does not model.
- *Requiring byte-identity for > 8 h windows* — REJECTED: the cap makes them intentionally differ
  from an uncapped replay; the assertion is the pinned 8-hour total (SC-002b).

## R7 — Zero new persisted state (the 066 precedent taken further)

**Decision**: confirmed — the row adds ZERO new persisted state. The away window derives from the
EXISTING `lastTick`; the cap is a module constant; starvation, stopped counts and the split are
already DERIVED (`power.ts`). No new `PowerState` field, no schema-version change (stays **v20**,
`schema.ts:42`), no migration, no `parsePower`/`serialize` diffs, no new store actions. The only
clock-facing change is CONSUMING `lastTick` at load — a field already persisted
(`schema.ts:753` serialize / `:764` deserialize).

**Rationale**: SD5 / FR-006 / SC-006. Verified against the shipped code:
- `serialize` (`schema.ts:736-746`) maps EVERY power field explicitly (generatorCount, drillCount,
  labCount, science as a string, labSharePercent, researchedIds) — no Decimal leak, no missing
  field. `deserialize` (`:758-766`) restores them; `parsePower` (`:494-590`) degrades gracefully.
- `lastTick` (`model.ts:241`) is the producer clock the live fan-out already owns
  (`store.ts:478`); the furnace/miner/market clocks are separate (`lastTickMs`, `lastSwingMs`,
  batch clocks) and untouched.
- The settlement's coal arithmetic has NO sell interaction to model — coal is fuel-bound and never
  sold (owner decision; `fuel-bound-sell.test.ts`), so no new persistence path arises.

**Consequence**: the save-migration suites (`save-migration-v7..v20`, `migrate.v4tov5/v5tov6`) take
ZERO diff by construction (`migrate.ts` is do-not-touch; no migration ships). `CURRENT_SAVE_VERSION`
stays 20. The migration decision stays DEFERRED to merge time (sandbox rule — fresh `SAVE_KEY`,
cloud save off). [data-model.md](./data-model.md) records the full field → mapping → proof audit.

## R8 — The integrated round-trip fixture (inert clocks)

**Decision**: the FR-001 integrated round-trip test sets EVERY load-chain clock to `nowMs` so the
whole settle chain is INERT at zero elapsed, then asserts every FR-001 field is byte-identical
after `loadGame`:
- saved `lastTick = nowMs` → `awayMs = 0` → `settleProducers` no-ops (`elapsedMs <= 0` same-reference,
  `power.ts:54/173/305`); consumption `lastTick: nowMs` is a no-op (saved === nowMs).
- saved `market.lastTickMs = nowMs` → `settleMarket` advances 0 whole ticks (inert —
  `market.ts:50`).
- `ownedMiners = []` → no miner catch-up; no furnace batches → `settleFurnace` inert.
- `rng` is asserted identical — verified NOT mutated by any settle: `settleMarket` reads `rng.seed`
  to build an ephemeral seed string but does NOT advance `rng.counter` (`market.ts:23-25,60`); the
  producer settles are pure arithmetic (no RNG).
- `researchedIds` uses a REAL coal-research id (parsePower drops unknown ids — `schema.ts:571-573`).

**Rationale**: this ISOLATES save completeness (the serialize/deserialize identity — FR-001) from
offline settlement (FR-002/004, tested separately in US2/US3). At inert clocks the load chain is a
pure restore, so "closing and reopening loses nothing" is provable as field-by-field byte-identity.
The non-trivial away settlement + clock consumption is the offline tests' concern, not the
round-trip's.

**Nuance recorded (lastTick)**: FR-001 lists `lastTick` among the fields that survive. The load
chain CONSUMES it (advances to `nowMs`), so with `saved lastTick = nowMs` the identity holds
(`loaded.lastTick === nowMs === saved.lastTick`). The field's serialize/deserialize round-trip
(restore-then-consume) is separately proven by the `schema.ts:753/764` mapping and the per-field
SC-005 suites; the round-trip's inert-clock setup makes consumption a no-op so the assertion is
clean. A non-trivial saved `lastTick` is exercised by the offline tests (R3/SC-004), not here.

**Alternatives considered**:
- *Assert `lastTick` identity with a non-trivial saved value via `loadGame`* — REJECTED: `loadGame`
  consumes it by design (R3); that assertion belongs to the offline/no-double-credit tests.
- *Test pure save completeness via `deserialize(serialize(state))` only (no `loadGame`)* — REJECTED
  as the PRIMARY proof: the spec's US1 independent test names "written through the save envelope,
  `loadGame` it back"; the integrated cycle through `loadGame` is the done-when's "closing and
  reopening" shape. (The per-field SC-005 `serialize/deserialize` suites remain the fragmented
  baseline; the row ADDS the consolidated `loadGame` cycle.)

## R9 — Stale-test audit (pre-verdicted)

**Decision**: each named suite's expected verdict, with its why (verified against the shipped
files, not assumed):

| Suite | Verdict | Why |
|-------|---------|-----|
| `save.storage.test.ts` | EXTENDED (FR-014.a `:48` + SC-008 `:59` UNMODIFIED) | the row's integration home; its two existing market tests are legacy-isolation proofs and must pass byte-unchanged (FR-007) |
| `power.test.ts` (062) | ZERO diff | settle functions reused unchanged (FR-002); the generator round-trip + degradation (`:245-268`) stay green |
| `drills.test.ts` (063) | ZERO diff | settle functions unchanged; the post-burn read (`:132`) + SC-005 round-trip (`:247-290`) stay green |
| `labs.test.ts` (064) | ZERO diff | settle functions unchanged; the five-field round-trip (`:232`) stays green |
| `coal-research.test.ts` (065) | ZERO diff | `buyCoalResearch`/`coalResearchViews`/rate seam unchanged; the researchedIds round-trip + degradation (`:317-368`) stays green |
| `autoMiner.test.ts` | ZERO diff | `autoMiner.ts` untouched (FR-007); the robot cap + fill core are byte-unchanged |
| `save-migration-v7..v20`, `migrate.v4tov5/v5tov6` | ZERO diff | no migration ships (`migrate.ts` do-not-touch; FR-006); schema stays v20 |
| `village.test.ts`, `VillagePanel.test.tsx` (066) | ZERO diff | time-independent derivations; the settlement does not touch the village/views |
| `PowerPanel.test.tsx`, `CoalResearchPanel.test.tsx` | ZERO diff | no UI change (FR-011); the strip rows + research copy are untouched |
| `smoke/app.test.tsx` | RE-VERIFIED, no change expected | the tick-path baseline arithmetic holds for a fresh session (first ticks have tiny elapsed — the cap bites only above 8 h); the combat regex + buy-label uniqueness are untouched (no new copy) |

**Rationale**: FR-007 / SC-005 / SC-007 — legacy isolation. The ONLY sanctioned re-point is if the
implement step changes a settle-function signature or the tick fan-out's OBSERVABLE behavior for
≤ 8 h windows (none expected — R2/R4 are semantically neutral there). The spec's stale audit names
`save.storage.test.ts` as the extension point; this plan honors it (all 067 integration cases go
there in new `describe` blocks + a new producer-state fixture builder; the existing two tests are
untouched).

**Re-point trigger (recorded, not expected)**: if the implement step finds the fan-out refactor
(R4) changes an observable value a suite asserts (e.g. a smoke case with a > 8 h window — none
exists), that suite is re-pointed WITH its why recorded in the Feature Ledger decision log. No
re-point is planned.