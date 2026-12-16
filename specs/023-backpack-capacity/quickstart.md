# Quickstart: Backpack Capacity

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md)

How to validate the feature once implemented. All verification is **CI-only** per owner policy — no local test runs.

## 1. Build & static gates

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm run build       # typecheck + vite build
```

All three must be green before any behavioural check.

## 2. Engine behaviour (CI test suite)

```bash
npm run test        # Vitest — runs in CI
```

Key assertions to confirm (see `tasks.md` for the owning tests):

| Check | What must hold |
|---|---|
| Full backpack swing | Deposit clamps to zero — inventory unchanged while the swing still resolves (vein/RNG advance) (SC-001) |
| Partial fill | Deposited = headroom; excess is cut (SC-002) |
| Sell → resume | Headroom restored immediately; next swing extracts (SC-003) |
| Upgrade purchase | Capacity += delta, credits deducted, persists across reload (SC-004) |
| Auto-miner gated | Full backpack ⇒ zero deposited over observation window (SC-005) |
| Offline bounded | 8-hour catch-up ≤ headroom (SC-006) |
| Hammering | No path pushes total inventory above capacity (SC-009) |

## 3. Save migration (CI)

Load fixtures through `loadGame()`:

- v11 without `backpackCapacity` → v12, starter default, zero field loss (SC-007)
- v1 → valid v12 via chain-collapse (SC-008)
- v12 malformed/missing capacity → fallback + warning, no throw
- Future version → fresh start, no throw
- Legacy inventory above starter capacity → preserved over-capacity, not truncated

## 4. UI smoke (manual, after `/frontend-design` gate)

```bash
npm run dev
```

- Open Inventory: fill indicator shows used/capacity; full state shows "sell to free space".
- Fill the backpack: swings keep working but deposit nothing new.
- Sell: headroom returns, deposits resume.
- Shop: capacity upgrade rows purchasable; disabled when unaffordable/maxed.
- Confirm no forbidden combat vocabulary leaks (smoke gate).

## 5. Feature Ledger

After the story ships, update `.specify/memory/roadmap.md` (Current State header, ledger row, Decision Log) and claude-mem via `memory_add`. Do **not** push or open a PR without the owner's command.