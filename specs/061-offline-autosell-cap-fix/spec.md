# Feature Specification: Offline Auto-Sell Absence Pays Beyond the 8-Hour Cap

**Feature Branch**: `HOT5/061-offline-autosell-cap-fix`

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner decision (2026-12-23): fix the offline Auto-Sell 8-hour cap bug FIRST, on main (it affects the live game), full SDD flow. Bug verified against `origin/main` b15790a: with the 056 Auto-Sell prestige upgrade owned, an absence longer than the 8-hour offline cap pays out far more than 8 hours of production. Mechanism (all anchors verified in this branch): `offlineCatchUpMiner` (`src/engine/autoMiner.ts:273-284`) caps elapsed at `OFFLINE_CAP_MS` = 8 h (`:23`, `:280`) — correct on its own; `advanceRobotMiner` (`:179-220`) credits only `creditedMs = min(elapsed, time-to-fill)` (`:208-209`) and advances `lastSwingMs` by `creditedMs` only (`:218`), so when the backpack fills before 8 h (typical: crawler base capacity 50, fills in roughly half an hour) the clock ends up behind `nowMs` by the remainder; `maybeAutoSell` (`:231-252`, called at `:263` and `:283`) — with Auto-Sell owned and the backpack full — empties it via `sellMinerOre`, restoring full headroom (`:250-251`); `tickMiner` (`:254-264`) has **no cap** — the first online rAF tick (`src/ui/App.tsx:122` → `src/state/store.ts:530`) consumes the entire remainder as ordinary "online" elapsed, and every subsequent frame keeps filling + auto-selling until the clock catches up. Sole offline entry: `loadGame` loops `offlineCatchUpMiner` over owned miners (`src/engine/save/storage.ts:54-66`). No regression test covers the interaction: the 056 auto-sell test only asserts `tickMiner` sells a full backpack (`tests/unit/autoMiner.test.ts:590`); the offline-cap test (`:346`, "caps at 8 hours regardless of elapsed") never combines with Auto-Sell. Specify only — no code, no plan, no tasks in this step.

## Background

Idle production is capped by design: an absence is credited for at most 8 hours (`OFFLINE_CAP_MS`, shipped with 021; the 024 rework kept the cap on the shared continuous-fill core — "elapsed capped at 8 h", `autoMiner.ts:266-272` doc comment). The cap is the documented, intended offline semantics and the honest-numbers guarantee players rely on (Constitution VII).

056 added the Auto-Sell prestige upgrade: after an advance, when owned and the backpack is full, the whole backpack is sold at current market prices (`maybeAutoSell`). Auto-Sell interacts fatally with the cap, because it restores backpack headroom that the clock accounting assumes stays blocked:

- **With Auto-Sell OFF**, a capped absence is harmless: the catch-up fills the backpack once (credits at most one fill), the clock stops advancing at the fill point, and the first online tick sees zero headroom → `idle()` advances the clock with no production (`autoMiner.ts:206`, `:188`). Total ≤ one backpack. The cap holds.
- **With Auto-Sell ON**, the catch-up fills the backpack, sells it (headroom restored), and leaves the clock behind by the unconsumed remainder. The uncapped online `tickMiner` then consumes the remainder as ordinary online time: every frame fills a backpack and auto-sells it until the clock catches up to `nowMs`. Verified consequence: **total production for the absence equals `rate × R` for the full absence length R — the 8-hour cap never binds at all** (for R ≤ 8 h this coincidentally matches the cap; for R > 8 h the payout grows linearly with the absence). A 20-hour absence pays ~2.5× the designed maximum, drained within the first second after load (the backlog is consumed one fill-time per rAF frame).

### Player impact (live game)

This is live on `main` and affects player progress (Constitution V — sacred). Any player who owns Auto-Sell and closes the tab for more than 8 hours receives production for nearly the entire absence instead of the capped 8 hours: unbounded ore/credit inflation of the late-game economy, silently breaking the designed idle ceiling. The defect is code-not-matching-documented-intent (the 8-h cap is authored semantics), and the owner has directed a full SDD flow for the fix (roadmap row 061, Orca item 62).

