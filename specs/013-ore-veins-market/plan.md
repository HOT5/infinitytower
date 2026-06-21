# Implementation Plan: Multi-Ore Veins & Periodic Market (Tier 1)

**Branch**: `013-ore-veins-market` | **Date**: 2026-06-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-ore-veins-market/spec.md`

## Summary

This is the **first Tier 1 slice** on top of the Tier 0 mining MVP (`012-mining-pivot`).
It cashes in the keyed-channel seam Constitution v2.0.0 Principle XI was designed for:
the MVP shipped one resource (`ore`) precisely so this spec can add more without
rewriting the engine.

Three reinforcing mechanics ship together (P1 → P2 → P3) so the loop is no longer
finite:

- **US1 (P1)** — every vein holds **≥ 2 ore channels**; one swing picks a channel
  weighted by current remaining and rolls the equipped pickaxe's range against that
  channel. Sell All converts every channel at its current per-channel price.
- **US2 (P2)** — when `Σremaining = 0`, the **next swing auto-regenerates** the vein
  with a fresh mix rolled from authored bounds (one PRNG draw per channel) and
  extracts on the new mix in the same atomic action. `regenCount` is persisted.
- **US3 (P3)** — a **periodic market** re-prices every channel every **30 real-time
  minutes** within authored `[sellPriceMin, sellPriceMax]`. Offline settlement is
  **O(1)** in elapsed time (final-tick prices computed by reseeding from
  `(rngSeed, finalTickCount, channelId, seedSalt)`, never replayed per tick).

**Implementation shape** (all three slices share these seams):

- **Engine** — one new pure stage prepended to `actionStages.swing`
  (`ensureRegen`); the existing `extract` stage upgraded in-place to be
  channel-aware (channel-pick weighted by remaining + per-channel clamp). One new
  pure module `src/engine/market.ts` with `settleMarket(state, content, nowMs)`.
  **The resolver shape itself is not edited** — only the stage list grows, the
  stages themselves change. This is the Principle XI seam working as designed.
- **Content** — `oreTypes: OreType[]` and per-`NodeTypeDef` `regenMix` and a
  `marketTuning: { tickIntervalMs, seedSalt }` field added in `src/content/mining.ts`.
  Three MVP ores authored (Copper / Tin / Iron Ore). **Zero new dependencies**.
- **State** — `site.remaining: Decimal` becomes `Record<oreTypeId, Decimal>`;
  `site.regenCount: number` added; `mine.inventory: { ore: Decimal }` becomes
  `Record<oreTypeId, Decimal>`; new top-level `market: MarketState`.
- **Save** — bump `CURRENT_SAVE_VERSION` **5 → 6**; new `migrateV5toV6` lifts the
  single-channel `inventory.ore` and `site.remaining` into the **first authored
  `OreType.id`** slot, zero-inits other channels, seeds `market` from the saved RNG
  state and `savedAt`. v1–v4 still chain-collapse to v5 then v5→v6 in two walker
  steps. **This migration is preserving** (Principle V "never lose progress" applies
  fully — the 012 hard-reset re-scoping was a one-time pivot exception).
- **UI** — Multi-channel `VeinPanel` (one row per channel + a small composition bar
  + `regenCount` badge); multi-channel `Inventory`; **new `MarketPanel`** with
  one row per channel showing the current price + a single Sell All button below +
  a live `MM:SS` countdown to the next tick. Channel-aware swing receipt
  (`"+3 COPPER"`). All UI work is gated by Principle XII.

The keyed-channel seam Principle XI mandated is exercised for the first time in this
spec — every architectural choice (`KeyedYield` shape, `actionStages` registry,
declarative content, seeded RNG in state) was authored in 012 precisely so this slice
is **additive**, never a rewrite.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) — unchanged.

**Primary Dependencies**: React 18, Vite 5, break_infinity.js 2 — **no new dependency**
added or removed (Principle X rung 4). Testing: Vitest 2 (existing).

**Storage**: Browser `localStorage`, single JSON save envelope. **Bump
`CURRENT_SAVE_VERSION` 5 → 6**. New `migrateV5toV6(env)` is **preserving** (lifts
the single-channel ore + remaining into the first authored channel slot, seeds
`market`, defaults `regenCount = 0`). Pre-v5 saves chain-collapse to v5 (unchanged
from 012) then walk through `migrateV5toV6` in the same `migrate` loop.

**Testing**: Vitest. New unit tests in `tests/unit/mining/`:
`stages.ensure-regen.test.ts`, `stages.extract.multi-channel.test.ts`,
`market.test.ts`, `economy.multi-channel.test.ts`, `migrate.v5tov6.test.ts`.
Existing tests are **updated in place** for the new state shape (the resolver +
extract tests must now assert per-channel behavior). The existing smoke test is
extended to cover the MarketPanel + multi-channel inventory.

**Target Platform**: Web (evergreen browsers); offline-capable single-player; unchanged
from 012.

**Project Type**: Single project — TS + React + Vite (existing layout from 012).

**Performance Goals**: 60 fps UI maintained. Per-swing extraction stays O(1) in the
number of channels (channel-pick is one weighted draw; extract is one decrement).
**`settleMarket` is O(C)** in the number of authored channels, **NOT** O(elapsed
ticks): the final-tick prices are computed by reseeding from
`(rngSeed, finalTickCount, channelId, seedSalt)`. A 10,000-tick settlement returns
in < 5 ms on a 2020-era laptop (SC-011). The UI countdown uses a single
`requestAnimationFrame` loop that only calls `settleMarket` when the displayed
countdown crosses zero — re-renders are decoupled from settlement work.

**Constraints**: Pure deterministic engine (unchanged from 012) — **no `Date.now()`
and no `Math.random()` anywhere in `src/engine/`**. Time is the `nowMs` input,
randomness flows through `RngState` from `src/engine/rng.ts` (Principle IV). All
gameplay numbers — **including per-channel prices** — are `Decimal` (Principle III);
native `number` only for `regenCount`, `tickCount`, `lastTickMs` (counters and time
anchors, not gameplay quantities) and UI display formatting.

**Scale/Scope**: ~3 source files added (`engine/market.ts`,
`engine/mining/stages/ensure-regen.ts`, `ui/components/MarketPanel.tsx`),
~7 source files edited (`engine/model.ts`, `engine/mining/extractable.ts`,
`engine/mining/resolver.ts`, `engine/mining/stages/extract.ts`,
`engine/state.ts`, `engine/economy.ts`, `engine/save/{schema,migrate,storage}.ts`,
`state/store.ts`, `content/mining.ts`,
`ui/components/{VeinPanel,Inventory,SwingButton}.tsx`,
`ui/screens/MineScreen.tsx`, `ui/App.tsx`, `ui/styles.css`). ~5 unit tests added;
existing `resolver.test.ts`, `extract.stage.test.ts`, `economy.test.ts` updated for
the new state shape. **Net diff grows modestly** (the spec is genuinely additive —
new content, new stage, new pure module, new UI panel — not a rewrite).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (see end).*

| # | Principle | Status | Rationale |
|---|-----------|--------|-----------|
| I | Spec-Driven Development | ✅ PASS | `spec.md` is frozen (FR-001–029, SC-001–013, requirements checklist clean — verified in `checklists/requirements.md`); this plan precedes any code change; no behavior change is proposed without a spec entry. |
| II | Data-Driven, Open-Ended Content | ✅ PASS | New `oreTypes: OreType[]`, per-`NodeTypeDef` `regenMix: Record<oreTypeId, { startMin, startMax }>`, and `marketTuning: { tickIntervalMs, seedSalt }` are **authored declaratively** in `src/content/mining.ts`. Adding a fourth ore (rare-earth, platinum group, gas channel) is a content-only edit — **zero engine changes required** because the channel-pick / regen / market settlement are generic over `oreTypeId`. Per-ore bespoke branches in `src/engine/` are FORBIDDEN. |
| III | Arbitrary-Precision Numbers Everywhere | ✅ PASS | Every gameplay quantity is `Decimal` via `src/lib/decimal.ts` — per-channel `remaining`, per-channel `inventory`, per-channel `prices`, `credits`, regen `startMin/startMax`, `sellPriceMin/sellPriceMax`, yield rolls, sell math. Native `number` only for `regenCount`, `market.tickCount`, `market.lastTickMs` (integer counters and time anchors — not gameplay values) and the UI countdown timer (presentational ms). No `Math.*` arithmetic on gameplay values. |
| IV | Deterministic, Seedable, Testable Engine | ✅ PASS | All randomness (channel pick, yield roll, regen mix draws, market price rolls) draws from `RngState` threaded through state. **No `Math.random()` / `Date.now()` inside any pure function** — verified by the existing grep gate and by every new stage / pure module's lint surface. `settleMarket` reseeds per-channel price PRNGs from `(rngSeed, finalTickCount, channelId, seedSalt)` so advancing N ticks in one call is **byte-identical** to advancing N ticks one-at-a-time (SC-008 / FR-012). All per-channel prices are bounded by authored `[sellPriceMin, sellPriceMax]` (FR-006 channel pick honors current remaining = 0 → never picked, FR-009 regen draws inclusive in `[startMin, startMax]`). Same `(state, swing-sequence, seed, elapsed-ms)` → byte-identical outcome (SC-003 / SC-008 / SC-013). |
| V | Save Compatibility & Versioned State | ✅ PASS | `CURRENT_SAVE_VERSION` bumped 5 → 6. New `migrateV5toV6(env)` is **preserving** — it lifts the v5 `inventory.ore` and single-Decimal `site.remaining` into the **first authored `OreType.id` slot** of the new keyed maps, zero-inits every other authored channel, defaults every site's `regenCount = 0`, seeds `market.prices` by running one synthetic tick from the saved RNG state, and sets `market.lastTickMs = env.savedAt`, `market.tickCount = 0`. The v1–v4 chain-collapse to v5 (012's `discardAndSeed`) is preserved; the migration walker simply gains one more step (v5 → v6). **Principle V "never lose progress" applies fully** — the 012 hard-reset re-scoping was a one-time pivot exception and is not invoked here. Corrupt JSON / unknown future versions still degrade gracefully to a fresh v6 starter (FR-020). |
| VI | Incremental, Independently-Shippable Slices | ✅ PASS | Three prioritized user stories, each independently testable per `spec.md` § Independent Test sections. **US1 alone is a viable Tier 1 increment**: per-channel veins + per-channel inventory + per-channel static prices is a complete, playable loop (richer than the MVP). **US2** adds the indefinite loop on top of US1's state with no UI surface change (just the `regenCount` badge). **US3** adds the periodic market — dynamic prices replace static — over US1/US2's channels. Each slice closes its own success criteria. |
| VII | Player-Respecting Design | ✅ PASS | No dark patterns. Honest numbers (channel-pick weight is exactly proportional to remaining; sell math is exactly `Σ inventory[c] × price[c]`; price rolls are bounded; offline settlement is documented). Offline catch-up is **O(1) in elapsed time** (FR-013 / SC-011) so a player returning after weeks does not get stuck on a load screen and does not "lose" the elapsed ticks. Clock-regression (DST, manual change) is treated as 0 elapsed (no negative settlement, FR-016) — same conservative rule the engine already uses elsewhere. No monetization, no tracking, no network. |
| VIII | Project Knowledge Lives in Obsidian | ✅ PASS | `after_plan` hook (obsidian-mind `log-plan`, optional) fires after this plan emits. Per-user-story vault updates: `kb/click-kb/work/active/013-ore-veins-market.md` is created at implement-time and updated at each US close, plus any new decisions/patterns/gotchas appended to `brain/{Key Decisions,Patterns,Gotchas}.md`. The vault is the binding record of "what shipped and why" per Constitution VIII. |
| IX | Model-Tiered Agent Delegation | ✅ PASS | Planning + design decisions authored at Opus tier (this file + `research.md`). Implementation routes content-data + test-edit + stage-implementation work to Sonnet; mechanical `npm run typecheck` / `lint` / `test` runs to Haiku. No constitutional impact; routing is operational, not architectural. |
| X | Ponytail — Lazy-by-Default Minimalism | ✅ PASS | **Additive design end-to-end**: one new stage (`ensureRegen`), one new pure module (`market.ts`), one new UI panel (`MarketPanel`), one new content field (`oreTypes`, `regenMix`, `marketTuning`). The existing `extract` stage is **upgraded in place** (channel-pick + per-channel clamp) rather than forked — the seam is the registry, not a new resolver. **Sell All is a single pure reducer upgrade**, not a rewrite: it still reads from `inventory` and writes to `credits`, just over multiple channels. **No new dependencies** (rung 4): all settlement math uses the existing Decimal wrapper; the countdown format is a `formatCountdown(ms)` helper (~3 lines, rung 5) colocated with `MarketPanel`. The market's "compute final-tick prices by reseeding" trick (FR-013) is the lazy-but-correct algorithm — reseeding from `(rngSeed, finalTickCount, channelId, seedSalt)` is O(C), O(t) is not. Deliberate shortcuts marked with `ponytail:` comments naming ceiling + upgrade path. **Post-implementation `/ponytail-debt` MUST run** (Constitution X gate 7) — every introduced `ponytail:` comment is resolved + removed before the slice closes, or promoted to a tracked TODO citing the spec that will close it. |
| XI | Composable, Data-Driven Extraction (Mining) | ✅ PASS | The keyed-channel seam Principle XI mandated **is finally exercised** for the first time. **One new pure stage** (`ensureRegen`) prepended to `actionStages.swing`; **the resolver itself is not edited**. Tools, nodes, ores, regen mixes, market tuning, and per-channel prices are **declarative content** in `src/content/mining.ts`. Channel-pick weighting is generic over `oreTypeId` (no per-channel branches). The `Extractable` shape's yield channels are now a **keyed map of any oreTypeId**, not a hardcoded `{ ore }`. Future channels (gas in Tier 2, exotic matter in Tier 3) add as **additive keys** + content entries — never schema rewrites. **No combat code anywhere** in the active codepath; the existing combat-regex smoke gate (012 smoke test 8) continues to pass (FR-028 / SC-012). |
| XII | Frontend-Design Skill Gate | ✅ PASS | **`/frontend-design` MUST be invoked once, before any UI component or CSS code is written for this slice**, covering: multi-channel `VeinPanel` (channel rows + composition bar + `regenCount` badge), multi-channel `Inventory` (one row per channel + total credits), new `MarketPanel` (price rows + countdown + Sell All), channel-aware swing receipt format. Output captured **verbatim** in `specs/013-ore-veins-market/design-notes.md` as the binding design decision for this slice's UI work. No component or CSS landing before the gate runs; any UI code authored without the gate active MUST be reverted. The whiteboard CSS theme tokens (spec 002) are reused unmodified (FR-029 — new selectors appended in a labeled `/* ===== Ore Veins & Market (013) ===== */` block, never deleted). |

**Result: PASS** — no violations. Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/013-ore-veins-market/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 — channel-pick weighting, regen ordering, market settlement
├── data-model.md        # Phase 1 — v6 state shape, OreType / regenMix / MarketState, runtime ctx
├── quickstart.md        # Phase 1 — validation guide mapped to SC-001..SC-013
├── design-notes.md      # XII gate output (created at /frontend-design invocation in implement phase)
├── contracts/
│   ├── mining-resolver.md     # Phase 1 — resolve() unchanged signature; ensureRegen + channel-aware extract
│   ├── market.md              # Phase 1 — settleMarket(state, content, nowMs); per-tick PRNG reseed protocol
│   ├── economy.md             # Phase 1 — multi-channel sellAll; buyUpgrade unchanged
│   ├── mining-content.md      # Phase 1 — OreType, regenMix, marketTuning schema + new validators
│   └── save-migration.md      # Phase 1 — v5 → v6 lift; chain-walker preserved; corrupt/unknown fallback
├── checklists/
│   └── requirements.md  # Spec quality checklist (complete)
└── tasks.md             # Phase 2 (/speckit.tasks command — NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── index.ts                 # EDITED: re-exports updated MiningContent (no shape change at this layer)
│   └── mining.ts                # EDITED: + OreType[], + NodeTypeDef.regenMix, + MarketTuning,
│                                #         + 3 authored ores (copper / tin / iron-ore),
│                                #         + 3 new validators (FR-004), starter vein remainings
│                                #           replaced by per-channel content
├── engine/
│   ├── rng.ts                   # KEPT verbatim
│   ├── model.ts                 # EDITED: SiteState.remaining → Record<oreTypeId, Decimal>;
│   │                            #         SiteState.regenCount: number; KeyedYield generalized
│   │                            #         (no longer `{ ore }`); MarketState added; MiningState gains
│   │                            #         `market: MarketState`
│   ├── state.ts                 # EDITED: createInitialMiningState seeds per-channel remaining from
│   │                            #         NodeTypeDef.regenMix midpoints (or first-tick draws),
│   │                            #         inventory per-channel zero-init, market seeded by one
│   │                            #         tick draw from `nowMs`
│   ├── economy.ts               # EDITED: sellAll → multi-channel (Σ inventory[c] × price[c]);
│   │                            #         buyUpgrade unchanged
│   ├── market.ts                # NEW: settleMarket(state, content, nowMs) — O(C) reseed-based
│   │                            #      market settlement; clock-regression no-op (FR-016); pure
│   ├── mining/
│   │   ├── extractable.ts       # EDITED: Extractable typed over oreTypeId-keyed channels
│   │   ├── resolver.ts          # EDITED: actionStages.swing = [ensureRegen, extract] — TWO stages now
│   │   │                        #         (resolver fold function itself NOT edited; only the registry)
│   │   └── stages/
│   │       ├── ensure-regen.ts  # NEW: if Σremaining = 0, draw fresh per-channel mix + bump regenCount
│   │       └── extract.ts       # EDITED: channel-pick weighted by remaining; per-channel clamp;
│   │                            #         yield accumulated on picked channel (not hardcoded `ore`)
│   └── save/
│       ├── schema.ts            # EDITED: CURRENT_SAVE_VERSION = 6; SerializedMiningState expanded
│       │                        #         to per-channel keyed maps + MarketState; new (de)serializers
│       ├── migrate.ts           # EDITED: MIGRATIONS gains entry 5 → migrateV5toV6 (preserving lift);
│       │                        #         existing 1/2/3/4 → v5 chain-collapse preserved as-is
│       └── storage.ts           # EDITED: loadGame calls settleMarket(state, content, Date.now())
│                                #         once after deserialize, before returning to the UI
├── state/
│   └── store.ts                 # EDITED: sellAll dispatch calls settleMarket FIRST then sellAll;
│                                #         (the swing reducer is unchanged — store wires the same
│                                #         enriched MiningAction, ensureRegen runs inside resolve)
├── lib/
│   ├── decimal.ts               # KEPT
│   ├── format.ts                # KEPT
│   └── viewport.ts              # KEPT
├── ui/
│   ├── App.tsx                  # EDITED: header mini-tally renders Σcredits (unchanged) + a small
│   │                            #         per-channel ore tally line (XII gate decides exact form)
│   ├── styles.css               # EDITED: APPEND /* ===== Ore Veins & Market (013) ===== */ block
│   │                            #         with .market-*, .vein-channel-*, .inventory-channel-* (FR-029)
│   ├── components/
│   │   ├── VeinPanel.tsx        # EDITED: render per-channel rows + composition bar + regenCount badge
│   │   ├── Inventory.tsx        # EDITED: render per-channel rows (Sell All button moved to MarketPanel)
│   │   ├── SwingButton.tsx      # EDITED: receipt now "+N CHANNEL" not "+N ore" (FR-025)
│   │   ├── ToolPanel.tsx        # KEPT
│   │   └── MarketPanel.tsx      # NEW: per-channel price rows + Sell All button + MM:SS countdown
│   │                            #      (drives a rAF-based re-render that calls settleMarket only
│   │                            #       when the countdown crosses zero — FR-014)
│   └── screens/
│       └── MineScreen.tsx       # EDITED: composes the new MarketPanel + multi-channel
│                                #         VeinPanel + Inventory + SwingButton + ToolPanel
└── main.tsx                     # KEPT

tests/
├── setup.ts                     # KEPT
├── smoke/
│   └── app.test.tsx             # EDITED: multi-channel inventory render + MarketPanel render +
│                                #         channel-aware swing receipt + combat-regex gate retained
└── unit/
    ├── format.test.ts           # KEPT
    ├── rng.test.ts              # KEPT
    ├── viewport.test.ts         # KEPT
    └── mining/
        ├── resolver.test.ts                 # EDITED: assert ensureRegen + extract fold; channel-pick
        │                                    #         determinism; regen-then-extract atomicity
        ├── extract.stage.test.ts            # EDITED: channel-pick weighting; clamp per channel;
        │                                    #         zero-remaining channels skipped
        ├── stages.ensure-regen.test.ts      # NEW: Σremaining = 0 → per-channel re-roll + bump regenCount;
        │                                    #      Σremaining > 0 → no-op (RNG preserved); deterministic
        ├── market.test.ts                   # NEW: settleMarket ticks count; reseed equivalence
        │                                    #      (1 × N == N × 1); clock-regression no-op;
        │                                    #      per-channel price bounds
        ├── economy.multi-channel.test.ts    # NEW: multi-channel sellAll round-trip exact at large N;
        │                                    #      empty-multi-inventory no-op
        ├── economy.test.ts                  # EDITED: existing single-channel cases promoted to first
        │                                    #         authored channel; rest of file unchanged
        └── migrate.v5tov6.test.ts           # NEW: v5 lift preserves balance, RNG, equipped tier;
                                             #      first-channel inventory + remaining = old values;
                                             #      other channels = 0; regenCount = 0; market seeded
                                             #      from saved RNG + savedAt; pre-v5 still chain-collapses
                                             #      via v5 then v5→v6 in two walker steps
```

