# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server with HMR
npm run build        # tsc --noEmit + vite build (typecheck + bundle)
npm run test         # Run all tests once (Vitest)
npm run test:watch   # Vitest in watch mode
npm run typecheck    # tsc --noEmit only
npm run lint         # ESLint
npm run preview      # Preview production build
```

Run a single test file: `npx vitest run tests/unit/steam/persistence.test.ts`

All quality gates must be green before merging: **typecheck**, **lint**, **test**, spec acceptance scenarios, Feature Ledger updated, ponytail-debt cleared, and (for UI changes) frontend-design gate cleared.

## What This Game Is

**Infinity Miner** — a browser idle/incremental mining game (React 18 + Vite + TypeScript; Canvas 2D + DOM rendering). Mechanics pair a vanilla Minecraft 1.7.10 base ruleset (crafting, smelting, mining drops, tool/armor durability, mob loot) with a GTNH content layer (recipes, quests, machine stats; GTNH wins conflicts): a quest-book progression from the Stone Age toward Steam Age power — hand gathering, crafting, furnace/machine recipes, layered ore veins, steam ticks. **Combat is panel-based** (owner decision 2027-01-02, Constitution VII v5.0.0, ADR 0002): MC 1.7.10 damage/armor formulas, equipment tiers, mob loot tables, click/auto attack — no real-time movement, no world. There are no countdowns or buried goals: objectives are always visible. Hazards (cave-ins, radiation, depleting veins) remain environmental modifiers resolved by the extraction pipeline.

## Architecture

Four-layer dependency flow — dependencies point downward only:

```
content/ → engine/ → state/ → ui/
```

**`src/content/`** — Declarative game data (`mining.ts` is the main file: pickaxe tiers, ore types, mine/site/node definitions, tuning constants). Adding a new tool, node type, or resource channel = one data entry, never an engine edit.

**`src/engine/`** — Pure deterministic simulation. Key files:
- `state.ts`, `steam.ts`, `vein.ts`, `power.ts` — the pure simulation modules: coal-loop state, Steam Age commands/goals, vein mining, power settle. Pure and clock-free: time arrives as a parameter (Constitution IV).
- `legacy.ts`, `utility.ts` — legacy-save carry-over + research overrides; shared requirement/recipe helpers.
- `rng.ts` — explicit seeded deterministic PRNG (mulberry32). `Math.random()` is banned inside the engine.
- `save/schema.ts`, `save/migrate.ts`, `save/storage.ts` — versioned save schema (coal **v21** — `CURRENT_SAVE_VERSION`; steam **v30** — `STEAM_SAVE_VERSION`; vein **v4** — `VEIN_SAVE_VERSION`), forward migrations, autosave lifecycle. Coal `migrate()` accepts v21 only — older coal envelopes are rejected and `loadGame()` starts a fresh starter mine; steam v22–v29 migrate/resume forward to v30.
- `model.ts` — all types and state shape.

**`src/state/store.ts`** — Framework-agnostic store: `getState()`, `subscribe()`, `dispatch(action)`. Reduces pure engine actions. Single source of truth for `MiningState`.

**`src/ui/`** — React 18 components. Fixed 1280×720 landscape viewport with fit-to-window scaling (`src/lib/viewport.ts`). App shell in `App.tsx`; screens in `screens/`; reusable panels in `components/`. Scenes are code-drawn Canvas 2D (no image-asset engines); pixi.js remains a declared dependency only for the dormant coal-era `MineScreen` village view (`components/VillageView.tsx`, lazily imported).

**`src/lib/`** — `decimal.ts` (sole import of break_infinity.js — all other modules import via this wrapper), `format.ts` (compact number notation), `viewport.ts`.

**`src/content/mining.ts`** — The single source of truth for all authored game content. Load-time validated.

## Non-Negotiable Invariants (Constitution v5.0.0 — Principles I–IX + Owner Operating Rules)

1. **Spec-Driven Development** — No feature ships without a spec in `specs/NNN-<name>/spec.md`. Flow: `constitution → spec → plan → tasks → implement`. Bugs fixing code-doesn't-match-spec need no spec update; bugs changing intended behavior do.

2. **Data-Driven Content** — Tools, nodes, ore types, recipes, hazards, research effects are declarative data in `src/content/`. Adding content = one data entry + at most one small pure effect handler. If adding content requires editing the resolver or mining loop, the engine seam isn't generic enough — fix the seam generically.

3. **Decimal Everywhere** — All unbounded gameplay quantities are `Decimal` (break_infinity.js). Import only via `src/lib/decimal.ts`. Never use native `number` for ore, credits, costs, yields, or vein remainders.

4. **Deterministic Engine** — `resolve(action, site, content, rng)` is pure. No `Math.random()`, no `Date.now()` anywhere under `src/engine/`. Randomness is threaded via seeded RNG in `MiningState.rng`. Random rewards are bounded by authored min–max ranges; luck factors bias within bounds but never exceed them.

5. **Save Versioning** — Every breaking state change bumps the save version and ships a forward migration. Current: coal v21, steam v30, vein v4. `loadGame()` never throws to the UI — malformed/unknown saves start fresh with a console warning.

6. **Composable Extraction Resolver (Constitution II/IV/VII)** — One pure `resolve()` folds ordered pure stages. New mechanics are data + one new stage handler. Combat is panel-based (Constitution VII v5.0.0, ADR 0002): MC 1.7.10 damage/armor formulas, equipment tiers, mob loot tables, click/auto attack; no real-time movement, no world. The smoke test's combat-regex gate guards the gathering/mining surfaces (forest, mine, hand, workshop); combat screens are exempt.

7. **Frontend-Design Skill Gate (Principle IX)** — Any change touching the visual/interactive surface (React components, CSS, layout, interaction patterns) MUST invoke `/frontend-design` before implementation begins. Data/engine-only changes skip this gate. When a designer mockup exists, fidelity is verified element by element before the UI is reported done; the Forest tab renders strictly title → scene → content.

8. **Ponytail Minimalism (Principle VIII)** — Before writing any code, stop at the first ladder rung that holds: (1) Does this need to exist? (2) Does stdlib do it? (3) Native platform? (4) Already-installed dep? (5) One-liner? (6) Then write. After every implementation, run `/ponytail-debt` to resolve all introduced debt before the feature is "done".

9. **Save Compatibility** — Player progress is sacred. `loadGame()` never crashes on old saves. Every migration is a forward-only transform; no data loss.

10. **No Code Comments (Owner Rule 1)** — No comments in any file; deliberate simplifications are recorded in the spec/plan/ledger, never in code.

11. **MC 1.7.10 Core Rebuild (Principle VI)** — The new core engine is written from scratch (vanilla MC 1.7.10 base mechanics + GTNH content layer; Item 258, ADR 0002), shipped as stacked PRs from `origin/main` alongside the existing stack. The parity oracle retires (behavior parity is not a goal); cutover removes the shipped `src/engine/`, `src/engine/next/`, and `src/state/compat.ts`; saves use a new format with no migration — all profiles start fresh.

## SDD Workflow (Mandatory)

```
before specify → create branch (mandatory: speckit.git.create-branch)
↓
/speckit.specify  → specs/<NNN>/spec.md + checklists/requirements.md + .specify/feature.json
↓
/speckit.plan     → plan.md with a Constitution Check (Principles I–IX + Owner Operating Rules)
↓
/speckit.tasks    → tasks.md
↓
/speckit.implement
↓
after implement → commit + push (mandatory: speckit.git.commit-push)
                → /ponytail-debt (mandatory)
                → update Feature Ledger (.specify/memory/roadmap.md)
