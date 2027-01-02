# Infinity Miner Constitution

> The governing document of the repository. Specs, plans, and tasks must
> comply. Amend it deliberately (Governance).

## Purpose & Vision

Infinity Miner is a browser idle/incremental mining game: React 18 + Vite +
TypeScript, rendered with Canvas 2D and DOM on the active surface — no
Phaser, no Three, no PixiJS. Mechanics are GregTech: New Horizons (GTNH)-
flavored: a quest-book progression from the Stone Age toward the Steam Age —
hand gathering, crafting, furnace and machine recipes, layered ore veins,
steam power. The game respects the player: offline progress is credited with
a bounded cap, numbers are honest, no dark patterns, and goals are always
visible — no countdowns, no hidden deadlines, no buried objectives.

**There is no combat anywhere in the game** — no enemies, no HP, no
attack/defence, no enemy AI. Conflict is environmental (cave-ins, radiation,
depleting veins, power shortages) and is resolved by engineering — tools,
research, automation — never by fighting.

The game is built to grow forever: new content arrives as data and small
pure modules, never as a core rewrite.

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

Every behavioral change starts as a specification. The full pipeline is
mandatory unless the owner explicitly says otherwise:
`constitution → spec → plan → tasks → implement`
(`/speckit.specify → /speckit.plan → /speckit.tasks → /speckit.implement`).
No feature ships without a spec in `specs/<NNN-feature>/spec.md`. A bug fix
where code doesn't match spec needs no spec update; a bug that changes
intended behavior does.

### II. Data-Driven Content (NON-NEGOTIABLE)

Tools, nodes, ore types, recipes, quests, hazards, and research effects are
declarative data in `src/content/`, interpreted by a generic engine. Adding
content = one data entry plus at most one small pure handler. If adding
content requires editing the resolver or the mining loop, the seam isn't
generic enough — fix the seam generically, never special-case.

### III. Arbitrary-Precision Numbers (NON-NEGOTIABLE)

All unbounded gameplay quantities — ore, currencies, costs, yields, vein
remainders, production rates — are `Decimal` (break_infinity.js), imported
only through `src/lib/decimal.ts`. Native `number` is FORBIDDEN for gameplay
values; UI-only display formatting is the sole exception. Numbers routinely
exceed `1e308`; comparisons, costs, and growth go through the Decimal
abstraction.

### IV. Deterministic Engine (NON-NEGOTIABLE)

The simulation is pure and clock-free: time arrives as a parameter, and
randomness comes only from the explicit seeded PRNG (`src/engine/rng.ts`,
mulberry32) threaded through state. `Math.random()` and `Date.now()` are
banned anywhere under `src/engine/`. Random rewards are bounded by authored
min–max ranges; a luck factor biases rolls within those bounds and never
exceeds them. Replaying from the same state and seed yields identical
results.

### V. Save Compatibility & Versioning (NON-NEGOTIABLE)

Player progress is sacred. Persisted state carries a `version`; every
breaking change ships a forward-only migration with no data loss. `loadGame()`
never throws to the UI — malformed or unknown saves start fresh with a console
warning. Current schemas: coal **v21** (`CURRENT_SAVE_VERSION`), steam
**v30** (`STEAM_SAVE_VERSION`), vein **v4** (`VEIN_SAVE_VERSION`). Persistence
is local-first (localStorage), serializable to plain JSON, autosaved on an
interval and on visibility change; offline catch-up is bounded (8 h cap) and
computed in O(1)/bounded steps.

### VI. Engine Refactor — Pure Core, Parity Oracle, Stacked PRs (NON-NEGOTIABLE)

The engine is being refactored into a pure core under `src/engine/next/`:
a **host** (wiring and lifecycle), a **registry** (module and command
registration), and modules — **stock** (inventory), **steam**
(gathering/crafting/tick), **production** (furnace/workbench), **legacy**
(carry-over), **vein** (mining), **bridge** (old-engine interop) — plus
per-module **codecs** and a single **persistence envelope v1**. Rules:

- The old engine stays the **parity oracle** until cutover: the new core
  reproduces its behavior, and parity tests assert equivalence on shared
  inputs and seeds.
- At cutover a **compat layer** keeps the store/UI on the old API while the
  new core takes over; the flip happens behind that layer, never in parallel.
- The refactor ships as a **stacked-PR workflow**: stages 0–6 (tracked in the
  Feature Ledger), each stage an independently reviewable PR that keeps the
  game shippable. No stage lands the game broken.

### VII. No Combat — Ever

The engine must not contain fight loops, HP/damage exchanges, attack/defence
stats, or enemy AI — in the current engine, in `src/engine/next/`, in content,
or in UI. Hazards are environmental modifiers resolved by the extraction
pipeline, mitigated by tools, research, and automation. The smoke test's
combat-regex gate fails the build if any combat word leaks into the rendered
UI.

### VIII. Ponytail Minimalism (NON-NEGOTIABLE)

