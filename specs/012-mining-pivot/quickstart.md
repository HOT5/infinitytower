# Phase 1 — Quickstart: Validation Guide

**Feature**: `012-mining-pivot` · **Date**: 2026-06-21

This is the runnable validation guide for the Mining Pivot MVP. It does not
duplicate implementation details (see [`data-model.md`](./data-model.md) and
[`contracts/`](./contracts/)); it tells you **how to prove the feature works
end-to-end** against every Success Criterion (SC-001 … SC-010) and every User
Story acceptance scenario.

## Prerequisites

- Node 20+ and the existing repo on the `012-mining-pivot` branch.
- `npm install` — no new dependencies were added; `package.json` matches `main`
  modulo any version pin updates outside this spec's scope.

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

## Phase A — Engine + content unit tests (no UI)

Run a focused slice while iterating on the engine layer:

```sh
npm run test -- tests/unit/mining/
```

| Spec link | Validation |
|-----------|------------|
| **SC-002** — every yield ∈ `[yieldMin, yieldMax]` | `tests/unit/mining/extract.stage.test.ts` — seed an RNG, fold the `extract` stage 100 times, assert every `yields.ore` is between the tier's authored bounds OR the clamped vein remainder OR 0 (once depleted). |
| **SC-003** — byte-identical replay | `tests/unit/mining/resolver.test.ts` — `resolve` from the same initial site + same seed + same swing count twice; assert byte-identical `{ yields, nextSite, rng }` on every iteration. |
| **SC-004** — vein depletes in 50–100 rusty swings | `tests/unit/mining/resolver.test.ts` — fixed-seed loop until `remaining = 0`; assert the swing count is in `[50, 100]`. |
| **FR-004** — over-roll clamp | `tests/unit/mining/extract.stage.test.ts` — seed a vein with `remaining = 1`, swing with rusty (`yieldMin = 1, yieldMax = 2`); assert yield ≤ 1 and `remaining = 0`, never negative. |
| **FR-015 / Edge case** — depleted vein no-op | `tests/unit/mining/extract.stage.test.ts` — seed `remaining = 0`; swing 10 times; assert yields stay `{ ore: 0 }` and remaining stays `0`. |
| **SC-006** — sell math round-trip | `tests/unit/mining/economy.test.ts` — `sellAll({ inventory: { ore: d(N) }, credits: d(C), ... }, content)` returns `{ inventory: { ore: d(0) }, credits: d(C + N) }`; tested at large N (1e9, 1e30) for no drift. |
| **SC-007** — geometric cost curve | `tests/unit/mining/economy.test.ts` — iterate content.pickaxes; assert each pair's `upgradeCost(n+1) / upgradeCost(n) ∈ [2.0, 3.0]` and monotone. |
| **FR-012 / Edge case** — insufficient credits → no-op | `tests/unit/mining/economy.test.ts` — `buyUpgrade` with `credits < nextTier.upgradeCost` returns state unchanged (deep equal). |
| **FR-013 / Edge case** — top-tier owned → no-op | `tests/unit/mining/economy.test.ts` — `buyUpgrade` when `equippedPickaxeId = "steel"` returns state unchanged (no next tier). |
| **SC-005** — rich v4 → fresh starter | `tests/unit/mining/migrate.v4tov5.test.ts` — build a v4 envelope with populated `activeRun`, allocated `skills`, accrued `spiritStones`, dao attributes, lifetime stats; pass through `migrate`; assert the resulting v5 state deep-equals a fresh `createInitialMiningState(content, env.savedAt)` (using `env.savedAt` as the seed). |
| **SC-009** — every legacy version + corrupt → fresh | `tests/unit/mining/migrate.v4tov5.test.ts` — feed v1, v2, v3, v4, corrupt JSON, and a `{ version: 99, ... }` envelope into `loadGame`; assert no throws past the load boundary; assert each produces a fresh starter mine. |
| **SC-010** — v5 round-trip byte-identical | `tests/unit/mining/migrate.v4tov5.test.ts` — build a mid-game v5 state (partially-depleted vein, mid-inventory, some credits, mid-tier pickaxe, non-zero RNG counter); `toEnvelope → JSON.stringify → JSON.parse → migrate → deserialize`; assert deep equality. |

## Phase B — Smoke test (UI + state layer)

Run the rewritten smoke test:

```sh
npm run test -- tests/smoke/app.test.tsx
```