**Structure Decision**: Single-project TS + React + Vite (existing layout from 012).
The mining engine remains a **sub-namespace** at `src/engine/mining/`; this spec
adds one new stage file alongside `extract.ts` and one new sibling module
`engine/market.ts`. **No new top-level folders**; **no new dependencies**; the
existing seam (`src/engine/mining/stages/`) absorbs the new mechanic without any
folder restructuring. UI continues to be **one screen, now five panels**: the
`MarketPanel` joins `VeinPanel`, `Inventory`, `SwingButton`, `ToolPanel` inside
`MineScreen`. The layout decision (which panel sits where, how the countdown is
rendered, how channel rows are sized) is the binding output of the Principle XII
gate captured in `design-notes.md` at implement time.

## User Story Slice Plan

Implementation follows the spec's P1 → P2 → P3 ordering. Each slice is
independently shippable and each closes a defined chunk of success criteria.
The UI work for **all three slices** is preceded by **one** `/frontend-design`
invocation in Slice 1 — the gate covers the entire new UI surface (multi-channel
VeinPanel + Inventory + MarketPanel + swing receipt) in a single design pass; no
second gate is required for US2/US3 because they extend the same panels the gate
authored.

### Slice 1 — US1 (P1) Multi-channel veins + per-channel inventory + static per-channel prices

