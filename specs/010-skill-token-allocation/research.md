# Phase 0 Research: Skill Token Allocation & Stat Mastery

**Feature**: `010-skill-token-allocation` · **Phase**: 0 · **Status**: COMPLETE

All spec `[NEEDS CLARIFICATION]` markers were resolved during `/speckit.specify` (A/A/A). This document
settles the remaining **implementation-shape** decisions the plan flagged: price indexing, the XP /
token-rate / stat-bonus formulas, the determinism mechanism, and the v3→v4 migration mapping. Concrete
literals are **starting tuning** (`content/skills.ts`, `content/tuning.ts`); the *shapes* below are the
contract.

---

## D1. Token price indexing (FR-006, FR-013)

- **Decision**: `tokenPrice(skill, allocated) = round(basePrice_skill × priceGrowth^allocated)`, where
  `allocated` = the number of tokens **already** in the skill (**0-based**). The **first** token costs
  `basePrice × priceGrowth^0 = basePrice`. Allocating costs `tokenPrice(skill, tokens)`; the refund for a
  removal is `tokenPrice(skill, tokens − 1)` (the most-recent token, exact LIFO).
- **Rationale**: Spec US2 + the "Exact affordability" / "base first-token price" edge cases state the first
  token equals the authored base price, and FR-013 requires that after a removal the next-token price
  returns to *exactly* that token's price. A 0-based index on the current count makes allocate and refund
  the same closed-form expression — no stored price history needed.
- **Alternatives considered**: (a) 1-based `growth^(allocated+1)` — rejected: first token would cost
  `base × growth`, contradicting "first token = base price". (b) Store a stack of paid prices — rejected:
  redundant state; the closed form is exact and cheaper (Ponytail X).

## D2. Stat-bonus compounding (FR-001, FR-002)

- **Decision**: a skill grants one authored attribute (`str|agi|int`). Its bonus at level `L` is the
  **geometric series sum**
  `skillStatBonus(L) = statAmount × (statGrowth^L − 1) / (statGrowth − 1)`  (with `statGrowth > 1`).
  At `L = 0` this is **0**; each additional level adds a geometrically larger increment
  (`statAmount × statGrowth^(L−1)` for the L-th level). The bonus is added to the matching base attribute,
  then the **existing `deriveStats`** computes Attack/HP/Defence/MP from the summed attributes.
- **Rationale**: Realizes FR-001's "per-level bonus compounds as `amount × growth^level`, not flat
  `level × amount`" while guaranteeing SC-001 (an untouched / level-0 skill contributes nothing, so a
  skill-free character is unchanged). Folding into attributes — not a separate attack line — makes skills
  "compound into overall power" through one resolution path (FR-002, Constitution XI), and removes the old
  additive `skillsAttackBonus`.
- **Alternatives considered**: (a) `bonus(L) = amount × growth^L` — rejected: non-zero at level 0, so a
  fresh skill would silently buff a "no-skills" character and break SC-001. (b) Flat `L × amount` — rejected:
  the spec explicitly forbids flat scaling. (c) Bonus added directly to derived Attack — rejected: bypasses
  the attribute pipeline and the single-resolution-path principle.

## D3. XP curve & token→rate (FR-010, FR-011, FR-012)

- **Decision**: per-skill authored curve, reusing the project's `round(base × n^exp)` shape:
  - `skillXpRequired(L) = round(xpBase_skill × (L + 1)^xpExponent_skill)` — XP to go from level `L` to
    `L + 1` (so level 0→1 needs `xpBase`).
  - `skillXpRate(tokens) = xpPerTokenPerMin_skill × tokens` (XP **per minute**), **linear in tokens**:
    0 tokens ⇒ rate 0 (paused, FR-012); more tokens ⇒ strictly faster (FR-011).
- **Rationale**: Mirrors the established player XP curve (`stats.ts` `xpRequired`) so the math is familiar
  and Decimal-clean. Linear token scaling is the simplest function meeting "more tokens → faster" while
  keeping 0 tokens at exactly 0 — no special-casing.
- **Alternatives considered**: super-linear token scaling (`tokens^k`) — deferred as tuning; the contract's
  *shape* (`rate = f(tokens)` with `f(0)=0`, monotonic) admits it later without an engine change.

## D4. Determinism & offline leveling (FR-017, FR-010)

- **Decision**: store per-skill `{ tokens, level, xp }` and **settle** all skills against the already-persisted
  global `lastTick`. `settleSkills(state, content, nowMs)` is pure: for each skill with `tokens ≥ 1`, bank
  `xp += skillXpRate(tokens) × (nowMs − lastTick)/60000`, then `while xp ≥ skillXpRequired(level): xp −=
  …; level += 1` (a single span may cross many levels), and finally set `lastTick = nowMs`. Every state-
  advancing action (punch, allocate, remove) and the load path settle first; allocate/remove must settle
  **before** changing `tokens` because the rate depends on the token count.
