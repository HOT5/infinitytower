# Requirements Checklist: Backpack Capacity

**Purpose**: Quality gate for the 023-backpack-capacity spec before `/speckit-plan` → `/speckit-tasks` → implement.
**Created**: 2026-12-16
**Feature**: [spec.md](../spec.md)

## Completeness

- [x] CHK001 spec.md exists with user stories, acceptance scenarios, functional requirements, edge cases
- [x] CHK002 Every user story has a stated priority (P1–P5) and an independent test
- [x] CHK003 Success criteria are measurable and tied to engine-observable outcomes (SC-001…SC-010)
- [x] CHK004 Scope / out-of-scope is explicit (per-shaft backpacks, slot-count model, session concept deferred)

## Open Questions

- [ ] CHK005 **[OPEN QUESTION]** per-tap vs per-session/per-tick limit unit is surfaced with two options + trade-offs — **owner decision required before Phase 9**
- [x] CHK006 The open question is marked `[DEFERRED]` on FR-029/FR-030 so the capacity-only MVP is not blocked by it
- [x] CHK007 Capacity representation (total volume vs slot count) is recorded as a reversible recommendation, not a locked decision

## Constitution Alignment

- [x] CHK008 Capacity is authored declarative content (Constitution II) — not an engine special-case
- [x] CHK009 All quantities are Decimal via `src/lib/decimal.ts` (Constitution III)
- [x] CHK010 Engine stages are pure; no `Math.random()`/`Date.now()` (Constitution IV); blocked swing advances RNG by zero
- [x] CHK011 Resolver fold is never edited; enforcement is new pure stages + additive context widen (Constitution XI)
- [x] CHK012 Save v11→v12 forward migration; `loadGame()` never throws; no progress loss (Constitution V)
- [x] CHK013 No combat vocabulary introduced; smoke gate applies (Constitution VII)
- [x] CHK014 `/frontend-design` gate required before any UI surface change (Constitution XII)

## Integration Risks

- [x] CHK015 Auto-miner post-resolution yield multiplier leak is identified (research §R4.1) and has a dedicated FR/SC (FR-017, SC-005)
- [x] CHK016 Offline catch-up bypasses `resolve()`; headroom bound required (research §R4.2, FR-018, SC-006)
- [x] CHK017 Legacy over-capacity inventory is preserved, not truncated (FR-025)
- [x] CHK018 Content-load assertion prevents the unwinnable full-and-stuck state (FR-011)

## Testing

- [x] CHK019 Tests are specified per story but flagged **CI-only** (owner policy) — no local run tasks
- [x] CHK020 A hammering test covers "no path pushes inventory above capacity" (SC-009)

## Notes

- Check items off as completed: `[x]`
- CHK005 is the only blocking item — it gates Phase 9 (conditional), not the capacity-only MVP.
- Items numbered sequentially for easy reference.