Engine + content before UI. Author the new state shape, channel-aware extract,
multi-channel sellAll, and the **static price snapshot** (P1 ships `MarketState`
with constant prices — the tick clock is off until P3). UI lands behind the
Principle XII gate.

1. `src/engine/model.ts` — EDIT: `SiteState.remaining` → `Record<oreTypeId, Decimal>`;
   add `SiteState.regenCount: number`; generalize `KeyedYield` over oreTypeIds; add
   `MarketState`; add `MiningState.market`. (`MarketState.tickCount = 0` and
   `lastTickMs = nowMs` in P1; prices snapshotted at game-start from the seed.)
2. `src/engine/mining/extractable.ts` — EDIT: `Extractable` typed over keyed channels.
3. `src/content/mining.ts` — EDIT: add `oreTypes: OreType[]` (3 entries: copper /
   tin / iron-ore) with `sellPriceMin == sellPriceMax` in P1 (collapsed range =
   static price); add `regenMix` to the starter node type (per-channel
   `[startMin, startMax]`); add `marketTuning: { tickIntervalMs: 1_800_000, seedSalt: "v6-market" }`;
   author 3 new validators (FR-004). Bump starter site to author per-channel
   starting remainders summing in the MVP 150 ballpark (SC-004).
4. `src/engine/mining/stages/extract.ts` — EDIT: channel-pick by weight ∝ remaining
   (one PRNG draw); roll yield on picked channel against pickaxe's range; clamp
   against picked channel's remaining; accumulate on picked channel of `yields`.
   `Σremaining = 0` short-circuit returns ctx unchanged with RNG preserved (defensive;
   `ensureRegen` should have run first in Slice 2 but is absent in Slice 1, so the
   no-op behavior is the safety net).