- **Rationale**: Level can no longer be a pure function of unlock time because the XP rate changes whenever
  tokens change — XP must be *banked*. Settling against `lastTick` (already serialized & migrated) reuses an
  existing seam (Ponytail X), keeps the engine clock-free (`nowMs` is an input), and makes replay identical
  (SC-010). Offline catch-up is one closed-form accrual + a bounded level loop.
- **Alternatives considered**: (a) derive level from `(now − unlockedAt) × rate` like feature 006 — rejected:
  invalid once the rate varies over time. (b) per-skill `settledAt` timestamps — rejected: redundant with the
  global `lastTick`, which all skills share because they settle together.

## D5. Chain unlock (FR-008, FR-009)

- **Decision**: skills are an **ordered list**; `isSkillUnlocked(state, content, index)` is `index === 0 ||
  skillLevelOf(previousSkill) ≥ 5`. Level is read from settled state, so an offline span that crosses level 5
  unlocks the next skill immediately on the next interaction (spec "Level-5 unlock timing" edge). Allocation
  into a locked skill is rejected with no state change.
- **Rationale**: A linear `prev.level ≥ 5` predicate over the authored order is the literal spec rule and
  needs no extra data beyond list position. `unlockLevel = 5` lives in tuning so it is data-tunable.
- **Alternatives considered**: arbitrary prerequisite graph — rejected: spec says linear chain (YAGNI, X).

## D6. Save migration v3 → v4 (FR-018, SC-009)

- **Decision**: bump `CURRENT_SAVE_VERSION` to `4` and add `migrateV3toV4`. The legacy `skills:
  Record<string, number>` (`skillId → unlockEpochMs`) maps to `skills: Record<string, SkillProgress>` where
  each previously-owned skill becomes `{ tokens: 0, level: "0", xp: "0" }` (present, unlocked-by-virtue-of-
  being-the-chain-head-or-reachable, starting fresh in the new mechanic). All other fields pass through
  untouched; `reconcileWithContent` drops unknown skill ids and tolerates the new shape. `lastTick` carries
  over as the settle anchor.
- **Rationale**: The spec's Assumptions explicitly green-light this reframe: "no loss" is defined as
  preserving **Spirit Stones, character level, climb position, and previously-owned skills**; precise
  level/token carry-over is "starting tuning, not progress-affecting." Mapping owned skills to a level-0
  entry keeps their identity (not silently dropped) while resetting only the brand-new token/XP mechanic.
- **Alternatives considered**: (a) convert old wall-clock skill level into a starting `level` — rejected:
  the old "level" was an attack-per-minute count with no clean equivalence to the new stat levels, and the
  spec marks the mapping as non-protected tuning. (b) Drop the `skills` field entirely on migrate — rejected:
  loses the "previously-owned skills preserved" guarantee (SC-009).

## D7. UI — single Attack & market panel (FR-003, US2/US5)

- **Decision**: keep the existing single **Attack** button (`CombatView.tsx`); no second combat action is
  added. `CompactPlayerStatus`/`CharacterPanel` compute derived stats from **effective attributes**
  (base + skill bonuses) so the shown Attack already includes skills — the separate "Your Attack = base +
  skillsAttackBonus" line is removed. `SkillsPanel.tsx` becomes the market: per skill show locked/unlocked,
  level, allocated tokens, current stat bonus, next-token price, and **Allocate** / **Remove** controls.
- **Rationale**: FR-003 requires exactly one combat *action*; that already holds, so US1 is a math fold, not a
  UI action change. The market lives on the existing Skills tab (no new navigation).
- **Alternatives considered**: a dedicated allocation modal — deferred (YAGNI); inline controls on the panel
  are enough for launch.

---

## Resolved unknowns summary

| Plan open item | Resolution |
|----------------|------------|
| First token = `growth^0` or `growth^1`? | `growth^0` (0-based on current count); first token = base price (D1). |
| Stat compounding formula | Geometric **sum** `amount × (growth^L − 1)/(growth − 1)`; 0 at level 0 (D2). |
| XP curve & token→rate | `round(xpBase × (L+1)^exp)`; `rate = xpPerTokenPerMin × tokens` (D3). |
| Store level or derive it | Store `{tokens, level, xp}`, settle against `lastTick`; rate varies so XP must bank (D4). |
| Migration mapping of legacy skills | Owned → `{tokens:0, level:0, xp:0}`; protected progress untouched (D6). |

**Output**: all implementation-shape unknowns resolved; ready for Phase 1 design.