### Root cause (4-step mechanism, verified against origin/main b15790a)

1. `offlineCatchUpMiner` caps elapsed at `OFFLINE_CAP_MS` (8 h) — correct on its own.
2. `advanceRobotMiner` credits only `creditedMs = min(elapsed, time-to-fill)` and advances `lastSwingMs` by `creditedMs` only. If the backpack fills before 8 h (typical: base capacity 50), the clock ends up behind `nowMs` by the remainder.
3. `maybeAutoSell` — with Auto-Sell owned and the backpack full — empties it, restoring headroom. (Without Auto-Sell the remainder is harmlessly idled away: headroom 0 → `idle()` advances the clock, produces nothing.)
4. `tickMiner` has no cap: the first online tick consumes the entire remainder as ordinary online elapsed, and every subsequent frame keeps filling + auto-selling until the clock catches up. Total production for the absence far exceeds 8 h.

The root cause is **clock accounting in the shared offline path**: the offline catch-up caps *production* but does not cap *clock consumption*, and Auto-Sell removes the blocked-headroom condition that otherwise idles the remainder away. `tickMiner` cannot distinguish "offline remainder" from "genuine online elapsed" — it only sees `nowMs − lastSwingMs`.

## Fix Direction (evaluated; recommendation)

The fix must go at the root cause in the shared offline path — one guard where all callers route through (today `loadGame` is the only caller of `offlineCatchUpMiner`; `src/engine/save/storage.ts:56`), not per-caller patches. Two candidate directions were evaluated:

### (a) The offline path owns the cap end-to-end — RECOMMENDED (with one refinement)

The offline catch-up consumes the entire absence against the miner's clock (`lastSwingMs` → `nowMs`) while crediting production for at most the capped window (`min(R, 8 h)` worth, with Auto-Sell cycling fill+sell inside the window; without Auto-Sell a single fill with excess cut). After the call, the first online tick sees only genuine online elapsed (~0) and adds nothing attributable to the absence.

**Refinement — the literal shorthand is insufficient and must not be implemented as written.** "Advance the clock by the full capped elapsed (8 h)" alone leaves the real-absence remainder `R − 8 h` behind the clock, which the uncapped `tickMiner` then pays out: a 20 h absence would still pay ≈ 12.5 h (verified numerically against the code paths above). The cap must bound **production**, not clock consumption: the clock advances by the **full real elapsed** while credits are bounded by the capped window.

Rationale for recommending (a):

1. **It removes the remainder at its source.** The bug exists because the offline path leaves the clock behind; consuming the full absence makes the online path correct by construction — no guard needed in `tickMiner`, no way for a future caller to re-introduce the leak.
2. **Smallest, root-cause diff.** One guard in the shared offline path; `tickMiner`, the rAF loop, the store, and the fill-rate model ("one rate formula, no fork" — 024 invariant) all stay untouched. No new state, no save migration, no hot-path change.
3. **Total production within the cap is preserved exactly** (FR-003): for R ≤ 8 h the fixed total equals today's total (`rate × R` with Auto-Sell; one fill without) — only the crediting moment shifts from the first online frames to load time, which is not observably different.
4. **Bounded work.** The capped-window credit is a closed-form Decimal computation (rate × window), satisfying the constitution's performance standard ("offline catch-up computed in O(1)/bounded steps, never by replaying every frame") — no per-cycle simulation loop is needed.

### (b) Bound `tickMiner`'s per-call elapsed — REJECTED

Any per-call elapsed bound L fails to bound the **total**: the backlog is drained across unbounded calls (each call still credits `min(elapsed, time-to-fill)`), so total production still exceeds the cap — merely slower in wall-clock terms. Making the bound effective would require `tickMiner` to know how much of its elapsed is offline remainder, i.e. new runtime/persisted state (load timestamp or a clock-deficit field) — a larger diff than (a), touching the per-frame hot path. It would also clamp **legitimate online elapsed** (e.g. background-tab rAF throttling gaps — page open, no offline load), changing online semantics the owner did not ask to change. Rejected.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — An absence longer than 8 h never pays more than 8 h with Auto-Sell on (Priority: P1)