5. `src/engine/mining/resolver.ts` — EDIT: `actionStages.swing = [extract]` is
   unchanged in Slice 1; `[ensureRegen, extract]` lands in Slice 2.
6. `src/engine/state.ts` — EDIT: `createInitialMiningState` seeds per-channel
   remaining from the starter node's `regenMix` (one PRNG draw per channel in
   `[startMin, startMax]`), zero-inits per-channel inventory, seeds `market`
   (static prices from `OreType.sellPriceMin`).
7. `src/engine/economy.ts` — EDIT: `sellAll` becomes multi-channel
   (`Σ inventory[c] × prices[c]`; empty-multi-inventory no-op). `buyUpgrade` unchanged.
8. `src/engine/save/schema.ts` — EDIT: `CURRENT_SAVE_VERSION = 6`; serializer +
   deserializer for the per-channel maps, `regenCount`, and `MarketState`.
9. `src/engine/save/migrate.ts` — EDIT: add the `migrateV5toV6` step (preserving
   lift); chain still walks pre-v5 saves through `discardAndSeed → v5 →
   migrateV5toV6`.
10. `src/engine/save/storage.ts` — EDIT: `loadGame` calls
    `settleMarket(state, content, Date.now())` after `deserialize` so the displayed
    prices reflect any offline elapsed time. (P1 settlement is a no-op because P1
    prices are static; the call is wired in P1 so P3 only needs to widen the
    range, not re-wire the load path.)
