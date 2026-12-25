# Infinity Miner Constitution

<!--
  Sync Impact Report (2026-06-21):
  - Version: 1.6.0 -> 2.0.0 (MAJOR: theme pivot — combat removed; mining/extraction)
  - Vault: kb/click-kb (wired via the obsidian-mind Spec Kit extension) [REMOVED]

  Sync Impact Report (2026-06-24):
  - Version: 2.0.0 -> 2.1.0 (MINOR: Principle VIII redefined from Obsidian vault to
    claude-mem as the project KB; Obsidian has been removed from the project)
  - Redefined: VIII. Project Knowledge Lives in Obsidian ->
    VIII. Project Knowledge Lives in claude-mem — durable decisions, patterns,
    and gotchas are stored via the claude-mem MCP memory tool, replacing the
    Obsidian vault at kb/click-kb and the obsidian-mind Spec Kit extension.
  - Updated: Development Workflow gate #5 — vault reference replaced with
    claude-mem memory update requirement.
  - Updated: Principle X — "vault capture (VIII)" reference updated to
    "claude-mem capture (VIII)".
  - Templates: plan-template.md — no Obsidian refs, no changes required ✅
  - Templates: spec-template.md — no Obsidian refs, no changes required ✅
  - Templates: tasks-template.md — no Obsidian refs, no changes required ✅

  Sync Impact Report (2026-12-17):
  - Version: 2.1.0 -> 3.0.0 (MAJOR: Principle VIII retired — claude-mem is
    no longer used in this project; owner decision)
  - Retired: VIII. Project Knowledge Lives in claude-mem -> RETIRED. The
    `memory_add` capture requirement and its cadence rules are removed.
    Durable knowledge lives in the Feature Ledger
    (.specify/memory/roadmap.md) and in the feature's spec/plan/tasks. The
    principle number is kept so existing references stay valid.
  - Updated: "Never lazy about" list — "claude-mem capture (VIII)" item removed.
  - Updated: Development Workflow quality gate #5 (claude-mem) removed;
    following gates renumbered.
  - Propagated: root CLAUDE.md (gates list, workflow steps, key files) and
    historical spec compliance rows / task items referencing claude-mem
    cleaned; templates had no claude-mem refs — no changes required ✅

  Sync Impact Report (2026-12-23):
  - Version: 3.0.0 -> 3.1.0 (MINOR: Principle XIII added; Purpose & Vision
    arc amended; sequential-delivery workflow rules codified; stale footer
    corrected)
  - Added: XIII. Power Is Allocated, Not Accumulated (NON-NEGOTIABLE) —
    power allocation as the game's main choice; era progression; goals are
    always visible (no countdown timers, no hidden deadlines, no buried
    objectives).
  - Amended: Purpose & Vision — the core fantasy is power, not ore; the
    progression arc is a ladder of eras. Owner decision 2026-12-23: the
    first finish is the ship to another star; the galactic mining empire
    stays the long-term arc beyond it.
  - Added: Development Workflow — "Sequential delivery & session discipline"
    (owner standing rules, reaffirmed 2026-12-23).
  - Fixed: the footer said 2.1.0 while the sync report said 3.0.0 —
    corrected to 3.1.0.
  - Propagated: root CLAUDE.md (12 → 13 principles; stale save-version /
    test-count / current-plan pointers refreshed); templates (Constitution
    Check pinned to Principles I–XIII); Feature Ledger (new "Power Era MVP
    (roadmap v2)" rows cite v3.1.0; historical v2.0.0 references left as
    history) ✅

  Sync Impact Report (2026-12-25):
  - Version: 3.1.0 -> 3.1.1 (PATCH: Principle XII scope clarified — the
    mandatory skill gates are now named explicitly, not just frontend-design)
  - Clarified: XII. Frontend-Design Skill Gate — added "Other mandatory skill
    gates": /game-sfx (sound), /web-game-playtest (playable-build verification),
    and /pixelorama & /pixelfx (code-drawn pixel art / sprite FX) run before the
    work they govern. No new principle; the count stays 13 (Principles I–XIII).
  - Propagated: root CLAUDE.md and AGENTS.md version refs (3.1.0 -> 3.1.1);
    historical spec Constitution Checks left as history ✅
-->

<!--
  This constitution governs the Infinity Tower idle/incremental game.
  It is the highest-authority document in the repository. Specs, plans, and
  tasks must comply. Amend it deliberately (see Governance).
-->

## Purpose & Vision