A player owns the Auto-Sell upgrade and closes the game for more than 8 hours. On load, the offline catch-up credits at most 8 hours of the miner's production (sold for credits as it goes), and the first online tick after load adds nothing beyond that cap. No matter how long the absence (20 h, 3 days, a week), the payout plateaus at the 8-hour maximum.

**Why this priority**: This is the defect itself and the done-when of Orca item 62 — the live game's economy inflates without it being fixed.

**Independent Test**: Pure engine repro (seeded, no browser): own Auto-Sell, assign a robot, call `offlineCatchUpMiner` 20 h into the past, then `tickMiner` at load time and over subsequent frames; assert total credited production never exceeds the 8 h cap. Delivers the fix's core value on its own.

**Acceptance Scenarios**:

1. **Given** Auto-Sell owned and a robot assigned to a shaft, **When** `offlineCatchUpMiner` runs with an absence of 20 h, **Then** total credited production (backpack ore + credits sold during the call) corresponds to at most 8 h at the miner's fill rate.
2. **Given** the same state after the catch-up, **When** `tickMiner` runs at the load timestamp (and on subsequent frames), **Then** it credits nothing beyond the cap — the absence left no clock remainder for it to consume.
3. **Given** an absence of any length greater than 8 h (e.g. 20 h vs 72 h), **When** the load catch-up completes, **Then** the total credited production is the same capped amount — the payout plateaus at 8 h, it does not grow with the absence.
4. **Given** Auto-Sell owned and the backpack fills well before the cap (typical tier), **When** the capped window closes, **Then** every completed fill was sold (headroom restored, cycling continued inside the window) and any partial fill at the window edge remains in the backpack unsold.

---

### User Story 2 — Absences within the cap pay exactly what they pay today (Priority: P1)

A player returns after a short absence (≤ 8 h). The fix must not nerf or buff legitimate idle earnings: with Auto-Sell on, the total equals today's `rate × R`; with Auto-Sell off, it equals today's single-fill saturation with excess cut. Only the moment of crediting may shift (load-time catch-up instead of the first online frames) — totals are unchanged.

**Why this priority**: Player progress is sacred (Constitution V); a "fix" that silently reduces legitimate within-cap earnings would trade one economy bug for another.

**Independent Test**: Seeded repro with a 4 h absence, Auto-Sell on and off respectively: total credited production equals the pre-fix total for the same inputs; online ticks after load add nothing.

**Acceptance Scenarios**:

1. **Given** Auto-Sell owned and a 4 h absence, **When** the load catch-up and subsequent ticks complete, **Then** total credited production equals `rate × 4 h` — identical to today's total.
2. **Given** Auto-Sell NOT owned and a 4 h absence shorter than the fill time, **When** the catch-up completes, **Then** the backpack holds the proportional partial fill and the clock has consumed the absence (online ticks add nothing).
3. **Given** an absence shorter than the time-to-fill with Auto-Sell on, **When** the backpack never fills, **Then** no sale occurs and the partial fill stays in the backpack (existing saturation semantics).

---

### User Story 3 — Auto-Sell-off semantics and multi-miner loads are unchanged (Priority: P2)

Everything that works today keeps working: without Auto-Sell a capped absence fills one backpack and idles the rest; a backpack already full at absence start produces nothing and idles its clock; an unassigned robot produces nothing; several owned robots are each capped independently at the same load timestamp; clock regression / zero elapsed remains a no-op.

**Why this priority**: Regression coverage for invariants the owner did not ask to change (024 blocked-time and no-backlog semantics, 021 per-miner catch-up).

**Independent Test**: Seeded engine runs for each interaction case below, asserting production totals and clock post-conditions match the documented semantics.

**Acceptance Scenarios**:

