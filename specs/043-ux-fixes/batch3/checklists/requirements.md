# Specification Quality Checklist: UX Fixes Batch 3 — Settings & Dialog Polish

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
  - Content quality: the three user stories (one per finding F-11/F-09/F-10) are written as
    observable player outcomes with audit-baseline numbers quoted from `docs/ux-audit/evidence/`
    (`consoleWarnings` — the only warning in the entire audit, at 18.2s; the export dialog's
    readonly/select-on-focus positives; the `disabled={cloudSyncing || !tgId` dead-control
    condition). The spec names audit-anchored identifiers (pinned copy strings, `--mut2`,
    axe-core/Playwright probes, dev-server ports, the `settings-menu__hint` idiom) — these are
    **owner-mandated verification anchors**, not implementation prescriptions: the task requires
    per-finding acceptance criteria verifiable programmatically against the live dev server
    mirroring the audit probes. Likely-file locations live in `fix-plan.md` (plan material);
    mechanics (F-10 feedback mechanism/duration and button arrangement, F-09 final wording) stay
    open to the plan step + frontend-design gate and are recorded in Assumptions.
  - Completeness: scope is explicitly bounded to F-09/F-10/F-11 (Assumptions: batch 4 out of
    scope, F-12 ruled out per fix-plan). Every FR maps to acceptance scenarios or success criteria
    (FR-001→US1/SC-001, FR-002→US2/SC-002, FR-003→US3/SC-003, FR-004→SC-004, FR-005→keep-as-is
    probes, FR-006/FR-007→SC-006 + process gates). No clarifications were needed — the audit
    report and evidence JSONs fix all ambiguous values (exact warning text, the absent-vs-malformed
    parse contract documented in the schema, the disabled condition, the pinned suggestion copy).
    The one genuine design fork the audit left open ("explain or hide" for F-09) is resolved in
    Assumptions: explain-not-hide, pinned by the task's "cloud-save hint" framing and consistent
    with this cycle's surface-the-reason pattern (batch 2 F-05/F-08; Furnace/Research keep-as-is
    copy as the approved reference).
  - Readiness: the batch-1 + batch-2 no-regression obligation (FR-004/SC-004) references both
    prior probe suites — batch 3 edits the same shell file both batches changed. F-11's engine-side
    constraint (diagnostic-only, no schema-version bump, determinism untouched) is pinned in
    FR-001/FR-006 with the absent-silence scope verified against the current tests (malformed-side
    warn assertions kept; no absent-side warn assertion exists). `/frontend-design` gate
    (Principle XII — F-09/F-10 slices; N/A for the engine-diagnostic F-11 slice) and ponytail
    ladder (Principle X) recorded as FR-007 for the plan/implement steps.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`.