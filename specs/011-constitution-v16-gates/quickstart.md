# Quickstart: Constitution v1.6.0 Compliance Gates (Retroactive)

Phase 1 output. Runnable validation guide that proves this feature's gates were
actually cleared. Each step maps to one Success Criterion from the spec.

## Prerequisites

- Branch `011-constitution-v1-6` checked out (current).
- Dependencies installed (`npm install` if not already).
- `/ponytail-debt` and `/frontend-design` skills available in the agent
  environment (spec Assumption).

## Setup

```powershell
# From repo root:
cd c:\Users\n1530493\click
npm install              # idempotent; only runs if needed
```

## Validation steps

Run all of these on the **final commit** of the feature branch. Every step must
pass; any failure means the corresponding gate or success criterion is unmet.

### V1 — SC-001: Zero unresolved `ponytail:` comments in the 010 file set

```powershell
# Should return only feature-009-owned matches (combat.ts, resolver.ts).
# Any match in any other src/** or tests/** path is a gate-7 failure.
git --no-pager grep -n "ponytail:" -- src tests
```

**Expected output** (exactly these three lines, or fewer if feature 009 also
gets retroactively cleared independently):

```text
src/engine/combat.ts:151:  // ponytail: …
src/engine/resolver.ts:29: * ponytail: …
src/engine/resolver.ts:74: * ponytail: …
```

**Fail mode**: any line matching `src/engine/skills.ts`,
`src/engine/actions.ts`, `src/engine/model.ts`, `src/engine/save/*`,
`src/state/store.ts`, `src/content/*`, `src/ui/App.tsx`,
`src/ui/components/{Skills,Compact,Character}*.tsx`,
`src/ui/screens/SkillsScreen.tsx`, or any `tests/**` path is a fail (010-owned
file with unresolved debt).

### V2 — SC-002: `design-notes.md` exists and is non-empty

```powershell
$path = 'specs/011-constitution-v16-gates/design-notes.md'
if (-not (Test-Path $path)) { throw "FAIL: $path missing" }
if ((Get-Item $path).Length -lt 200) { throw "FAIL: $path looks empty" }
"OK: $path present, $((Get-Item $path).Length) bytes"
```

### V3 — SC-003: Every design decision has a coverage tag

Open `specs/011-constitution-v16-gates/design-notes.md` and visually verify
every entry in the decisions list carries exactly one of:

- `applied` (with a one-line reference to the code change)
- `no change required` (with a one-line reason)
- `deferred to 012` (with a one-line summary)

A reviewer can spot-check by running:

```powershell
Select-String -Path 'specs/011-constitution-v16-gates/design-notes.md' `
  -Pattern '^(applied|no change required|deferred to 012)' |
  Measure-Object | Select-Object -ExpandProperty Count
```

The count MUST equal the number of decisions in the file.

### V4 — SC-004: Typecheck and full test suite are green

```powershell
npx tsc --noEmit         # MUST exit 0
npx vitest run           # MUST report all suites passing (174+ tests)
```

**Fail mode**: any compilation error, any failing test, or fewer than the
pre-feature 174 tests passing. New tests are permitted (per `research.md` R6)
only when a ponytail-debt APPLY introduced non-trivial logic.

### V5 — SC-005: Roadmap records gates 7 and 8 cleared for feature 010

```powershell
Select-String -Path '.specify/memory/roadmap.md' -Pattern 'gate-7|gate-8|011-constitution-v16-gates'
```

**Expected**: at least one matching row that cites both gate-7 and gate-8 (or
two rows, one per gate) AND references this feature's name/number as the
evidence link.

### V6 — SC-006: Next-plan inheritance (deferred check)

This criterion verifies that *future* plans authored against this codebase
include both gates in their Constitution Check by default. It cannot be
mechanically validated by this feature's CI; it is validated at the next
feature's `/speckit.plan` step. To preview that it will hold, confirm:

```powershell
# Constitution still names Principle XII and the Principle X extension:
Select-String -Path '.specify/memory/constitution.md' `
  -Pattern 'XII\. Frontend-Design Skill Gate|/ponytail-debt'
```

Both patterns MUST match. The constitution is the authority that future plans
inherit from; with both rules present, the next `/speckit.plan` run will
include them in its Constitution Check table by construction.

### V7 — Manual smoke: no player-visible regression

```powershell
npm run dev
```

In the dev server:

1. Load an existing save (or start a fresh dao).
2. Reach Skills market unlock condition (character level 5+).
3. Buy/allocate a Spirit-Stone token to a skill.
4. Confirm: token count increments; skill price escalates per
   `basePrice × priceGrowth^n`; the single Home **Attack** value rises after
   the skill levels (passive XP accrual); LIFO removal refunds correctly and
   does not lower earned level.
5. Confirm visually: any layout/typography/interaction change present in the
   build is also documented as an `applied` decision in `design-notes.md`.

**Fail mode**: any change in step 3/4 behaviour not authorised by feature 010's
own spec (FR-001–FR-020 of `specs/010-skill-token-allocation/spec.md`).

## Mapping to success criteria

| SC | Validation step | Mechanical? |
|----|-----------------|:---:|
| SC-001 | V1 | ✓ |
| SC-002 | V2 | ✓ |
| SC-003 | V3 | partial (count check is mechanical; tag-correctness is reviewer-judgment) |
| SC-004 | V4 | ✓ |
| SC-005 | V5 | ✓ |
| SC-006 | V6 | partial (mechanical preview; final verification on next feature) |
| (FR-006 regression bar) | V4 + V7 | V4 mechanical, V7 manual |

## What this guide intentionally does not include

- **Implementation code**: this feature ships at most a handful of small
  ponytail-debt and design-driven edits inside files already touched by 010.
  Those diffs live in the implementation phase, not here.
- **Full test code**: the existing 174 tests remain the bar (`research.md`
  R6); any new test is appended in the implementation phase under the
  Principle X "one runnable check per non-trivial logic" rule.
- **Migration scripts**: there is no save migration — `CURRENT_SAVE_VERSION`
  stays at 4.
