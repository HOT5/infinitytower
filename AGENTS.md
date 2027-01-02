# AGENTS.md

Guidance for coding agents (Codex and others) working in this repository. Claude Code reads `CLAUDE.md`; this file carries the same essentials for agents that read `AGENTS.md`.

## What this game is

**Infinity Miner / Infiniti Tower** — a browser idle/incremental mining game (React 18 + Vite + TypeScript; Canvas 2D + DOM rendering). Mechanics are GTNH-flavored: the Steam Age MVP (feature 085) and its quest-book progression are live — hand gathering, crafting, workbench/furnace, steam tick, versioned saves, and a code-drawn Forest scene. Combat is panel-based (owner decision 2027-01-02, Constitution VII v5.0.0, ADR 0002): MC 1.7.10 damage/armor formulas, equipment tiers, mob loot tables, click/auto attack — no real-time movement, no world. Objectives are always visible; hazards are environmental modifiers resolved by the extraction pipeline.

Read `CLAUDE.md` for the full architecture, invariants (Constitution v5.0.0, Principles I–IX + Owner Operating Rules), and the SDD workflow. Read `.specify/memory/constitution.md` before any architectural change and `.specify/memory/roadmap.md` (Feature Ledger) for current state.

## Commands

```bash
npm run dev          # Vite dev server (http://localhost:5173/)
npm run build        # tsc --noEmit + vite build
npm run test         # Vitest (all tests once)
npm run typecheck    # tsc --noEmit only
npm run lint         # ESLint
```

Quality gates must be green before merging: typecheck, lint, test. Tests run in CI per owner policy; do not run the game dev server in a way that blocks.

## Architecture (four layers, dependencies point downward)

```
content/ → engine/ → state/ → ui/
```

- `src/content/` — declarative game data (`steam.ts` for the Steam Age). Adding content = one data entry, never an engine edit.
- `src/engine/` — pure deterministic simulation. No `Math.random()` / `Date.now()` under `src/engine/`; randomness is a seeded RNG. Save schema is versioned with forward migrations.
- `src/state/` — framework-agnostic store (`getState`, `subscribe`, `dispatch`).
- `src/ui/` — React 18. The Steam Age screen is `src/ui/screens/SteamMvpScreen.tsx`; the Forest scene is `src/ui/components/ForestScene.tsx` + `forestSceneArt.ts` (code-drawn, no image assets).

## Non-negotiable invariants (Constitution v5.0.0)

1. **Spec-Driven Development** — every feature ships with a spec; flow: constitution → spec → plan → tasks → implement.
2. **Data-Driven Content** — tools, nodes, recipes, hazards are declarative data; no engine edits for new content.
3. **Decimal Everywhere** — unbounded quantities use `Decimal` via `src/lib/decimal.ts`.
4. **Deterministic Engine** — pure `resolve()`; seeded RNG only.
5. **Save Versioning** — breaking state changes bump the version and ship a forward migration; `loadGame()` never throws to the UI.
6. **Panel-based combat** — MC 1.7.10 damage/armor formulas, equipment tiers, mob loot tables, click/auto attack; no real-time movement, no world. The smoke test's combat-regex gate guards the gathering/mining surfaces (forest, mine, hand, workshop); combat screens are exempt.
7. **Frontend-Design Skill Gate (IX)** — any visual/interactive change invokes `/frontend-design` before implementation.
8. **Ponytail Minimalism (VIII)** — shortest working code; run `/ponytail-debt` after implementing.

## Skills

Invoke the relevant skill before the work:

- `frontend-design` — mandatory gate before any UI/visual change (Principle IX).
- `ponytail` / `/ponytail-debt` — minimalism (Principle VIII).
- `speckit-*` — the SDD flow; name the skill in the task brief.
- `pixelorama` / `pixelfx` — pixel-art scenes and sprite FX in code.
- `game-sfx` — procedural Web Audio sound effects.
- `web-game-playtest` — verify a playable build with real inputs (clicks, taps, state, console).
- `run-gates` — typecheck / lint / test before merge.
- `pixijs` / `pixijs-sound` — only if the code uses PixiJS (the game is plain Canvas 2D + React today).

## Working rules for this project

- No code comments (the owner does not read code).
- Branch from `origin/main`; `git fetch --all --prune` first.
- End commit messages with the Co-Authored-By line; end PR bodies with the 🤖 line.
- UI must reproduce an approved design verbatim when one exists — do not improvise or reinterpret.