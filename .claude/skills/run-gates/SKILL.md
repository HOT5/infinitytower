---
name: run-gates
description: Run all pre-merge quality gates in order and report pass/fail.
disable-model-invocation: true
---

Run in sequence, stop on first failure:
1. npm run typecheck
2. npm run lint
3. npm run test
4. /ponytail-debt (report any open ponytail: comments)

Print PASS/FAIL per gate. If all pass: "All gates green — ready to merge."
