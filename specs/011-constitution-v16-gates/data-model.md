# Data Model: Constitution v1.6.0 Compliance Gates (Retroactive)

Phase 1 output. This feature introduces no runtime data: no engine types, no
content schema fields, no save-state fields, no API payloads. The "entities"
below are documentation/process artifacts (spec §Key Entities), captured here
so reviewers can see them in one place.

## Entities

### E1. `ponytail:` comment

An inline source-code annotation marking a deliberate simplification.

| Field | Type | Source | Constraint |
|-------|------|--------|------------|
| `location` | `file:line` | grep `ponytail:` over the in-scope file set | MUST be inside the 17 010-changed files (`research.md` R1); findings outside are out of scope. |
| `ceiling` | string (prose) | comment text | OPTIONAL — names what the shortcut breaks at scale (e.g. "naive O(n²) scan"). |
| `upgrade_path` | string (prose) | comment text | OPTIONAL — names the next-rung implementation (e.g. "index it if floor counts grow"). |
| `resolution` | enum | implementation choice | one of: `APPLY` (simplification done, comment deleted), `PROMOTE-TO-TODO` (rewritten as `TODO(011):`), `NO-OP` (rewritten as plain `//` comment with `ponytail:` token removed). See `research.md` R3 for the triage policy. |
| `evidence` | `commit/diff hunk` | git | The diff that implements the resolution. SC-001 verifiable by grep over the merged branch. |

**Lifecycle**: introduced by some earlier feature → discovered by
`/ponytail-debt` → resolved (one of three outcomes) → token `ponytail:` removed
from the file. The lifecycle ends when grep returns zero matches in the
in-scope set.

**Invariant** (SC-001): after this feature closes, `git grep "ponytail:" -- src
tests` returns only feature-009-owned matches (in `combat.ts` and `resolver.ts`)
— never anything inside the 17 010-changed files.

### E2. `design-notes.md`

The captured `/frontend-design` skill output, treated as the binding design
decision for the Skills market UI surface (Constitution XII).

| Field | Type | Source | Constraint |
|-------|------|--------|------------|
| `surface` | string | section header | "Skills market UI (010): SkillsPanel.tsx + CompactPlayerStatus.tsx + CharacterPanel.tsx" — exactly the three FR-003 components. |
| `decisions` | ordered list | verbatim skill output | Each decision is a self-contained statement (e.g. "Tighten allocate/remove button hit-target to 44 px min"). |
| `decision.tag` | enum | maintainer annotation | one of `applied` (with code-change reference), `no change required` (with one-line reason), or `deferred to 012` (with one-line summary). Per `research.md` R4. |
| `coverage` | derived | reviewer audit | every entry in `decisions` MUST carry exactly one `decision.tag`. SC-003 verifiable by reading the file. |

**Lifecycle**: file is absent until US2 starts → `/frontend-design` is
invoked once for the three-component surface → output is committed verbatim →
each decision is then tagged as it is processed → file is the closed audit
record at feature close.

**Invariant** (SC-002, SC-003): file exists at
`specs/011-constitution-v16-gates/design-notes.md` on the final commit; every
decision carries one tag; every `applied` tag points to a real diff hunk in
this feature's branch.

### E3. Quality gate evidence row

The Feature Ledger entry that records *which* feature cleared *which* gate and
*when*, supplying the audit trail for future Constitution Checks.

| Field | Type | Source | Constraint |
|-------|------|--------|------------|
| `feature` | string | roadmap row id | `F-042` (feature 010). |
| `gate` | enum | constitution v1.6.0 | `gate-7` (`/ponytail-debt`) and `gate-8` (`/frontend-design`). |
| `cleared_by` | string | this feature | `011-constitution-v16-gates` — the evidence link. |
| `cleared_at` | date | maintainer | implementation-merge date. |
| `evidence_artifact` | path | this feature | `specs/011-constitution-v16-gates/{plan.md, design-notes.md}`. |

**Location**: appended as a Decision Log row in `.specify/memory/roadmap.md`
(§6), plus an annotation on the F-042 ledger row in §3 marking gates 7+8
cleared.

**Invariant** (SC-005): on the final commit, `Select-String "gate-7"
.specify/memory/roadmap.md` and `Select-String "gate-8"
.specify/memory/roadmap.md` both match at least one row that cites `011-…` as
the cleared-by reference.

### E4. Obsidian vault gate-evidence note

The durable-memory mirror of E3, per Constitution VIII.

| Field | Type | Source | Constraint |
|-------|------|--------|------------|
| `work_note` | markdown | `kb/click-kb/work/active/010-skill-token-allocation.md` | Created if absent; carries a "Gate evidence" section citing this feature dir and the two cleared gates. |
| `decision_entry` | markdown row | `kb/click-kb/brain/Key Decisions.md` | One ADR-lite row dated 2026-06-20: "Retroactive v1.6.0 gate pass for feature 010 (`011-constitution-v16-gates`)". |

**Lifecycle**: written during US3; the optional
`speckit.obsidian-mind.log-implement` after_implement hook may extend the note
further — that is additive and welcome.

## Non-entities (out of scope)

This feature does **not** introduce or modify:

- Engine types (`GameState`, `Combatant`, `CombatContext`, `SkillProgress`, etc.)
- Content schema fields (`CombatSkill`, `EnemyType`, `Zone`, etc.)
- Save schema (`CURRENT_SAVE_VERSION` stays at 4; no `migrateV*` function)
- Public API or function signatures (no breaking changes to engine exports)
- UI prop contracts (no new props added to the three target components beyond
  what `/frontend-design` may bind; even those MUST be additive and
  type-checked)

Any deviation from this list during implementation triggers a Constitution
re-check.
