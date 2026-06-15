# Infinity Tower Constitution

<!--
  Sync Impact Report (2026-06-15):
  - Version: 1.1.0 -> 1.2.0 (MINOR: expanded Principle IV to sanction seeded randomness)
  - Renamed: IV. "Deterministic, Testable Engine" -> "Deterministic, Seedable, Testable Engine"
  - Expanded: IV now permits randomness via a seeded PRNG (seed in serialized state),
    bounded min-max reward ranges, and a luck factor that biases rolls within bounds
  - Updated: Technical Standards (engine forbids Math.random(); RNG is seeded + threaded
    through state) and Testing (stochastic functions tested by seeding the RNG)
  - Templates: plan/spec/tasks use generic Constitution Check gates -> no changes required
    (.specify/templates/plan-template.md, spec-template.md, tasks-template.md) (V aligned)
  - Runtime docs: README.md constitution version string updated to v1.2.0 (V updated)
  - Deferred follow-ups (for the future loot/luck feature spec, NOT this amendment):
      * src/engine/combat.ts comment "No randomness..." and contracts/formulas.md will be
        revised when drops/luck are specified
      * a content/tuning schema for per-source min-max drop ranges + luck inputs
  - Vault: kb/click-kb (wired via the obsidian-mind Spec Kit extension)
-->

<!--
  This constitution governs the Infinity Tower idle/incremental game.
  It is the highest-authority document in the repository. Specs, plans, and
  tasks must comply. Amend it deliberately (see Governance).
-->

## Purpose & Vision

Infinity Tower is an idle/incremental ("clicker") game about ascending an endless
tower. Players click to earn **Essence**, invest it into passive **Tower Floors**
that generate Essence automatically, unlock **Skills** for permanent multipliers,
and — over time — reset progress through layered **Prestige** mechanics to scale
numbers toward (practical) infinity.

The game is built to **grow forever**: new content (generators, upgrades, skills,
prestige layers) must be addable as *data and small modules* without rewriting the
core engine. This constitution exists to keep that growth safe, consistent, and
fast.

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)
Every behavioral change starts as a specification, not as code. The flow is:
`constitution → spec → plan → tasks → implement`. No feature is implemented
without an approved spec in `specs/<NNN-feature>/spec.md`. Code is the *expression*
of the spec; when behavior must change, the spec changes first. Bug fixes that
alter intended behavior require a spec update; pure defect fixes (code not matching
spec) do not.

### II. Data-Driven, Open-Ended Content
Game content — generators, upgrades, skills, prestige layers, balancing curves —
MUST be expressed as **declarative data** (typed content definitions) consumed by a
generic engine, never as bespoke hardcoded logic per item. Adding a new generator
or skill MUST be possible by adding a data entry (and, at most, a small pure
function), with zero changes to the core loop. This is what makes the game
"infinitely scalable" in content.

### III. Arbitrary-Precision Numbers Everywhere
All gameplay quantities that can grow without bound (currencies, production rates,
costs, multipliers) MUST use the project's `Decimal` type (break_infinity.js).
Native JavaScript `number` is FORBIDDEN for gameplay values beyond UI-only display
formatting. Numbers will routinely exceed `1e308`; code that assumes `number`
silently breaks the game. Comparisons, costs, and growth MUST go through the
Decimal abstraction.

### IV. Deterministic, Seedable, Testable Engine
The simulation is a **pure tick function**: `nextState = tick(state, dtSeconds,
content)`. Given the same inputs — **including any random seed** — it MUST produce
the same outputs (no hidden globals, no wall-clock reads inside the engine — time is
an input). All gameplay math (combat, production, cost scaling, rewards, prestige
gains, offline earnings) lives in pure, unit-tested functions. UI/React never computes
gameplay; it only renders state and dispatches intents.

**Randomness is permitted, but it MUST be deterministic.** Stochastic outcomes (loot
drops today; other luck-based mechanics later) MUST be produced by an explicit
**seeded** pseudo-random generator whose seed/stream is part of the serialized state
(i.e. an engine input) — never from `Math.random()`, `Date.now()`, or any hidden
entropy. Reproducibility is NON-NEGOTIABLE: replaying a tick from the same state and
seed MUST yield identical results, so random logic stays unit-testable (seed the RNG,
assert exact outcomes).

**Random rewards MUST be bounded.** Every drop is defined by an authored **min–max
range** (per enemy / zone / source); a roll MUST fall within that inclusive range. A
**luck factor** — a state value that MAY be increased by various means (attributes,
gear, buffs, prestige, etc.) — biases rolls toward the favorable end of the range and
MAY raise drop chance, but it MUST NEVER yield a result outside the authored min–max
bounds. Ranges and luck effects are declarative content/tuning (Principle II), not
bespoke per-source code.

