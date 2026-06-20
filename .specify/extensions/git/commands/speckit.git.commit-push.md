---
description: "Commit all changes and push the current feature branch to its remote"
---

# Commit & Push Feature Branch

Stage all changes, commit them, and push the current branch to its remote (setting upstream
on first push). Runs as the `after_implement` hook so a finished feature is committed and
pushed automatically; also runnable on demand via `/speckit.git.commit-push`.

## Behavior

- Stages all changes (`git add -A`; toggle with `commit_add_all`).
- Commits with `-Message`/`--message` when given, otherwise an auto message
  `<commit_message_prefix>: <feature-dir-name>` (falling back to the branch name). Pass
  `-Trailer`/`--trailer` to append a trailing paragraph (e.g. a co-author line).
- Pushes to the configured remote (`push_remote`, default `origin`) with `git push -u` on the
  first push; honors `auto_push` and `-NoPush`/`--no-push`.
- **Secrets-safe**: pushes by remote name only and never prints the remote URL.
- **Non-fatal**: if git is missing, this is not a repository, there is nothing to commit, or
  the push fails, it warns and exits successfully so the workflow still completes.
- Prints `BRANCH`, `COMMIT`, `COMMITTED`, `PUSHED` (JSON with `-Json`/`--json`).

Configuration lives in `.specify/extensions/git/git-config.yml`
(`commit_message_prefix`, `push_remote`, `auto_push`, `commit_add_all`).

## Execution

- **PowerShell**: `.specify/extensions/git/scripts/powershell/commit-push.ps1 -Json`
- **Bash**: `.specify/extensions/git/scripts/bash/commit-push.sh --json`

Pass `-Message`/`--message` to set the commit subject, `-Trailer`/`--trailer` to append a
trailing line, `-Remote`/`--remote` to override the remote, or `-NoPush`/`--no-push` to commit
without pushing.
