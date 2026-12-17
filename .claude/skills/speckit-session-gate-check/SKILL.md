---
name: speckit-session-gate-check
description: Check no parallel Orca session is working before starting a step
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: local
  source: session-gate:commands/speckit.session-gate.check.md
  version: 1.0.0
user-invocable: true
disable-model-invocation: false
---

# Parallel Session Gate

Run before starting ANY Spec Kit step (specify, plan, tasks, implement), and again before
each one-way handoff or chat/worker spawn. Owner rule, 2026-12-17: strictly one working
session at a time on this machine.

## Check

1. `orca agent list --json` — sessions with state `working`.
2. `orca bot work list` — live workers.

## Decision

- Exclude the checking session itself and the coordinator (the Home/self chat session): a
  working coordinator is normal orchestration, not a parallel step. Counting it deadlocks
  step chats — they stop while the coordinator answers their mail and can never resume.
- If any OTHER chat session or worker is in working state: DO NOT start this step. Touch
  nothing in the repo. Stand down and wait for a wake; report the blocking session id.
- Otherwise proceed with the step.

## Reaper (same check on every wake)

- A session in working state with no progress for 5+ minutes (verified via work list,
  terminal state, last message — never guessed) gets stood down: send a stand-down handoff;
  `orca orchestration worker-stop` for workers.
- Done-state chats idle 5+ minutes sleep on their own (no RAM load); chat tabs can only be
  closed by the owner — there is no CLI for closing chats.