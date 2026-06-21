# Research: Constitution v1.6.0 Compliance Gates (Retroactive)

Phase 0 output for feature `011-constitution-v16-gates`. All NEEDS CLARIFICATION
items from the plan's Technical Context are resolved here.

## R1. In-scope file set

**Decision**: The 17 source/test files changed by feature 010 — i.e. the
`src/**` and `tests/**` paths in the git diff `76aadfa~2..76aadfa`. All other
files are out of scope.

**Rationale**: Spec FR-001 binds gate 7 to "every file changed by feature 010";
spec Assumptions binds gate 8's UI subset to "files changed by feature 010 that
present the Skills market and folded-skill Attack display". The git diff is the
authoritative, mechanical answer to "what did 010 change".

**Concrete list** (verified against `git diff --name-only 76aadfa~2 76aadfa`):

| File | In gate 7? | In gate 8? |
|------|:---:|:---:|
| `src/content/skills.ts` | ✓ | — |
| `src/content/tuning.ts` | ✓ | — |
| `src/engine/actions.ts` | ✓ | — |
| `src/engine/model.ts` | ✓ | — |
| `src/engine/save/migrate.ts` | ✓ | — |
| `src/engine/save/schema.ts` | ✓ | — |
| `src/engine/save/storage.ts` | ✓ | — |
| `src/engine/skills.ts` | ✓ | — |
| `src/state/store.ts` | ✓ | — |
| `src/ui/App.tsx` | ✓ | — |
| `src/ui/components/CharacterPanel.tsx` | ✓ | ✓ |
| `src/ui/components/CompactPlayerStatus.tsx` | ✓ | ✓ |
| `src/ui/components/SkillsPanel.tsx` | ✓ | ✓ |
| `src/ui/screens/SkillsScreen.tsx` | ✓ | — |
| `tests/smoke/app.test.tsx` | ✓ | — |
| `tests/unit/migrate.test.ts` | ✓ | — |
| `tests/unit/skills.test.ts` | ✓ | — |

**Alternatives considered**:

- *Run gates against the whole `src/` tree*: rejected — violates the spec
  Assumption "each prior feature owns its own debt under its own ledger row";
  would double-count feature-009 debt against feature-010's ledger.
- *Run gates only against `engine/` (skip UI/tests)*: rejected — spec FR-001 says
  "every file changed by feature 010", and UI is exactly where gate 8 lives.

## R2. Pre-existing `ponytail:` comments — what is and isn't in scope

**Decision**: Repository-wide grep at planning time shows four `ponytail:`
comments in `src/` (zero in `tests/`):

| Location | Owner feature | In scope? |
|----------|---------------|:---:|
| `src/engine/skills.ts:111` (`settleSkills` clock clamp) | 010 | **YES** |
| `src/engine/combat.ts:151` (punch adapter throwaway seed) | 009 | no |
| `src/engine/resolver.ts:29` (per-channel sum with `max(1,…)` floor) | 009 | no |
| `src/engine/resolver.ts:74` (mechanic-stages-before-core ordering) | 009 | no |

**Rationale**: Spec Assumptions explicitly carve out prior-feature debt:
"pre-existing `ponytail:` comments in older code are out of scope (each prior
feature owns its own debt under its own ledger row, but applying the gates
retroactively to *every* old feature is a separate initiative)." Feature 009
predates v1.6.0 by the same gap feature 010 does — but rolling that audit into
this feature would unbound the scope. The three feature-009 comments stay
exactly as they are; closing them is a future spec (likely `013-…` or rolled
into 009's own retroactive ledger row).

**Operational rule for `/ponytail-debt` invocation**: run the skill over the
in-scope file set (R1). If it reports findings outside that set (it may scan
imports), treat them as informational only.

## R3. Triage policy for each `ponytail:` finding

**Decision**: For every `ponytail:` comment found in the in-scope set,
the resolver MUST choose exactly one of three outcomes and record the choice
in the implementation diff:

1. **APPLY**: Replace the marked code with the simpler implementation the
   comment describes (or that `/ponytail-debt` proposes). Delete the comment.
   The diff shows both the simplification and the comment removal.
2. **PROMOTE-TO-TODO**: The comment's deferral is genuine (the simpler path
   has a real cost — perf, correctness, scope). Replace `ponytail:` with
   `TODO(011):` and preserve the original ceiling + upgrade-path text verbatim.
   The TODO is now tracked (greppable, scoped to a real spec number) instead
   of masquerading as permanent annotation.
3. **NO-OP**: The comment is the simplification (e.g. a one-line note that
   says "we picked the stdlib path; here's why"). Promote it to a regular
   `//` comment with no `ponytail:` prefix, preserving the rationale. The
   `ponytail:` token is gone, so gate 7 is satisfied; the documentation value
   is kept.

**Rationale**: Constitution X says "`ponytail:` comments are deferred work, not
permanent documentation — they MUST be resolved and removed once the
implementation they annotate is complete." Outcomes 1 and 2 directly satisfy
that. Outcome 3 covers the corner case where the comment is *describing* the
chosen-already simplification (not a deferral); turning it into a plain comment
removes the `ponytail:` token (satisfying the grep-based gate check in SC-001)
while keeping the rationale that helps the next reader.

**Specific call on the one known in-scope finding** (`src/engine/skills.ts:111`):
the comment is already self-justifying — the forward-only clamp prevents XP
re-grant on clock regression; the ceiling ("backwards clock pauses accrual; no
loss, no duplication") is acceptable for a casual idle game; the upgrade path
("server-authoritative timestamps if anti-cheat matters") is gated on a
multiplayer/anti-cheat spec that doesn't exist. **Outcome 3 (NO-OP / promote to
plain comment) is the expected resolution**, but the final call is made when
`/ponytail-debt` actually runs in implementation.

