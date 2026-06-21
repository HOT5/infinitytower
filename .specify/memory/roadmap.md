# Infinity Tower — Feature Ledger & Roadmap

> **This is the living "current state" document.** It is the single source of truth
> for *what exists*, *what is being built*, and *what is planned*. Update it at the
> end of every feature (it is a Constitution quality gate). New SDD features should
> read this first to understand the system before writing a spec.

**Last updated**: 2026-06-21 · **Schema/Save version**: 4 · **Current spec**: `011-constitution-v16-gates` (✅ implemented — retroactive v1.6.0 compliance for 010)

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
> the whiteboard UI theme (spec 002) reskins the surface presentation-only; the RPG Tower
> Progression rework (spec 003) replaces the passive Essence loop with a character-driven
> combat climb; the dynamic enemy system (spec 005) replaces fixed zone lists with bounded,
> generated active runs.

- **Playable loop**: ✅ punch generated zone enemies → earn bounded XP + Spirit Stones → level up → allocate STR/AGI/INT → climb Floors → Zones → dynamic active runs
- **Save version**: 4 (v1→v2 migration: `essence`→`spiritStones`, fresh dao seeded, legacy generators/skills parked; v2→v3 adds seeded RNG + persisted active run; v3→v4 converts time-based skill unlocks to the token market — owned ids carried at zero progress)
- **Content counts**: Archetypes: 3 · Enemy Types: 16 · Floors: 3 · Zones: 10 · Encounter Rules: 27 exact-range seed rules · (legacy generators/skills parked, not in active play)
- **Player model**: ✅ STR/AGI/INT → HP/MP/Attack/Defence (linear coefficients); Level via `XPreq(L)=round(100×L^1.5)`; +5 allocatable points/level
- **Combat**: ✅ active click-to-Punch with per-exchange counterattack, now resolved through **one composable pipeline** (`resolve(action, combat, content, rng)` folding ordered pure stages `[strike, counter]` over an immutable context — Constitution XI); generated enemy stats/rewards are persisted in `activeRun`; deterministic damage `max(1, round(atk×100/(100+def)))`; idle auto-attack deferred (purchasable, gated on out-of-scope spend system)
- **Engine**: ✅ pure deterministic math split into `stats`/`combat`/`resolver`/`leveling`/`progression`/`validate`; seeded RNG in `rng`/`encounters` (threaded through combat, undrawn today); `combat.resolvePunch` is a thin adapter onto the resolver; `tick` retained as an inert seam for future auto-attack
- **Presentation**: ✅ character panel + combat view + tower map, themed with the whiteboard tokens (spec 002)
- **Skills**: ✅ token-allocation stat market — buy Spirit-Stone tokens, allocate to a skill on a per-skill escalating price curve; tokens grant passive (offline-inclusive) XP that levels the skill; each level compounds the skill's primary attribute (STR/AGI/INT) through the derived-stat pipeline, so the single Home **Attack** reflects skills with no separate term; skills unlock in a chain at the previous skill's level 5; removing a token refunds LIFO and keeps the earned level
- **Test coverage**: 174 tests (stats, combat, composable resolver + extensibility seams, leveling, progression, dynamic encounters, **skill token market**, RNG, content/validation, save/migrate incl. v3→v4, preview, format, UI smoke) — all green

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
| F-008 | RPG character UI (panel/combat/tower map) | ✅ | 003 | character sheet, combat view + Punch, tower map with lock/cleared states; whiteboard-themed |

