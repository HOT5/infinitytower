# Quickstart: Verify Mining XP Purpose (056)

CI-only. No screenshots — Playwright probes assert DOM text and state only.

## Prerequisites

- Node/npm available; `npm install` done.

## 1. Unit tests (CI)

```bash
npm run test -- tests/unit/mining/research.test.ts tests/unit/mining/prestige.test.ts tests/unit/content/mining-content.test.ts tests/unit/save/migration.test.ts
```

Expected: gate reject order (level check between prereqs and cost); gates
reject at 7/9/14/19, succeed at 8/10/15/20; prestige at 25/30/50 grants
1/2/6 and resets level to 1 with everything else unchanged; tree purchases
deduct 1/1/2, persist across re-prestige and reload; v19 → v20 migration
seeds zero prestige state.

## 2. Playwright probes (live dev server, no screenshots)

```bash
npm run dev   # then run the probes against it
```

Probe scenarios:

1. **Level reason**: set mining level 7 with RP + prereqs for
   `gold-smelting`; assert the research screen shows
   `Requires Mining level 8 — you are 7` and Buy is rejected.
2. **Gate opens**: raise level to 8; assert the purchase succeeds.
3. **Prestige**: raise level to 25; assert the prestige button shows the
   grant (1 point); click it; assert level 1, prestige points 1, and the
   automation tree is now unlocked.
4. **Tree**: buy `auto-sell` (1 point); assert it is owned and the pool is
   empty; attempt `yield` (2 points) and assert rejection with no deduction.

## 3. Full gates

```bash
npm run typecheck && npm run lint && npm run test
```
