# Glossary

Domain vocabulary for Infiniti Tower. Keep entries one line each: term — definition.

- **Infiniti Tower** — the browser incremental game in this repo: React 18 + Vite 5 + TypeScript, Canvas 2D rendering, GTNH-flavored progression.
- **Steam age** — the early-game tier of progression (steam machines, coal, bronze-tier processing).
- **Vanilla base** — the MC 1.7.10 mechanics ruleset (crafting, smelting, mining drops, tool/armor durability, mob loot) that forms the foundation of the rebuilt core engine.
- **GTNH extension layer** — the content layer (recipes, quests, machine stats) sourced from GTNH data on top of the vanilla base; GTNH values win where they conflict with vanilla.
- **Vein** — a procedurally generated ore deposit (GTNH-style) mined cell by cell; vein mixes assign primary/secondary/in-between/sporadic materials.
- **Bridge module** — the engine module that connects vein mining output to the stock/steam inventory through checked transactions.
- **Stock module** — the engine module that owns inventory mutations through checked debit/credit/reserve operations.
- **Pure core / engine next** — the new simulation engine under `src/engine/next/`: host, registry, modules, codecs. No React, no storage, no wall-clock.
- **Parity oracle** — the shipped engine (`src/engine/`, `src/state/`); the new core must reproduce its observable behavior command by command.
- **Compat layer** — `src/state/compat.ts`: preserves the shipped store/selectors API while the new engine becomes the authority underneath.
- **Envelope v1** — the new outer save format in IndexedDB: source digest, parent revision, module payloads, pinned catalog, RNGs, jobs, sequence, committed time.
- **Stacked PR** — each engine-refactor stage branches from the previous stage's head branch; PRs merge in stack order, branches are never deleted early.
- **Forest order** — the screen layout rule: title → scene → content.
- **Core kernel** — the new pure simulation core under `src/core/` (Item 258 rebuild): deterministic stage-fold kernel, load-time catalog validator, `core-profile` v1 save with no migration; the old layers retire at cutover.
- **Item stack** — a group of identical items in one inventory slot, capped by the authored stack size (64 default; 16 and 1 exceptions); durability-bearing items never stack. Inventory ops (add/remove/split/move) are pure core functions behind the stage seam.
- **Pickaxe tier** — the mining tool grade (wooden=1, stone=2, iron=3 in the minimal slice); tools carry a `tier`, blocks carry a `requiredTier`, and the tier table authors each tier's name + vanilla durability.
- **Tier gate** — the vanilla mining rule that a block drops nothing when the equipped pickaxe tier is below the block's `requiredTier`; the gated hit is a pure no-op (action processed, node unconsumed).
- **Hardness** — the vanilla block property governing break effort; a mine click adds +1 progress and the block breaks at `progress >= hardness` (per-block cost = ceil(hardness)), then progress resets.
- **Drop table** — the authored per-block list of min–max item drops, rolled from the seeded rng on a successful break and landed via `inventory:add`.
- **Recipe** — an authored crafting rule: shaped (ordered grid layout within the 3×3 grid) or shapeless (input multiset) inputs → output, tagged `source: vanilla | gtnh`; recipe resolution suppresses the vanilla entry whenever a GTNH recipe produces the same output (GTNH wins — spec edge case "Recipe ambiguity").
- **Furnace** — the vanilla 1.7.10 smelting station in the core rebuild: one input stack plus a continuous fuel budget in burn ticks; smelting advances 1 progress tick per tick at 200 ticks per item (coal 1600 = 8 items, planks 300 = 1.5), pauses on fuel exhaustion with the partial item retained, and resumes when fuel is added.
- **Fuel burn** — a fuel item's authored vanilla burn time in ticks (`ContentCatalog.fuels`); consumed fractionally, one tick per smelting tick, only while the furnace can actually smelt.
- **Confidence label** — PR label (`confidence:high|medium|low`) set by the coordinator; auto-merge only for high with green CI.