```

For any UI/UX or frontend design decision, invoke `/frontend-design` before implementation (Principle IX).

## Skills

Invoke the relevant skill before the work (superpowers rule). Which skill for which work:

- `frontend-design` — MANDATORY gate (Constitution IX) before any visual/interactive change.
- `ponytail` and `/ponytail-debt` after — minimalism (Constitution VIII); the hook keeps it active.
- `speckit-*` — the SDD flow (specify → plan → tasks → implement); name the skill in the task brief.
- `pixelorama` / `pixelfx` — pixel-art scenes and sprite FX drawn in code (the forest scene is code-drawn from a Pixelorama project).
- `game-sfx` — procedural Web Audio sound effects (strike / impact / ambient cues) for the game.
- `web-game-playtest` — verifying a playable build with real inputs (clicks, taps, game state, console errors); use it for in-game checks.
- `run-gates` — run typecheck / lint / test in order before merge.
- `pixijs` / `pixijs-sound` — the active game surface is Canvas 2D + React; pixi.js is a declared dependency used only by the dormant coal-era `MineScreen` village view (`src/ui/components/VillageView.tsx`, lazy `import("pixi.js")`) — consult only when touching that component.
- `orchestration` — coordinator and worker management.

## Current State

Single playable cohort: `src/ui/App.tsx` routes every profile to the **Steam Age MVP** (`SteamMvpScreen` — steam saves); the coal `MineScreen` shell is unrouted/dormant. Save schema: **v21** coal (`SAVE_KEY`, `CURRENT_SAVE_VERSION`) + **v30** steam (`STEAM_SAVE_KEY`, `STEAM_SAVE_VERSION`) + **v4** vein cells (`VEIN_SAVE_KEY`, `VEIN_SAVE_VERSION`) in `src/engine/save/schema.ts`. Tests: **41 test files** on disk — the suite runs in CI only per owner policy; CI is the counting authority.

Prototype dirs: `ds-lib/` (design-sync mini-package) and `previews/` (083 asset variants) live under `dormant/` — not shipped, not bundled, not linted or typechecked by the root tooling. `designs/` stays at the repo root because `scripts/extract-vein-atlas.mjs` reads `designs/mine-veins-cell-index.csv`.

Delivered on `main` through the **Steam Age MVP (085)** — T1 catalog · T2 gathering/crafting · T3 steam tick · T4 persistence · T5 UI shell · T6 e2e — plus the **Pixelorama forest scene (113)**, multi-ore mining (084) and the village settlement scene (083). The authoritative history lives in the Feature Ledger (`.specify/memory/roadmap.md`).

An experimental **`coal-era`** branch carries the "Power Era MVP" sandbox (Feature Ledger rows 062–067: coal & power, drills, labs + power-split, research trio, village & era end, saving & offline; row 068 web build planned) — diverged from `main`; sandbox rules: coal replaces credits (one currency), no save migration while experimenting, fresh `SAVE_KEY`, cloud save off.

**Research KB (Obsidian):** a combined GTNH + Twist Space Technology + GT: Not Leisure questbook vault at `C:/Users/danii/orca/questbook-vault` (~3.8k quests / 50 chapters) with ore-processing chains, machine-recipe and dependency data — collected from the modpack repos plus a GTNH 2.9.3 server-pack runtime recipe dump. It is the reference source for authoring GregTech-accurate content; regeneration tools live in `C:/Users/danii/orca/questbook-tools/`.

No single active spec — features ship strictly sequentially through the SDD flow (Constitution v5.0.0, Development Workflow); `specs/` is the numbered history.

## Key Files for Context

- `.specify/memory/constitution.md` — 9 governing principles + Owner Operating Rules (v5.0.0; read before any architectural change)
- `.specify/memory/roadmap.md` — Feature Ledger; current state + decision log; update after every story
- `src/content/mining.ts` — all authored game content
- `src/engine/steam.ts` — Steam Age engine module (commands, goals, machine state)

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the Feature Ledger
at .specify/memory/roadmap.md (current state + planned rows); individual
feature plans live under specs/<NNN-feature>/plan.md. No single active
spec — `specs/` is the numbered history.
<!-- SPECKIT END -->
