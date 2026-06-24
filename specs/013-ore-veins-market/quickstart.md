# Phase 1 — Quickstart: Validation Guide

**Feature**: `013-ore-veins-market` · **Date**: 2026-06-21

This is the runnable validation guide for the multi-ore + auto-regen +
periodic market slice. It does not duplicate implementation details (see
[`data-model.md`](./data-model.md) and [`contracts/`](./contracts/));
it tells you **how to prove the feature works end-to-end** against every
Success Criterion (SC-001 … SC-013) and every User Story acceptance
scenario (US1.1–5, US2.1–4, US3.1–5).

## Prerequisites

- Node 20+ and the existing repo on the `013-ore-veins-market` branch.
- `npm install` — **no new dependencies were added**; `package.json`
  matches `main` modulo any version pin updates outside this spec's
  scope.
- Familiarity with [spec.md](./spec.md) (FR/SC numbering),
  [plan.md](./plan.md) (slice plan + Constitution Check), and the four
  contracts in `./contracts/`.

## One-shot verification pipeline

From the repo root:

```sh
npm run typecheck   # Constitutional gate 2: tsc --noEmit must be green
npm run lint        # ESLint with the existing config
npm run test        # Vitest run — all new + retained tests must pass
npm run build       # Production build sanity check
```

A clean pipeline is the minimum bar. The breakdown below maps each
Success Criterion and user-story scenario to its corresponding test or
manual check.

## Slice ordering reminder (see plan.md)

Phase A tests below are grouped by slice. Each slice MUST be green
before moving to the next:

- **Slice 1 (US1, P1)** — multi-channel veins, static prices.
- **Slice 2 (US2, P2)** — auto-regen via `ensureRegen` stage.
- **Slice 3 (US3, P3)** — periodic market with dynamic prices.

A failing Phase A test in a later slice does **not** invalidate a passing
earlier slice; each is independently shippable per the plan's slice
contract.

## Phase A — Engine + content unit tests (no UI)

Run a focused slice while iterating on the engine layer:

```sh
npm run test -- tests/unit/mining/
```

### Slice 1 — Multi-channel veins + static market (US1 / P1)

| Spec link | Validation |
|-----------|------------|
| **SC-001** — fresh game renders ≥ 2 ore channels | `tests/smoke/app.test.tsx` (Phase B) — assertion against vein panel rows. |
| **SC-002** — 200 swings, no negative remaining, all picks on positive channels | `tests/unit/mining/extract.stage.test.ts` — seed an RNG, fold the `extract` stage 200 times, assert every picked channel had `remaining > 0` at entry; assert per-channel `remaining` ≥ 0 always; assert conservation `Σremaining₀ = Σremaining_final + Σ yields` modulo any Slice-2 regen events. |
| **SC-003** — byte-identical replay across multi-channel swings | `tests/unit/mining/resolver.test.ts` — `resolve` from the same fresh state + same seed + same N-swing sequence twice; assert byte-identical `{ yields, nextSite, rng }` on every iteration; explicitly assert each per-swing `(pickedChannelId, amount)` tuple matches. |
| **SC-004** — starter mix depletes in 50–100 rusty swings | `tests/unit/mining/resolver.test.ts` — fixed-seed loop until `Σremaining = 0` (or `regenCount` increments, whichever comes first); assert the swing count is in `[50, 100]` for the fixed seed. |
| **SC-006** — sell math round-trip on multi-channel inventory | `tests/unit/mining/economy.test.ts` — `sellAll({ inventory: {c1: d(N1), c2: d(N2), …}, market.prices: {c1: P1, c2: P2, …}, credits: d(C), …}, content)` returns `{ inventory: {c1: d(0), c2: d(0), …}, credits: d(C + Σ Nᵢ × Pᵢ) }`; tested at `Nᵢ ∈ {0, 1, 10, 1e9, "1e30"}` per channel for no drift. |
| **SC-012** — no combat copy reachable | `tests/smoke/app.test.tsx` (Phase B) — combat-regex gate from MVP smoke test 8 preserved, expanded to also reject `tower\|floor\|zone`. |
| **FR-005, FR-006** — channel-pick probability ∝ remaining | `tests/unit/mining/extract.stage.test.ts` — with `remaining = {copper: 80, tin: 20}` and 10,000 swings (deterministic seed sequence), empirical `copper` pick frequency in `[0.78, 0.82]`. |
| **FR-007** — per-channel clamp | `tests/unit/mining/extract.stage.test.ts` — seed `remaining = {copper: d(1)}`, rusty pickaxe, seed picks copper; assert yield ≤ 1 AND `remaining.copper = 0` after, never negative. |
| **US1.1** — one swing yields on one channel | `tests/unit/mining/extract.stage.test.ts` — single-swing fixture; assert exactly one key in `yields` is positive, all others are `d(0)`. |
| **US1.2** — zero-remaining channels never picked | `tests/unit/mining/extract.stage.test.ts` — with `remaining = {copper: d(100), tin: d(0), "iron-ore": d(50)}` and many swings, no swing assigns positive yield to `tin`. |
| **US1.3** — clamp on picked channel | `tests/unit/mining/extract.stage.test.ts` — same as FR-007 above (clamp on rusty yield landing on a 1-remaining copper channel). |
| **US1.4** — multi-channel sellAll atomicity | `tests/unit/mining/economy.test.ts` — assert that after `sellAll` on a mixed inventory, every authored channel is exactly `d(0)` AND credits is exactly `Σ Nᵢ × Pᵢ`, in a single state transition. |
| **US1.5** — deterministic multi-channel replay | `tests/unit/mining/resolver.test.ts` — see SC-003 row; this is the multi-channel reformulation of SC-003. |

