# Git Feature Branch Extension

Creates (or switches to) a git branch for each new feature through a `before_specify`
hook, so every `/speckit.specify` starts on its own branch named to match the spec
directory (`<prefix><NNN>-<short-name>`).

## Why an extension?

Spec Kit's core `create-new-feature` flow names a feature directory but deliberately does
**not** touch git (it is a no-git flow). This extension adds the branch step as a
hook you can opt out of:

- **Opt out** entirely with `specify extension disable git` — Spec Kit will then create
  spec directories without ever creating a branch.
- **Customize** branch naming by editing
  `.specify/extensions/git/git-config.yml`.
- **Run on demand** with `/speckit.git.create-branch`, or automatically via the
  `before_specify` hook declared in `extension.yml`.

## Commands

| Command | Description |
|---------|-------------|
| `speckit.git.create-branch` | Create or switch to a git branch for the active feature. |

## Configuration

All configuration flows through the extension's config file at
`.specify/extensions/git/git-config.yml`:

```yaml
branch_prefix: ""          # e.g. "feature/" => feature/003-user-auth
branch_numbering: "inherit" # inherit | sequential | timestamp
branch_base: ""            # base ref; empty = current HEAD
allow_existing: true        # switch to the branch if it already exists
```

- `branch_prefix` — text prepended before the feature number.
- `branch_numbering` — `inherit` follows `.specify/init-options.json` `feature_numbering`;
  `sequential` uses a zero-padded counter (`NNN`); `timestamp` uses `YYYYMMDD-HHMMSS`.
- `branch_base` — the ref to branch from; empty branches from the current HEAD.
- `allow_existing` — when `true`, an existing branch is checked out instead of erroring.

## Behavior & safety

- Branch naming mirrors `create-new-feature.ps1` (same stop-word filtering and numbering)
  so the branch prefix lines up with the spec directory.
- An explicit `GIT_BRANCH_NAME` is honored verbatim, bypassing generation.
- The hook is **non-destructive**: it only runs `git checkout -b` / `git checkout`. It
  never stashes, resets, or force-updates. Uncommitted changes are carried onto the new
  branch by git as usual.
- If git is missing or the project is not a repository, the hook warns and exits
  successfully so `/speckit.specify` still proceeds.

## Requirements

`git` on `PATH`. No other dependencies (the scripts parse the flat config without a YAML
library).

## Disable

```bash
specify extension disable git
```
