# Research Notes — 117 Vein Loop Tuning (specify step)

Evidence gathered before the spec was written: code traces of the shipped engine/UI, targeted engine simulations (temporary vitest files, deleted before commit — the suite itself stays CI-only per owner policy), the GTNH vault tables, and the 115 contracts.

## R1 — Root cause of "больше чем две vein я получить не могу"

### R1.1 There is no hard cap (shipped engine trace + simulations)

The discover → identify → respawn paths in `src/engine/vein.ts` contain no limit: `nextUnknownCell` scans all 120 cells, `breakBlock` identifies at 10 successes, `respawnVein` keeps the min-2 floor and never removes cells. Targeted sims confirmed it:

- discover + mineBlock loop: **12/12 identification cycles** completed across seeds 1000–5000 at tiers 1, 2 and 3 — the counter reached 12 discovered rows with no engine resistance.
- extraction-side rediscovery (identify 3 veins → mine their rows out → rediscover 3 more): worked on every seed; the min-2 floor and the 120 cap held.
- Every successful draw consumes exactly 1 block, so a vein supplies `4 × (3 + density) ≥ 16` successes at full depletion — the 10-block threshold is **always** reachable before depletion. The dead-end is click economics and feedback, not depletion.

### R1.2 The dead-end compound (three components)

