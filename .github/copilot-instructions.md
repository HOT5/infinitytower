<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan at
specs/018-individual-resource-sell/plan.md
<!-- SPECKIT END -->

## Spec-Driven Development (SDD) — Mandatory Workflow

Every feature MUST follow the full SDD pipeline in order. Never skip a step or proceed without completing the previous one.

### Pipeline order

```
constitution → specify → plan → tasks → implement
```

### Step-by-step rules

**Before `/speckit.specify`**:
1. Read `.specify/extensions.yml`.
2. Check `hooks.before_specify`. For every hook where `optional: false` (mandatory), invoke that skill/command immediately. **Do not create the spec until all mandatory pre-hooks complete.**
   - Currently mandatory: `speckit.git.create-branch` — always run this first to create and switch to the feature branch.

**During `/speckit.specify`**:
3. Determine the next sequential spec number by scanning existing `specs/` directories.
4. Create `specs/<NNN-short-name>/` and write `spec.md` from the spec template.
5. Create `specs/<NNN-short-name>/checklists/requirements.md`.
6. Write `{ "feature_directory": "specs/<NNN-short-name>" }` to `.specify/feature.json`.

**After `/speckit.specify`**:
7. Check `hooks.after_specify`. Run mandatory hooks; announce optional hooks (e.g. `speckit.agent-context.update`).

**After `/speckit.plan`**:
8. Check `hooks.after_plan`. Mandatory hooks run automatically; announce optional hooks (e.g. `speckit.agent-context.update`, `speckit.obsidian-mind.log-plan`).

**After `/speckit.implement`**:
9. Check `hooks.after_implement`. For every hook where `optional: false`, invoke it automatically.
   - Currently mandatory: `speckit.git.commit-push` — always commit and push after implement.
   - Announce optional hooks (e.g. `speckit.obsidian-mind.log-implement`).

### Key invariants

- **Never create a spec without first running the `before_specify` mandatory hooks** (branch creation).
- **Always update `.specify/feature.json`** to point at the newly created spec directory.
- **Never implement without a spec, plan, and tasks** — the pipeline is strictly ordered.
- If `.specify/extensions.yml` cannot be parsed, skip hook checking silently and continue.
- Hooks with `enabled: false` are always skipped.
- Hooks with a non-empty `condition` field are skipped (condition evaluation belongs to the HookExecutor, not the agent).

## Design Decisions

For any UI/UX or frontend design decision, always invoke the `/frontend-design` skill before proceeding. This includes component layout, color/typography choices, interaction patterns, and visual hierarchy.

## Post-Implementation: Ponytail Debt Cleanup

After completing any implementation, run the `/ponytail-debt` skill to find all `ponytail:` comments in the codebase and apply the suggested simplifications.