### Slice 2 — Auto-regenerating veins (US2 / P2)

| Spec link | Validation |
|-----------|------------|
| **SC-005** — 5 successive regens, every channel in bounds, no two identical | `tests/unit/mining/ensureRegen.stage.test.ts` — fixed seed; force-deplete via mock max-yield; call swing 5 more times; assert each regen's per-channel `remaining` is in `[startMin, startMax]` AND assert no two consecutive regen-mixes are byte-identical (probabilistic, but with width-≥20 ranges P ≈ 1.0). |
| **FR-008** — regen short-circuit when `Σremaining > 0` | `tests/unit/mining/ensureRegen.stage.test.ts` — call with non-zero `Σremaining`; assert returned ctx is the input ctx reference (`===`) AND RNG counter unchanged. |
| **FR-009** — regen draws one PRNG per channel + `regenCount += 1` | `tests/unit/mining/ensureRegen.stage.test.ts` — call with `Σremaining = 0` on a 3-channel `regenMix`; assert ctx.rng.counter advanced by exactly 3 AND `site.regenCount` incremented by exactly 1. |
| **FR-009 / RNG accounting** — 5 draws per regen-swing, 2 per normal swing | `tests/unit/mining/resolver.test.ts` — invoke `resolve` on a depleted site (3-channel `ore-vein`); assert post-call `rng.counter` advanced by exactly 5 (3 regen + 1 channel-pick + 1 yield). Repeat on a non-depleted site; assert `+2` (channel-pick + yield only). |
| **US2.1** — depleted swing → regen + yield in one click | `tests/unit/mining/resolver.test.ts` — fixed seed; deplete the vein; call swing one more time; assert `regenCount` incremented AND `yields[c] > 0` for some picked channel `c` on the new mix. |
| **US2.2** — deterministic regen replay | `tests/unit/mining/resolver.test.ts` — same seed, same depletion sequence, M consecutive regens; assert the regenMix outcomes + `regenCount` final value are byte-identical across two runs. |
| **US2.3** — regen draws respect authored ranges | `tests/unit/mining/ensureRegen.stage.test.ts` — see SC-005 row; same assertion. |
| **US2.4** — `regenCount = 0` preserved across save/load | `tests/unit/mining/migrate.v5tov6.test.ts` — round-trip a v6 state with `regenCount: 0`; assert preserved. (See also Slice 4 below for the broader migration test.) |

### Slice 3 — Periodic market with dynamic prices (US3 / P3)