- **C1 — silent no-op discover + lying announcement.** `applyVeinCommand` `discover`: when the scan target equals `characterCell`, it returns the unchanged state with `blockReason: null` (vein.ts:226). Standing on the scan target is the *normal* state after every walk — and on the very first click, since `characterCell` starts at 0 and the scan starts at 0. Meanwhile `SteamMvpScreen.tsx:984` announces "You walk toward an unknown cell." **unconditionally** — the dispatch result's `blockReason` is discarded, so the same lie is told on bare-hands "exhausted". The Discover button reads as dead exactly when the player is most likely to click it.
- **C2 — zero identification feedback.** No X/10 progress display exists anywhere; unknown cells render identically at progress 0–9 (116's sprite contract shows bare slate until identified), and a tool-gap click still announces "You break a block." (`SteamMvpScreen.tsx:993`) — 115's FR-008 "visible tool-gap reason" was never surfaced in the UI. The player mines 10× per the spec's promise and sees nothing change.
- **C3 — reachability economics (the grind).** `nextUnknownCell` uses `cellMinable` = *any* role minable at the current layer, so the scan walks to **sporadic-only cells**: e.g. Redstone at tier 1 — layer 1 = redstone (level 4, w 1) + cinnabar (level 1, ×1/7) → 1/8 of draws are minable → measured **97 and 87 tool-gap clicks per identification** (seed 1000), **143 and 133** (seed 2000); Diamond 110–143 (graphite level 2 + coal level 1 ×1/7). The promised "10 blocks" takes ~100+ clicks there.

The owner's session: discover → walk → mine ~10× → no row (C2+C3) → discover → dead button (C1) → "I can't get more than 2." The two easy veins were the Coal/Iron/Copper-type mixes where 10 clicks = 10 successes.

### R1.3 Why the engine-only fix suffices (and what stays)

- C3 is removed by the **primary-role reachability rule** (spec FR-002): worst tier-1 identification drops from 97–143 clicks to ≈ 13–17 expected clicks (R4.3) — inside the 25-click bound (SC-001).
- C1 is removed by **always-move discover** (FR-001): the scan skips the current cell, so Discover always walks somewhere — the UI's existing announcement becomes truthful with **zero UI changes** (116 contract frozen, task scope engine/content/placement only).
- C2's *grind* disappears with C3 — rows arrive within ~10–17 clicks, so the row appearing **is** the feedback. The residual honesty items (exhausted/tier-0 and tool-gap announcement text, optional X/10 readout) need UI edits → recorded as follow-ups for a future UI spec with the `/frontend-design` gate (Principle XII); they are not silently dropped.

### R1.4 Stall analysis under the new rule

With the primary rule, two mixes can park mid-vein at tier 1: **Manganese** (layers 3–4 = pyrolusite/spessartine/tantalite, all > 1) and **Soapstone** (layers 3–4 = glauconite/talc/pentlandite, all > 1) reach 8 of 10 successes, then the current layer offers no minable draw. Progress persists on the cell; tier 2 makes those layers minable and the vein completes. The scan's "current layer offers ≥ 1 minable draw" condition skips stalled cells, so no walk is wasted on them. GTNH-faithful: a vein waits for a better pickaxe. **CopperTin** also has a zero-fraction layer 3 at tier 1, but its budget (6/layer) puts the 10th success inside layer 2 — it identifies before reaching the stall, so it is safe.

## R2 — GTNH quantities for the vein fill

### R2.1 Source

`C:/Users/danii/orca/questbook-vault/ores/GT Vein Tables.md` — extracted from the GTNH **2.9.3** server pack (GregTech 5.09.54.279). The 21 overworld mixes match the shipped content verbatim on weight (W), density (D) and the four role materials (P/S/B/Sp); **Y (height window) and Size (horizontal spread) were the unauthored columns** — the grid has no depth axis, so Y stays reference-only and Size becomes the authored fill quantity (FR-004).

GTNH geometry context: horizontal spread runs `seed−rand(size)` to `seed+16+rand(size)` blocks, and per-block placement odds scale with density (`localDensity = max(1, D / ⌊√(2+dx²+dz²)⌋)`) — size and density are GTNH's two "how much ore is in this vein" parameters.

### R2.2 Layer structure (kept)

GTNH places 9 layers bottom→top (−1/0/1: Secondary+Sporadic · 2: Secondary+Between+Sporadic · 3: Between+Sporadic · 4/5: Between+Primary+Sporadic · 6/7: Primary+Sporadic). 115 compressed this to the game's 4 role bands (owner decision, kept): L1 `[P,Sp]` ≈ GTNH top · L2 `[B,P,Sp]` ≈ GTNH 4–5 · L3 `[B,S,Sp]` ≈ GTNH 2–3 · L4 `[S,Sp]` ≈ GTNH bottom. Role weights stay GTNH-verbatim (non-sporadic 1, sporadic ×1/7).

### R2.3 Fill formula and the authored table

Per-layer budget: **`ceil(size/8) + density`**, uniform across the 4 layers. `ceil(size/8)` maps the GTNH Size column {16, 24, 32} → {2, 3, 4} (replacing 115's flat base 3); density adds GTNH's second quantity. Totals (×4 layers):

| Mix | Size | D | per layer | total | Mix | Size | D | per layer | total |
|---|---|---|---|---|---|---|---|---|---|
| Coal | 32 | 5 | 9 | **36** | OilSand | 16 | 5 | 7 | **28** |
| LigniteCoal | 32 | 7 | 11 | **44** | CopperTin | 24 | 3 | 6 | **24** |
| Magnetite | 32 | 2 | 6 | **24** | MineralSand | 24 | 3 | 6 | **24** |
| Gold | 32 | 2 | 6 | **24** | GarnetTin | 24 | 3 | 6 | **24** |
| Iron | 24 | 3 | 6 | **24** | KaoliniteZeolite | 16 | 4 | 6 | **24** |
| Cassiterite | 24 | 4 | 7 | **28** | Mica | 16 | 2 | 4 | **16** |
| Copper | 24 | 3 | 6 | **24** | Dolomite | 24 | 4 | 7 | **28** |
| Salts | 24 | 2 | 5 | **20** | Soapstone | 16 | 2 | 4 | **16** |
| Redstone | 24 | 2 | 5 | **20** | Diamond | 16 | 1 | 3 | **12** |
| Apatite | 16 | 2 | 4 | **16** | Lapis | 16 | 4 | 6 | **24** |
| Manganese | 16 | 2 | 4 | **16** | | | | | |

Properties: monotone in both parameters; GTNH order preserved (Lignite largest 44, Diamond smallest 12); every total ≥ 12 = threshold + 2 (FR-006). The `blocksPerLayerBase = 3` tuning placeholder goes away (removed or repurposed — plan decision); weights/densities/roles stay verbatim (FR-005).

### R2.4 Identification-safety proof

A success consumes exactly 1 block; a tool-gap consumes 0 and advances no progress. So depletion = exactly `T` successes, and identification (10) precedes depletion whenever `T ≥ 10`; with the authored table `T ≥ 12`. The only loss edge — the 10th success being the *final* block of layer 4, where `respawnVein` would replace the cell before the identified flag is recorded — requires `3b + b = 10`, i.e. a per-layer budget of 2.5: **impossible for integer budgets**. When the 10th success empties a non-final layer, the descend branch keeps `identified` (vein.ts:193–201). Validation rule: per-layer ≥ 3 (equivalently T ≥ 12) replaces 115's loose "budget at max role band" check; the "unmineable at every tier" rule stays (Redstone passes via cinnabar).

## R3 — Distribution formula (EQUAL_SPACING adapted to the grid)

### R3.1 The GTNH model

GTNH new worlds default to **EQUAL_SPACING** placement: `floorMod(x,3)==1 && floorMod(z,3)==1` — a deterministic lattice that spreads veins evenly with no clumping and no per-world randomness for the pattern (vault mechanics item 2). The owner's "красивее равными долями, рассчитай по формуле" asks for the same idea on the 120-cell grid.

### R3.2 The formula

Deal the 120 indices round-robin to the 21 mixes in content order: **the mix at content index m owns the cell indices ≡ m (mod 21)** — an arithmetic progression with common difference 21 (the mix count) and phase m. Shares: `120 = 21×5 + 15` → indexes 0–14 own **6** cells, 15–20 own **5**. Every index is owned exactly once; the partition is exact and total-preserving (cap 120).

### R3.3 Properties

- **Deterministic**: placement consumes no RNG (FR-003); every fresh profile gets the identical layout — GTNH-faithful (the lattice is coordinate-determined, not world-seed-determined) and a learnable map.
- **No clumping on the 15×8 grid**: step 21 = +1 row / +6 columns, so same-mix cells form interleaved diagonal staircases; consecutive same-mix cells always differ by 6 columns → **no edge-adjacent same-mix pairs** (SC-002).
- **Example** (Coal, m=0): indices 0, 21, 42, 63, 84, 105 → (row, col) (0,0), (1,6), (2,12), (4,3), (5,9), (7,0) — spread over 6 rows, 5 columns.
- **Replaces** 115's `guaranteedPerMix×21` seed + 78 weighted-lottery picks + Fisher–Yates shuffle. `guaranteedPerMix = 2` stays as the **respawn floor** only (`respawnVein` unchanged — it counts living instances per mix, so heavy play drifts the initial shares; documented edge case).
- **Constitution IV**: the RNG is still threaded through state for extraction draws and the respawn lottery; only placement becomes formula-deterministic.
- **Validator guards**: min share `floor(120/21) = 5 ≥ 2` (floor preserved); mix count fixed at 21 by the existing rule.

## R4 — Reachability rule analysis

### R4.1 Primary levels per mix (from the shipped content table)

- **Level 0**: LigniteCoal (lignite).
- **Level 1** (13): Coal (coal), Iron (brownlimonite), Copper (chalcopyrite), Salts (rocksalt), Soapstone (soapstone), Apatite (apatite), Lapis (lazurite), Manganese (grossular), OilSand (oilsands), CopperTin (chalcopyrite), MineralSand (basalticmineralsand), GarnetTin (cassiteritesand), Dolomite (dolomite).
- **Level 2** (5): Magnetite (magnetite), Gold (magnetite), Diamond (graphite), KaoliniteZeolite (kaolinite), Mica (kyanite).
- **Level 3**: Cassiterite (tin). **Level 4**: Redstone (redstone).

### R4.2 Tier ladder under the rule

- **Tier 1**: 14 mixes walkable — 80 lattice cells (indexes ≤ 14 mixes own 6, the five index-15/16/17/20 mixes own 5).
- **Tier 2**: + Magnetite, Gold, Diamond, KaoliniteZeolite, Mica → 19 mixes.
- **Tier 3**: + Cassiterite → 20 mixes.
- **Redstone**: never (primary level 4 > max tier 3) — 6 inert cells; cinnabar/ruby unreachable through discover. GTNH-faithful (redstone ore is tier-4 content); flagged for the owner in the spec assumptions.

### R4.3 Click economy before → after (expected clicks to identification at the unlocking tier)

| Mix | shipped (any-role scan) | primary rule |
|---|---|---|
| Redstone @ T1 | **97–143** (1/8 draws) | not walkable |
| Diamond @ T1 | **110–143** (1/8 draws) | not walkable at T1; @ T2 ≈ 10 |
| Iron @ T1 | ≈ 14 | ≈ 13.5 (L1 fraction 1, L2 8/15) |
| Salts @ T1 | ≈ 16 | ≈ 16.4 (L1 7/8, L2 7/15) |
| CopperTin @ T1 | ≈ 16 | ≈ 15.5 (identifies in L2, before the L3 stall) |
| Apatite @ T1 | ≈ 15 | ≈ 15.3 |
| Coal / Lignite / Copper / Lapis / OilSand / GarnetTin @ T1 | ≈ 10 | ≈ 10 (L1 fraction 1) |
| Manganese / Soapstone @ T1 | ≈ 13 to park | park at 8/10 (R1.4) — resumed at T2 |

Worst walkable case at tier 1 ≈ 17 expected clicks — the 25-click bound (SC-001) holds with margin. The sporadic-only 1/7–1/8 grind cells are exactly the ones the primary rule stops walking to.