### RPG progression (spec 003 rework)
| ID | Feature | Status | Spec | Notes |
|----|---------|--------|------|-------|
| F-030 | Player attributes → derived stats | ✅ | 003 | STR/AGI/INT → HP/MP/Attack/Defence (linear, data-tuned) |
| F-031 | Leveling + attribute allocation | ✅ | 003 | `XPreq(L)=round(100×L^1.5)`; +5 points/level; manual + auto/even-split |
| F-032 | Active combat (Punch + counterattack) | ✅ | 003 | deterministic damage w/ diminishing-returns mitigation; defeat → heal + zone respawn |
| F-033 | Floors → Zones → Enemies (data-driven) | ✅ | 003 | arbitrary cardinality; effective stats/rewards derived from floor/zone/level |
| F-034 | Sequential unlock + navigation | ✅ | 003 | clear→unlock next; player-confirmed Ascend; free re-select of unlocked zones |
| F-035 | Spirit Stones (renamed Essence loot) | ✅ | 003 | dropped by enemies, tracked/saved; **spending out of scope** (future spec) |
| F-036 | Save v1→v2 migration | ✅ | 003 | `essence`→`spiritStones`, fresh dao seeded, legacy economy parked |
| F-037 | Idle auto-attack | 🧭 | — | reserved purchasable upgrade; engine seam (`tick`) ready; needs spend system |
| F-038 | Dynamic enemy system | ✅ | 005 | reusable enemy types + per-zone min/max quantity/stat/reward ranges; generated active runs persisted in save v3 |
| F-039 | Seeded deterministic RNG | ✅ | 005 | explicit serializable RNG state; no `Math.random()` in engine; bounded rolls tested |
| F-040 | Save v2→v3 migration | ✅ | 005 | adds RNG + activeRun, preserves progress, repairs stale/missing runs via content reconciliation |
| F-041 | Composable combat resolver | ✅ | 009 | one pure `resolve(action, combat, content, rng)` folding ordered pure stages over an immutable context; shared keyed `Combatant` (additive damage channels); mechanics = declarative data + one handler via a generic registry; `resolvePunch` re-expressed as a thin adapter — byte-identical parity (existing tests unedited), no new save fields (Constitution XI) |
| F-042 | Skill token allocation & stat mastery | ✅ | 010 | skills became an active stat market: buy/allocate Spirit-Stone tokens on a per-skill escalating curve (`basePrice×priceGrowth^n`); tokens grant passive offline-inclusive XP → levels; each level compounds the skill's STR/AGI/INT via the derived-stat pipeline so the single Home Attack folds skills (no separate term); chain unlock at prev level 5; LIFO token removal keeps level; save v3→v4. **Constitution v1.6.0 gates 7 (ponytail-debt) + 8 (frontend-design) cleared retroactively by 011** |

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
3. `tick(state, dt, content)` is pure and deterministic; stochastic engine behavior uses explicit seeded RNG state (Constitution IV).
4. Saves are versioned + migratable; never lose progress (Constitution V).
5. UI never computes economy; it renders state + dispatches intents.
6. Combat is one composable resolver: new fight mechanics (abilities, status effects, damage types, resistances) are data + small pure effects, never a special-cased core exchange (Constitution XI).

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
| 2026-06-15 | RPG Tower Progression rework (003) | Replaced the passive Essence loop with a character-driven combat climb: STR/AGI/INT → derived stats, leveling, active Punch combat, Floors→Zones→Enemies content. Kept all architecture principles; split `economy.ts` into `stats`/`combat`/`leveling`/`progression`/`validate`; 85 tests green |
| 2026-06-15 | Essence → Spirit Stones as loot (003) | Renamed currency to fit dao/cultivation lore; enemies drop it; **spending deferred** to a future spec; legacy generators/skills parked via save migration (never deleted) |
| 2026-06-15 | Save bumped v1→v2 (003) | New player model required a forward migration; carries `essence` value to `spiritStones`, seeds a fresh level-1 dao, parks legacy economy data (Constitution V — never lose progress) |
| 2026-06-15 | Linear stat coefficients + multiplicative depth scaling (003) | Teachable “+1 STR = +10 HP / +2 ATK” previews; enemy stats/rewards scale multiplicatively by floor×zone×level; damage uses diminishing-returns mitigation so nothing is unbeatable (SC-007) |
| 2026-06-15 | Active combat now, idle auto-attack later (003) | Ships click-to-Punch; `tick` kept as an inert pure seam so a future purchasable auto-attack reuses the same deterministic resolution (FR-007) |
| 2026-06-15 | Dynamic enemy system shipped (005) | Fixed zone lists became reusable enemy types + per-zone encounter rules with exact min/max ranges preserving current balance; generated active runs are persisted to prevent reload/export rerolls; 119 tests + typecheck/lint/build green |
| 2026-06-15 | Save bumped v2→v3 (005) | Persisted `rng` and `activeRun` so generated enemies and pending rewards survive reload/import; reconciliation repairs stale runs without losing level, XP, Spirit Stones, floor/zone, cleared zones, or lifetime counters |
| 2026-06-20 | Constitution v1.4.0→v1.5.0: added Principle XI (Composable, Data-Driven Combat) | Make combat the game's extensible foundation: one pure `resolve(action, combat, content, rng)` built from ordered pure effects, with abilities/status/damage-types/resistances as declarative content — fights deepen as data, not engine rewrites. Governance only; `resolvePunch` stays the minimal first resolver, refactored to the pipeline when a spec adds a mechanic |
| 2026-06-20 | Composable combat resolver shipped (009) | Re-expressed the hardcoded punch-then-counter exchange as one pure `resolve` folding ordered pure stages `[strike, counter]` over an immutable `CombatContext`; both fighters share a keyed `Combatant` (additive `physical` channel today); mechanics compose as data + one handler via a generic registry; seeded `rng` threaded but undrawn (byte-identical parity). `resolvePunch` became a thin adapter so `applyPunch`/`store` and all existing combat/action tests stayed **unedited**; +12 seam/parity tests (155 green); no new save fields (still v3). Realizes Constitution XI |
| 2026-06-21 | Skill token market shipped (010) | Replaced one-time time-based skill unlocks with an active token-allocation stat market: `tokenPrice = round(basePrice×priceGrowth^allocated)`, `skillStatBonus = statAmount×(g^L−1)/(g−1)` (0 at L0, so a skill-free dao is byte-identical — SC-001), passive XP `rate = xpPerTokenPerMin×tokens` levels via `settleSkills(state, content, nowMs)` (deterministic, monotonic anchor, offline-inclusive on load). Skills fold through `effectiveAttributes → deriveStats` so the single Home Attack reflects them (Constitution XI — no separate attack term); chain unlock at prev level 5; LIFO refund keeps level. Save bumped v3→v4 (owned ids carried at zero progress). 174 tests green |
| 2026-06-21 | Constitution v1.6.0 compliance for 010 (011) | Retroactive gate run after constitution bumped 1.5.0→1.6.0. Gate 7 (`/ponytail-debt`): one in-scope `ponytail:` comment found at `src/engine/skills.ts:111` (settleSkills clock clamp), triaged NO-OP per research §R3 — promoted to plain `//` comment preserving the ceiling+upgrade rationale; SC-001 satisfied (zero `ponytail:` in 010's 17-file diff; the 3 remaining matches are feature-009 debt, owned by that ledger row). Gate 8 (`/frontend-design`): single skill invocation over `SkillsPanel.tsx` + `CompactPlayerStatus.tsx` + `CharacterPanel.tsx`, captured verbatim in `specs/011-constitution-v16-gates/design-notes.md`, 32-item checklist run as hard gate before any UI edits, decisions tagged applied/no-change/deferred. 178 tests green, no save/version change |
