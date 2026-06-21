<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
at specs/011-constitution-v16-gates/plan.md
<!-- SPECKIT END -->

## Design Decisions

For any UI/UX or frontend design decision, always invoke the `/frontend-design` skill before proceeding. This includes component layout, color/typography choices, interaction patterns, and visual hierarchy.

## Post-Implementation: Ponytail Debt Cleanup

After completing any implementation, run the `/ponytail-debt` skill to find all `ponytail:` comments in the codebase and apply the suggested simplifications.
