# Infinity Miner — Feature Ledger & Roadmap

> **This is the living "current state" document.** It is the single source of truth
> for *what exists*, *what is being built*, and *what is planned*. Update it at the
> end of every feature (it is a Constitution quality gate). New SDD features should
> read this first to understand the system before writing a spec.

**Last updated**: 2026-12-17 · **Schema/Save version**: 14 (v13→v14 re-seeds transient deposits through the GTNH-style vein model — `migrateV13toV14` threads the save's own RNG, resets `blockProgress`, preserves `regenCount` and all player progress 1:1, never throws) · **Current spec**: `025-gtnh-ore-deposits` (🚧 implemented on branch `025-gtnh-ore-deposits` — every deposit is drawn from authored weighted `VeinDef[]` sets per shaft (GTNH 2.9.3-derived: 3–4 veins, primary/secondary/in-between/sporadic slots, sporadic gated by `rareFreq ≤ 25`); save v14; PR pending owner approval) · **Tests**: CI run pending on branch (36 test files on disk; owner policy — no local test runs)

---

## 0. ⛏️ Concept Pivot (2026-06-21)

The game has pivoted from a **tower-climbing combat RPG** to a **mining
progression** game. **There is no combat anymore — no enemies, no HP, no
attack/defence, no fights.** All conflict is environmental (cave-ins, vacuum,
radiation, depleting veins) and resolved by **engineering** (tools, shielding,
research, automation).

**Arc**: broke surface miner with a rusty pickaxe in a nearly-depleted
abandoned mine → industrial mining operation → orbital lift + asteroid claims
→ interstellar prospector → galactic mining empire.

**Status of pre-pivot work**: combat/tower/RPG features (F-001…F-042) are
**parked as legacy** — code is not deleted yet, but it is no longer part of
the active design. A `v4 → v5` save migration will park combat state and seed
the starter mine; that migration is owned by the upcoming `012-mining-pivot`
spec, not by this roadmap edit.

---

## 1. Status Legend

| Status | Meaning |
|--------|---------|
| ✅ Implemented | Built, tested, shipped to `main` |
| 🚧 In Progress | Has an active spec/branch |
| 📋 Specced | Spec written, not yet implemented |
| 🧭 Planned | On the roadmap, no spec yet |
| 💡 Idea | Captured, not committed |

---

## 2. Current State Snapshot

> The pivot has landed. `012-mining-pivot` shipped the Tier 0 mining MVP and
> physically removed every combat module from disk (Phase 2 hard reset). The
> game is now exclusively a mining loop. Saves at versions 1–4 (pre-pivot)
> load gracefully into a fresh v5 starter mine; v5 is the only forward
> schema.

**Active design (shipped — `012-mining-pivot`, Constitution v2.0.0)**:
- Core loop: click pickaxe → swing on a vein → extract ore (bounded yield via
  seeded RNG) → vein depletes → sell ore for credits → upgrade tool.
- Starter content: 3 pickaxe tiers (Rusty / Iron / Steel), 1 mine
  (Abandoned Mine), 1 site, 1 node type (Ore Vein), 1 resource channel
  (`ore`). Authored entirely in `src/content/mining.ts`; engine is generic.
- Pure engine: one `resolve(action, site, content, rng)` over an ordered
  stage list (MVP has the single `extract` stage). Future stages (hazards,
  modifiers, refining) plug in additively per Constitution XI.
- No combat: no HP, no attack/defence, no enemies, no skills, no tower.

**Legacy state**: removed. The combat engine, content (zones / enemies /
skills / dao), screens (CharacterScreen, CombatScreen, TowerScreen,
SkillsScreen), and tests (~28 files) were physically deleted by Phase 2 of
`012-mining-pivot`. The kept-verbatim surface — `Decimal`, seeded RNG, save
envelope + autosave, viewport scaffolding, whiteboard CSS theme — survives
unchanged.

**Deposit generation (025)**: every fresh / regen / paid-Resurvey deposit is
drawn from the shaft's authored weighted `VeinDef[]` set through one pure
helper (`src/engine/mining/veins.ts` — `selectVein` / `rollDeposit` /
`expectedDeposit` / `veinMaterialIds`); GTNH 2.9.3 slot semantics (primary
always present, secondary/in-between shares, sporadic rare finds at
`rareFreq`), deterministic seeded draws, values traceable to
`docs/gtnh-2.9.3-ore-reference.md` + its adaptation rules.

**Test surface**: 36 test files on disk (autoMiner engine / hitExtract stage / resolver / extract stage / economy / migration v9–v14 / vein model / backpack / RNG / format / viewport / UI panels / smoke + combat-regex gate); CI is the counting authority — no local test runs per owner policy.

---

## 3. Feature Ledger

### ⛏️ Mining (post-pivot — active design, Constitution v2.0.0)

The roadmap mirrors the in-game progression arc. Each tier ships as a small
vertical slice (Principle VI) and adds **content + at most one new pure
effect handler** — never a resolver rewrite (Principle XI).

#### Tier 0 — Broke miner (MVP)
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-001 | Rusty pickaxe + click-to-swing | ✅ Implemented | `012-mining-pivot`. Click = one extraction action through `resolve(action, site, content, rng)`. Rusty yields 1–2 ore/swing via seeded RNG. |
| M-002 | Abandoned mine: 1 depleted ore vein | ✅ Implemented | `012-mining-pivot`. One mine, one site, one node type (`ore-vein`), one resource channel (`ore`). Vein starts at 150 and depletes monotonically; depleted vein produces 0 yields (FR-015 no-op). |
| M-003 | Ore inventory + sell-for-credits | ✅ Implemented | `012-mining-pivot`. `sellAll(state, content)` converts ore → credits at `tuning.sellPrice` (MVP: 1:1). |
| M-004 | Tool upgrades (pickaxe tiers) | ✅ Implemented | `012-mining-pivot`. Linear chain Rusty → Iron (10 cr, 3–5/swing) → Steel (30 cr, 8–12/swing). `buyUpgrade(state, content)` derives the next tier from the equipped one; geometric cost-ratio invariant in [2, 3] enforced at content load. |
| M-005 | Save v4 → v5 migration (park combat, seed mine) | ✅ Implemented | `012-mining-pivot`. Chain-collapse: v1/v2/v3/v4 all collapse to one `discardAndSeed` step (legacy combat fields intentionally discarded — spec-sanctioned per quickstart Gate 6); `migrate()` walker preserved for the future v5→v6 step. |
| M-006 | Seeded extraction RNG (yield spread) | ✅ Implemented | `012-mining-pivot`. Existing `src/engine/rng.ts` mulberry32 PRNG threaded through `MiningState.rng`; each swing draws exactly one int in `[yieldMin, yieldMax]` then clamps to the vein remainder. Byte-identical replay confirmed. Rare-finds slot deferred to Tier 1 as additive `KeyedYield` channels. |

#### Tier 1 — Industrial surface operation
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-010 | Multiple ore types as keyed yield channels | ✅ Implemented | `013-ore-veins-market`. Per-channel `inventory`/`remaining`/`prices` maps keyed by `OreType.id`; resolver fold widens initial `ctx.yields` to one ZERO per channel (zero engine-fold edits — Principle XI seam exercised). |
| M-011 | Deeper shafts (new node types, richer veins) | ✅ Implemented | `015-deeper-shafts`. Starter + 2 deeper shafts with authored richer vein profiles; unlock rules keyed to progression milestones; `unlockedShaftIds`/`activeShaftId` persisted in save v7 (v6→v7 migration); per-shaft site depletion/regen isolation; shaft selector UI with richness tier and dominant-channel summaries. |
| M-012 | Smelting / refining recipes | 🧭 | Pure recipe handler; bars > raw ore. |
| M-013 | Research tree (unlocks tools, recipes, hazards mitigations) | 🧭 | Declarative research nodes; effects fold through the extraction pipeline. |
| M-014 | Automation: auto-swing, shaft assignment, per-unit upgrades | ✅ Implemented | `021-autominer-ore-upgrades`. Auto miners produce **ores** (not credits) via the `resolve()` pipeline. `ownedMiners: OwnedMinerState[]` replaces scalar `autoMinerTierId`; each miner assigns to an unlocked shaft; per-miner upgrades (Swing Speed × 5L, Yield Bonus × 3L). Equipment screen shows an Automation section (amber accent). Online tick fires ≤ 10 swings/miner/rAF; offline catch-up is O(1) via average-yield formula (8 h cap). Save v10→v11 migration. |
| M-015 | Environmental hazards (cave-ins, gas pockets) | 🧭 | Hazard = modifier stage in the resolver; mitigated by gear/research, **never by fighting**. |
| M-016 | Stats & graphs panel (ore/min, depletion curves) | 💡 | |
| M-017 | Vein auto-regeneration on depletion | ✅ Implemented | `013-ore-veins-market`. New `ensureRegen` stage prepended to the swing pipeline draws a fresh per-channel mix from `regenMix` bounds; `regenCount` persisted + UI badge. Atomic regen+extract in one swing. |
| M-017.1 | GTNH-style weighted ore deposit generation | 🚧 Implemented (branch `025-gtnh-ore-deposits`; PR pending owner approval) | `025-gtnh-ore-deposits`. `NodeTypeDef.regenMix` replaced by authored `veins: VeinDef[]` — 3–4 weighted veins per shaft with GTNH 2.9.3 slot categories (primary / secondary / in-between / sporadic at `rareFreq ≤ 25`). One pure helper `src/engine/mining/veins.ts` (`selectVein`, `rollDeposit`, `expectedDeposit`, `veinMaterialIds`) feeds every deposit call site (fresh seeding, `ensureRegen`, paid Resurvey, mine stock value, robot fill rates, ore rows) — resolver fold + `actionStages` untouched (Principle XI). Per-shaft material union === pre-025 regenMix keys → zero UI change (FR-011). Save v13→v14 re-seeds deposits preserving all progress 1:1. Source pinned in `docs/gtnh-2.9.3-ore-reference.md` (upstream commit 98f5fee) + adaptation rules (FR-010). |
| M-018 | Periodic dynamic market (re-prices per real-time tick) | ✅ Implemented | `013-ore-veins-market`. Pure `settleMarket(state, content, nowMs)` is O(C) in `oreTypes` (reseed trick — O(1) in elapsed ticks); 30-min cadence; rAF countdown in MarketPanel dispatches `settleMarket` on cross-zero. |
| M-019 | Per-ore sell button (individual resource selling) | ✅ Implemented | `018-individual-resource-sell`. New pure `sellOre(state, content, oreId)` in `economy.ts` (mirrors `sellAll` scoped to one channel); `{ type: "sellOre"; oreId }` action with settle-then-sell ordering in store. Each `mkt-card` with stock renders a `Sell · +{gain} cr` button; disabled when stock is 0. No save migration (read/writes existing `inventory`/`credits` fields only). |
| M-019.1 | Equipment screen polish (rank, delta, words, progress, lock) | ✅ Implemented | `019-equipment-ui-polish`. UI-only: tier-rank badge per row, Δ line on the next-up row, `HARDNESS_LABELS`/`DENSITY_LABELS` maps in `mining.ts` replace `H/D` codes (subscript-kept for traceability), CSS `::after` cost-progress rule under disabled Buy via `--progress` var, locked rows get dashed border + lock glyph. Engine/store/save schema untouched (FR-013). +1 test (`tests/unit/ui/ToolPanel.test.tsx`). |
| M-019.2 | Hit-based ore breaking + mine screen redesign | ✅ Implemented | `020-mine-screen-hit-mining` P1+P2. Replaces instant-yield with per-block hit accumulation. New `hitExtract: EffectStage` in `src/engine/mining/stages/hitExtract.ts`; resolver pipeline changed to `[ensureRegen, hitExtract]`; save schema v9 adds `blockProgress: { oreId, hitsLanded } \| null` to `SiteState`; `migrateV8toV9` sets `blockProgress: null` on all sites. `hitsPerSwing` on each pickaxe tier; `hitsPerDensityTier: 3` in tuning; `densityTier` field on `OreType` drives threshold = `densityTier × hitsPerDensityTier`. P2 (UI): `SwingButton` gains `hitsLanded/hitsRequired/blockOreName/blockOreId` props and renders a sketch-bordered hit-progress bar above the Mine button; `MineScreen` computes block ore from `site.blockProgress` and shows equipped pickaxe name alongside the Resurvey button. |
| M-019.3 | Backpack carry capacity — stop-on-full + credit upgrades | ✅ Implemented | `023-backpack-capacity` (PR #30). Total-volume cap on carried ore (`used = Σ inventory[c]`); partial fills clamp to headroom, excess cut; at **zero headroom mining is blocked upstream of `resolve()`** — no vein spend, no RNG (FR-004). **Owner decision: no resolver stages** — the clamp lives at the deposit sites via `depositUpToCapacity` (`src/engine/mining/backpack.ts`), resolver fold untouched. Auto-miner ticks and 8h offline catch-up route through the same clamp (FR-017/FR-018); full backpack pauses ticks with `lastSwingMs` advancing only for taken swings, so it auto-resumes and the offline backlog survives (FR-019). Capacity = single `MineState.backpackCapacity: Decimal` (starter 100); upgrades are declarative `BackpackUpgradeDef` content (`baseCost × costGrowth^level`). Content-load validation: top pickaxe `yieldMax` ≤ max achievable capacity (FR-011). Save v11→v12 (`migrateV11toV12`); legacy over-capacity inventory preserved, not truncated (FR-025). UI: capacity meter + `role="progressbar"` in Inventory, Mine button disabled with "Backpack Full" hint, compact inline upgrade control. Per-tap/per-session ceiling **rejected** (owner, 2026-12-16) — capacity-only MVP ships. |
| M-014.1 | Robot backpack — per-miner ore capacity + continuous fill + Sell | 🚧 Implemented (branch `HOT5/feat-robot-backpack`; PR pending owner approval) | `024-robot-backpack`, revised by **owner override 2026-12-17**. Auto miners fill **their own backpack** (`OwnedMinerState.inventory: Record<string, Decimal>`, seeded `{}` on purchase); robot mining never touches the player backpack **at all** (FR-006 — no ore transfer even on sell). **Continuous fill**: one shared pure core `advanceRobotMiner(miner, elapsedMs, content)` accumulates `rate × elapsed` per channel (`robotFillRates` derives per-ore ore/ms from authored content — same derivation as 021's offline formula); `tickMiner` and `offlineCatchUpMiner` (8 h cap) are thin wrappers over it. Blocked time **idles the clock** (`lastSwingMs` advances; never banked as backlog) — resumption after a sell is gradual. Robot paths never touch vein or RNG. **Sell replaces manual Collect** (owner override): pure `minerBackpackValue` (Σ carried × current market price — single source for the button preview and the sell math) + `sellMinerOre` empties the backpack into credits; `{ type: "sellMiner" }` action runs settle-then-sell (`settleMarket` → `sellMinerOre` → `evaluateShaftUnlocks`, mirroring `sellAll`). Capacity is **derived, never stored**: `effectiveBackpackCapacity` = tier `baseBackpackCapacity` + Σ backpack-upgrade levels × `capacityPerLevel` (rides the generic `buyMinerUpgrade` path). Content: bases 50/150/400/1000 per tier + one `backpack` upgrade row each (crawler 25/level @ 40 cr ×2.5 max 10 … quantum 500/level @ 45 000 cr ×3 max 10). UI: `AutoMinerCard` fill readout `Backpack {carried} / {capacity}` + `role="progressbar"` + **Sell** button in the market idiom `Sell · +{formatInt(sellValue)} cr` (nowrap + flex-wrap per the R10 lesson; Charcoal Forge tokens, shared `.bar`/`.bar-fill`; `/frontend-design` gate run before edits). **Inventory screen shows both sides** (owner request 2026-12-17): a `Robot backpacks` section between the player's ore grid and the undiscovered footer — one `.panel-face` strip per owned robot (name + `carried {used} / {capacity}` + fill bar + ore chips with `OreIcon` + amounts; full/idle hints; hidden when no robots owned; read-only — selling stays on the Equipment card). Contract: `contracts/ui-states.md` §8. Save v12→v13 (`migrateV12toV13`); `serialize` maps owned miners explicitly (a `{ ...m }` spread would leak Decimal objects into JSON); malformed robot inventory → `{}` + warn, never throws. |

#### Tier 2 — Orbital & asteroid mining
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-020 | Surface-to-orbit lift (unlocks the sky map) | 🧭 | Gate to the next biome of nodes. |
| M-021 | Asteroid claims (new extractable type) | 🧭 | Same `extractable` shape, new keyed channels (rare metals, ice). |
| M-022 | Drones & remote drilling rigs | 🧭 | Automation tier 2; offline-inclusive. |
| M-023 | Vacuum / radiation hazards + shielding research | 🧭 | Hazard content + shielding research; same pipeline. |
| M-024 | Refinery upgrades, gas extraction | 🧭 | New channels (H₃, He-3, exotic isotopes) via additive keys. |

#### Tier 3 — Interstellar prospector
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-030 | FTL drive research → star system map | 🧭 | New biome scope; system = container of nodes. |
| M-031 | Prospecting (seeded star/planet generation) | 🧭 | Bounded ranges per system class; seeded RNG (Constitution IV). |
| M-032 | Exotic-matter & crystal channels | 🧭 | Pure additive keys; recipe handlers reused. |
| M-033 | Fleet management (multiple rigs across systems) | 💡 | Idle scheduling; deterministic settlement. |
| M-034 | Prestige Layer 1 — Sell the operation, restart with permanent multipliers | 💡 | First reset layer; data-driven currency. |

#### Tier 4 — Galactic mining empire
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-040 | Inter-galactic travel research | 💡 | New container scope: galaxy. |
| M-041 | Galaxy generation + map | 💡 | Seeded, bounded, prestige-aware. |
| M-042 | Mega-engineering nodes (Dyson chunks, neutron crust) | 💡 | Top-end yield channels; long depletion curves. |
| M-043 | Prestige Layer 2 — Galactic Collapse | 💡 | Higher-order currency on top of M-034. |
| M-044 | Soft/hard caps & growth re-curving | 💡 | Keep numbers meaningful at galactic scale. |

#### Cross-cutting
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| M-050 | Achievements / milestones (depth, total ore, systems claimed) | 💡 | Passive multipliers. |
| M-051 | Settings (notation, reduced motion) | 💡 | Carry over from legacy. |
| M-052 | Export/import save string | 💡 | Optional; Principle VII. |
| M-053 | ITRTG-style UI redesign — Charcoal Forge theme | ✅ Implemented | `022-itrtg-ui-redesign`. Presentation-only: `src/ui/styles.css` rewritten (whiteboard + Emerald Glass → Charcoal Forge charcoal panels, gold/ember accents); rarity accents derived from authored fields via `src/ui/components/rarity.ts` (no content/engine change); CSS-only hover/focus tooltips on ore/pickaxe/miner rows; dense 3-column Mine + Shop with shared `OpsColumn` (haul / next pickaxe / automation); compact undiscovered-ore silhouette strip; swing keyframe + float-pop feedback; reduced-motion and focus-visible preserved. Dead legacy CSS deleted (net −748 lines). Engine/state/content/save untouched. |

> **How the arc scales without engine rewrites:** every tier is *more
> extractables* (Principle XI's keyed channels), *more content data* (Principle
> II), and at most one new pure stage in the resolver. Numbers grow through
> Decimal (III). Prestige layers reset lower tiers for a higher-order currency
> that grants permanent multipliers, compounding across runs.

---

### 🗄️ Legacy (pre-pivot, removed) — combat/tower RPG

These features built the pre-2026-06-21 game. They were **removed from the
codebase** by Phase 2 of `012-mining-pivot` (physical deletion, not parking).
The kept-verbatim engine plumbing (`Decimal`, seeded RNG, save envelope +
autosave, viewport scaffolding, whiteboard CSS theme) is reused by the
mining pipeline; the resolver *shape* (one pure resolve over ordered stages)
is the template for `src/engine/mining/resolver.ts`.

#### Core systems
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-001 | Click-to-earn Essence (active currency) | 🗄️ Frozen + 🗑️ Deleted | 001 | Replaced by ore extraction. Source removed in 012 Phase 2. |
| F-002 | Passive Tower Floors (generators / CPS) | 🗄️ Frozen + 🗑️ Deleted | 001 | Replaced by automation tier (M-014). Source removed in 012 Phase 2. |
| F-003 | Skill tree (passive multipliers) | 🗄️ Frozen + 🗑️ Deleted | 001 | Replaced by research tree (M-013). Source removed in 012 Phase 2. |
| F-004 | Number formatting + Decimal wrapper | ✅ Reused | 001 | `src/lib/{decimal,format}.ts` unchanged (Constitution III). |
| F-005 | Local-first save/load + autosave | ✅ Reused | 001 | `src/engine/save/{schema,storage,migrate}.ts` survived; rewritten for v5 shape but envelope + chain-walker + autosave cadence preserved. |
| F-006 | Deterministic tick engine | ✅ Reused (pattern) | 001 | The pure-pipeline pattern is reused by `resolve(action, site, content, rng)`; the original `tick(state, dt, content)` module is gone — MVP has no idle accumulation (a `tick` action stub holds the seam open for Tier 1 automation per research §R8). |
| F-007 | Whiteboard UI theme (Excalidraw-style) | ✅ Reused | 002 | `src/ui/styles.css` kept verbatim; mining selectors appended in a clearly-labeled `/* ===== Mining (012) ===== */` block at the end (extend, never delete). |

#### UI / presentation
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-008 | RPG character UI (panel/combat/tower map) | 🗄️ Frozen + 🗑️ Deleted | 003 | Replaced by `MineScreen` + `VeinPanel` / `SwingButton` / `Inventory` / `ToolPanel`. Source removed in 012 Phase 2. |

#### RPG progression (frozen)
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-030 | Player attributes → derived stats | 🗄️ Frozen + 🗑️ Deleted | 003 | No combat → no combat stats. Source removed in 012 Phase 2. |
| F-031 | Leveling + attribute allocation | 🗄️ Frozen + 🗑️ Deleted | 003 | Replaced by tool tiers (M-004) + research (M-013). Source removed in 012 Phase 2. |
| F-032 | Active combat (Punch + counterattack) | 🗄️ Frozen + 🗑️ Deleted | 003 | **Removed by pivot — no combat.** Source removed in 012 Phase 2. |
| F-033 | Floors → Zones → Enemies (data-driven) | 🗄️ Frozen + 🗑️ Deleted | 003 | Replaced by Mines → Sites → Nodes. Source removed in 012 Phase 2. |
| F-034 | Sequential unlock + navigation | 🗄️ Frozen + 🗑️ Deleted | 003 | Conceptually returns as research-gated nodes in M-013. Source removed in 012 Phase 2. |
| F-035 | Spirit Stones (renamed Essence loot) | 🗄️ Frozen + 🗑️ Deleted | 003 | Replaced by ore/credits. Source removed in 012 Phase 2. |
| F-036 | Save v1→v2 migration | ✅ Reused | 003 | Migration walker pattern preserved; the v1→v2 step itself collapsed into the shared `discardAndSeed` chain-collapse step that brings every legacy save to v5 (M-005). |
| F-037 | Idle auto-attack | 🗄️ Frozen + 🗑️ Deleted | — | Cancelled by the pivot (no combat). Tick seam in `src/state/store.ts` repurposed for Tier 1 automation (M-014). |
| F-038 | Dynamic enemy system | 🗄️ Frozen + 🗑️ Deleted | 005 | Pattern (seeded-RNG content generation) carries forward to Tier 3 prospecting (M-031). Source removed in 012 Phase 2. |
| F-039 | Seeded deterministic RNG | ✅ Reused | 005 | `src/engine/rng.ts` unchanged; threaded through every `MiningState` and every `resolve` call (Constitution IV). |
| F-040 | Save v2→v3 migration | ✅ Reused | 005 | Migration walker pattern preserved; the v2→v3 step itself collapsed into `discardAndSeed` (M-005). |
| F-041 | Composable combat resolver | 🗄️ Frozen + 🗑️ Deleted | 009 | Resolver *shape* (ordered pure stages over immutable context) is the template for `src/engine/mining/resolver.ts`; the combat-specific implementation is gone. Source removed in 012 Phase 2. |
| F-042 | Skill token allocation & stat mastery | 🗄️ Frozen + 🗑️ Deleted | 010 | Token-curve math pattern reusable for research/upgrade pricing (M-004 already adopts a geometric ladder); the combat-specific implementation is gone. Source removed in 012 Phase 2. |

---

## 4. Architecture Invariants (do not break when adding features)

1. Content is data; the engine is generic (Constitution II). All mining
   content lives in `src/content/mining.ts` and is load-time validated.
2. All gameplay numbers are `Decimal` (Constitution III). Ore, credits,
   yields, costs, and vein remainders — never native `number`.
3. `resolve(action, site, content, rng)` is pure and deterministic;
   stochastic engine behavior uses the explicit seeded RNG state threaded
   through `MiningState.rng` (Constitution IV). No `Math.random()`, no
   `Date.now()` anywhere under `src/engine/`.
4. Saves are versioned + migratable; never lose progress (Constitution V).
   v5 is the current schema; v1–v4 collapse to a fresh v5 starter mine.
5. UI never computes economy; it renders state + dispatches intents.
6. Extraction is one composable resolver: new mining mechanics (tools, nodes,
   resources, recipes, hazards, automation) are data + small pure effect
   stages, never a special-cased core swing (Constitution XI). MVP has one
   stage (`extract`); future stages plug in via the `actionStages` registry.
7. **No combat code anywhere in the engine** — no HP, no attack/defence, no
   enemy AI. Hazards are environmental modifiers resolved by the same
   extraction pipeline (Constitution XI). The smoke test's combat-regex gate
   (`/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i`)
   fails the build if any of those words leak back into the rendered UI.

---

## 5. How to Add a New Feature (SDD loop)

1. Read this ledger + the constitution.
2. `/speckit.specify` → write `specs/<NNN-feature>/spec.md` (prioritized stories).
3. `/speckit.plan` → `plan.md` with a Constitution Check.
4. `/speckit.tasks` → `tasks.md` grouped by user story.
5. `/speckit.implement` → build the smallest valuable slice first.
6. **Update this ledger** (status + Current State Snapshot + Save version if changed).

---

## 6. Decision Log (ADR-lite)

| Date | Decision | Why |
|------|----------|-----|
| 2026-06-14 | Stack: TS + React + Vite | Fast web iteration, strong typing for content schemas |
| 2026-06-14 | break_infinity.js for numbers | Standard for incremental games beyond 1e308 |
| 2026-06-14 | Local-first versioned saves | Offline-capable; player-respecting; simple MVP |
| 2026-06-14 | Layered prestige as growth path | Proven model (Antimatter Dimensions, Clicker Heroes) for infinite scaling |
| 2026-06-14 | Shipped Core Clicker MVP (001) | US1 click + US2 floors + US3 skills, versioned saves, 49 tests green |
| 2026-06-15 | Whiteboard UI reskin (002) | Excalidraw-style hand-drawn theme via CSS design tokens + one SVG `feTurbulence`/`feDisplacementMap` roughen filter + self-hosted font; **presentation-only** (no engine/economy/content/save change), graceful font fallback, reduced-motion aware; 49 tests still green |
| 2026-06-15 | Rejected rough.js for sketch effect (002) | Pure-CSS/SVG roughen filter meets the look with **zero new runtime JS dependency** (Constitution VII offline/lean) |
| 2026-06-15 | RPG Tower Progression rework (003) | Replaced the passive Essence loop with a character-driven combat climb: STR/AGI/INT → derived stats, leveling, active Punch combat, Floors→Zones→Enemies content. Kept all architecture principles; split `economy.ts` into `stats`/`combat`/`leveling`/`progression`/`validate`; 85 tests green |
| 2026-06-15 | Essence → Spirit Stones as loot (003) | Renamed currency to fit dao/cultivation lore; enemies drop it; **spending deferred** to a future spec; legacy generators/skills parked via save migration (never deleted) |
| 2026-06-15 | Save bumped v1→v2 (003) | New player model required a forward migration; carries `essence` value to `spiritStones`, seeds a fresh level-1 dao, parks legacy economy data (Constitution V — never lose progress) |
| 2026-06-15 | Linear stat coefficients + multiplicative depth scaling (003) | Teachable “+1 STR = +10 HP / +2 ATK” previews; enemy stats/rewards scale multiplicatively by floor×zone×level; damage uses diminishing-returns mitigation so nothing is unbeatable (SC-007) |
| 2026-06-15 | Active combat now, idle auto-attack later (003) | Ships click-to-Punch; `tick` kept as an inert pure seam so a future purchasable auto-attack reuses the same deterministic resolution (FR-007) |
| 2026-06-15 | Dynamic enemy system shipped (005) | Fixed zone lists became reusable enemy types + per-zone encounter rules with exact min/max ranges preserving current balance; generated active runs are persisted to prevent reload/export rerolls; 119 tests + typecheck/lint/build green |
| 2026-06-15 | Save bumped v2→v3 (005) | Persisted `rng` and `activeRun` so generated enemies and pending rewards survive reload/import; reconciliation repairs stale runs without losing level, XP, Spirit Stones, floor/zone, cleared zones, or lifetime counters |
| 2026-06-20 | Constitution v1.4.0→v1.5.0: added Principle XI (Composable, Data-Driven Combat) | Make combat the game's extensible foundation: one pure `resolve(action, combat, content, rng)` built from ordered pure effects, with abilities/status/damage-types/resistances as declarative content — fights deepen as data, not engine rewrites. Governance only; `resolvePunch` stays the minimal first resolver, refactored to the pipeline when a spec adds a mechanic |
| 2026-06-20 | Composable combat resolver shipped (009) | Re-expressed the hardcoded punch-then-counter exchange as one pure `resolve` folding ordered pure stages `[strike, counter]` over an immutable `CombatContext`; both fighters share a keyed `Combatant` (additive `physical` channel today); mechanics compose as data + one handler via a generic registry; seeded `rng` threaded but undrawn (byte-identical parity). `resolvePunch` became a thin adapter so `applyPunch`/`store` and all existing combat/action tests stayed **unedited**; +12 seam/parity tests (155 green); no new save fields (still v3). Realizes Constitution XI |
| 2026-06-21 | Skill token market shipped (010) | Replaced one-time time-based skill unlocks with an active token-allocation stat market: `tokenPrice = round(basePrice×priceGrowth^allocated)`, `skillStatBonus = statAmount×(g^L−1)/(g−1)` (0 at L0, so a skill-free dao is byte-identical — SC-001), passive XP `rate = xpPerTokenPerMin×tokens` levels via `settleSkills(state, content, nowMs)` (deterministic, monotonic anchor, offline-inclusive on load). Skills fold through `effectiveAttributes → deriveStats` so the single Home Attack reflects them (Constitution XI — no separate attack term); chain unlock at prev level 5; LIFO refund keeps level. Save bumped v3→v4 (owned ids carried at zero progress). 174 tests green |
| 2026-06-21 | Constitution v1.6.0 compliance for 010 (011) | Retroactive gate run after constitution bumped 1.5.0→1.6.0. Gate 7 (`/ponytail-debt`): one in-scope `ponytail:` comment found at `src/engine/skills.ts:111` (settleSkills clock clamp), triaged NO-OP per research §R3 — promoted to plain `//` comment preserving the ceiling+upgrade rationale; SC-001 satisfied (zero `ponytail:` in 010's 17-file diff; the 3 remaining matches are feature-009 debt, owned by that ledger row). Gate 8 (`/frontend-design`): single skill invocation over `SkillsPanel.tsx` + `CompactPlayerStatus.tsx` + `CharacterPanel.tsx`, captured verbatim in `specs/011-constitution-v16-gates/design-notes.md`, 32-item checklist run as hard gate before any UI edits, decisions tagged applied/no-change/deferred. 178 tests green, no save/version change |
| 2026-06-21 | ⛏️ Concept pivot: combat RPG → mining progression (Constitution v2.0.0) | The game is no longer a tower-climbing combat RPG. New concept: start as a broke miner with a rusty pickaxe in a nearly-depleted abandoned mine; progress via research and upgrades through industrial mining → orbital/asteroid mining → interstellar prospecting → galactic mining empire. **No combat anywhere** — hazards are environmental and resolved by engineering (gear, shielding, research, automation), never by fighting. Constitution bumped 1.6.0 → 2.0.0 (MAJOR): Principle XI redefined from "Composable, Data-Driven Combat" to "Composable, Data-Driven Extraction (Mining)" with the same seam discipline (one pure `resolve(action, site, content, rng)` over ordered pure stages; tools/nodes/resources/hazards as content; one shared keyed `extractable` model with additive yield channels); Purpose & Vision rewritten; Technical Standards + new-content workflow updated; quality gates and meta-principles (I–X, XII) unchanged. Pre-pivot features (F-001…F-042) marked **🗄️ Frozen** (combat) or **✅ Reused** (Decimal wrapper, save/migrate, seeded RNG, pure tick, whiteboard theme, resolver pattern). Save v4→v5 migration owned by upcoming spec `012-mining-pivot` (parks combat state, seeds starter mine). 178 legacy tests remain green; no code shipped in this pivot edit — constitution + roadmap only. |
| 2026-06-21 | Mining Pivot MVP shipped (`012-mining-pivot`) | Tier 0 mining loop shipped end-to-end on Constitution v2.0.0. **Hard reset (Phase 2 boundary)**: physically deleted ~49 combat files (engine, content, screens, tests) — no parking, no "just-in-case" preservation. Boundary cleanly bisected by the smoke test's combat-regex gate which fails the build if any legacy combat word (`HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone`) leaks back into the rendered UI. **What shipped**: one mine (Abandoned Mine), one site, one node type (ore-vein, 150 starting remaining), one resource channel (`ore`), three pickaxe tiers (Rusty 1–2, Iron 3–5 @ 10cr, Steel 8–12 @ 30cr — geometric cost ratio invariant in [2,3] enforced at content load), sell-for-credits at 1:1, click-to-swing UI with hand-drawn pickaxe glyph + float-pop `+N ORE` receipt, settings overlay with reset/export/import preserved. **Engine shape**: one pure `resolve(action, site, content, rng)` over `actionStages.swing = [extract]` — the single MVP stage handles roll → clamp → decrement → emit. New stages (hazards, modifiers, refining) plug in additively without resolver edits. **Save migration**: v1/v2/v3/v4 all chain-collapse to a single `discardAndSeed` step producing a fresh v5 starter mine seeded from `savedAt` (legacy combat fields intentionally discarded — spec-sanctioned per quickstart Gate 6); the walker pattern is preserved for the future v5→v6 step. `loadGame` never throws to the UI: malformed/unknown saves start fresh with a console warning. **Test count**: 75 tests green across 8 files (resolver 7 / extract stage 7 / economy 17 / migration 17 / RNG 4 / format 9 / viewport 6 / smoke 8 incl. sell+buy round-trip + combat-regex gate). **Both hard gates cleared**: T021 `/frontend-design` produced `specs/012-mining-pivot/design-notes.md` (binding contract for all five UI panels — captured verbatim before any UI code landed); T041 `/ponytail-debt` swept every changed/added file → `0 markers, 0 with no trigger` (no shortcuts deferred silently). Manual playtest validated end-to-end in a real browser via Playwright (swing 200× → vein depletes at 150 ore → sell → 150 cr → buy iron @ 10 cr → next swing yields in `[3,5]` → page reload restores state byte-for-byte). Kept-verbatim surface (`Decimal`, RNG, save envelope, autosave, viewport, whiteboard CSS theme) survived unmodified — extend, never delete. **Schema: v4 → v5.** |
| 2026-12-16 | Backpack capacity specced (`023-backpack-capacity`) | New spec: a total-volume backpack cap on carried ore. Mining stops while full (pure no-op — no RNG draw, no vein decrement), partial fills clamp to headroom and refund the excess to the vein; capacity is raised by declarative credit upgrades. Enforcement rides the Constitution XI seam as two small pure stages (`backpackGate`, `backpackClamp`) over an additive `ExtractionContext` widen — the resolver fold is never edited. Capacity is a single `MineState.backpackCapacity: Decimal` (ponytail — no new slice); used/headroom/isFull are derived. Two integration leaks identified and gated: the auto-miner yield multiplier applied post-`resolve()` (FR-017) and the O(1) offline catch-up that never calls `resolve()` (FR-018). Save bumps v11→v12 (`migrateV11toV12`); legacy over-capacity inventory is preserved, never truncated. **One open question left for the owner**: whether a second rate-shaped limit ships and on what unit (per-tap vs per-session) — FR-029/FR-030 deferred; capacity-only MVP is not blocked by it. Spec artifacts only; no code, no tests run (CI-only), no push/PR without owner command. |
| 2026-12-16 | ITRTG-style UI redesign shipped (`022-itrtg-ui-redesign`) | Presentation-only visual redesign toward Idling-to-Rule-the-Gods density: full `src/ui/styles.css` rewrite (2901 → 2153 lines; whiteboard theme + Emerald Glass pass and ~1000 lines of dead legacy CSS deleted; CSS bytes net down), new "Charcoal Forge" token set (charcoal panels `#181c25`, gold `#f2b135` + ember `#e8873a` accents, rarity scale as the only saturated colour family). Rarity is **derived, not authored**: `src/ui/components/rarity.ts` maps existing content fields (ore `earliestPickaxeTier`, pickaxe `tier`, miner ladder index) to 6 loot-grid steps — no engine/state/content/save change. Signature systems: `.item-card` + `.rar-*` token classes (2px rarity left bar + tinted wash), CSS-only `.tip` tooltips revealed on hover AND keyboard focus (`tabindex=0` rows), shared `OpsColumn` (haul / next-pickaxe cost bar / automation) filling Mine + Shop right rails, 3-column Mine grid (shafts \| vein \| ops + action row), pickaxe ladder grid on Equipment with locked silhouettes, undiscovered ores collapsed to a silhouette-tile strip (`.inv-card--undiscovered` class + aria-label kept for tests), swing keyframe wired to clicks + float-pop receipts, `prefers-reduced-motion` global guard kept. All CI test contracts preserved by inspection (vitest is CI-only per owner policy); typecheck/lint/build green; before/after Playwright screenshots (system Edge) in `specs/022-itrtg-ui-redesign/screenshots/`. |
| 2026-12-16 | Backpack capacity implemented + PR #30 review revisions (`023-backpack-capacity`) | Shipped as specced except **two owner decisions**. (1) **No resolver stages**: the originally specced `backpackGate`/`backpackClamp` stages over an `ExtractionContext` widen were cancelled — the clamp lives at the three deposit sites (swing fold, `tickMiner`, `offlineCatchUpMiner`) via one pure `depositUpToCapacity(inventory, adds, capacity)` helper that allocates headroom across channels in insertion order and cuts the excess; the resolver fold is untouched. (2) **Zero headroom blocks upstream**: `reduceSwing` returns the same state reference (no vein spend, no RNG draw), `tickMiner` breaks before resolve with a `taken` counter so `lastSwingMs` advances only for swings taken (auto-resume), `offlineCatchUpMiner` early-returns unchanged when full (backlog survives); the Mine control disables with a "Backpack Full" hint. Per-tap/per-session ceiling rejected — capacity-only MVP. Save v11→v12 (`migrateV11toV12`; missing/malformed capacity → starter default + warn, never throws; legacy over-capacity preserved). Upgrade entry renders as a compact inline control in the Inventory meter row (owner: full-width card "выглядит очень плохо"). New: `src/engine/mining/backpack.ts`, `BackpackUpgradeDef` content, `buyBackpackUpgrade` economy action, tests `tests/unit/mining/backpack.test.ts` + `save-migration-v12.test.ts` + autominer FR-019 cases. CI-only policy kept (no local test runs); Checks workflow green on both commits. |
| 2026-12-17 | Robot backpack implemented (`024-robot-backpack`) | Shipped on branch `HOT5/feat-robot-backpack` (commit + push only — PR pending owner approval; CI-only tests per policy). Decisions: (1) robots get their **own** backpack — `OwnedMinerState.inventory` seeded `{}` on purchase; robot deposits route through the same `depositUpToCapacity` clamp as the player side, and a full robot backpack blocks swings/catch-up upstream of `resolve()` with `lastSwingMs` put (auto-resume, offline backlog survives). (2) **Manual Collect** is the intended loop (owner decision — no auto-transfer, no auto-sell); pure `collectMinerOre` conserves ore exactly per channel (player gain + robot remainder == pre-collect load) and no-ops by reference. (3) Capacity **derived, never stored** (`effectiveBackpackCapacity` = base + levels × `capacityPerLevel`) — a second source of truth would desync on purchase; backpack upgrades ride the generic `buyMinerUpgrade` path (zero new purchase code, Constitution II). (4) `capacityPerLevel` is a new **Decimal** content field — capacity is a gameplay quantity (Principle III), it cannot ride the native `effectPerLevel`. (5) Gotcha: `serialize` must map owned miners **explicitly** — the old `{ ...m }` spread leaks Decimal objects into JSON instead of lossless strings. (6) Save v12→v13: `migrateV12toV13` seeds `{}` per miner, preserves valid pre-existing maps, malformed → `{}` + console.warn, never throws (Constitution V); `deserializeOwnedMiner` defaults `{}` on missing/malformed inventory. UI: fill readout + Collect on `AutoMinerCard` reusing Charcoal Forge tokens and the shared `.bar`/`.bar-fill` pattern; `/frontend-design` gate cleared before any UI edit (Principle XII); combat-regex copy safety verified. `/ponytail-debt`: 0 markers introduced (5 pre-existing, all with triggers). |
| 2026-12-17 | Robot backpack owner override: continuous fill + Sell replaces Collect (`024`) | Owner feedback on the first 024 pass: (1) **BUG — "backpack fills up instantly"**; root cause was architectural lump-crediting, not one arithmetic bug: `tickMiner` drained its backlog at up to `MAX_LIVE_SWINGS` whole-swing resolves per rAF frame (chunky whole-block deposits, ~600 swings/s after tab-throttle), `offlineCatchUpMiner` dumped up to 8 h of blocks in one load-time call clamped to capacity (crawler fills ≈ 24 min ⇒ any longer absence = FULL on load), and full-backpack `lastSwingMs`-put banked blocked time so freeing space refilled instantly. **Fix at the shared path**: one private core `advanceRobotMiner(miner, elapsedMs, content)` — continuous `rate × elapsed` accumulation per channel (`robotFillRates` derives ore/ms from authored content, same derivation as 021's offline formula, so production per elapsed time is preserved); `tickMiner`/`offlineCatchUpMiner` are thin wrappers (8 h cap kept). Blocked/unassigned time now **idles the clock** (owner override of the FR-005 "timestamp put" clause — no backlog is ever banked). Robot mining no longer touches vein/RNG in either path (consistent with shipped 021 offline semantics; vein-coupling flagged as tuning follow-up if the owner wants it). (2) **DESIGN CHANGE — Sell replaces manual Collect** (owner override of the earlier "manual Collect" decision): Collect never moved ore to credits; the Collect button becomes **Sell** — `minerBackpackValue` (Σ carried × current market price; single source for the `Sell · +N cr` preview and the math) + `sellMinerOre` empties the backpack into credits; `{ type: "sellMiner" }` runs settle-then-sell then `evaluateShaftUnlocks` (mirrors `sellAll`). The player backpack is not involved at all. Full-backpack blocking kept. UI reuses the market sell idiom, nowrap + flex-wrap (R10 lesson); `/frontend-design` gate cleared before edits (Principle XII). `collectMinerOre` deleted; tests rewritten (CI-only, not run locally); spec artifacts (data-model §3, ui-states contract, tasks Phase 8) updated. Save schema unchanged (v13 — same fields, same shapes). |
| 2026-12-17 | Inventory shows robots' backpacks (owner request, `024`) | Owner checked the game ("looks good") and asked to see both "my inventory" and "my robots' inventories" in one place. UI-only: new `Robot backpacks` section on the Inventory screen (`.eyebrow` label; `.panel-face` strip per owned robot — tier name, `carried used/capacity`, `.bar` fill, ore chips `OreIcon` + `formatInt(amount)`, full→"sell to resume mining" / unassigned→"idle, assign a shaft" hints; hidden when no robots owned; read-only, selling stays on the Equipment card). Placed between the player's ore grid and the undiscovered footer strip. Derived values via engine helpers only (`backpackUsed`, `effectiveBackpackCapacity`) — no new store actions, engine, content, or save-schema change (still v13). `/frontend-design` gate cleared before edits (Principle XII): pure reuse of the screen's existing strip/bar/chip language, Charcoal Forge tokens only. Contract: `contracts/ui-states.md` §8. typecheck/lint/build green; tests untouched (CI-only). |
| 2026-12-17 | Dev-only admin panel in Settings (owner request; lightweight path — no spec, lives on its own branch `HOT5/feat-admin-panel` based on `origin/main` (rebased onto `origin/main` fb5ddca 2026-12-17 — robot backpack merged to main via PR #33)) | Hidden grant console for the owner, gated by a **double trust boundary** (`src/lib/admin.ts`): build-time `import.meta.env.DEV` AND runtime localhost hostname (`localhost`/`127.0.0.1`/`[::1]`). Verified in the production bundle: the panel UI is fully tree-shaken (0 admin strings in dist) and the reducer case folds to `case"adminGrant":return e` (unconditional no-op). One new store action `adminGrant` (discriminated `AdminGrant` union: credits, ore, pickaxe ownership, robot instances, robot upgrade levels, backpack-upgrade levels, unlock-all-shafts) via pure `reduceAdminGrant` — mirrors the purchase reducers' same-reference reject paths minus credit costs; grants deliberately bypass costs AND the backpack capacity clamp (dev tool); pickaxe grants re-run `evaluateShaftUnlocks` so tier-gated shafts open immediately. **No save-schema change (still v13** — mutates existing fields only). Grantables covered: credits, all 15 ore types, 7 pickaxe tiers, backpack capacity upgrade, 4 robot tiers + their 4 upgrades each, all 4 shafts. UI: `AdminPanel.tsx` inside the Settings menu (between Import save and Reset progress); Charcoal Forge tokens only (inset well, danger "DEV ONLY" eyebrow, dense label-left/buttons-right rows, `.sketch-btn`-derived small grant buttons); `/frontend-design` gate cleared before edits (Principle XII). typecheck/lint/build green; tests untouched (CI-only); no PR (owner approval pending). |
| 2026-12-17 | Admin panel moved to a dedicated screen (owner request, `HOT5/feat-admin-panel`) | Owner feedback: the settings-card well was too cramped for a tool that will grow. UI-only: deleted `components/AdminPanel.tsx`; new `screens/AdminScreen.tsx` — a full tool screen opened by a localhost-only "Admin panel" item in the Settings menu (same `ADMIN_ENABLED` double gate: build-time DEV flag + runtime localhost/127.0.0.1/[::1] hostname). Header strip (Excalifont title + dashed danger "DEV ONLY" stamp + ← Back to the originating screen) over a 3-column CSS multi-column flow of reused `.panel-face` section cards: Currency / Ores (15) / Equipment (7 pickaxes) / Backpack / Robots (+ nested upgrade rows) / Shafts. Comfortable 13px rows with hover wash, live value readouts (credits, per-ore amounts, Lv x/max, locked-shaft count, Equipped/Owned tags), normal-size sketch buttons (gold `--primary` for one-shot Grants). Extensibility = one more `<AdminSection>` JSX block — no framework. Trust boundary re-verified in the production bundle: 0 admin UI strings in JS, `adminGrant` folds to `case"adminGrant":return e`; inert `.admin-*` CSS selectors remain (Vite does not tree-shake unused class rules — they match nothing off-localhost). Grant plumbing unchanged: existing `adminGrant` action / pure `reduceAdminGrant`; no engine, content, store, or save-schema change (still v13). Note: exported `NavScreen` union left untouched — the admin screen widens only App's local state type (`NavScreen | "admin"`), because legacy dead-code `Sidebar.tsx` switches exhaustively on `NavScreen`. `/frontend-design` gate cleared before edits (Principle XII). typecheck/lint/build green; tests untouched (CI-only); no PR (owner approval pending). |
| 2026-12-17 | GTNH-style ore deposit generation implemented (`025-gtnh-ore-deposits`) | Shipped on branch `025-gtnh-ore-deposits` (commit + push only — PR pending owner approval; tests CI-only per policy). Decisions: (1) `NodeTypeDef.regenMix` **replaced** by authored `veins: VeinDef[]` — 3–4 weighted veins per shaft with GTNH 2.9.3 slot semantics (primary always present; secondary/in-between shares; sporadic gated by `rareFreq ≤ 25` per SC-002). One pure helper `src/engine/mining/veins.ts` (`selectVein` cumulative-weight pick · `rollDeposit` per-material draws · `expectedDeposit` weight-normalized midpoints, 0 draws · `veinMaterialIds` union) feeds ALL deposit call sites — fresh seeding, `ensureRegen`, paid Resurvey, mine stock value, robot fill rates, UI ore rows; resolver fold + `actionStages` untouched (Principle XI). (2) Every authored value traces to `docs/gtnh-2.9.3-ore-reference.md` (GTNH 2.9.3, upstream commit 98f5fee, extracted 2026-12-17) or its 6 standing adaptation rules; per-vein derivation notes appended to §5 (FR-010 — 5/5 spot-check traceable). (3) Per-shaft material union === pre-025 regenMix keys → UI ore rows + shaft richness identical; zero UI files changed (FR-011 — `/frontend-design` gate not triggered). (4) `spawnWeight`/`rareFreq` are native numbers (bounded tuning ratios — precedent `costGrowth`/`hitsPerSwing`); every band/quantity is Decimal (Principle III). (5) RNG draw protocol pinned by contract: selectVein 1 draw; always-present material 1; sporadic miss 1 / hit 2 — miss leaves the key ABSENT. (6) Save v13→v14 (`migrateV13toV14`): re-seeds transient deposits threading the save's own RNG, resets `blockProgress` (targeted ore may not exist in the new vein set), preserves `regenCount` + credits/inventory/upgrades/unlocks/miners/backpack/market 1:1; unknown site ids kept verbatim; malformed sites → graceful reset + warn; never throws (Constitution V). `/ponytail-debt`: 0 markers introduced (3 pre-existing, out of scope). typecheck/lint/build green; tests CI-only per owner policy. |
