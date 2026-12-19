# Contract: Mining XP + Levels (feature 036, US2)

Binding contract for XP accrual, the level curve, and the feedback layer.
Decisions: research R1/R4/R5/R6/R8. Levels are FEEDBACK-ONLY (FR-012): no
bonus, unlock, price, yield, or speed effect anywhere.

## 1. Accrual point (FR-009/FR-014)

- Location: `reduceSwing` (`src/state/store.ts`), immediately after
  `resolve(...)` returns:
  `miningXp = (state.mine.miningXp ?? ZERO).add(tuning.miningXpPerUnit.mul(Σ result.yields))`
  where Σ is over all channels (`Object.values(...).reduce(add)` — the
  existing sumDecimalMap pattern).
- `result.yields` = EXTRACTED units: after wear-adjusted hits, per-channel
  remaining clamp, and the 030 researchBonus multiplication. Backpack
  headroom CUT does not reduce XP (units were extracted; they were just not
  banked) — R4.
- Player-only by construction: robots never call `reduceSwing` (they bypass
  `resolve` entirely — 030 R7); `offlineCatchUpMiner` and online auto-miner
  ticks award ZERO XP. No new gating code, no resolver change, 0 RNG draws
  added (SC-003).
- Blocked swings (zero headroom) return before resolve → no XP (unchanged
  early-return path).

## 2. Persistence (FR-013)

- Persisted: `MineState.miningXp?: Decimal` ↔ `SerializedMineState.miningXp?:
  string` (Decimal → string). OPTIONAL on both types (bars/furnace/research
  precedent): absent/malformed → seed `d(0)` + console.warn on deserialize;
  every runtime path seeds it (fresh state `d(0)`, `migrateV18toV19` writes
  `"0"`). Reads use `?? ZERO`.
- NEVER persisted: level. Derived at display time only (§3). XP only ever
  increases (accrual adds; no spend path exists in this feature).

## 3. Curve module (`src/engine/mining/xp.ts` — pure, Constitution IV)

- `xpForLevel(level: number): Decimal` — RuneScape formula
  `floor((1/4) × Σ_{l=1..L-1} floor(l + 300 × 2^(l/7)))`; frozen module-load
  table `LEVEL_XP` (index = level). Checkpoints PINNED by tests (FR-010/
  SC-004): `LEVEL_XP[2] = 83`, `LEVEL_XP[99] = 13_034_431`, `LEVEL_XP[1] = 0`.
  Thresholds are exact integers ≪ 2^53 (native accumulation is exact; the
  double-based floor matches the published formula's own arithmetic).
- `miningLevelFromXp(xp: Decimal): number` — largest L ∈ [1, 99] with
  `xp.gte(LEVEL_XP[L])` (frozen-table scan; Decimal comparison). Display
  level caps at 99 (RS convention); XP keeps accumulating beyond (virtual
  levels — spec Assumptions).
- `xpProgress(xp)` → `{ level, intoLevel = xp − xpForLevel(level),
  nextLevelXp = xpForLevel(level + 1) | null }`; `null` at 99 → UI shows MAX.
- No clock, no randomness, no state mutation; level is a native number ONLY
  as a bounded display value (1–99) — the repo's bounded-ratio exemption
  (`hitsLanded`, `rareFreq` precedent). XP math itself stays Decimal.

## 4. UI feedback (FR-011; design decision binding — research R8, frontend-design gate run at plan time 2026-12-19)

- Left-rail "survey stamp" above the shaft list: level numeral in Excalifont
  (`--ink-font`), `--gold`, small uppercase `--mut` "MINING" eyebrow.
- XP bar: reuse `.mine-vein__bar`/`__bar-fill` idiom (track, ember→gold
  gradient, 0.35 s width transition); width = `xpFillPercent(intoLevel,
  nextLevelXp)`; readout `formatPair(intoLevel, nextLevelXp)` (or "MAX" at
  99); `role="progressbar"` + `aria-valuenow/max/label` (block-progress
  precedent).
- Level-up toast: derived level diffed against a `useRef` previous value in
  `MineScreen` (the `prevInvRef` float-diff pattern). ONE toast per GAIN
  regardless of levels crossed (spec edge case; multi-level jump names the
  NEW level: "Mining Level 13"). One-shot overlay, top-center of the mine
  screen, `float-pop` keyframes idiom (~1.6 s), `aria-live="polite"`,
  `prefers-reduced-motion` fallback = instant. Keyed by counter like
  `floatRef`. No engine state, no timers in reducers.
- No new component file: inline JSX in `MineScreen.tsx` + ~30 lines CSS on
  existing tokens (ponytail — R8).

## 5. Acceptance mapping (spec US2 → tests, CI-only)

- SC-003: swing → XP += scale × Σ yields (seeded fixture); auto-miner tick +
  offline catch-up → XP unchanged (exact zero).
- SC-004: curve checkpoints (83 / 13,034,431); `miningLevelFromXp` at
  boundaries (82 → 1, 83 → 2); persisted XP → derived level equal after
  reload; XP > level-99 threshold → level 99, XP keeps growing.
- SC-006: identical state+seed with/without XP deltas → yields, prices,
  unlocks bit-identical (XP touches no gameplay path).
- Multi-level gain: one XP event crossing 2+ levels → single toast naming the
  new level (UI test or pure diff-helper test).