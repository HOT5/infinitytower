# Quickstart: Core Clicker MVP

**Feature**: `001-core-clicker-mvp` · **Phase**: 1

How to scaffold, run, test, and manually verify the MVP. This mirrors the acceptance
scenarios in [spec.md](./spec.md) and the structure in [plan.md](./plan.md).

## Prerequisites

- Node.js 18+ and npm
- A modern browser

## 1. Scaffold (one-time, done during `/speckit.implement`)

```bash
npm create vite@latest . -- --template react-ts   # if not already scaffolded
npm install
npm install break_infinity.js
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

Add scripts to `package.json`:

```jsonc
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit",
    "lint": "eslint ."
  }
}
```

## 2. Run the dev server

```bash
npm run dev
# open the printed http://localhost:5173
```

## 3. Run the tests

```bash
npm run test        # economy + tick + actions + migration unit tests
npm run typecheck   # strict TS; no native number in economy
```

## 4. Manual verification (acceptance walkthrough)

| Step | Action | Expect | Spec |
|------|--------|--------|------|
| 1 | Load fresh game | Essence shows `0`; Tower + counter visible | US1 |
| 2 | Click the Tower once | Essence becomes `1` | US1 #1 |
| 3 | Click rapidly to 1,000 | Counter reads `1,000` / `1.00K` (per notation) | US1 #2 |
| 4 | Buy **Spark Floor** | Essence drops by its cost; owned = 1 | US2 #1 |
| 5 | Stop clicking ~10s | Essence rises on its own (passive) | US2 #3, SC-003 |
| 6 | Try to buy when too poor | Purchase rejected; Essence unchanged | US2 #2 |
| 7 | Buy same Floor again | Next cost is higher (× growth) | US2 #4 |
| 8 | Unlock **Focused Mind** | Per-click gain at least doubles | US3 #2, SC-004 |
| 9 | Unlock **Resonance** | Passive rate increases | US3 #3 |
| 10 | Reload the page | Essence, Floors, Skills all restored | US1 #4, US2 #5, US3 #5, SC-005 |
| 11 | DevTools → set Essence huge (e.g. 1e1000) | Renders compact, no `Infinity`/`NaN` | SC-002 |
| 12 | Use **Reset**, confirm | Game returns to fresh state | FR-015 |

## 5. Big-number sanity (run in console or a test)

```ts
import { d } from "./src/lib/decimal";
const x = d("1e308").times(d("1e308"));   // would overflow native number
console.log(x.toString());                // ~1e616 — still valid, not Infinity
```

## 6. Definition of Done (per Constitution quality gates)

- [ ] All acceptance steps above pass.
- [ ] `npm run typecheck`, `npm run lint`, `npm run test` are green.
- [ ] Economy + migration functions have unit tests.
- [ ] Save load/upgrade verified (reload keeps progress; corrupt save → graceful).
- [ ] **Feature Ledger** (`.specify/memory/roadmap.md`) updated: statuses, Current State
      Snapshot, content counts, save version.

## 7. Next features (after MVP) — see the Feature Ledger

Upgrades (F-010) → Offline progress (F-011) → Tower Ascension prestige (F-012) →
Automation (F-013) → Dimensional Collapse (F-014). Each starts with `/speckit.specify`.
