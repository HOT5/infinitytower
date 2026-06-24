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

Run a single test file: `npx vitest run tests/unit/resolver.test.ts`

All quality gates must be green before merging: **typecheck**, **lint**, **test**, spec acceptance scenarios, Feature Ledger updated, claude-mem updated, ponytail-debt cleared, and (for UI changes) frontend-design gate cleared.

## What This Game Is

**Infinity Miner** — an idle/incremental mining game. The player starts broke: rusty pickaxe, one depleted vein. Ore funds upgrades; upgrades fund research; research opens deeper shafts, orbital lifts, asteroid claims, and eventually interstellar/galactic mining. **There is no combat anywhere** — no enemies, no HP, no attack/defence. Hazards (cave-ins, radiation, depleting veins) are environmental modifiers resolved by the extraction pipeline, never by fighting.

## Architecture

Four-layer dependency flow — dependencies point downward only:

```
content/ → engine/ → state/ → ui/
```

**`src/content/`** — Declarative game data (`mining.ts` is the main file: pickaxe tiers, ore types, mine/site/node definitions, tuning constants). Adding a new tool, node type, or resource channel = one data entry, never an engine edit.

**`src/engine/`** — Pure deterministic simulation. Key files:
- `mining/resolver.ts` — single pure `resolve(action, site, content, rng) → outcome` folding ordered pure effect stages. MVP stage: `extract`. New mechanics (hazards, refining, automation) are new stages in the `actionStages` registry — the resolver is never forked.
- `mining/stages/extract.ts` — roll yield → clamp to vein remainder → decrement vein → emit result.
- `rng.ts` — explicit seeded deterministic PRNG (mulberry32). `Math.random()` is banned inside the engine.
- `save/schema.ts`, `save/migrate.ts`, `save/storage.ts` — versioned save schema (v6), forward migrations, autosave lifecycle. Current chain: v1–v4 all collapse to `discardAndSeed` (fresh v5 starter mine); v5→v6 adds deeper shafts.
- `model.ts` — all types and state shape.

**`src/state/store.ts`** — Framework-agnostic store: `getState()`, `subscribe()`, `dispatch(action)`. Reduces pure engine actions. Single source of truth for `MiningState`.

**`src/ui/`** — React 18 components. Fixed 1280×720 landscape viewport with fit-to-window scaling (`src/lib/viewport.ts`). App shell in `App.tsx`; screens in `screens/`; reusable panels in `components/`.

**`src/lib/`** — `decimal.ts` (sole import of break_infinity.js — all other modules import via this wrapper), `format.ts` (compact number notation), `viewport.ts`.

**`src/content/mining.ts`** — The single source of truth for all authored game content. Load-time validated.

## Non-Negotiable Invariants (Constitution v2.0.0)

1. **Spec-Driven Development** — No feature ships without a spec in `specs/NNN-<name>/spec.md`. Flow: `constitution → spec → plan → tasks → implement`. Bugs fixing code-doesn't-match-spec need no spec update; bugs changing intended behavior do.

2. **Data-Driven Content** — Tools, nodes, ore types, recipes, hazards, research effects are declarative data in `src/content/`. Adding content = one data entry + at most one small pure effect handler. If adding content requires editing the resolver or mining loop, the engine seam isn't generic enough — fix the seam generically.

3. **Decimal Everywhere** — All unbounded gameplay quantities are `Decimal` (break_infinity.js). Import only via `src/lib/decimal.ts`. Never use native `number` for ore, credits, costs, yields, or vein remainders.

4. **Deterministic Engine** — `resolve(action, site, content, rng)` is pure. No `Math.random()`, no `Date.now()` anywhere under `src/engine/`. Randomness is threaded via seeded RNG in `MiningState.rng`. Random rewards are bounded by authored min–max ranges; luck factors bias within bounds but never exceed them.

5. **Save Versioning** — Every breaking state change bumps the save version and ships a forward migration. Current: v6. `loadGame()` never throws to the UI — malformed/unknown saves start fresh with a console warning.

6. **Composable Extraction Resolver (Principle XI)** — One pure `resolve()` folds ordered pure stages. New mechanics are data + one new stage handler. No combat code anywhere: no HP, attack, defence, or enemy AI. The smoke test has a combat-regex gate that fails the build if any of those words leak into the rendered UI.

7. **Frontend-Design Skill Gate (Principle XII)** — Any change touching the visual/interactive surface (React components, CSS, layout, interaction patterns) MUST invoke `/frontend-design` before implementation begins. Data/engine-only changes skip this gate.

8. **Ponytail Minimalism (Principle X)** — Before writing any code, stop at the first ladder rung that holds: (1) Does this need to exist? (2) Does stdlib do it? (3) Native platform? (4) Already-installed dep? (5) One-liner? (6) Then write. Mark deliberate shortcuts with `ponytail:` comments naming the ceiling and upgrade path. After every implementation, run `/ponytail-debt` to resolve all `ponytail:` comments introduced — they must be removed before the feature is "done".

9. **Save Compatibility** — Player progress is sacred. `loadGame()` never crashes on old saves. Every migration is a forward-only transform; no data loss.

## SDD Workflow (Mandatory)

```
before specify → create branch (mandatory: speckit.git.create-branch)
↓
/speckit.specify  → specs/<NNN>/spec.md + checklists/requirements.md + .specify/feature.json
↓
/speckit.plan     → plan.md with a Constitution Check (all 12 principles)
↓
/speckit.tasks    → tasks.md
↓
/speckit.implement
↓
after implement → commit + push (mandatory: speckit.git.commit-push)
                → /ponytail-debt (mandatory)
                → update Feature Ledger (.specify/memory/roadmap.md)
                → update claude-mem (memory_add for decisions/patterns/gotchas)
```

For any UI/UX or frontend design decision, invoke `/frontend-design` before implementation (Principle XII).

## Current State

Save schema: **v6** · Tests: **75 green** (resolver, extract stage, economy, migration, RNG, format, viewport, smoke + combat-regex gate)

Shipped mining tiers:
- **Tier 0 (012)**: click-to-swing, 1 mine, 1 site, 1 ore-vein node, 3 pickaxe tiers (Rusty/Iron/Steel), sell-for-credits
- **Tier 1 partial (013)**: multi-channel ore types (keyed yields), auto-regen on depletion, periodic dynamic market
- **Tier 1 partial (015)**: deeper shafts with richer vein profiles, per-shaft unlock rules, shaft selector UI

Active spec: see `.github/copilot-instructions.md` for current plan pointer and `specs/` for numbered history.

## Key Files for Context

- `.specify/memory/constitution.md` — 12 governing principles (read before any architectural change)
- `.specify/memory/roadmap.md` — Feature Ledger; current state + decision log; update after every story
- **claude-mem** — project KB via `memory_add` MCP tool: decisions, patterns, gotchas (NON-NEGOTIABLE: update after completing any user story)
- `src/content/mining.ts` — all authored game content
- `src/engine/mining/resolver.ts` — the one pure extraction resolver
