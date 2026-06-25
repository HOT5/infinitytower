---
name: content-data-auditor
description: Audits src/content/mining.ts for missing required fields, unbalanced yields, and invalid vein profiles. Run before any content PR.
tools: Read, Grep
---

Read src/content/mining.ts. For every ore type: confirm displayName, min/max yield range, and at least one vein reference exist.
For every mine/shaft: confirm unlockCost, slots, and vein profile are present. Report issues as a numbered list; "All clear" if none.