11. `src/state/store.ts` — EDIT: `sellAll` dispatch first calls
    `settleMarket(state, content, Date.now())` then `economy.sellAll(state, content)`
    so the sell uses post-settlement prices (P1 no-op; P3 active).
12. Tests:
    - `tests/unit/mining/extract.stage.test.ts` — UPDATE: channel-pick weighting
      determinism; per-channel clamp; zero-remaining channels never picked.
    - `tests/unit/mining/resolver.test.ts` — UPDATE: fold still goes through `extract`;
      per-channel SC-002 / SC-003 assertions.
    - `tests/unit/mining/economy.test.ts` — UPDATE: existing single-channel tests
      promoted to first-channel cases.
    - `tests/unit/mining/economy.multi-channel.test.ts` — NEW: multi-channel sellAll
      round-trip exact at large N; empty no-op.
13. **GATE: invoke `/frontend-design` ONCE** — produce
    `specs/013-ore-veins-market/design-notes.md` covering: multi-channel `VeinPanel`
    layout (per-channel row + composition bar + `regenCount` badge), multi-channel
    `Inventory` layout, new `MarketPanel` layout (price rows + countdown + Sell All),
    channel-aware swing receipt ("+3 COPPER"). **NO UI code before this gate.**
14. UI (Slice 1 scope): EDIT `VeinPanel.tsx`, `Inventory.tsx`, `SwingButton.tsx`;
    NEW `MarketPanel.tsx` (renders static prices + Sell All + a "30:00" static
    countdown placeholder — the live tick lands in Slice 3); EDIT `MineScreen.tsx`,
    `App.tsx`, `styles.css` (append the labeled `/* ===== Ore Veins & Market (013)
    ===== */` block).