Infinity Miner is an idle/incremental game about **mining, not fighting**. The
player starts broke: one rusty pickaxe, an abandoned mine with nearly depleted
veins. Every swing earns ore. Ore funds upgrades. Upgrades fund **research**.
Research opens deeper shafts, better tools, automation, refineries, surface
quarries, drill rigs, orbital lifts, asteroid claims, and eventually
**interstellar and inter-galactic mining expeditions**.

The core fantasy is **power, not ore**: the player grows a civilization's
energy from one coal stove to the energy of a star. Mining matters because
it feeds that power; the main choice is **allocation** — drills (more mining)
versus labs (science) — decided continuously through the power split (XIII).

The progression arc is a ladder of **eras**: broke surface miner → coal-and-
power village → industrial operation (Steelworks) → materials and fusion →
solar-system mines (Moon, asteroids) → deep-space outposts → the first ship
to another star. The ship to another star is the arc's **first finish**; the
**galactic mining empire** stays the long-term arc beyond it. There is
**no combat anywhere in the game** — no enemies, no HP, no attack/defence,
no fighting mechanic, and no countdowns or buried goals (XIII). Conflict,
where it appears at all, is environmental (cave-ins, vacuum, radiation,
depleting veins, power shortages) and is resolved by **engineering** (gear,
shielding, automation, research), never by a fight.

The game is built to **grow forever**: new content — node types, tools,
resources, refining recipes, research nodes, biomes, planets, star systems,
galaxies — must be addable as *data and small modules* without rewriting the
core engine. Growth is achieved by writing *less*, not more: new content
arrives under the ponytail discipline (Principle X), never as a core rewrite.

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
an input). All gameplay math (production, cost scaling, rewards, prestige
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

### VIII. Project Knowledge Capture — RETIRED (claude-mem is not used)
As of 2026-12-17 (owner decision), **claude-mem is no longer used** in this
project. The `memory_add` capture requirement and its cadence rules are removed.
Durable decisions, patterns, and gotchas are recorded in the Feature Ledger
(`.specify/memory/roadmap.md`) and in the feature's spec/plan/tasks — no
external KB capture is required. The principle number is kept so existing
references (compliance tables, workflow docs) stay valid.

### IX. Model-Tiered Agent Delegation
Agentic development work MUST be routed to the **cheapest model capable of doing it
well**. The primary orchestrator (the most capable reasoning model — e.g. Claude Opus)
owns decomposition and routing: it breaks work into units, assigns each unit to a model
tier, and verifies the result. A sub-agent MUST NOT silently escalate to a pricier
tier; if a unit exceeds its tier's capability, the sub-agent reports back and the
orchestrator re-routes.

Default routing matrix:
- **Opus tier — orchestration, investigation, planning**: codebase exploration,
  research, spec/plan authoring, architectural decisions, ambiguous or cross-cutting
  reasoning, and review of delegated output.
- **Sonnet tier — implementation**: writing and editing code, tests, and content data
  against an already-clear task or spec.
- **Haiku tier — mechanical & verification**: low-judgment chores such as running
  `npm` scripts (install, typecheck, lint, test), reporting command output, simple file
  lookups, and pass/fail checks.

The matrix is a heuristic, not a cage: the orchestrator MAY override it when a task's
true complexity differs from its surface type, but each override SHOULD be justified on
cost-vs-capability grounds. The objective is NON-NEGOTIABLE — keep the expensive model
on judgment and the cheap models on throughput, minimizing cost and latency without
sacrificing correctness. Rationale: model price and capability differ by an order of
magnitude; spending Opus tokens on `npm test` or Haiku tokens on architecture both
wastes budget and risks worse outcomes.

### X. Ponytail — Lazy-by-Default Minimalism (NON-NEGOTIABLE)
The best code is the code never written. All implementation work MUST be performed in
**ponytail "lazy senior dev" mode** — lazy means efficient, not careless. The ponytail
skill MUST be **active** whenever code is written or edited; it defaults to `full`, and
`lite`/`ultra` select intensity per task but are never "off" while coding. **No production
or test code is written, and no implementation task is started, unless the ponytail skill
is engaged.** If it is off, stop and re-activate it before touching code.

Before writing any code, stop at the **first rung of the ladder that holds**:
1. Does this need to exist at all? Speculative need = skip it and say so in one line (YAGNI).
2. Does the standard library do it? Use it.
3. Does a native platform feature cover it? Use it (CSS over JS, a DB/engine constraint
   over app code, `<input type="date">` over a picker lib).
4. Does an already-installed dependency solve it? Use it — never add a new dependency for
   what a few lines can do.
5. Can it be one line? Make it one line.
6. Only then: write the minimum code that works.

Rules:
- No abstractions, boilerplate, or scaffolding that weren't explicitly requested (no
  interface with one implementation, no factory for one product, no config for a value
  that never changes).
