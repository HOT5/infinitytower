# Infinity Tower — Feature Ledger & Roadmap

> **This is the living "current state" document.** It is the single source of truth
> for *what exists*, *what is being built*, and *what is planned*. Update it at the
> end of every feature (it is a Constitution quality gate). New SDD features should
> read this first to understand the system before writing a spec.

**Last updated**: 2026-06-15 · **Schema/Save version**: 1 · **Current spec**: `002-whiteboard-ui-theme` (✅ implemented)

---

## 1. Status Legend

| Status | Meaning |
|--------|---------|
| ✅ Implemented | Built, tested, shipped to `main` |
| 🚧 In Progress | Has an active spec/branch |
| 📋 Specced | Spec written, not yet implemented |
| 🧭 Planned | On the roadmap, no spec yet |
| 💡 Idea | Captured, not committed |

---

## 2. Current State Snapshot

> Edit these as the project evolves. The Core Clicker MVP (spec 001) is implemented;
> the whiteboard UI theme (spec 002) reskins the surface presentation-only.

- **Playable loop**: ✅ click → earn Essence → buy Floors → earn passively → unlock Skills
- **Save version**: 1 (baseline; no migrations yet — unchanged by 002)
- **Content counts**: Generators: 3 · Upgrades: 0 · Skills: 3 · Prestige layers: 0
- **Engine**: ✅ pure deterministic tick + Decimal economy + versioned local saves
- **Presentation**: ✅ hand-drawn Excalidraw-style whiteboard theme (spec 002) — CSS design tokens + SVG roughen filter + self-hosted font; presentation-only, no engine/save change
- **Test coverage**: 49 tests (economy, tick, actions, content, save/migrate, format, UI smoke) — unchanged & green through the reskin

---

## 3. Feature Ledger

### Core systems
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-001 | Click-to-earn Essence (active currency) | ✅ | 001 | MVP core loop |
| F-002 | Passive Tower Floors (generators / CPS) | ✅ | 001 | data-driven generators |
| F-003 | Skill tree (passive multipliers) | ✅ | 001 | unlock with Essence |
| F-004 | Number formatting + Decimal wrapper | ✅ | 001 | break_infinity.js |
| F-005 | Local-first save/load + autosave | ✅ | 001 | versioned JSON |
| F-006 | Deterministic tick engine | ✅ | 001 | `tick(state, dt, content)` |

### UI / presentation
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-007 | Whiteboard UI theme (Excalidraw-style) | ✅ | 002 | presentation-only reskin; CSS tokens + SVG `#roughen` filter + self-hosted hand-drawn font; reduced-motion aware; save `version` unchanged |

### Growth backlog (the "near-infinite scaling" layers)
| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| F-010 | Click & generator **upgrades** | 🧭 | multiply click power / floor output |
| F-011 | **Offline progress** (idle catch-up) | 🧭 | bounded O(1) catch-up on load |
| F-012 | **Prestige Layer 1 — Tower Ascension** | 🧭 | reset floors → *Ascension Shards* → global mult |
| F-013 | **Automation** (auto-clicker, auto-buyers) | 💡 | unlocked via skills/prestige |
| F-014 | **Prestige Layer 2 — Dimensional Collapse** | 💡 | reset ascensions → higher-order currency |
| F-015 | Achievements / milestones (floor-based) | 💡 | passive multipliers for milestones |
| F-016 | Challenges (modified-rule runs) | 💡 | reward permanent bonuses |
| F-017 | Soft/hard caps & growth re-curving | 💡 | keep numbers meaningful at scale |
| F-018 | Cloud save / export-import string | 💡 | optional; respects Principle VII |
| F-019 | Statistics & graphs panel | 💡 | EPS history, fastest ascension |
| F-020 | Settings (notation: scientific/standard/etc.) | 💡 | player-respecting |

> **How layers achieve scale:** each prestige layer resets a lower layer for a
> higher-order currency that grants permanent multipliers. Layers compound, so
> numbers grow exponentially across runs. The data-driven engine (Constitution
> Principle II) lets new layers be added as content + a small prestige formula,
> not an engine rewrite.

---

## 4. Architecture Invariants (do not break when adding features)

1. Content is data; the engine is generic (Constitution II).
2. All gameplay numbers are `Decimal` (Constitution III).
3. `tick(state, dt, content)` is pure and deterministic (Constitution IV).
4. Saves are versioned + migratable; never lose progress (Constitution V).
5. UI never computes economy; it renders state + dispatches intents.

---

## 5. How to Add a New Feature (SDD loop)

1. Read this ledger + the constitution.
2. `/speckit.specify` → write `specs/<NNN-feature>/spec.md` (prioritized stories).
3. `/speckit.plan` → `plan.md` with a Constitution Check.
4. `/speckit.tasks` → `tasks.md` grouped by user story.
5. `/speckit.implement` → build the smallest valuable slice first.
6. **Update this ledger** (status + Current State Snapshot + Save version if changed).

---

## 6. Decision Log (ADR-lite)

| Date | Decision | Why |
|------|----------|-----|
| 2026-06-14 | Stack: TS + React + Vite | Fast web iteration, strong typing for content schemas |
| 2026-06-14 | break_infinity.js for numbers | Standard for incremental games beyond 1e308 |
| 2026-06-14 | Local-first versioned saves | Offline-capable; player-respecting; simple MVP |
| 2026-06-14 | Layered prestige as growth path | Proven model (Antimatter Dimensions, Clicker Heroes) for infinite scaling |
| 2026-06-14 | Shipped Core Clicker MVP (001) | US1 click + US2 floors + US3 skills, versioned saves, 49 tests green |
| 2026-06-15 | Whiteboard UI reskin (002) | Excalidraw-style hand-drawn theme via CSS design tokens + one SVG `feTurbulence`/`feDisplacementMap` roughen filter + self-hosted font; **presentation-only** (no engine/economy/content/save change), graceful font fallback, reduced-motion aware; 49 tests still green |
| 2026-06-15 | Rejected rough.js for sketch effect (002) | Pure-CSS/SVG roughen filter meets the look with **zero new runtime JS dependency** (Constitution VII offline/lean) |
