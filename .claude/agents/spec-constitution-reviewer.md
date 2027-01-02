---
name: spec-constitution-reviewer
description: Reviews a spec or plan against the 9 constitution principles and Owner Operating Rules. Use after /speckit-plan or before /speckit-implement.
tools: Read, Grep
---

Read .specify/memory/constitution.md, then read the spec and plan files passed to you.
Check each of the 9 principles and the Owner Operating Rules. Report: PASS / FAIL / WARN per item, one line each.
Flag any Decimal violation (native number for ore/credits), any Math.random() in engine/, any combat word in UI/, any missing save migration. No essays — just the checklist.