- Deletion over addition; boring over clever; the shortest working diff and fewest files
  win.
- Two equally short stdlib options → take the edge-case-correct one. Lazy means writing
  less code, never picking the flimsier algorithm.
- Mark deliberate simplifications with a `ponytail:` comment. If the shortcut has a known
  ceiling (global lock, O(n²) scan, naive heuristic), the comment names the ceiling and
  the upgrade path (e.g. `// ponytail: naive O(n²) scan, index it if floor counts grow`).
- Ship the lazy version and question complex requests in the same response: "Did X; Y
  covers it. Need full X? Say so."
- After every implementation, **run `/ponytail-debt`** to harvest all `ponytail:`
  comments in the changed code and apply the suggested simplifications. `ponytail:`
  comments are deferred work, not permanent documentation — they MUST be resolved and
  removed once the implementation they annotate is complete. Run the skill, apply the
  simplifications, delete the resolved comments. An implementation is not "done" while
  unresolved `ponytail:` comments remain in the code it introduced.

Never lazy about (these are NOT simplified away): input validation at trust boundaries,
error handling that prevents data loss or save corruption, security, accessibility, the
calibration real hardware/clocks/sensors need, and **anything this constitution already
mandates** — Decimal precision (III), determinism & seeded RNG (IV), bounded random
rewards (IV), save migrations (V). Lazy code without its check
is unfinished: non-trivial logic (a branch, loop, parser, or money/security/economy path)
leaves behind the smallest runnable check that fails if the logic breaks, consistent with
the engine's unit-test mandate (IV). Trivial one-liners need no test — YAGNI applies to
tests too.

Rationale: this game grows forever precisely by staying small at the core (Purpose &
Vision; data over code, II). Minimalism keeps the engine generic, the diff reviewable, and
content additive instead of a rewrite. The ponytail gate makes that discipline mechanical:
if the skill isn't on, the code doesn't get written.

### XI. Composable, Data-Driven Extraction (Mining) (NON-NEGOTIABLE)
Mining is the foundation this game grows on, so it MUST be built to *absorb* new
extraction mechanics as data and small pure functions — never as a rewrite of
the mining loop. This principle applies Principles II (data), III (Decimal), and
IV (determinism) specifically to extraction and fixes the extension seams.

**No combat — ever.** The engine MUST NOT contain fight loops, HP/damage
exchanges, attack/defence stats, or enemy AI. Hazards (cave-ins, gas pockets,
vacuum decompression, radiation, gravitational stress, depleting veins) are
**environmental modifiers** authored as content and resolved by the same
extraction pipeline as any other modifier — they are mitigated by tools,
shielding, research, and automation, not by attacking anything.

**One resolver, composable stages.** A single pure function resolves an
extraction action — `resolve(action, site, content, rng) → outcome` — by
running an **ordered list of pure effect/modifier functions** over an immutable
extraction context (tool, node, hazards, modifiers, RNG), not a hardcoded
swing-then-yield sequence. New behavior (a new tool type, a refining step, a
hazard, an automation rule, a depletion model) is added as a stage in the
pipeline; the resolver is never forked per mechanic. Every stage is pure and
deterministic (IV): any variance (yield spread, rare-find rolls, hazard
triggers) comes only from the **seeded PRNG threaded through state**, never
`Math.random()` or a clock.

**Mechanics are declarative content (II).** Tools, nodes, resources, recipes,
research effects, hazards, and biome/planet/system modifiers are **authored
data** interpreted by generic handlers. Adding one is a content entry plus, at
most, one small pure handler for a genuinely new *kind* of effect — with **zero
changes to the resolver or mining loop**. Per-resource or per-tool bespoke
resolver branches are FORBIDDEN; an extraction effect is a description the
engine runs, not code.

