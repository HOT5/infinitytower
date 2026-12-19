# Phase 0 Research: Tier-Grouped Shafts + Mining Experience (feature 036)

Resolves every NEEDS CLARIFICATION / plan-step tuning decision from `spec.md`
(Assumptions §). All decisions trace to repo code (verified 2026-12-19 on
`036-tier-shafts-mining-exp` @ `6774e07`) or to owner decisions (Item 46,
2026-12-19). Precedents: 026 (vein rework), 025 (vein generation), 023
(derived-level convention), 028–030 (migration + tuning-knob patterns).

## R1 — XP-per-ore-unit scale factor: **1 XP per extracted unit**

- Decision: `tuning.miningXpPerUnit = d(1)` — one XP per ore unit extracted by
  a player swing. Authored as a `MiningTuning` field (repo convention: every
  gameplay knob lives in `tuning`, e.g. `hitsPerDensityTier`, worn knobs).
- Rationale / pacing verification (spec Assumptions flagged scale 1 for
  verification): the starter Copper body totals ≈ 128 ore (026 template A
  midpoints — `src/content/mining.ts` header comment, lines 368–372). At scale
  1, level 2 (83 XP, FR-010 checkpoint) lands at ~65% of one starter vein's
  depletion — roughly 50–80 wooden-pickaxe swings (023 comment: "~60–80
  starter swings to fill"). That matches the spec's pacing assumption ("level
  2 after roughly one starter vein's worth of player swings") and gives the
  first milestone inside the opening minutes — the right feel for a feedback
  layer. Level 99 (13,034,431 XP) ≈ ~102k vein depletions: long-tail
  progression, harmless because levels change no gameplay number (FR-012).
- Alternatives considered: per-swing XP (rejected — spec FR-009 says "per ore
  unit"; per-swing would make yield research invisible to the level); scale
  >1 (rejected — pacing already matches the spec assumption; owners can retune
  the single constant later).

## R2 — Per-tier spawn weights: descending ladder traced to former unlock-cost rank

- Decision: weights are descending integers ordered by each vein's FORMER
  shaft unlock cost (cheaper/more common = heavier), per tier pool:

| Pool | Vein (former unlock cost) | spawnWeight |
|---|---|---|
| Tier-1 | Copper (free/starter) | 4 |
| Tier-1 | Lignite Coal (10 cr) | 3 |
| Tier-1 | Coal (25 cr) | 2 |
| Tier-1 | Copper-Tin (50 cr) | 1 |
| Tier-2 | Magnetite (75 cr) | 11 |
| Tier-2 | Iron (100 cr) | 10 |
| Tier-2 | Europa (150 cr) | 9 |
| Tier-2 | Mineral Sand (250 cr) | 8 |
| Tier-2 | Garnet Tin (350 cr) | 7 |
| Tier-2 | Kaolinite Zeolite (500 cr) | 6 |
| Tier-2 | Salts (700 cr) | 5 |
| Tier-2 | Soapstone (900 cr) | 4 |
| Tier-2 | Oil Sand (1 100 cr) | 3 |
| Tier-2 | Dolomite (1 400 cr) | 2 |
| Tier-2 | Mica (1 800 cr) | 1 |
| Tier-5 | Gold (2 500 cr) | 2 |
| Tier-5 | Redstone (diamond-pickaxe gate — deepest) | 1 |

- Rationale: FR-003 wants rarer/deeper veins to roll less often; the former
  cost ladder IS the authored rarity ordering (026 research R7: unlock ladder
  ordered by CSV vein weight). A linear descending ladder keeps the ratio
  bulk:rarest at ~4:1 (tier-1), ~11:1 (tier-2), 2:1 (tier-5) — every body in
  every pool stays reachable (no zero/near-zero weights), satisfying SC-002's
  "rarer below bulk" without authoring a bespoke distribution per pool.
  Validator invariant `spawnWeight > 0` holds (min = 1).
- Traceability note: 026 set every weight to 1 because each node type hosted
  exactly ONE vein (research R2 — the draw was degenerate). This feature is
  the first to make the weights real; the ladder replaces the retired cost
  ladder as the rarity signal.
- Alternatives considered: geometric weights (rejected — steeper tails make
  deep bodies frustratingly rare early in a pool; linear is retunable in one
  edit); preserving exact cost ratios (rejected — 1 800:10 is unreadable as a
  weight and would zero-out reachability in practice).

## R3 — Consolidated shaft identity, bands, refresh policies

- Decision (ids are lowercase kebab per repo convention; the tier number
  encodes the grouping key so the migration table reads directly):

| New shaft id | displayName | Site id | Node type id | richnessTier | Unlock | tierBand | Refresh |
|---|---|---|---|---|---|---|---|
| `tier-1` | Surface Shafts | `tier-1-site` | `tier-1-veins` ("Surface Veins") | Surface | none (starter; `tuning.starterMineId = "tier-1"`) | {1, 2} | `free-unlimited` |
| `tier-2` | Iron Shafts | `tier-2-site` | `tier-2-veins` ("Iron Veins") | Rich | credits-earned 75, hint "Earn 75 cr to unlock" | {2, 4} | percent-of-value 0.28 |
| `tier-5` | Gold Shafts | `tier-5-site` | `tier-5-veins` ("Gold Veins") | Deep Rich | credits-earned 2500, hint "Earn 2500 cr to unlock" | {2, 6} | percent-of-value 0.30 |

- `dominantOreIds` (selector meta): tier-1 `["copper", "chalcopyrite", "coal",
  "lignite"]`; tier-2 `["magnetite", "brown-limonite", "banded-iron"]` (former
  Magnetite + Iron primaries); tier-5 `["gold", "redstone"]`.
- tierBand rationale: validator requires min ≥ 1, max ≥ min (no tighter rule).
  tier-1 = union of the four former {1,2} bands. tier-2 = union of former
  {2,3}/{2,4} bands (Magnetite's 4 is the max-with-headroom precedent). tier-5
  = former Gold band {2,6} — the pooled Gold body's primary mix includes
  tier-2 Magnetite, and 6 covers Redstone's hardness-6 gate; Redstone's former
  {5,6} is subsumed.
- refreshPercent rationale (validator bounds [0.25, 0.30]): tier-1 keeps the
  starter shaft's former `free-unlimited` policy (025 starter pacing:
  auto-regen without cost — `allowAutoRegen` in `resolver.ts` keys off this).
  tier-2 = 0.28, the middle of its pool's former 0.25–0.30 spread. tier-5 =
  0.30, exactly what Gold and Redstone both carried.
- Unlock ladder: 75 cr is the tier-2 group's first former threshold
  (Magnetite), 2500 cr is Gold's former threshold (FR-005, owner decision).
  Redstone's diamond-pickaxe gate folds in — extraction feasibility is
  unchanged because hardness-6 ores still require a hardness-6 pickaxe in the
  resolver (`eligibleOreIds`), independent of the shaft unlock rule.
- Alternatives considered: thematic ids ("surface-shafts" etc.) — rejected,
  tier-numbered ids make the 17→3 migration table self-documenting; keeping
  the old ids on the tier-1 shaft — rejected, "Copper Vein" would misdescribe
  a 4-vein pool.

## R4 — XP accrual point: inside `reduceSwing`, on Σ `result.yields`

- Decision: XP accrues in the store's pure swing reducer (`reduceSwing`,
  `src/state/store.ts`), immediately after `resolve(...)`:
  `miningXp += tuning.miningXpPerUnit × Σ result.yields` (Decimal sum over
  all channels, same `Object.values(...).reduce(add)` pattern as the existing
  float diff). `result.yields` are the EXTRACTED units after tool effects
  (wear-adjusted hits), the per-channel remaining clamp, and the 030
  `researchBonus` multiplication — exactly the "extracted units after
  research/tool bonuses" the brief names.
- Player-only by construction: auto-miners never call `reduceSwing` (robots
  bypass `resolve` entirely — 030 research R7; `offlineCatchUpMiner` likewise
  never touches the swing reducer), so FR-009 (zero robot XP, including
  offline catch-up) holds with no new gating code.
- Backpack cut: units over headroom are CUT from the deposit but were still
  EXTRACTED — XP is awarded on extraction (Σ yields), not on deposit. One
  fewer branch, and it matches FR-014's wording ("ore units actually
  extracted").
- No engine change: the resolver, its stages, and the RNG draw accounting are
  untouched (0 draws added). XP is state arithmetic in the reducer.
- Alternatives considered: a resolver stage appending XP to the result (adds
  an output field + fold change for zero benefit — the seam exists for EXTRACTION
  mechanics, and XP is player-only accounting the resolver cannot know about);
  XP on deposited units (rejected above).

## R5 — Level curve implementation: pure module, native threshold table, Decimal comparison

- Decision: new module `src/engine/mining/xp.ts` (engine layer — gameplay
  math must be pure/unit-testable, Constitution IV) exporting:
  - `xpForLevel(level: number): Decimal` — RuneScape formula
    `floor((1/4) × Σ_{l=1..level-1} floor(l + 300 × 2^(l/7)))`, thresholds
    precomputed ONCE at module load into a frozen native-number array
    (`[0, 0, 83, 175, ...]`, index = level; max 13,034,431 at 99 — exact in
    IEEE doubles, every partial sum ≪ 2^53).
  - `miningLevelFromXp(xp: Decimal): number` — largest level L ∈ [1, 99] with
    `xp ≥ xpForLevel(L)` (linear scan over ≤ 99 frozen thresholds; Decimal
    comparison keeps the persisted quantity in Decimal per Constitution III).
  - `xpProgress(xp: Decimal): { level; intoLevel; nextLevelXp }` — display
    helper: `intoLevel = xp − xpForLevel(level)`; `nextLevelXp =
    xpForLevel(level + 1)`; at level 99 `nextLevelXp` is 0/undefined → UI shows
    MAX (RS convention; XP keeps accumulating for virtual levels).
- Determinism note: `2^(l/7)` is irrational for most l, so `Math.floor` on the
  double sum can in principle differ by 1 ulp from exact arithmetic — this is
  the SAME double-based computation the RuneScape formula is published with,
  and the FR-010 checkpoints (level 2 = 83; level 99 = 13,034,431) are pinned
  by unit tests, so any drift fails CI loudly. No wall clock, no randomness.
- Level is a native number: bounded (1–99), feedback-only, never fed into
  gameplay math — the same bounded-tuning-ratio exemption the repo already
  uses for `hitsLanded`, `rareFreq`, `tierBand`. XP itself stays Decimal
  (unbounded gameplay quantity, FR-014/III).
- Alternatives considered: closed-form inverse (rejected — the floor-sum has
  no clean inverse; the RS wiki itself tabulates); persisting level (rejected
  by FR-013 and the 023 derived-level convention).

## R6 — Multi-level-gain toast: one toast per gain, UI-derived, float-pop idiom

- Decision (spec edge case left to plan): the store NEVER tracks level or
  toast state (level is derived; engine stays pure feedback-free). The mine
  screen derives the level each render and diffs it against a `useRef` of the
  previous level — the exact pattern `MineScreen` already uses for ore-float
  diffs (`prevInvRef`, lines 47–58). On an increase (any size), one toast is
  raised: "Mining Level {newLevel}" — once per GAIN, not once per level
  crossed (a +5-level swing produces a single toast naming the new level).
- Toast lifecycle: transient UI state keyed by a counter (like
  `floatRef.current.key`), CSS-driven rise-and-fade reusing the existing
  `float-pop` keyframes idiom (~1.6 s), `aria-live="polite"`, and the existing
  `prefers-reduced-motion` fallback (instant, no animation — styles.css line
  ~1375 precedent). No timers in the reducer, no engine involvement.
- Alternatives considered: engine-side `lastLevelSeen` in state (rejected —
  would persist a derived value, violating FR-013's spirit, and the store has
  no toast channel today); per-level toasts (rejected by the spec edge case).

## R7 — Save migration: v18 → v19, id remap + fresh site seeding + `miningXp: 0`

- Decision: `CURRENT_SAVE_VERSION` 18 → 19; new `migrateV18toV19` registered
  in `MIGRATIONS` (walker chains every older save through automatically —
  030 research R9 precedent). Step contents:
  1. Shaft ids remapped by the 17→3 table (data-model §4): `unlockedShaftIds`
     mapped + deduped, filtered to authored content order (the
     `migrateV6toV7` precedent, lines 217–226); `activeShaftId`/`activeMineId`
     mapped, falling back to the starter when the mapped id is not in the
     unlocked set (same precedent). Unknown/hand-edited ids are dropped —
     `evaluateShaftUnlocks` re-adds the starter on the next action, and
     Constitution V degrades gracefully rather than crashing.
  2. `ownedMiners[].assignedShaftId` remapped through the same table (null
     when unknown) — a robot assigned to a retired shaft id would otherwise
     idle forever (`autoMiner.ts` line 151: unknown mine → idle).
  3. `sites` REBUILT: old site entries dropped; the three new sites seeded
     with fresh deposits via `rollFreshRemaining` (the 025 R6 single source of
     truth — same helper `createInitialMiningState` and paid Resurvey use),
     threaded through the migrated `rng` ({seed, counter} — shape-compatible
     with `RngState`, verified in `model.ts`). `regenCount: 0`,
     `blockProgress: null`.
     Rationale: a vein deposit is regenerable CONTENT state, not player
     progress — inventory, credits, pickaxes, miners, furnace and research
     (the actual progress) all ride the spreads untouched (FR-008/SC-005).
     Per-site `regenCount` cannot be attributed to a pooled shaft, so it
     resets; that counter is display-only ("resurveyed ×N").
  4. `lastRefreshCostByMine` rebuilt as `{tier-1: "0", tier-2: "0",
     tier-5: "0"}` (UI-transparency cache keyed by mine id; stale keys are
     harmless but the rebuild keeps the shape honest).
  5. `miningXp: "0"` always written (belt-and-braces seed, the
     `migrateV17toV18` research-seed precedent).
- Determinism: step 3 consumes RNG draws (fresh deposits) — the post-migration
  `rng.counter` differs from the saved one. Acceptable: rng state is
  engine-internal continuity, not player-visible progress; the same happens in
  `createInitialMiningState`.
- Deserialize side (`schema.ts`): `miningXp?: string` OPTIONAL on
  `SerializedMineState` (the `bars`/`furnace`/`research` precedent): absent or
  malformed → seed `d(0)` with a `console.warn`, never throw. `MineState.
  miningXp?: Decimal` OPTIONAL on the engine type likewise; reads use
  `state.mine.miningXp ?? ZERO`; every runtime path seeds it (fresh state
  writes `d(0)`, migration writes `"0"`, deserialize defaults to `d(0)`).
- Contract: `contracts/save-migration-v19.md` (repo lineage — 026 shipped a
  v15 contract, 028–030 v16–v18 contracts; the checklist requires the exact
  reshape recorded).

## R8 — UI design decision (Constitution XII gate: `/frontend-design` invoked at plan time, 2026-12-19)

Binding design decision for the implement step — the mine screen's existing
design system carries the feature; one deliberate addition, everything else
reuses a recorded idiom:

- **Placement**: the level readout is PLAYER chrome, not vein content → top of
  the LEFT RAIL (shaft-selector column), above the shaft list. It stays visible
  across swings and shaft switches; VeinPanel (per-deposit content) is untouched.
- **"Survey stamp" (the one signature element)**: the mining level as a large
  Excalifont (`--ink-font`) numeral in `--gold` (#f2b135 — the palette's
  progression/achievement color, already used for the XP-bar gradient end and
  gold-ore rarity), with a small uppercase `--mut` "MINING" eyebrow above it.
  The mine screen already reads as a prospector's survey card; the stamp makes
  the player's own standing part of that card. No new colors, no new fonts.
- **XP bar**: reuse the `.mine-vein__bar` / `__bar-fill` idiom (8 px rounded
  track, ember→gold gradient fill, 0.35 s width transition — the block-progress
  bar's exact styling) with the existing display helpers: `formatPair`/
  `formatInt` for the "1 234 / 2 100" readout and `xpFillPercent` for the fill
  width (both already exist in `src/lib/format.ts`; the durability bar in
  `ToolBits.tsx` is the precedent). At level 99: full bar + "MAX" instead of
  the pair (R5). `role="progressbar"` + `aria-valuenow/max/label` following
  the block-progress precedent.
- **Toast**: single one-shot overlay, top-center of the mine screen,
  Excalifont gold "Mining Level 13" on the panel surface, rise-and-fade via
  the existing `float-pop` keyframes (~1.6 s), `aria-live="polite"`, reduced-
  motion fallback = instant show/hide (existing media-query precedent).
- **Ore-row density**: pooled shafts widen `selectActiveMineOreRows` (union of
  the pool's material ids — tier-2 can list ~20 rows); `.mine-vein__right`
  already has `overflow-y: auto; min-height: 0` (styles.css line 1096), so no
  new CSS is needed for scrolling.
- **Ponytail**: no new component file — the stamp/bar/toast are inline JSX in
  `MineScreen.tsx` + ~30 lines of CSS in `styles.css` following the
  `.mine-vein__*` naming; the level/XP math comes from `engine/mining/xp.ts`
  (R5) and the format helpers. Implementation re-runs nothing design-wise;
  this record IS the gate output.
- Rejected: level inside VeinPanel (vein-scoped placement for player-scoped
  data); a level ring/gauge (new visual vocabulary the UI doesn't have);
  per-level toast stacking (R6).

## R9 — What does NOT change (engine invariants)

- `selectVein` / `rollDeposit` / `expectedDeposit` / `veinMaterialIds`
  (`engine/mining/veins.ts`): byte-identical — multi-vein weighted draws were
  already the mechanism; 026 merely degenerated it to one vein per node type.
  Consumers (`economy.computeMineStockValue`, `autoMiner.robotFillRates`,
  fresh seeding, Resurvey) keep working off the reshaped content with no code
  change (FR-001).
- Vein MATERIAL content (slots, bands, rareFreq — FR-004): the 17 vein
  records move verbatim from the retired single-vein node types into the three
  pooled node types; only `spawnWeight` is re-authored (R2). All 49 ore
  channels stay present; tier-3 ores (Vanadium Magnetite sporadic in the
  Magnetite body, Ruby sporadic in the Redstone body) keep their 026
  reachability (FR-006).
- `validateMiningContent`: the reshape passes every existing invariant as
  authored (verified against the validator source, `mining.ts` lines
  1241–1625): starter-without-rule exemption, unlockRule presence on the other
  two, refreshPercent ∈ [0.25, 0.30] (0.28/0.30), tierBand min ≤ max,
  veins ≥ 1 with unique ids and ≥ 1 primary, spawnWeight > 0 (min 1), exactly
  49 oreTypes. ONE new check is added in the same style: `tuning.
  miningXpPerUnit > 0` (Decimal tuning knob, the worn-knobs precedent).
- No combat, no resolver fork, no new dependencies; UI work cleared the
  frontend-design gate at plan time (R8); tests are CI-only (owner policy).