| Spec link | Validation |
|-----------|------------|
| **SC-007** — after 30 min, every channel re-rolled, 20 ticks no out-of-bounds | `tests/unit/mining/market.test.ts` — fixed seed; advance one tick; assert every channel's price changed (or at least could have, under P3 ranges) AND in `[sellPriceMin, sellPriceMax]`. Loop 20 ticks; assert NO out-of-bounds draw across any channel × tick. |
| **SC-008** — 4-hour offline catch-up = 8-tick deterministic advance, bounded time | `tests/unit/mining/market.test.ts` — save at `tickCount = T`, `lastTickMs = T_ms`; call `settleMarket(state, content, T_ms + 4 × 3600 × 1000)`; assert `next.market.tickCount === T + 8` AND `next.market.prices` deep-equal to a 8-step loop's result. Time both; assert single-call median < 2× the 1-tick median (SC-008 stricter than SC-011 here). |
| **SC-011** — 10,000 ticks settle in O(C), < 5 ms | `tests/unit/mining/market.test.ts` (bench block) — `settleMarket(state, content, 10_000 × tickInterval)`; time the median over 100 runs; assert < 5 ms on a 2020-era laptop. Skip in CI if `performance.now()` unavailable; manual gate. |
| **SC-013** — non-trivial mid-game save round-trip byte-identical | `tests/unit/mining/migrate.v5tov6.test.ts` (the v6 round-trip case) — build a mid-game v6 state with partial inventory, partial remaining, `regenCount ≥ 1`, mid-tier pickaxe, `market.tickCount ≥ 1`, recent `lastTickMs`; `toEnvelope → JSON.stringify → JSON.parse → migrate → deserialize`; deep-equal assertion. |
| **FR-011** — settle-then-sell ordering | `tests/unit/state/store.test.ts` (NEW or EDITED) — dispatch `sellAll` with `Date.now()` mocked to `lastTickMs + tickInterval + 1`; assert the resulting `state.market.tickCount` advanced (settled) AND credits gain reflects post-settlement prices, not pre-settlement. |
| **FR-012** — reseed equivalence (1 × N == N × 1) | `tests/unit/mining/market.test.ts` — one big-jump settlement vs N step-by-step settlements; deep-equal `market` slice. Test at N ∈ {1, 2, 10, 100, 10_000}. |
| **FR-013** — `settleMarket` O(C) not O(t) | Implicit in SC-011; also direct grep gate: `tests/unit/mining/market.test.ts` greps `src/engine/market.ts` for any `for` loop iterating elapsed ticks → must be zero. |
| **FR-014.a** — `settleMarket` called on load | `tests/unit/mining/save.storage.test.ts` (NEW) — seed `localStorage` with a v6 save where `lastTickMs + tickInterval < nowMs`; call `loadGame(content, nowMs)`; assert returned state has `market.tickCount` advanced. |
| **FR-014.b** — `settleMarket` called before sellAll | See FR-011 row (store test). |
| **FR-014.c** — rAF dispatches `settleMarket` on cross-zero | `tests/unit/ui/MarketPanel.test.tsx` (NEW) — render `<MarketPanel/>` with a clock-mock; fast-forward past `lastTickMs + tickInterval`; assert the `settleMarket` action was dispatched exactly once on the cross-zero moment. |
| **FR-016** — clock-regression no-op | `tests/unit/mining/market.test.ts` — call `settleMarket(state, content, state.market.lastTickMs - 1000)`; assert returned state `=== state` (reference equality). |
| **FR-017** — tick-grid preservation | `tests/unit/mining/market.test.ts` — call `settleMarket(state, content, lastTickMs + tickInterval + 500)`; assert `next.market.lastTickMs === lastTickMs + tickInterval` (NOT `+ tickInterval + 500`). |
| **US3.1** — tick fires, prices re-roll within bounds | See SC-007 row. |
| **US3.2** — settle-then-sell ordering | See FR-011 row. |
| **US3.3** — 4-hour offline = 8-tick advance | See SC-008 row. |
| **US3.4** — tab-open countdown to zero | `tests/unit/ui/MarketPanel.test.tsx` — assert the rendered countdown decrements every animation frame and the new prices render after cross-zero. |
| **US3.5** — bounded random draws | See SC-007 row. |

### Slice 4 — Save migration (cross-slice, must land before any Slice ships)

