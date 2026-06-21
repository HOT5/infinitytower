---
date: "2026-06-21"
description: "Spec-driven development log for Skill Token Allocation & Stat Mastery — tracks the Spec Kit specify, plan, tasks and implement lifecycle and links back to the source spec."
project: "Skill Token Allocation"
status: shipped
tags:
  - work-note
  - sdd
---

# Skill Token Allocation & Stat Mastery

Spec-driven development log for the `010-skill-token-allocation` feature. The source specification lives under `specs/010-skill-token-allocation/`. See [[Index]] for the work map of content.

<!-- SPECKIT:SDD START -->
## SDD Lifecycle

- **Planned** — 2026-06-21 · `specs/010-skill-token-allocation/plan.md`
- **Implemented** — 2026-06-21 · 174 tests green; save v3→v4
- **Constitution v1.6.0 gates cleared** — 2026-06-21 · retroactively by [[011-constitution-v16-gates]] (gate 7 `/ponytail-debt` + gate 8 `/frontend-design`)
<!-- SPECKIT:SDD END -->

## Notes

- Skills are now an active token market; `skillStatBonus = statAmount × (g^L − 1)/(g − 1)`, zero at L0 so a skill-free dao is byte-identical (SC-001).
- Passive XP folds through `effectiveAttributes → deriveStats`, so the single Home Attack reflects skills (Constitution XI — no separate attack term).
- Gate 7 outcome: one in-scope `ponytail:` at `src/engine/skills.ts:111` triaged NO-OP per research §R3 (promoted to plain `//`).
- Gate 8 outcome: single `/frontend-design` invocation over SkillsPanel + CompactPlayerStatus + CharacterPanel; verbatim output in `specs/011-constitution-v16-gates/design-notes.md`.

## Related

- [[Index]]
- [[Key Decisions]]