15. Smoke: `tests/smoke/app.test.tsx` — UPDATE: multi-channel inventory + MarketPanel
    render + channel-aware swing receipt + combat-regex gate retained.

**Done when**: SC-001 (≥ 2 channels render in 1s), SC-002 (200 swings yield-bound
correctness), SC-003 (byte-identical replay), SC-004 (50–100 swings to total
depletion of starter mix), SC-006 (sell math exact), SC-012 (no combat reachable)
pass. US1 Acceptance Scenarios 1–5 + Edge cases (over-roll clamp per channel,
multi-zero Sell All no-op, single-positive-channel pick) green.

### Slice 2 — US2 (P2) Auto-regenerating veins (`ensureRegen` stage)

Engine work is small (one new pure stage + one registry entry). UI lands as the
`regenCount` badge already drafted in Slice 1's design notes — no second
`/frontend-design` gate.

1. `src/engine/mining/stages/ensure-regen.ts` — NEW. If `Σremaining = 0`, draw one
   PRNG sample per channel declared in the active node's `regenMix` (inclusive in
   `[startMin, startMax]`), replace `site.remaining` with the resulting keyed map,
   increment `site.regenCount` by 1, return updated ctx. If `Σremaining > 0`, no-op
   (RNG not advanced).
2. `src/engine/mining/resolver.ts` — EDIT one line: `actionStages.swing = [ensureRegen, extract]`.
3. Tests:
   - `tests/unit/mining/stages.ensure-regen.test.ts` — NEW: `Σremaining = 0` →
     all channels positive after; bounds respected; RNG counter advances by exactly
     `regenMix.length` draws; `regenCount` bumped by 1. `Σremaining > 0` → no-op
     + RNG preserved. Two consecutive regens differ on ≥ 1 channel (probabilistic).
   - `tests/unit/mining/resolver.test.ts` — UPDATE: depleting the vein then one more
     swing yields on the new mix; `regenCount` incremented; deterministic across
     replays.