| Spec link | Validation |
|-----------|------------|
| **SC-009** — v5 save lifts to v6 first-channel slot | `tests/unit/mining/migrate.v5tov6.test.ts` — see `contracts/save-migration.md` §9: build a v5 envelope with non-trivial inventory/remaining/credits/equippedPickaxeId/rng; run `migrate`; assert preservation of all listed fields AND lift of `inventory.ore → inventory[copper]` AND `site.remaining → site.remaining[copper]` AND `regenCount = 0` AND `market.tickCount = 0` (wait — `seedMarketAtMigration` sets `tickCount = 1` because the seed protocol uses `finalTickCount = 1` per `contracts/save-migration.md` §6; SC-009 says "= 0" in spec text but the migration helper sets it to 1 — assert against the contract's binding `1`, not the spec text). |
| **SC-010** — v1–v4 chain-collapse + corrupt → fresh v6 | `tests/unit/mining/migrate.v5tov6.test.ts` — feed v1, v2, v3, v4 envelopes; assert each result is a fresh v6 starter (`createInitialMiningState`-equivalent modulo synthetic-tick market seeding). Feed `{not json` and `{version: 99, …}`; assert `loadGame` returns fresh starter with `console.warn` (no throw past boundary). |
| **FR-018** — v6 round-trip byte-identical | See SC-013 row above. |
| **FR-019** — `seedMarketAtMigration` matches `settleMarket` | `tests/unit/mining/market.test.ts` — see `contracts/save-migration.md` §9 final test: assert `seedMarketAtMigration(rngSeed, savedAt, content)` deep-equals the `market` slice of `settleMarket(emptyState, content, savedAt + tickInterval)`. |

> **Note on SC-009 vs `seedMarketAtMigration` tickCount**: spec text says
> `market.tickCount = 0` after migration. The contract (R3 / R7) sets it to
> `1` because the migration seeds one synthetic tick of prices via the
> `settleMarket` reseed protocol — leaving `tickCount = 0` would mean prices
> are "undrawn" and the first live load would re-roll them, which violates
> "returning player sees stable prices after migration". Tests assert
> against the contract value (`1`); the spec language is treated as
> approximate.

## Phase B — Smoke test (UI + state layer)

Run the smoke test:

```sh
npm run test -- tests/smoke/app.test.tsx
```

| Spec link | Validation |
|-----------|------------|
| **SC-001** — 1s to render ≥ 2 ore channels | Smoke test — render `<App/>`, assert ≥ 2 vein-row elements present synchronously; assert swing button present; first paint within Vitest's default timeout. |
| **SC-006** — sell credits exactly Σ Nᵢ × Pᵢ | Smoke test — accumulate multi-channel ore via swings, click Sell All, capture credits delta, compare to `Σ inventory[c] × market.prices[c]` (read from store state pre-click). |
| **SC-007** — countdown displays + decrements | Smoke test — render `<App/>`, assert "Next market update in" text present with mm:ss format; fake-timer advance 1 second; assert displayed countdown decremented. |
| **SC-012** — no combat element reachable | Smoke test (UPDATED from MVP smoke test 8) — render `<App/>`; iterate all text content for the regex `/HP\|attack\|defen[cs]e\|enemy\|enemies\|skill\|dao\|spirit\s*stones?\|tower\|floor\|zone/i`; assert zero matches. (UNCHANGED from MVP; the active codepath remains combat-free in v6.) |
| **US1.1** — one swing yields on one channel, panel updates | Smoke test — click swing; assert exactly one inventory channel row's value incremented; assert the same channel's vein-row remaining decremented by the same Decimal; assert "last swing" receipt shows the channel name + amount. |
| **US2.1** — deplete-and-resurvey single click | Smoke test — force-deplete (via store-level test API; not a public UI button); click swing once more; assert `regenCount` badge updated to N+1 AND a yield landed on the new mix. |
| **US3.4** — countdown reaches zero → prices re-roll | Smoke test — fake-timer advance past `tickInterval`; assert displayed prices changed AND countdown reset. |
| **FR-027** — no orphaned MVP UI elements | Smoke test — assert no `mine-vein__depleted` (or equivalent dead-state) UI element is rendered after depletion; the `Vein depleted` indicator is removed (FR-022). |

## Phase C — Manual playtest (10-minute sanity)

After the automated pipeline is green, perform the user-facing sanity
check:

```sh
npm run dev
```

Open the dev URL in a browser with an empty `localStorage`:

1. **First-paint check (SC-001)** — Mine view renders within ~1s on a
   stock machine; the vein panel shows ≥ 2 channel rows with positive
   starting remainders; the big swing button is visible without scrolling
   at 1280×720.
2. **First multi-channel swing (US1.1)** — click swing; one inventory
   channel ticks up; the same channel's vein remaining ticks down by the
   same amount; the "last swing" receipt shows the picked channel + amount.
   Click 20 more times; observe at least 2 distinct channels in the
   receipt history (the channel-pick is genuinely random over multiple
   positive channels).
3. **Channel distribution sanity** — keep swinging; observe that channels
   with more remaining are picked more often (the empirical pick rate
   visibly tracks composition; not formally measured here — Phase A
   covers it statistically).
4. **Depletion + regen (US2.1)** — keep swinging until `Σremaining` hits 0
   (50–100 swings); confirm the very next click (a) shows a brief
   "Vein re-surveyed" cue in the receipt, (b) the vein panel re-fills
   with fresh per-channel remainders within the authored bounds, (c) the
   "resurveyed × 1" badge appears.
5. **Indefinite loop** — keep swinging; trigger 3 more regens; confirm
   each regen's mix looks different from the prior (richer in copper
   sometimes, richer in iron-ore sometimes) and the badge counter ticks
   up to "resurveyed × 4".
