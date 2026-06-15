# Research: Core Clicker MVP

**Feature**: `001-core-clicker-mvp` · **Date**: 2026-06-14 · **Phase**: 0 (research)

This document captures market research on idle/incremental games and the technical
decisions that resolve the open questions before planning. Each decision lists the
choice, rationale, and rejected alternatives.

## 1. Market Research — How successful idle/clicker games scale

| Game | Active loop | Passive loop | Permanent growth (prestige) | Numbers |
|------|-------------|--------------|------------------------------|---------|
| Cookie Clicker | click cookie | buildings (CPS) | Heavenly Chips (Ascension) | huge; suffix notation |
| Clicker Heroes | click monster | hire/level heroes | Hero Souls + Ancients (Ascend) | break_infinity-class |
| AdVenture Capitalist | tap business | businesses + managers (automation) | Angels (reset) | scientific notation |
| Antimatter Dimensions | (minimal click) | dimensions produce dimensions | **layered**: Dimension Boost → Galaxy → Infinity → Eternity → Reality | invented its own `Decimal` (became break_infinity.js) |
| Realm Grinder / NGU | click | generators | multiple stacked prestige currencies | break_infinity.js |

**Patterns that make these "infinitely scalable":**

1. **Exponential cost + production curves** — each purchase costs `base × growth^owned`,
   so spending always meets rising income; the chase never ends.
2. **Multiplier stacking** — upgrades/skills/achievements multiply income; many small
   multipliers compound into astronomical totals.
3. **Layered prestige/reset loops** — periodically reset a lower layer for a higher-order
   currency that grants permanent multipliers. Each new layer multiplies the whole game,
   which is the primary engine of "near-infinite" scaling. Antimatter Dimensions is the
   canonical example of *nested* prestige.
4. **Automation** — auto-buyers/auto-clickers remove tedium at scale so growth continues
   while idle.
5. **Big-number math** — past `~1.8e308`, IEEE-754 doubles overflow to `Infinity`. Serious
   incrementals use a mantissa+exponent bignum (`break_infinity.js` / `decimal.js`).
6. **Offline progress** — reward time away to respect idle players.

**Design implication for Infinity Tower**: build a *generic, data-driven* economy engine
now (currencies, generators, modifiers, cost/production curves, versioned saves). Then the
"much more" — upgrades, skills tree depth, prestige layers, automation — is added as
**content + small formulas**, not engine rewrites. The "Infinity Tower" theme maps cleanly
onto layered prestige: floors (within run) → Tower Ascension (layer 1) → Dimensional
Collapse (layer 2) → ….

## 2. Decision: Big-number library

- **Decision**: Use **break_infinity.js** (`Decimal`), wrapped behind `src/lib/decimal.ts`.
- **Rationale**: Purpose-built for incremental games; handles exponents far beyond
  `1e308`; fast (single mantissa+exponent, not arbitrary digit arrays); battle-tested in
  Antimatter Dimensions. A thin wrapper isolates the dependency (Constitution III) and lets
  us swap to `decimal.js` or `break_eternity.js` later (for layer counts beyond `1e9e15`).
- **Alternatives rejected**:
  - Native `number` — overflows to `Infinity` past ~1.8e308; violates the core premise.
  - `decimal.js` / `big.js` — arbitrary-precision *digits*; slower and overkill; we need
    huge *exponents*, not many significant digits.
  - `break_eternity.js` — supports absurd exponents (10↑↑) but is heavier; defer until a
    prestige layer actually needs numbers beyond break_infinity's range.

## 3. Decision: Frontend stack

- **Decision**: **TypeScript (strict) + React + Vite**.
- **Rationale**: Fast HMR dev loop; strong typing makes content schemas (generators,
  skills, modifiers) self-validating; React's declarative rendering fits "render state,
  dispatch intents" (Constitution IV). Vite gives instant builds and easy testing.
