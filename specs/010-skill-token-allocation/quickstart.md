# Quickstart: Skill Token Allocation & Stat Mastery

**Feature**: `010-skill-token-allocation` · **Phase**: 1 · **Status**: validation guide

How to prove the feature works end-to-end. Math lives in
[contracts/skill-market.md](./contracts/skill-market.md); state shapes in
[data-model.md](./data-model.md). This guide references them rather than restating implementation.

## Prerequisites

- Node + the repo installed (`npm install`).
- Engine tests run headless (pure functions, no DOM): `npx vitest run`.
- UI smoke check: `npm run dev` and open the **Skills** tab + **Home** (single Attack).

## Unit validation (primary — `tests/unit/`)

Run `npx vitest run tests/unit/skills.test.ts tests/unit/migrate.test.ts`. Each scenario maps to a success
criterion; all use a fixed `T0` and explicit `nowMs` (no real clock), matching the determinism contract.

| # | Scenario (Given → When → Then) | Verifies |
|---|--------------------------------|----------|
| 1 | Fresh dao, no skills → read power & Attack → equals base from attributes; Home has one Attack action | **SC-001**, FR-003 |
| 2 | Spirit Stones = first skill `basePrice` → allocate 1 token → cost deducted exactly, `tokens = 1` | **SC-002**, FR-005 |
| 3 | Allocate tokens 1→4 → each `tokenPrice(skill, n)` strictly greater than the last; skill A `basePrice` ≠ skill B `basePrice` | **SC-003**, FR-006 |
| 4 | Skill with 2 tokens vs 1 token, advance equal `nowMs` → both level up; 2-token gains ~2× XP; 0-token skill unchanged | **SC-004**, FR-010/011/012 |
| 5 | Second skill while first `< level 5` → allocate rejected (identity); push first to level 5 (incl. one offline span) → second becomes allocatable | **SC-005**, FR-008/009 |
| 6 | Allocate then remove a token → count drops, full LIFO refund returns Spirit Stones to prior amount, `level` retained; remove to 0 → no XP over elapsed time; re-allocate → leveling resumes | **SC-006**, FR-013/014 |
| 7 | Allocate with `spiritStones < price`, and allocate into a locked skill → both rejected with `=== state` | **SC-007**, FR-007 |
| 8 | Add a 6th skill as a pure `content/skills.ts` entry → it prices/levels/unlocks with no engine edit | **SC-008**, FR-015 |
| 9 | Load a v3 save (`skills: { id: epochMs }`) → migrates to v4; Spirit Stones, character level, climb, and previously-owned skill ids preserved | **SC-009**, FR-018 |
| 10 | Settle the same saved state at the same `nowMs` twice → identical `level`, `xp`, bonuses | **SC-010**, FR-017 |

### Worked expectations (from the contract's starting tuning)

- **Price curve** (`iron-body`, `P0=50`, `g_p=1.6`): allocate costs **50, 80, 128, 205** for tokens
  1–4. Remove the 4th → refund **205**, next price back to **205** (SC-003, SC-006).
- **Stat bonus** (`a=1`, `g_s=1.15`): level 0 → **0** (SC-001); level 5 → **≈ 6.74**; level 10 → **≈ 20.3**.
- **Leveling** (`xpB=60`, `xpE=1.5`, `r1=1`): 1 token for 60 min ⇒ 60 XP ⇒ reaches **level 1** (L0→1
  needs 60). 2 tokens for 60 min ⇒ 120 XP ⇒ further (SC-004).
- **Chain**: `iron-body` must reach **level 5** before `sword-intent` allocates (SC-005).

## UI smoke (secondary)

1. `npm run dev` → **Home**: confirm exactly one **Attack** button; pressing it deals damage from total
   power (FR-003, SC-001).
2. **Skills** tab: first skill unlocked at level 0 / 0 tokens showing its `basePrice`; others locked with
   "previous skill at level 5" hint.
3. Earn Spirit Stones (attack a few times) → **Allocate** into the first skill → price deducts, token count
   rises, next price increases; leave it and watch level/bonus tick up (existing 1 s clock tick).
4. **Remove** a token → count drops, Spirit Stones refunded, level unchanged.

## Gates (must pass before merge)

- `npx vitest run` green (engine + migration).
- `npx tsc --noEmit` clean (strict types for new `SkillProgress` shape).
- Lint/format per repo config.
- Manual: a pre-feature (v3) save loads with no visible loss of Spirit Stones, level, or climb position.
