# Specification Quality Checklist: UX Fixes Batch 4 — Onboarding, Visual & Hygiene (FINAL)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-20
**Feature**: [spec.md](../spec.md)

## Content Quality

- [X] No implementation details (languages, frameworks, APIs)
- [X] Focused on user value and business needs
- [X] Written for non-technical stakeholders
- [X] All mandatory sections completed

## Requirement Completeness

- [X] No [NEEDS CLARIFICATION] markers remain
- [X] Requirements are testable and unambiguous
- [X] Success criteria are measurable
- [X] Success criteria are technology-agnostic (no implementation details)
- [X] All acceptance scenarios are defined
- [X] Edge cases are identified
- [X] Scope is clearly bounded
- [X] Dependencies and assumptions identified

## Feature Readiness

- [X] All functional requirements have clear acceptance criteria
- [X] User scenarios cover primary flows
- [X] Feature meets measurable outcomes defined in Success Criteria
- [X] No implementation details leak into specification

## Notes

- Validated 2026-12-20 against spec.md (iteration 1): all items pass.
  - Content quality: the four user stories cover every batch-4 item (F-14 → US1, F-15 → US2,
    addendum a → US3, F-13 + addenda b/c → US4) as observable outcomes with audit/ledger baseline
    numbers quoted (109-line dead file with zero importers — verified in-repo; the em-dash trend
    placeholder at `MarketPanel.tsx:114`; the axe critical `label` violation batch 3 logged; the
    73-vs-75 and 20–80s-vs-2–13s corrections from the batch-3 ledger decision log). The spec names
    verification anchors (`ops-hint` idiom, `--mkt-cols`, `mkt-row__trend*`, port :5174, axe-core,
    save v19) — these are **owner-mandated probe anchors**, not implementation prescriptions: the
    task requires per-finding acceptance criteria verifiable programmatically (F-15 verified by
    absence of the column in the DOM; no screenshots). Mechanics (hint copy/placement/dismiss
    affordance, dismissal-storage key, export-label copy) stay open to the plan step +
    `/frontend-design` gate and are recorded in Assumptions.
  - Completeness: scope is explicitly bounded — F-13/F-14/F-15 + addenda a/b/c only; F-12 remains
    ruled out; no engine/content/state/save changes (FR-009); `batch2/research.md` deliberately
    untouched as a dated historical artifact (Assumptions). Every FR maps to acceptance scenarios
    or success criteria (FR-001→US1/SC-001, FR-002→US1/SC-002, FR-003→US2/SC-003, FR-004→US3/
    SC-004, FR-005→US4/SC-005, FR-006→US4/SC-006, FR-007→SC-007, FR-008→keep-as-is probes,
    FR-009→diff-audit, FR-010→process gates, FR-011→SC-009). No clarifications were needed: F-15's
    owner decision ("УДАЛИТЬ") is confirmed final per the task; the audit report + ledger addenda
    fix all ambiguous values (smallest patches, corrected numbers, the in-repo `.mkt-rows--bars`
    4-column precedent). The one genuine design fork (hint dismissal persistence vs save schema)
    is resolved in FR-001/Assumptions: UI-local, fail-open, no version bump.
  - Readiness: the batch-1 + batch-2 + batch-3 no-regression obligation (FR-007/SC-007) references
    all three prior probe suites — batch 4 edits `App.tsx` (addendum a, possibly the RP chip) and
    `styles.css` (F-15), both touched by earlier batches. This is the FINAL batch: FR-011/SC-009
    record item 55's done-means (all 14 actionable findings fixed after implement). `/frontend-design`
    gate (Principle XII — required for F-14/F-15 slices; N/A for dead-file deletion, attribute-only
    a11y, docs) and ponytail ladder (Principle X) recorded as FR-010 for the plan/implement steps.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`.