### V. Save Compatibility & Versioned State
Player progress is sacred. The save schema MUST carry a `version`, and every
breaking change MUST ship a forward **migration** (`migrate(save) → save'`). Loading
an older save MUST never crash or silently lose progress. Saves are validated on
load; corrupt/unknown data degrades gracefully. Local-first persistence is the
default; the engine MUST remain serializable to plain JSON.

### VI. Incremental, Independently-Shippable Slices
Work ships as the smallest valuable vertical slice. Each user story in a spec MUST
be independently testable and deliver a playable increment (e.g., "clicking earns
Essence" is shippable before generators exist). Prefer P1 → P2 → P3 ordering where
P1 alone is a viable MVP.

### VII. Player-Respecting Design
No dark patterns. Offline/idle progress, clear feedback, and honest numbers are
required. The MVP is single-player and offline-capable; no account, no network, no
tracking is required to play. Monetization (if ever added) requires its own spec
and an amendment review against this principle.

### VIII. Project Knowledge Lives in Obsidian (NON-NEGOTIABLE)
All durable project knowledge — decisions and their rationale, recurring patterns,
gotchas, and the running status of every feature and user story — MUST be captured
in the project's Obsidian vault at `kb/click-kb`. The vault is the single source of
truth for "what was decided and why" and "what actually shipped." Specs, plans, and
tasks continue to live in `specs/`, but their outcomes and learnings MUST be
reflected in the vault.

Capture cadence:
- After **each completed user story**, the vault MUST be updated: the feature's
  work note (`work/active/<feature>.md`) records the story's completion, and any
  decisions/patterns/gotchas discovered are written to the relevant `brain/` note
  (`Key Decisions.md`, `Patterns.md`, `Gotchas.md`, `Memories.md`).
- The **obsidian-mind Spec Kit extension** automates capture at the `plan` and
  `implement` lifecycle hooks. Per-user-story updates use
  `/speckit.obsidian-mind.log-implement` (or a direct vault edit) and are
  REQUIRED, not optional.
- A feature is not "done" until its vault notes reflect reality.

## Technical Standards

- **Language/Runtime**: TypeScript (strict mode) on the web; React + Vite.
- **Numbers**: break_infinity.js `Decimal` for all gameplay math; a single wrapper
  module (`src/lib/decimal.ts`) is the only place that imports it directly.
- **Architecture layers** (dependencies point downward only):
  1. `content/` — declarative game data (generators, upgrades, skills, curves).
  2. `engine/` — pure simulation: tick, economy, cost/production, prestige, rewards,
     save migrations, and any randomness via a **seeded PRNG threaded through state**.
     No React, no DOM, no `Date.now()` and no `Math.random()` inside pure functions.
  3. `state/` — store + actions/intents (the only mutation surface).
  4. `ui/` — React components; render state, dispatch intents, format numbers.
- **Persistence**: local-first (localStorage) with versioned, migratable JSON
  saves; autosave on an interval and on visibility change.
- **Testing**: Vitest. Economy and migration functions require unit tests. Stochastic
  functions (drops, luck-based rolls) MUST be tested by seeding the RNG and asserting
  exact outcomes, including the min–max range bounds. Each spec's acceptance scenarios
  should map to tests.
- **Performance**: target 60 fps UI; engine tick decoupled from render; offline
  catch-up computed in O(1)/bounded steps, never by replaying every frame.

## Development Workflow

- **Quality gates** (a change is "done" only when all pass):
  1. Conforms to its spec's acceptance scenarios.
  2. `typecheck`, `lint`, and `test` are green.
  3. Economy/migration logic has tests; save load/upgrade verified.
  4. The Feature Ledger (`.specify/memory/roadmap.md`) is updated to reflect new
     current state.
  5. The Obsidian vault (`kb/click-kb`) is updated — the feature work note and any
     new decisions/patterns/gotchas reflect the current state (see Principle VIII).
- **Constitution Check**: every `plan.md` MUST include a "Constitution Check"
  section asserting compliance with Principles I–VIII (or justifying any exception
  in a Complexity Tracking table).
- **Definition of new content**: adding a generator/upgrade/skill = new data entry
  + tests; if it needs engine changes, that signals the engine isn't generic
  enough — prefer extending the engine generically over special-casing.

## Governance

This constitution supersedes all other practices. When guidance conflicts, the
constitution wins; resolve by amendment, not by exception-in-code.

- **Amendments** require: a rationale, the edit to this file, a version bump, and
  propagation to dependent templates (`spec`, `plan`, `tasks`) and the Feature
  Ledger.
- **Versioning** (semantic):
  - **MAJOR**: removing/redefining a principle or other backward-incompatible
    governance change.
  - **MINOR**: adding a principle/section or materially expanding guidance.
  - **PATCH**: clarifications and wording fixes.
- **Compliance review**: every spec/plan must be checkable against these
  principles; reviewers verify the Constitution Check before implementation.

**Version**: 1.2.0 | **Ratified**: 2026-06-14 | **Last Amended**: 2026-06-15