**Alternatives considered**:

- *Always APPLY*: rejected — would force premature implementation of upgrade
  paths whose triggering spec doesn't exist yet (e.g. anti-cheat for the clock
  clamp). Violates Principle X rung 1 ("does this need to exist at all? YAGNI").
- *Always PROMOTE-TO-TODO*: rejected — would convert genuine simplifications
  back into deferred work, defeating the purpose of gate 7.

## R4. `/frontend-design` invocation scope and capture format

**Decision**: Invoke `/frontend-design` **once** as a single session covering
the three target components together (`SkillsPanel.tsx`,
`CompactPlayerStatus.tsx`, `CharacterPanel.tsx`). Capture the verbatim skill
output in `specs/011-constitution-v16-gates/design-notes.md`. Each binding
decision in that file MUST be tagged with one of:

- *applied* — with a one-line reference to the code change that reflects it.
- *no change required* — with a one-line reason (already conformant).
- *deferred to 012* — with a one-line summary; this is the spec-edge-case
  escape valve when the skill recommends a substantial visual redesign.

**Rationale**: The three components form one UI surface (the Skills market
panel + the player-status surfaces that read folded-skill Attack); the skill
should reason about them together so layout/hierarchy/typography decisions are
coherent across the surface. A single invocation is the lazy-correct path
(Principle X rung 5 — "can it be one line / one call?").

**Alternatives considered**:

- *One invocation per component*: rejected — duplicates context, risks
  inconsistent recommendations across the three files, and triples the gate
  cost without adding signal.
- *Inline the skill output into each component as a comment header*: rejected
  — bloats the source and splits the binding decision across files; the spec
  mandates a single `design-notes.md` artifact (FR-004).

## R5. Gate execution order within implementation

**Decision**: US1 and US2 are both P1 and independently testable, but the
implementation order is:

1. **US2 first** (frontend-design gate) — invoke `/frontend-design`, capture
   `design-notes.md`, apply binding decisions to the three components.
2. **US1 second** (ponytail-debt gate) — invoke `/ponytail-debt` over the full
   in-scope set (now including any UI changes from step 1), resolve every
   finding per R3.
3. **US3 last** (record-keeping) — update roadmap row and vault note.

**Rationale**: Putting US2 first means `/ponytail-debt` in step 2 sees the
final code state and can flag any over-engineering introduced by the
design-driven UI changes themselves (recursive gate per spec edge case). Doing
it the other way around would risk a UI change in step 2 introducing a new
`ponytail:` comment that the (already-run) step-1 gate never sees.

**Alternatives considered**:

- *Parallel*: rejected — US1's "resolve all `ponytail:` comments in 010 files"
  must observe the final state of those files; running it before US2 forces a
  re-run anyway.
- *US3 between US1 and US2*: rejected — US3 records "both gates cleared"; it
  cannot truthfully run until both are.

## R6. Test impact and the FR-006 regression bar

**Decision**: This feature targets zero test changes. The 174 existing tests
remain the regression-free bar (FR-006). New tests are added **only if** a
specific ponytail-debt APPLY (R3 outcome 1) introduces non-trivial logic that
needs a runnable check (Principle X "non-trivial logic leaves the smallest
runnable check"). Trivial deletions, renames, type narrowings, or comment
edits add no test.

**Rationale**: This is a compliance pass, not a feature. The test suite is the
guarantee that we haven't accidentally changed gameplay; growing it speculatively
would itself be over-engineering (Principle X rung 1).

**Alternatives considered**:

- *Add a regression test asserting "no `ponytail:` in 010 files"*: rejected —
  the gate is a one-shot run, not an invariant. Future features re-introducing
  `ponytail:` in those files is fine; their own gate 7 closes it. A persistent
  test would create a false invariant.

## R7. Roadmap/vault evidence shape

**Decision**: Update `.specify/memory/roadmap.md` by appending a single row to
the Decision Log table (§6) dated 2026-06-20, summarising the v1.6.0 retroactive
pass and citing `011-…` as the evidence link. Optionally annotate F-042 (the
feature 010 ledger row) with `(gates 7+8 cleared by 011)` for at-a-glance audit.

In the vault, create `kb/click-kb/work/active/010-skill-token-allocation.md` if
it does not exist (it currently does not), with a "Gate evidence" section
recording the cleared gates and a link to this feature's directory. Append one
entry to `kb/click-kb/brain/Key Decisions.md` capturing the retroactive-pass
decision and its rationale.

**Rationale**: The roadmap is the single source of truth for "what shipped"
(Constitution VIII / Development Workflow gate 4); the Decision Log is the
ADR-lite layer. The vault is the durable memory (Constitution VIII). One row +
one note + one decision entry covers FR-007 and FR-008 without inventing new
artifacts. The `speckit.obsidian-mind.log-implement` after_implement hook will
also fire and may add further context — that's fine; our edits are idempotent
in shape (append-only).

**Alternatives considered**:

- *Add a dedicated "Gate Evidence Table" to the roadmap*: rejected — premature
  abstraction (one row of evidence does not justify a new table). When the
  second retroactive-gate feature ships, a table may become warranted; create
  it then (Principle X rung 1).
- *Skip the vault update and rely solely on the after_implement hook*:
  rejected — the hook is optional in `extensions.yml`; the constitution makes
  vault capture non-optional. Belt-and-braces: do the deterministic update
  ourselves, let the hook add bonus context.

---

**Output**: All NEEDS CLARIFICATION items resolved. Proceed to Phase 1.