4. UI: `VeinPanel.tsx` — EDIT to surface `regenCount` badge (shape decided in
   Slice 1's design notes). No CSS-architecture changes — selectors are already in
   the labeled block.

**Done when**: SC-005 (5 regens bounded + different), SC-013 (mid-game v6 round-trip
including non-zero `regenCount` and partial remaining), and US2 Acceptance Scenarios
1–4 + Edge case (Σremaining = 0 + regenCount > 0 swing) green.

### Slice 3 — US3 (P3) Periodic market — 30-minute price ticks + offline settlement

Engine: widen the `OreType.sellPriceMin/Max` ranges in content; enable the tick
clock by completing `market.ts` (it was a static no-op in P1). UI: replace the
static countdown placeholder with a `requestAnimationFrame` loop that re-renders
the countdown each frame and calls `settleMarket` only on the cross-zero moment.

1. `src/engine/market.ts` — NEW. `settleMarket(state, content, nowMs)`:
   - `elapsedMs = max(0, nowMs - state.market.lastTickMs)` (clock-regression no-op).
   - `ticks = floor(elapsedMs / content.marketTuning.tickIntervalMs)`.
   - If `ticks === 0`, return state unchanged.
   - `finalTickCount = state.market.tickCount + ticks`.
   - For each `oreType` in `content.oreTypes`: reseed an ephemeral PRNG from
     `(state.rng.seed, finalTickCount, oreType.id, content.marketTuning.seedSalt)`,
     draw one `Decimal` in `[sellPriceMin, sellPriceMax]`, store in
     `market.prices[oreType.id]`.
   - Update `market.lastTickMs = state.market.lastTickMs + ticks × tickIntervalMs`
     (NOT `nowMs` — preserves the tick grid).
   - **`state.rng` itself is not advanced by settlement** — settlement uses a
     reseed-from-`(seed, finalTickCount, channelId, salt)` PRNG so it is purely a
     function of the input pair; the player-facing RNG counter stays free for the
     extraction pipeline (FR-013 / SC-011 — O(1) settlement requires the reseed
     trick, not a counter advance).
2. `src/content/mining.ts` — EDIT: widen `OreType.sellPriceMin/Max` ranges so each
   channel's price moves meaningfully tick-to-tick.
3. `src/ui/components/MarketPanel.tsx` — EDIT: replace the static "30:00" with a
   live countdown driven by a single `requestAnimationFrame` loop that
   (a) computes the remaining ms = `lastTickMs + tickIntervalMs - Date.now()`,
   (b) re-renders the countdown each frame, (c) when remaining ms ≤ 0, dispatches a
   store action that calls `settleMarket` and re-renders the prices. The rAF loop
   lives in a `useEffect`; the `settleMarket` call is funneled through the store so
   the state transition is atomic and observable to all subscribers.
4. Tests:
   - `tests/unit/mining/market.test.ts` — NEW: `settleMarket(state, content, t + 30min) `
     advances `tickCount` by 1, prices in bounds; `t + 8 × 30min` advances by
     exactly 8 and is byte-identical to 8 × 1-tick calls; clock-regression no-op
     (`t < lastTickMs`); per-channel determinism over `(seed, tickCount, channelId,
     salt)`; bounded prices over 20 successive ticks.
   - `tests/smoke/app.test.tsx` — UPDATE: simulate the rAF tick crossing zero via a
     timer mock and assert the countdown resets + prices re-rendered.

**Done when**: SC-007 (30 min tick → in-bounds per-channel re-roll),
SC-008 (4h offline → +8 ticks, byte-identical), SC-011 (O(1) settlement —
10,000-tick settlement < 5 ms), SC-013 (mid-game v6 round-trip including non-zero
`market.tickCount`), and US3 Acceptance Scenarios 1–5 green.

### Post-implementation gates (Constitution VIII + X + ledger)

1. **`/ponytail-debt` MUST run** over all changed files (Principle X gate 7). Every
   introduced `ponytail:` comment is either:
   - (a) resolved → simplification applied → comment deleted, or
   - (b) promoted to a tracked `// TODO(<future-spec>):` referencing the spec that
     will close it, preserving the original ceiling + upgrade-path text.
   The feature **does not close** while unresolved `ponytail:` comments remain in
   code it introduced. Pre-existing `ponytail:` comments in files this feature did
   not touch are out of scope.
2. Update `.specify/memory/roadmap.md`: mark **M-010 ✅ Implemented** and register
   the two new mechanics introduced by this slice (vein regen and the periodic
   market) as **M-017 + M-018 ✅ Implemented**; bump the header "Save/Schema
   version" 5 → 6; advance "Current spec" to the next-up feature.
3. Update `kb/click-kb` vault per Constitution VIII: create
   `work/active/013-ore-veins-market.md` with per-user-story completion notes;
   append any new decisions to `brain/Key Decisions.md`, patterns to
   `brain/Patterns.md`, and gotchas to `brain/Gotchas.md`.
4. `.specify/extensions.yml` `after_implement` hooks fire as registered
   (obsidian-mind `log-implement` optional + git `commit-push` forced).

## Complexity Tracking

> No Constitution violations — Complexity Tracking left empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

**Note on Principle V** — this migration is **preserving** (lifts the single
existing channel into the first authored slot, zero-inits the rest). The 012
hard-reset re-scoping was a one-time pivot exception documented in the v2.0.0 ADR
and the roadmap Decision Log; it does not apply here. Loading a real v5 mid-game
save into v6 conserves credits, equipped pickaxe, RNG counter, lastTick, and the
single ore balance + vein remaining (lifted into the first authored channel
slot). This is **not a violation**, it is the standard rule operating as designed.

## Post-Design Constitution Re-Check

Re-evaluated after Phase 1 (data-model, contracts, quickstart): **still PASS**.

- **No new dependencies** introduced (Principle X rung 4 holds).
- **Engine remains pure**, `Decimal`-typed, and seeded-RNG-only.
  `settleMarket`'s reseed trick reads `(seed, tickCount, channelId, salt)` only
  — no clock, no `Math.random()`, no module-level mutable state.
- **Resolver shape is unchanged** — only `actionStages.swing`'s list grows by one
  entry (Principle XI seam working as designed; the resolver fold function itself
  is not edited).
- **Content schema is additive** by construction — `oreTypes` is a new top-level
  list, `regenMix` is a new optional `NodeTypeDef` field, `marketTuning` is a new
  top-level field. Adding a fourth ore (gas in Tier 2, exotic matter in Tier 3) is
  one content entry + adding a key to existing `regenMix` maps; no engine change.
- **Save shape grows minimally**: per-channel keyed maps (where there used to be
  single Decimals) + one new top-level `market` field. The migration is a pure
  function (no I/O, no wall-clock).
- **Principle XII sequencing is preserved** — `design-notes.md` is authored at
  Slice 1 step 13 **before** any UI component edit.
- **Principle X post-implement debt sweep is scheduled** as a mandatory pre-close
  step.
- **No new complexity to justify** — Complexity Tracking remains empty.