1. **Given** Auto-Sell NOT owned and an absence of 20 h, **When** the catch-up completes, **Then** the backpack saturates at capacity (excess cut), the clock has consumed the absence, and online ticks credit nothing.
2. **Given** a robot whose backpack is already full at absence start (Auto-Sell off), **When** the catch-up runs, **Then** nothing is produced and the clock idle-advances through the absence (existing FR-005-style blocked semantics).
3. **Given** two owned robots with different tiers, **When** `loadGame`-style per-miner catch-up runs at one timestamp, **Then** each robot is capped independently (each ≤ its own 8 h production).
4. **Given** `nowMs ≤ lastSwingMs` (clock regression / zero elapsed), **When** either path runs, **Then** the same state references are returned and nothing happens (existing guards).

---

### Regression Test Plan

Pure engine tests (Vitest, seeded, no browser — the defect reproduces at the engine level, it "showed up in a test of the engine code, not in a browser"):

1. **Primary repro (done-when gate)**: Auto-Sell owned; `offlineCatchUpMiner` called 20 h into the past; then `tickMiner` at the load timestamp plus several subsequent frames. Assert: total credited production (ore value sold + remaining backpack) never exceeds the 8 h production bound, and the first online tick adds zero beyond the catch-up's credit.
2. **Backpack fills before the cap** (typical tier, fill time ≪ 8 h): covered by the primary repro — asserts cycling inside the window (fills sold, headroom restored) and the plateau at 8 h for a much longer absence (e.g. 72 h pays the same as 20 h).
3. **Auto-Sell emptying the backpack**: assert the sale happens through the existing pricing path and that headroom restoration is what previously leaked — post-fix, the restored headroom yields no production beyond the capped window.
4. **No Auto-Sell**: one-fill saturation with excess cut; online ticks after load add nothing (today's harmless path stays harmless).
5. **Within-cap preservation**: 4 h absence, Auto-Sell on and off — totals equal the pre-fix totals (story 2).
6. **Interaction guards**: full backpack at absence start (idle, no production); unassigned miner (idle); multiple miners at one timestamp (independent caps); clock regression / zero elapsed (same-reference no-op).

Test placement: extend the existing `offlineCatchUpMiner` / auto-sell describe blocks in `tests/unit/autoMiner.test.ts`, or a sibling file under `tests/unit/mining/` — the plan step decides. Tests run in CI only (repo rule); local gates are typecheck + lint.

### Edge Cases

- **Absence exactly at the cap (R = 8 h)**: no remainder exists; behavior identical to today (total = `rate × 8 h` with Auto-Sell).
- **Fill time longer than the cap (slow robot, huge backpack)**: today's total already exceeds the cap for R > 8 h (`rate × F`-bounded cycling); the fix caps it at `rate × 8 h` like every other case — production for the window is credited, the clock consumes the absence.
- **Window ends mid-fill (Auto-Sell on)**: the partial fill stays in the backpack unsold (headroom never hit zero at the window edge); the sale fires only on the next online fill, as today.
- **Auto-Sell bought mid-absence**: not possible (the player is offline); ownership is whatever the save says at load — the fix reads the same ownership the catch-up already reads (`autoMiner.ts:44`).
- **Market prices at load**: sales during the catch-up use the load-time settled market (existing `settleMarket`-then-catch-up ordering, `storage.ts:52-66`) — unchanged by the fix; the invariant is stated in production (ore) terms, and credit conversion follows existing sell semantics.
- **Clock regression / zero elapsed**: existing same-reference guards on both paths (`autoMiner.ts:260`, `:279`) — unchanged.
- **Save imported rather than loaded**: `importSave` does not run the miner catch-up at all (`storage.ts:151-160`) — a pre-existing gap, recorded under Open Questions; the default scope of 061 does not change it.
- **No new randomness**: robots draw no vein RNG (024); the fix adds no PRNG draws and no clock reads (Constitution IV).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: With Auto-Sell owned, the total production credited for an absence of any length — the load-time offline catch-up plus the online ticks that follow it — MUST NOT exceed the production of `OFFLINE_CAP_MS` (8 h) at that miner's fill rate. The payout MUST plateau at the cap for every absence longer than 8 h.
- **FR-002**: The offline catch-up path MUST own the cap end-to-end with ONE guard where all offline callers route through (no per-caller patches): it MUST credit production for at most the capped window and MUST consume the **full real elapsed** against the miner's clock, so the first online tick sees only genuine online elapsed. The cap bounds production, not clock consumption.
- **FR-003**: For absences ≤ 8 h, total credited production MUST equal today's behavior exactly (Auto-Sell on: `rate × R` with fill/sell cycling inside the window; Auto-Sell off: proportional partial fill). Moving the crediting moment from the first online frames to load time is permitted and is not observably different.
- **FR-004**: Auto-Sell-off semantics MUST be unchanged: single fill to capacity with excess cut (023 cut-excess), full-backpack-at-start idles the clock with no production (024 blocked semantics), no sales occur.
- **FR-005**: The online path MUST NOT change: `tickMiner` keeps its current uncapped handling of genuine online elapsed (including background-tab throttling gaps). The fix MUST NOT add per-call clamps to the hot path.
- **FR-006**: No save-schema change, no migration, no new persisted state — behavior-only fix (Constitution V). Existing saves MUST load with all values intact and zero warnings.
- **FR-007**: Determinism MUST hold (Constitution IV): no `Math.random()` / `Date.now()` in the engine; time remains an input; the regression repro is seeded and asserts exact outcomes.
- **FR-008**: All production, rate, capacity, and credit quantities MUST remain `Decimal` via the project wrapper (Constitution III).
- **FR-009**: The offline catch-up MUST remain computed in O(1)/bounded steps (constitution Performance standard) — the capped-window credit is closed-form, never a per-cycle simulation loop or frame replay.
- **FR-010**: The shared fill-core invariant MUST hold: production keeps routing through the same one rate formula (024 — "no fork"); the fix changes clock consumption and the credit window, not the rate model. No resolver fork, no combat code anywhere (Constitution XI).
- **FR-011**: No UI surface changes — the fix is engine/state-only, so the Principle XII frontend-design gate does not apply to it.
- **FR-012**: The 8 h cap value MUST stay as authored (`OFFLINE_CAP_MS`); this spec changes no balance numbers.

### Key Entities

- **Miner clock (`lastSwingMs`)**: per-robot timestamp of the last credited advance; the quantity the offline path consumes and the online path measures elapsed against. The bug is its under-advancement under Auto-Sell.
- **Fill rate**: per-channel ore-per-ms derivation from the shaft node profile × pickaxe (024/025) — unchanged; the cap bound is expressed in its terms.
- **Backpack capacity / headroom**: robot storage; Auto-Sell restores headroom by selling — the interaction that leaks the remainder.
- **Auto-Sell modifier**: 056 prestige-owned flag read by `automationModifiers` (`autoMiner.ts:44`) — unchanged.
- **Offline cap (`OFFLINE_CAP_MS`)**: the authored 8 h bound — the invariant this spec enforces.

#### Non-goals / Scope boundaries

- **Engine-only fix on `main`** — no changes to the coal-era branch systems (separate branch; untouched by this fix).
- **No save migration** (behavior-only fix; FR-006).
- **Robots and Auto-Sell stay on `main`** (owner decision 8, 2026-12-23) — the fix assumes they exist; no removal or rework.
- No balance retuning; no cap-value change; no online-semantics change (background-tab elapsed stays uncapped — it is online time, not the offline path).
- No UI changes, no new content data, no new dependencies.
- The `importSave` catch-up gap is out of scope by default (Open Questions Q1).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, item 62)**: A CI engine test proves that with Auto-Sell on, an absence longer than 8 h never pays out more than 8 h: `offlineCatchUpMiner` 20 h into the past followed by `tickMiner` at load credits total production ≤ the 8 h bound, and the first online tick adds nothing beyond the cap.
- **SC-002**: Within-cap absences (≤ 8 h) credit the same totals as the pre-fix build for identical seeded inputs, Auto-Sell on and off (0% regression in legitimate earnings).
- **SC-003**: The no-Auto-Sell repro keeps single-fill saturation with excess cut, and online ticks after load add zero production.
- **SC-004**: Plateau property: a 20 h absence and a 72 h absence credit the identical capped total with Auto-Sell on.
- **SC-005**: Every existing save loads after the fix with zero warnings and no migration step; the full CI suite (typecheck, lint, tests) is green on the fix commit.
- **SC-006**: The fix is merged into `main` (second half of the done-when).

