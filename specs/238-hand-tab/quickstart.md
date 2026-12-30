# Quickstart validation: Gathering Screen "Hand" Tab

**Feature**: specs/238-hand-tab | **Date**: 2026-12-30

Validation guide for the tasks/implement steps. Owner rules encoded here: **tests run in
CI only** (never invoke the test runner locally), **no code comments** in shipped code,
**npm only** (never pnpm), local gates are typecheck + lint.

## Prerequisites

- Branch `HOT5/238-specify` with the implement diff applied (uncommitted until the
  after-implement hook commits).
- Node deps installed (`npm install` if `node_modules` is missing).

## 1. Local gates

```bash
npm run typecheck
npm run lint
```

Both must be green. Do **not** run `npm test` / `npx vitest` locally.

## 2. CI

Push the branch; GitHub Actions runs the full suite and is the verification authority
(SC-006). The new/swept tests (data-model.md §Test ledger) cover: per-animal bounds over
≥1000 hits · determinism (same seed + same hit sequence → identical inventory and rng) ·
bat and chicken-egg zero cases · v29 save loads with defaulted rng · v30 round-trip
preserves rng · source/resource lists · rail keyboard over three locations · combat gate
on the Hand panel.

## 3. Playtest (`/web-game-playtest` on `npm run dev`)

Constitution XII gate list — real inputs, real game state, console clean:

1. **Tab exists**: open Gathering → the locations rail shows Forest, Mine, **Hand**;
   selecting Hand shows the title "Hand", the animal scene strip, and six rows
   (cow, pig, sheep, chicken, slime, bat), each with a pixel icon and a working **Hit**
   button. No row is disabled; no research/tool/quest gate (fresh save).
2. **Drops land**: hit the cow ~20 times → announcements name gained resources within
   the researched ranges (raw beef 0-2, leather 0-2); inventory grows. Hit the pig,
   sheep, chicken, slime likewise (chicken egg is rare by design). Hit the **bat** →
   a clear nothing-result announcement, row not broken.
3. **Rapid hits**: spam-click Hit on one animal → no out-of-range gain, no console
   error, store stays in sync.
4. **Inventory**: Inventory tab lists each new item with its icon; the name filter finds
   "Raw beef", "Slimeball", "Egg", etc.
5. **Keyboard rail**: focus the Forest plate → `ArrowRight` → Mine → `ArrowRight` →
   Hand → `ArrowRight` wraps to Forest; `End` → Hand; `Home` → Forest. Focus follows
   selection (`aria-selected` moves).
6. **Save compatibility**: with progress on the Hand tab, Settings → Export save →
   envelope `version` is 30; Import save round-trips. Then simulate an old v29 save
   (strip `rng` from the exported state, set `version: 29`, import) → loads with zero
   console errors, inventory/facts/counters preserved, Hand tab available.
7. **Combat gate**: rendered text on the Hand panel contains none of the forbidden
   vocabulary (no "HP"/"attack"/"enemy"-style words); toughness values are never shown.

## 4. Closing chores

`/ponytail-debt` (no `ponytail:` comments expected — owner rule forbids code comments),
Feature Ledger update (`.specify/memory/roadmap.md`), then commit + push via the
`speckit.git.commit-push` after-implement hook.