**Extractables share one open model.** Surface deposits, deep-shaft veins,
asteroids, gas clouds, exotic-matter sites, and any future node type are all
**extractables** resolved by the same pipeline. Yield channels (ore, gas,
crystals, isotopes, exotic matter, data fragments…) are a **keyed, extensible
structure**, so a new resource is an additive key, not a schema rewrite. The
starter mine's plain "ore" is just the first channel. Persistent extraction
state (vein remaining, depletion curves, active hazards, automation status,
cooldowns) is part of the serializable state and ships a migration when it
grows (V).

**Seams, not speculation (X).** This principle mandates the *seams*, not the
mechanics. Do **not** pre-build asteroids, refineries, FTL travel, or galactic
maps before a spec needs them (YAGNI): write the smallest resolver that works
today (one tool, one node, one resource), but write it as a composable pipeline
so the next mechanic is a data entry, not a rewrite. If adding a *normal*
extraction mechanic forces editing the core resolver, the seam is missing — fix
the seam generically rather than special-casing.

Rationale: an idle mining game lives or dies by how much extraction content it
can stack. A hardcoded resolver caps the game at the rusty-pickaxe stage; a
composable, data-driven one lets the player credibly progress from a depleted
backyard mine to galactic operations as **content**, stays pure and
unit-testable (IV), and keeps the core small (X).

### XII. Frontend-Design Skill Gate (NON-NEGOTIABLE)
Any change that touches the visual or interactive surface of the game — component layout,
color and typography choices, interaction patterns, animations, or visual hierarchy — MUST
invoke the `/frontend-design` skill (Anthropics) **before** any implementation begins. The
skill output is the binding design decision for that session; code written before the gate
has run produces unreviewed UI that MUST be reconsidered once the skill is invoked.

**Scope**: the gate applies whenever the outcome of a task changes what the player sees or
interacts with: React components, CSS, layout, visual state transitions. It does NOT apply
to changes confined to `engine/`, `content/`, or `state/` with no UI surface change. When
in doubt, run the skill first.

Running the gate is mandatory, not advisory. If `/frontend-design` has not been invoked for
the current design decision, implementation MUST NOT start. This keeps design decisions
coherent and prevents layout/typography drift as the game's UI grows.

Rationale: idle games live on their UI feel — numbers, animations, and layout are how
players read progress. Uncoordinated UI choices accumulate into an inconsistent experience
that is harder to fix than to prevent. The skill gate makes design intent explicit and
recorded before a single line of component code is written.

**Other mandatory skill gates.** The same gate discipline applies to the media
and verification skills: `/game-sfx` before adding or changing game sound
(Web Audio cues), `/web-game-playtest` before declaring a playable build
verified (real inputs, game state, console errors), and `/pixelorama` /
`/pixelfx` for pixel-art scenes and sprite FX drawn in code. Like the
frontend-design gate, these run before the work they govern, not after.

### XIII. Power Is Allocated, Not Accumulated (NON-NEGOTIABLE)
The game's main choice is **power allocation**: there is never enough power,
so the player decides what gets it — production (drills that mine more) or
science (labs that research the next era). Every power consumer (generator
fuel flow, drill, lab, pump, ventilation, life support, any future consumer)
is **declarative content** (Principle II) interpreted by generic pure
production math (Principle IV): adding a consumer is a data entry plus at
most one small pure handler, never an engine edit. Power production and
consumption run in the pure tick (Decimal throughout — III; seeded RNG for
any stochasticity — IV; serializable state with migrations — V).

**Era progression.** The game advances through authored **eras** (Coal →
Industry → Materials → Fusion → Solar system → Oort Cloud → interstellar).
An era ends through research and opens the next; **Ascension** (the prestige
layer) resets the run below it while keeping what it unlocked. Old resources
stay useful across eras (e.g. coal becoming carbon for steel) — a new era is
additive content, never a rewrite (Principles II, X, XI).

**Goals are always visible.** No countdown timers, no hidden deadlines, no
buried objectives: the current era's goal and a preview of the next are shown
from the start. Environmental pressure (vacuum, radiation, cave-ins, power
shortages) is resolved by engineering — never by combat (XI) and never by
timed coercion (VII).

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
- **Frontend design (Principle XII)**: any task changing the visual/interactive surface
  (component layout, color/typography, interaction patterns, visual hierarchy) MUST be
  preceded by invoking `/frontend-design` before implementation. No component or CSS
  change is written before the skill gate runs.