## Constitution Check (v3.0.0 — as it exists on `main`)

Checked against `.specify/memory/constitution.md` on `origin/main` (v3.0.0, Principles I–XII; VIII retired 2026-12-17). The unmerged docs branch (`HOT5/roadmap-v2-docs`, v3.1.0, I–XIII) is NOT referenced as current.

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry (owner directed full flow for the fix); the defect is code-not-matching-documented-intent, and the intended behavior (≤ 8 h cap) is what the spec restates and enforces. |
| II. Data-Driven Content | ✅ | No new content, no authored data changes; the cap constant stays as-is; no engine fork. |
| III. Decimal Everywhere | ✅ | FR-008 — all production/rate/cap math stays `Decimal` via the wrapper. |
| IV. Deterministic Engine | ✅ | FR-007 — pure functions, time as input, no clock/RNG reads added; seeded repro asserts exact outcomes. |
| V. Save Compatibility | ✅ | FR-006 — no schema change, no migration; existing saves load identically. The fix stops future over-credit; it never claws back credits already earned (progress is sacred). |
| VI. Incremental Slices | ✅ | One engine change + tests; independently shippable and deployable (story 1 alone is the MVP fix; stories 2–3 are preservation coverage). |
| VII. Player-Respecting Design | ✅ | Restores the honest, documented idle ceiling; no dark patterns. The plateau (FR-001/SC-004) makes the cap honest and predictable. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture is no longer used; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle: this specify step runs on the orchestrator tier; the implement step routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | One guard in the shared offline path; shortest working diff; no new dependencies; direction (b) (bigger diff, hot path, new state) explicitly rejected. |
| XI. Composable Extraction | ✅ | FR-010 — the shared fill core and "one rate formula, no fork" invariant hold; the fix lives in the offline seam, not the resolver; no combat code. |
| XII. Frontend-Design Gate | ✅ | FR-011 — engine/state-only change, no visual/interactive surface; the gate's own scope clause excludes it. |