The best code is the code never written. All implementation happens in
ponytail "lazy senior dev" mode. Before writing code, stop at the first rung
of the ladder that holds: (1) does this need to exist? (2) does stdlib do it?
(3) native platform feature? (4) already-installed dependency? (5) one-liner?
(6) only then write the minimum code that works. Deletion over addition;
boring over clever; shortest working diff and fewest files win. Two equally
short options → take the edge-case-correct one. Never lazy about: input
validation at trust boundaries, error handling that prevents save corruption,
security, accessibility, and everything this constitution mandates (III, IV,
V). After every implementation, run `/ponytail-debt` — an implementation is
not done while unresolved ponytail debt remains in the code it introduced.

### IX. UI Discipline (NON-NEGOTIABLE)

- **frontend-design gate** — any change touching the visual/interactive
  surface (React components, CSS, layout, interaction patterns) invokes
  `/frontend-design` **before** implementation begins. Data/engine-only
  changes skip the gate. When in doubt, run it first.
- **Mockup fidelity** — when a designer mockup exists, the implementation is
  checked against it **element by element** before the UI is reported done:
  every element verified, deviations reported, never silently shipped.
- **Forest screen order** — the Forest tab renders strictly **title → scene →
  content**. No reordering, no interleaving.
- The other skill gates run before the work they govern: `/game-sfx` (sound),
  `/web-game-playtest` (playable-build verification with real inputs),
  `/pixelorama` / `/pixelfx` (code-drawn pixel art and sprite FX).

## Owner Operating Rules (NON-NEGOTIABLE)

1. **No code comments anywhere.** No comments in any file — no explanatory
   comments, no `ponytail:` markers. The owner does not read code. Deliberate
   simplifications are recorded in the spec/plan/ledger, never in code. This
   overrides any convention that calls for in-code markers.
2. **Tests run in CI only.** Never run `vitest` / `npm test` / `npm run test`
   locally, and never inspect or watch CI runs. Local gates are
   `npm run typecheck` and `npm run lint`. CI is the counting authority for
   tests.
3. **npm, not pnpm.** If dependencies are missing, run `npm install` and
   continue.
4. **Full SDD pipeline** (Principle I) for every feature unless the owner
   explicitly says otherwise.
5. **Dev server only detached via WMI.** Never start the Vite dev server in a
   way that blocks a session: on Windows, spawn it detached through WMI
   (`Win32_Process` Create) and kill it when done.
6. **claude-mem is RETIRED.** No `memory_add` requirements and no external KB
   capture. Durable knowledge lives in the Feature Ledger
   (`.specify/memory/roadmap.md`) and in the feature's spec/plan/tasks.
7. **Sequential delivery.** Features ship strictly one at a time: one Orca
   item + one branch cut from `origin/main`, the full SDD flow with each step
   in its own session; the item closes only when its PR is merged into
   `main`. All worker-facing instructions are written in English.

## Technical Standards

- **Stack**: TypeScript (strict), React 18, Vite. Active game surface:
  Canvas 2D + DOM. (pixi.js remains a declared dependency only for the
  dormant coal-era `MineScreen` village view.)
- **Layers** (dependencies point downward only):
  `content/ → engine/ → state/ → ui/`.
- **Decimal**: the sole break_infinity.js import site is `src/lib/decimal.ts`.
- **Engine**: `src/engine/` (current) and `src/engine/next/` (refactor core,
  Principle VI). Pure, deterministic, JSON-serializable; UI renders state and
  dispatches intents — it never computes gameplay.
- **Performance**: target 60 fps UI; engine tick decoupled from render.

## Development Workflow

Quality gates — a change is "done" only when all pass:

1. Conforms to its spec's acceptance scenarios.
2. `npm run typecheck` and `npm run lint` green locally; the test suite green
   in CI (never run locally).
3. Economy/migration logic has tests (CI); save load/upgrade verified.
4. Feature Ledger (`.specify/memory/roadmap.md`) updated to reflect current
   state.
5. Ponytail ladder applied (Principle VIII); `/ponytail-debt` run and
   resolved; zero code comments in the diff (Owner Rule 1).
6. UI changes: `/frontend-design` gate cleared before edits, and mockup
   fidelity verified element by element before reporting done (Principle IX).

**Constitution Check**: every `plan.md` includes a "Constitution Check"
section asserting compliance with Principles I–IX and the Owner Operating
Rules (or justifying any exception in a Complexity Tracking table).

## Governance

This constitution supersedes all other practices. When guidance conflicts,
the constitution wins; resolve by amendment, not by exception-in-code.

- **Amendments** require: a rationale, the edit, a version bump, and
  propagation to dependent templates and the Feature Ledger.
- **Versioning** (semantic): MAJOR — removing/redefining a principle or other
  backward-incompatible governance change; MINOR — adding a principle/section
  or materially expanding guidance; PATCH — clarifications and wording.

**Version**: 4.0.0 | **Ratified**: 2026-06-14 | **Last Amended**: 2027-01-02

> v4.0.0 (2027-01-02, MAJOR): full rewrite to match current reality —
> GTNH-flavored purpose; engine-refactor principle added (Principle VI);
> owner operating rules codified; UI discipline consolidated (Principle IX).
> Principles consolidated from 13 to 9: model-tier delegation, incremental
> slices, player-respecting design, and power allocation (the coal-era
> sandbox mechanic) were removed; composable-resolver content folded into
> II/IV/VII; the knowledge-capture principle stays retired (Owner Rule 6).
> Historical specs citing v1–v3.x principle numbers are history, not current
> compliance targets.