- **Extraction architecture (Principle XI)**: mining resolves through one pure
  `resolve(action, site, content, rng)` built from ordered pure effect functions in
  `engine/`. Tools, nodes, resources, recipes, research effects, and hazards live as
  declarative data in `content/`; generic handlers interpret them — no per-tool or
  per-node resolver branches. All extractables (surface deposits, deep veins, asteroids,
  gas clouds, exotic-matter sites) share one `extractable` shape whose yield channels are
  keyed (the starter mine's plain `ore` is the first channel). Any variance (yield spread,
  rare-find rolls, hazard triggers) draws from the seeded PRNG threaded through state.
  **No combat code — no fights, HP, attack/defence, or enemy AI anywhere in the engine.**
- **Persistence**: local-first (localStorage) with versioned, migratable JSON
  saves; autosave on an interval and on visibility change.
- **Testing**: Vitest. Economy and migration functions require unit tests. Stochastic
  functions (drops, luck-based rolls) MUST be tested by seeding the RNG and asserting
  exact outcomes, including the min–max range bounds. Each spec's acceptance scenarios
  should map to tests.
- **Performance**: target 60 fps UI; engine tick decoupled from render; offline
  catch-up computed in O(1)/bounded steps, never by replaying every frame.
- **Minimalism (ponytail)**: implementation happens in ponytail "lazy senior dev" mode
  (Principle X). Prefer stdlib, native platform features, and already-installed
  dependencies over new code or new dependencies; the shortest working diff wins. A new
  dependency MUST be justified against rung 4 of the ladder. Deliberate shortcuts carry a
  `ponytail:` comment naming the ceiling and upgrade path. Code authored without the
  ponytail skill engaged does not meet this standard.

## Development Workflow

- **Quality gates** (a change is "done" only when all pass):
  1. Conforms to its spec's acceptance scenarios.
  2. `typecheck`, `lint`, and `test` are green.
  3. Economy/migration logic has tests; save load/upgrade verified.
  4. The Feature Ledger (`.specify/memory/roadmap.md`) is updated to reflect new
     current state.
  5. Implementation was done with the **ponytail skill engaged** (Principle X): the
     ladder was applied, deliberate shortcuts carry `ponytail:` comments naming their
     ceiling and upgrade path, and each piece of non-trivial logic has its one runnable
     check. Code produced without the ponytail skill active MUST be reverted or
     re-derived under it.
  6. **`/ponytail-debt` run and resolved** (Principle X): after implementation the
     `/ponytail-debt` skill was run over all changed code; every `ponytail:` comment
     introduced was either resolved and removed, or promoted to a tracked TODO if the
     simplification is genuinely deferred to a future spec.
  7. **Frontend-design skill gate cleared** (Principle XII): any task touching the
     visual/interactive surface (React components, CSS, layout, interaction) was
     preceded by invoking `/frontend-design`; no UI code was written before the gate
     ran. (Applicable only to changes with a UI surface; data/engine-only changes skip
     this gate.)
- **Constitution Check**: every `plan.md` MUST include a "Constitution Check"
  section asserting compliance with Principles I–XIII (or justifying any exception in a
  Complexity Tracking table). This includes confirming the **ponytail skill is active**
  for every implementation task, that `/ponytail-debt` will be run post-implementation
  (Principle X), and that any UI work was preceded by the `/frontend-design` skill gate
  (Principle XII). A plan whose implementation would write code without these gates does
  not pass.
- **Sequential delivery & session discipline** (owner standing rules;
  reaffirmed 2026-12-23):
  1. Features ship **strictly sequentially** — one feature at a time, no
     parallel implementation work.
  2. Each feature = **one Orca Item** + **one branch cut from `origin/main`**;
     the full SDD flow (specify → plan → tasks → implement) runs with each
     step in its own chat session.
  3. An Item **closes only when its PR is merged into `main`**.
  4. **Tests run in CI only** (GitHub Actions). Workers never run the test
     suite locally; local gates are typecheck + lint.
  5. All worker-facing instructions are written in **English**.
- **Definition of new content**: adding a node/tool/resource/recipe/research =
  new data entry + tests; if it needs engine changes, that signals the engine isn't
  generic enough — prefer extending the engine generically over special-casing. Apply
  the ponytail ladder (Principle X): reuse the existing content schema and pure helpers
  before writing new code or adding a dependency. Adding an extraction mechanic (new
  yield channel, hazard, automation rule, refining step, depletion curve) is the same
  (Principle XI): a content entry plus at most one small pure effect handler, never a
  resolver edit — needing one means the extraction seam isn't generic enough.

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

**Version**: 3.1.1 | **Ratified**: 2026-06-14 | **Last Amended**: 2026-12-25