- **Alternatives rejected**:
  - Vanilla TS + Canvas — less boilerplate but we'd rebuild state/DOM diffing ourselves.
  - Phaser 3 — a full game engine is unnecessary for a number/UI game; adds weight.
  - React Native/Expo — cross-platform is a future option; web-first is the fastest MVP.

## 4. Decision: Simulation/tick architecture

- **Decision**: A **pure tick function** `tick(state, dtSeconds, content) → state` driven
  by a `requestAnimationFrame`/interval loop in the UI layer; time is an **input**.
- **Rationale**: Determinism + testability (Constitution IV). Decoupling sim from render
  enables offline catch-up later (call `tick` with a large `dt`, bounded) and unit testing
  economy without a DOM.
- **Alternatives rejected**:
  - Mutating state inside React effects — non-deterministic, hard to test, risks desync.
  - Per-frame replay for offline — O(time) and slow; we will compute bounded catch-up.

## 5. Decision: Economy formulas (MVP)

- **Cost curve**: `nextCost(owned) = baseCost × growth^owned` (geometric). Standard,
  predictable, easy to balance.
- **Production**: `floorOutput = baseOutput × owned × productionMultiplier`; total CPS =
  Σ over floors. Click value = `baseClick × clickMultiplier`.
- **Modifiers**: skills contribute additive or multiplicative modifiers aggregated by
  target (`click`, `floor-production`, `global`). Effective multiplier =
  `∏ multiplicative × (1 + Σ additive)` per target.
- **Rationale**: A single modifier-aggregation function serves clicks, floors, and (later)
  prestige/upgrades — content just adds modifiers. Resolves FR-003, FR-007, FR-008.
- **Alternatives rejected**: bespoke per-skill code (violates Constitution II).

## 6. Decision: Persistence & save versioning

- **Decision**: **Local-first** via `localStorage`; persist a `SaveEnvelope { version,
  state }` as JSON. Autosave on interval + `visibilitychange`. A `migrate()` pipeline
  upgrades old versions; invalid/unknown → graceful fresh start (never silent wipe of a
  valid save).
- **Rationale**: Offline-capable, zero backend, player-respecting (Constitution V, VII).
  `Decimal` values serialize to strings to survive JSON round-trips losslessly.
- **Alternatives rejected**:
  - IndexedDB — more capability than needed for one small save; revisit for history/graphs.
  - Cloud save — requires accounts/network; out of MVP scope (backlog F-018).

## 7. Decision: Offline progress (deferred)

- **Decision**: **Out of scope for MVP**; recorded as backlog F-011. On load the MVP does
  not award missed time but must not crash on large/negative deltas.
- **Rationale**: Keep the first slice small; offline catch-up needs careful bounded math +
  anti-cheat (clock tampering). The tick-with-dt design already accommodates it later.

## 8. Decision: Testing approach

- **Decision**: **Vitest** for unit tests of economy + migrations; acceptance scenarios in
  the spec map to tests. UI tested lightly (smoke) for the MVP.
- **Rationale**: Vitest integrates with Vite; pure economy functions are trivially unit-
  testable, satisfying Constitution IV and the quality gates.

## 9. Open questions / NEEDS CLARIFICATION

- Default number **notation** (standard suffixes "K/M/B/T…" vs scientific "1.00e9")?
  *Assumption*: ship scientific with a formatter abstraction; make configurable later
  (backlog F-020). Not blocking.
- Exact **starter balancing** (base costs/growth/outputs)? Tuned during implementation and
  stored in `content/`. Not blocking; defaults proposed in data-model.

## 10. References (mechanics, not code to copy)

- break_infinity.js (Patashu) — bignum for incrementals.
- Antimatter Dimensions — canonical layered-prestige design.
- Cookie Clicker / Clicker Heroes / AdVenture Capitalist — active+passive+prestige loops.
- "The Math of Idle Games" (Kongregate dev talks) — cost/production curve design.