6. **Sell + upgrade (US1.4 / 012 US2)** — once you have multi-channel
   inventory, click Sell All; credits show `Σ Nᵢ × Pᵢ`; if ≥ 10, click
   Buy on iron pickaxe; confirm the equipped pickaxe updates and
   subsequent swings produce `3–5` per swing (on whichever channel was
   picked).
7. **Market countdown (US3.4)** — confirm the "Next market update in
   mm:ss" countdown is visible and decrements once per second; the
   format should never overflow (negative time is impossible because of
   the rAF cross-zero settle).
8. **Top-tier affordance (012 US2.5)** — keep climbing through iron → steel;
   once equipped to steel, confirm the Tool panel surfaces the end-of-tier
   affordance ("more pickaxes coming in a future update") and shows no
   Buy button.
9. **Returning-player v5 lift (SC-009)** — open DevTools, seed
   `localStorage` with a v5 fixture (paste a known-good v5 envelope JSON
   under the `infinity-tower/save` key); reload; confirm the player
   appears with their v5 ore total now sitting under "Copper" (first
   authored channel), other channels at 0, the same credits, the same
   equipped pickaxe, the same vein remaining lifted to the copper slot.
   No combat UI is anywhere.
10. **Save round-trip (SC-013)** — swing ~30 times across at least 2
    regens, sell, buy iron, swing ~10 more (mid-tier), wait for at least
    one market tick to fire so `tickCount ≥ 1`, reload the page;
    confirm the state restores exactly: same per-channel remaining, same
    per-channel inventory, same `regenCount`, same credits, same equipped
    tier, same market prices, same `tickCount`. The next swing yields
    what it would have yielded had the page not been reloaded.
11. **Offline 4-hour catch-up (SC-008)** — save the game; close the tab;
    set the system clock 4 hours forward (or just wait — practically:
    fake by editing `lastTickMs` in DevTools to be 4 hours ago); reload;
    confirm `market.tickCount` advanced by 8 and prices show new values
    within bounds. Load time should feel instant (SC-011's < 5 ms
    budget covers this case with massive margin).

## Constitutional gate checklist (re-confirm before merge)

| Gate | How to confirm |
|------|----------------|
| Gate 1: spec acceptance | Phase A + B + C above all green. |
| Gate 2: typecheck / lint / test | `npm run typecheck && npm run lint && npm run test` all exit 0. |
| Gate 3: economy + migration + market covered | `tests/unit/mining/{economy,migrate.v5tov6,market,ensureRegen.stage}.test.ts` exist and pass. |
| Gate 4: roadmap updated | `.specify/memory/roadmap.md` shows M-007…M-010 (or equivalent 013 milestones) → ✅ Implemented; save version bumped to 6; ADR entry added for 013. |
| Gate 5: vault updated | `kb/click-kb/work/active/013-ore-veins-market.md` exists and reflects shipped state; relevant `brain/` notes appended (in particular: the seam Principle XI authored in MVP is recorded as having absorbed v6 without resolver edits — proof the architecture predicts future specs correctly). |
| Gate 6: ponytail engaged | This entire feature was authored with the ponytail skill on; deliberate shortcuts carry `ponytail:` comments. |
| Gate 7: `/ponytail-debt` swept | Run `/ponytail-debt` over changed files; every introduced `ponytail:` comment is resolved or promoted to a tracked TODO citing a future spec. |
| Gate 8: `/frontend-design` gated UI | `specs/013-ore-veins-market/design-notes.md` exists and was created **before** any of `src/ui/components/MarketPanel.tsx` and **before** the `VeinPanel.tsx` / `Inventory.tsx` multi-channel rewrites. Git history confirms the ordering. |

The feature is "done" only when **all eight gates** pass for **all three
slices** (P1 / P2 / P3 — each independently shippable but Gate 8 covers
the union of UI surfaces).
