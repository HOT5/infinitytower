# Phase 0 Research: Audit Cleanup (151)

No NEEDS CLARIFICATION items — the specify step resolved every open question with the owner (unified copy wording, clock-injection approach, doc scope). This file records the three design decisions that required verifying the tree before planning.

## Decision 1 — Autosave starters take a now-callback, not a frozen `nowMs`

- **Decision**: `startAutosave` / `startSteamAutosave` / `startVeinAutosave` gain a required `now: () => number` parameter placed before the optional `intervalMs`.
- **Rationale**: their `Date.now()` reads fire inside `setInterval` / `visibilitychange` / `pagehide` closures that run *after* registration; a plain `nowMs: number` captured at call time would freeze every future timestamp at registration time — a save-corruption regression (Constitution V, "player progress is sacred"). A callback keeps wall-clock semantics identical.
- **Alternatives considered**: (a) static `nowMs` parameter — rejected (frozen timestamps); (b) a module-level clock setter in the engine — rejected (hidden global, violates Principle IV's "time is an input" spirit and is more machinery than a parameter); (c) passing `Date.now` itself as the callback — viable and equivalent; the caller-written `() => Date.now()` arrow keeps the call site pattern uniform across the three starters and the future vein starter.

## Decision 2 — One-shot helpers take plain `nowMs: number`, parameter order mirrors siblings

- **Decision**: `exportSave(state, nowMs)`, `importSave(text, nowMs, content)`, `exportSteamSave(state, nowMs)`.
- **Rationale**: each reads the clock once at invocation, so the file's existing `nowMs: number` pattern (used by `loadGame`, `saveGame`, `importSteamSave`, …) applies unchanged; `importSave`'s order mirrors its sibling `importSteamSave(text, nowMs, content)` exactly.
- **Alternatives considered**: callback for uniformity — rejected (unnecessary indirection for one-shot calls; rung-6 minimum wins).

## Decision 3 — FR-001 reuses the existing `LOCKED_TEXT` entry; no new constant

- **Decision**: edit the value of `LOCKED_TEXT["recipe-alloy-bronze"]` (`SteamMvpScreen.tsx:85`) and delete the Forest water row's special-case (`:931-935`) so the row routes through the shared `describeBlocker` path.
- **Rationale**: verified routing — the Forest water row dispatches `gather-spring-water` (`:893`), whose `q-bronze` fact gate resolves the blocker jump to `controlId: "recipe-alloy-bronze"` (`steam-selectors.ts:347-348`), which `describeBlocker`'s `locked` branch already reads from `LOCKED_TEXT` (`:110-113`). The announcement path (test `:304`) already flows through it; only the rendered reason was special-cased. Editing the one entry satisfies FR-001's "defined once" with a one-line diff, and the deleted ternary is pure deletion (Constitution X).
- **Alternatives considered**: a new named constant imported at both sites — rejected (duplicate source of truth, defeats the story's purpose); changing `describeBlocker` — rejected (it is already correct; the special-case branch is the deviation).