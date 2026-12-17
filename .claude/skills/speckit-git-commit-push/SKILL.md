---
name: speckit-git-commit-push
description: Commit all changes and push the current feature branch to its remote
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: local
  source: extension:git
  version: 1.0.0
user-invocable: true
disable-model-invocation: false
---

# Git Commit Push Skill

# Commit & Push Feature Branch

Stage all changes, commit them, and push the current branch to its remote (setting upstream
on first push). This is a **forced** `after_implement` hook: it **always runs automatically,
with no confirmation prompt**, the moment implementation finishes, so a completed feature is
always committed and pushed. Also runnable on demand via `/speckit.git.commit-push`.

> **Forced / non-optional**: configured `optional: false`, `forced: true`, `prompt: null` in
> `.specify/extensions.yml`. The agent MUST run it (or emit `EXECUTE_COMMAND: speckit.git.commit-push`)
> as the final implement step without pausing to ask. It remains **non-fatal** — if git is
> missing, this is not a repo, there is nothing to commit, or the push fails, it warns and
> exits 0 so the workflow still completes.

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
