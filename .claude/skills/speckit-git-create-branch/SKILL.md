---
name: speckit-git-create-branch
description: Create or switch to a git branch for the active feature
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: local
  source: extension:git
  version: 1.0.0
user-invocable: true
disable-model-invocation: false
---

# Git Create Branch Skill

# Create Feature Git Branch

Create (or switch to) a git branch for a new Spec Kit feature. This runs as the
`before_specify` hook so every `/speckit.specify` starts on its own branch, named to
match the upcoming spec directory (`<prefix><NNN>-<short-name>`).

## Behavior

The script:

- Generates a branch name from the feature description (or `-ShortName`) using the same
  stop-word filtering and numbering as `create-new-feature.ps1`, so the branch prefix
  (e.g. `003-`) matches the spec directory that `/speckit.specify` will create.
- Honors `.specify/extensions/git/git-config.yml` for `branch_prefix`, `branch_numbering`
  (`inherit` follows `.specify/init-options.json` `feature_numbering`), `branch_base`, and
  `allow_existing`.
- Accepts an explicit `GIT_BRANCH_NAME` (via `-BranchName`) which is used verbatim,
  bypassing all generation.
- Creates the branch with `git checkout -b`, or switches to it when it already exists
  (if `allow_existing` is true).
- Prints `BRANCH_NAME` and `FEATURE_NUM` (JSON with `-Json`/`--json`) for the specify
  command to reference.

If git is not installed or the project is not a git repository, the command reports
nothing to do and exits successfully so specification still proceeds.

## Execution

- **PowerShell**: `.specify/extensions/git/scripts/powershell/create-branch.ps1 -Json <feature description>`
- **Bash**: `.specify/extensions/git/scripts/bash/create-branch.sh --json <feature description>`

Pass `-ShortName <name>` / `--short-name <name>` to control the slug, or
`-BranchName <full-name>` / `--branch-name <full-name>` to set the branch name verbatim
(this is how `GIT_BRANCH_NAME` is forwarded).