| Spec link | Validation |
|-----------|------------|
| **SC-001** — 5s to first swing | `tests/smoke/app.test.tsx` — render `<App/>`, assert the Mine view + swing button are present synchronously (`getByRole("button", { name: /swing/i })`); fire one click; assert ore counter increments. |
| **US1 Acceptance Scenario 1** — swing increments ore + decrements vein | Smoke test — capture inventory + vein remaining before and after one swing click; assert the deltas match (same value, opposite signs). |
| **US2 Acceptance Scenario 1** — sell credits exactly N × sellPrice | Smoke test — accumulate ore via multiple swings, click Sell All; assert ore = 0 and credits = (previous ore) × 1. |
| **US2 Acceptance Scenario 3** — buy iron upgrade | Smoke test — accumulate enough credits, click Buy on iron tier; assert credits drop by exactly the cost and the pickaxe display reflects the new tier; subsequent swings yield in the new tier's range. |
| **SC-008** — no combat UI reachable | Smoke test — render `<App/>`; assert there is no `Spirit Stones` counter, no `HP` / `Attack` text, no `Tower` / `Skills` / `Stats` nav button. Snapshot-style negative assertion suffices. |
| **FR-022** — no combat copy | Same smoke test — iterate all rendered text content for the regex `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit|stones|tower|floor|zone/i`; assert zero matches. |

## Phase C — Manual playtest (5-minute sanity)

After the automated pipeline is green, perform the user-facing sanity check:

```sh
npm run dev
```

Open the dev URL in a browser with an empty `localStorage`:

1. **First-paint check (SC-001)** — Mine view renders within ~1s on a stock
   machine; the big swing button is visible without scrolling at 1280×720.
2. **First swing (US1.1)** — click swing; the ore counter ticks up by 1 or 2;
   the vein remaining ticks down by the same amount; the last-swing yield
   display reads `1` or `2`.
3. **Depletion (SC-004 / US1.3)** — click swing rapidly until the vein hits 0;
   confirm the count is in `[50, 100]`; the "vein depleted — more nodes coming
   in a future update" indicator appears; further swings yield 0 with no
   error.
4. **Sell + upgrade (US2.1, US2.3)** — restart (`reset` action) → swing ~10
   times → click Sell All; credits show `~10–20`; if ≥10, click Buy on iron;
   confirm the equipped pickaxe updates and subsequent swings produce
   `3–5` per swing.
5. **Top-tier affordance (FR-013 / US2.5)** — keep climbing through iron →
   steel; once equipped to steel, confirm the Tool panel surfaces the
   end-of-tier affordance ("more pickaxes coming in a future update") and
   shows no Buy button.
6. **Returning-player check (SC-005 / US3.1)** — paste a v4 save string from a
   pre-pivot build into the import field (or seed `localStorage` directly with
   the fixture from `tests/unit/mining/migrate.v4tov5.test.ts`); reload;
   confirm a fresh starter mine appears with zero ore, zero credits, full
   vein, rusty pickaxe — and no combat element is anywhere on screen.
7. **Save round-trip (SC-010)** — swing ~30 times, sell, buy iron, swing ~10
   more (mid-tier), reload the page; confirm the state restores exactly (same
   vein remaining, same inventory, same credits, same equipped tier); the
   next swing yields what it would have yielded had the page not been
   reloaded (the RNG counter is preserved).

## Constitutional gate checklist (re-confirm before merge)

| Gate | How to confirm |
|------|----------------|
| Gate 1: spec acceptance | Phase A + B + C above all green. |
| Gate 2: typecheck / lint / test | `npm run typecheck && npm run lint && npm run test` all exit 0. |
| Gate 3: economy + migration covered | `tests/unit/mining/{economy,migrate.v4tov5}.test.ts` exist and pass. |
| Gate 4: roadmap updated | `.specify/memory/roadmap.md` shows M-001…M-006 → ✅ Implemented; header save version → 5; ADR entry added for 012. |
| Gate 5: vault updated | `kb/click-kb/work/active/012-mining-pivot.md` exists and reflects shipped state; relevant `brain/` notes appended. |
| Gate 6: ponytail engaged | This entire feature was authored with the ponytail skill on; deliberate shortcuts carry `ponytail:` comments. |
| Gate 7: `/ponytail-debt` swept | Run `/ponytail-debt` over changed files; every introduced `ponytail:` comment is resolved or promoted to a tracked TODO. |
| Gate 8: `/frontend-design` gated UI | `specs/012-mining-pivot/design-notes.md` exists and was created **before** any of `src/ui/screens/MineScreen.tsx` / `src/ui/components/{VeinPanel,SwingButton,Inventory,ToolPanel}.tsx`. Git history confirms the ordering. |

The feature is "done" only when **all eight gates** pass.
