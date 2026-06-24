# Quickstart Validation Guide — Deeper Shafts (015)

## Prerequisites
- Node 20+
- Dependencies installed: `npm install`
- Feature docs: [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

## Validation Pipeline

From repo root:

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

All commands must pass before manual validation.

## End-to-End Validation Scenarios

1. **Locked visibility (FR-004 / US1.1)**
   - Start fresh save.
   - Open Mine screen shaft selector.
   - Confirm deeper shafts appear as locked.

2. **Unlock + manual selection (FR-003/005 / US1.2/1.3)**
   - Progress to first unlock milestone.
   - Confirm shaft flips to unlocked.
   - Select it and confirm mining context updates to that shaft.

3. **Richer yields from deeper shaft (FR-007/008 / SC-002 / US2)**
   - Under same pickaxe tier, run repeated swings on starter and first deeper shaft.
   - Confirm deeper shaft average value is higher using authored composition/prices only.

4. **Node-specific behavior + regen consistency (FR-002/006/010 / US2.2/2.3)**
   - Move between node types in deeper shafts.
   - Confirm each uses its own vein mix/state and existing depletion/regen rules.

5. **Shaft strategy summaries (FR-011 / US3)**
   - Unlock two+ shafts.
   - Confirm selector shows richness tier + dominant channels.
   - Choose shaft based on summary and verify observed output matches expectation.

6. **Save compatibility (FR-012 / SC-004)**
   - Save mid-run with unlocked shaft(s), reload.
   - Confirm unlocked set and active shaft remain valid.

7. **Deterministic replay non-regression (FR-009 / SC-005)**
   - Run seeded replay tests.
   - Confirm extraction outcomes remain identical for identical seed + action sequence.