## Assumptions

- **Intended semantics**: "an absence pays at most 8 h" is the authored, documented behavior (021 cap; 024 doc comment "elapsed capped at 8 h"); the defect is Auto-Sell defeating it. The owner's 2026-12-23 decision mandates the full SDD flow for this fix regardless of the defect-vs-spec-update distinction (Constitution I).
- **Typical fill time ≪ cap**: crawler base capacity 50 at typical rates fills in roughly half an hour, so the remainder-leak path is the common case, not an edge; tests use a typical tier.
- **Crediting-moment shift is acceptable**: within-cap totals may be credited at load instead of across the first online frames; both land within the same load second and totals are identical (FR-003).
- **Invariant in production terms**: the cap bound is stated as ore production at the miner's fill rate; the credit conversion follows existing sell semantics (load-settled market prices), which the fix does not touch.
- **No balance changes**: the 8 h value, rates, capacities, and prices are untouched; any future retune is its own spec.

## Open Questions

- **Q1 (scope, default: out of 061)**: `importSave` does not run the miner offline catch-up at all (`src/engine/save/storage.ts:151-160` — it settles market + furnace but skips miners), so a save imported after a long absence still has its full gap consumed uncapped by the first online tick — the same overflow through a sibling entry. Default: leave as-is (pre-existing since 021, minimal diff); if the owner wants consistency, routing `importSave` through the same guarded offline path is a one-line follow-up. Raised for the coordinator/owner — no clarification markers block this spec.