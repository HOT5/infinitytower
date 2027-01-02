# ADR 0002: MC 1.7.10 core engine rebuild

Date: 2027-01-02
Status: accepted (owner grilling session 2027-01-02; spec: specs/258-mc1710-core-engine/spec.md)
Supersedes in part: ADR 0001 (parity oracle and the `src/engine/next/` parity refactor)

## Context

The engine refactor (ADR 0001) targeted behavior parity with the shipped
Steam Age MVP. The owner redirected: the core is rebuilt from scratch on
vanilla Minecraft 1.7.10 mechanics as the base ruleset, with GTNH data
sources supplying content (recipes, quests, machine stats). Where GTNH data
conflicts with a vanilla value, GTNH wins.

## Decision

- Write the new core engine from scratch in this repo, in staged PRs on
  branches stacked from `origin/main`, alongside the existing stack. The old
  layers — shipped `src/engine/`, `src/engine/next/`, `src/state/compat.ts` —
  are removed only at final cutover.
- Initial scope: crafting table (shaped/shapeless), furnace smelting + fuel
  burn times, mining with pickaxe tiers/hardness/drop tables, vanilla tools
  and armor (tiers, durability), basic mobs (passive + hostile) with vanilla
  loot tables, inventory/item stacks. GTNH machines and higher tiers are
  added progressively, guided by the questbook.
- Excluded: world generation, redstone, hunger, dimensions — the game has no
  world (2D incremental).
- Combat is panel-based: MC 1.7.10 damage/armor formulas (weapon damage,
  armor reduction, crits), equipment tiers, loot on kill, click/auto attack,
  no real-time movement. This supersedes the constitution's no-combat clause
  (amended in constitution v5.0.0, Principle VII).
- Progression backbone: the GTNH questbook — chapters "Tier 0 - Stone Age"
  through "Tier 12" (3,841 quests).
- UI: fullscreen rebuild keeping the current design language; screens defined
  functionally (Mining, Crafting/Furnace, Combat, Questbook, Inventory,
  Settings); visual design pending mockup selection.
- Saves: new format, all profiles start fresh, no migration. The parity
  oracle retires — behavior parity with the shipped game is not a goal.

## Consequences

- Recipe/quest content is sourced from the owner-sanctioned datasets:
  gtnh-recipe-browser committed data (public/store, decoded via gtnh-nei;
  public/quests) and questbook-vault (quests.json). The main data gap: no
  vanilla MC 1.7.10 tables exist locally — the base set is delivered as
  curated vanilla tables committed to the repo (spec FR-012).
- The smoke-test combat-regex gate is rescoped to the gathering/mining
  surfaces; combat screens are exempt.
- Constitution v5.0.0 (MAJOR) propagates this direction into Principles V,
  VI, VII and the Feature Ledger.