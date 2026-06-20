# Infinity Tower — Idle Clicker (Spec-Driven Development)

An idle/incremental game about ascending an endless tower: **click to earn Essence**, build
**Tower Floors** for passive income, unlock **Skills** for permanent multipliers, and (later)
reset through layered **prestige** to scale toward infinity.

This repository is a **GitHub Spec Kit** project. Development follows **Spec-Driven
Development (SDD)**: the spec is the source of truth; code is generated to satisfy it.

> Status: **specs complete for the MVP (`001-core-clicker-mvp`); implementation not yet
> started.** The constitution, feature ledger, and full first-feature spec package are in
> place and ready for `/speckit.implement`.

## What's in here

```
.specify/
  memory/
    constitution.md     # ★ Project principles (governance) — Infinity Tower Constitution v1.5.0
    roadmap.md          # ★ FEATURE LEDGER: current state + backlog (room to grow)
  templates/            # Spec Kit templates (spec/plan/tasks/constitution/checklist)
  scripts/              # Spec Kit helper scripts (PowerShell + bash)
  ...                   # workflows, integrations, extensions (from `specify init`)
.github/
  prompts/              # /speckit.* slash commands for GitHub Copilot
  agents/               # speckit agent definitions
  copilot-instructions.md
specs/
  001-core-clicker-mvp/
    spec.md             # ★ WHAT/WHY: prioritized user stories (P1 click, P2 floors, P3 skills)
    research.md         # Market research + technical decisions
    plan.md             # HOW: tech context, structure, Constitution Check
    data-model.md       # Entities + save schema
    contracts/          # engine-api.md, content-schema.md, save-schema.md
    quickstart.md       # Run + verify (acceptance walkthrough)
    tasks.md            # Actionable tasks grouped by user story
```

★ = the documents that track project intent and current state.

## Tech stack (decided in `research.md`)

TypeScript (strict) · React · Vite · **break_infinity.js** (`Decimal` big numbers) ·
local-first versioned saves · Vitest. Web-first, offline-capable, single-player.

## The SDD workflow (how to build & grow this game)

Use these slash commands with GitHub Copilot in this folder:

1. `/speckit.constitution` — establish/update principles *(done → `.specify/memory/constitution.md`)*
2. `/speckit.specify` — write a feature spec (WHAT/WHY) *(done → `specs/001-core-clicker-mvp/spec.md`)*
3. `/speckit.plan` — implementation plan (HOW) *(done → `plan.md`)*
4. `/speckit.tasks` — actionable tasks *(done → `tasks.md`)*
5. `/speckit.implement` — build it, smallest valuable slice first (**next step**)

Optional quality commands: `/speckit.clarify` (de-risk before planning),
`/speckit.checklist` (requirements quality), `/speckit.analyze` (cross-artifact consistency).

### Build the MVP now

Open this folder in VS Code with GitHub Copilot and run:

```
/speckit.implement
```

It will execute `specs/001-core-clicker-mvp/tasks.md` (Setup → Foundational → US1 → US2 →
US3 → Polish). Start by shipping **US1** (click-to-earn) — it's a playable MVP on its own.

## Tracking state & adding features (room to grow)

- **`.specify/memory/roadmap.md` is the living "current state" document** — the Feature
  Ledger. It lists what's implemented (✅), in progress (🚧), specced (📋), planned (🧭), and
  ideas (💡), plus a Decision Log and architecture invariants.
- **Updating the ledger is a Constitution quality gate** (do it at the end of every feature).
- **To add a feature** (e.g., prestige, automation, offline progress): read the ledger +
  constitution, then `/speckit.specify` a new `specs/NNN-<name>/` and proceed through the
  loop. The backlog (F-010…F-020) already sketches the near-infinite scaling layers.

## Why this scales "to infinity"

1. **Data-driven content** — floors/skills/upgrades are declarative data over a generic
   engine, so new content is an entry, not a rewrite (Constitution II; verified by SC-007).
2. **Arbitrary-precision numbers** — `break_infinity.js` keeps values valid far beyond
   `1e308` (Constitution III).
3. **Layered prestige roadmap** — Tower Ascension → Dimensional Collapse → … each resets a
   lower layer for compounding permanent multipliers (the proven incremental-game growth
   model).
4. **Versioned, migratable saves** — progress survives every future change (Constitution V).

## Constitution (the rules that keep growth safe)

See [`.specify/memory/constitution.md`](.specify/memory/constitution.md). Eleven principles:
SDD-first, data-driven content, Decimal-everywhere, deterministic pure engine, save
versioning, incremental slices, player-respecting design, Obsidian-vault knowledge,
model-tiered agent delegation, ponytail lazy-by-default minimalism (no code is written
unless the ponytail skill is engaged), and composable data-driven combat (fights extend as
data + pure effects, never a resolver rewrite). Every `plan.md` includes a Constitution Check.

---

*Initialized with `specify init` (GitHub Spec Kit). Built via Spec-Driven Development.*
