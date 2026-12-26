# Quickstart Validation Guide: Designer UI Mockup — Steam Shell Reproduction

**Feature**: 118 designer-ui | **Date**: 2026-12-26

Runnable validation scenarios proving the feature works end-to-end. Contracts and data-model
details live in [contracts/ui-shell.md](./contracts/ui-shell.md) and
[data-model.md](./data-model.md) — not duplicated here.

## Prerequisites

```bash
npm install
npm run dev
```

Owner policy: tests run in CI only — local gates are `npm run typecheck` and `npm run lint`;
targeted single-file vitest runs are allowed during implementation, never the full suite.

## Validation scenarios

### V1 — Shell structure at desktop width (SC-001)

1. Open the app at ≥960px viewport with a fresh profile.
2. Verify (text-only, via the `web-game-playtest` skill): Forest tab selected; rail reads
   Forest, Mine, Workshop, Power, Tower, Inventory; header shows brand, era chip, four wallet
   tokens, Settings top-right; `main` computes a 65/35 two-column grid.
3. Open Settings on each of the six tabs: dropdown offers export, import, storage status.
4. Keyboard: focus the rail, ArrowRight/ArrowLeft cycle, Home → Forest, End → Inventory.
5. Zero console errors.

### V2 — Scene column (SC-002)

1. Desktop width: Forest tab shows the Forest scene in the right column; cutting wood fires
   the tree-fall response.
2. Mine tab: vein field in the right column; Discover walks the miner; mining shows sprites
   and focus ring.
3. Workshop/Power/Tower/Inventory tabs: outpost map renders with buildings per installed
   equipment; smoke appears only while Steam runs (install boiler, run a batch, observe).
4. Caption updates through the ladder as state advances.
5. Resize across 960px: tab selection, scene state and focus survive; canvases rescale,
   native resolution unchanged.

### V3 — Full early loop, desktop AND mobile (SC-003)

Run at ~1280px and at 390px width, identical expected outcomes:
cut wood → gather flint → craft pickaxe → discover vein → mine blocks → identify vein →
smelt → build boiler + processor → run a Steam batch. Announcements and reason text match
the shipped strings; every control is operable at 390px with ≥44px targets, no overflow at
365px.

### V4 — Chrome spot checks (SC-004)

- Buttons render plate states (ready/hover/pressed/locked/complete/selected, brass focus
  ring) with no layout shift; progress bars are segmented amber; icons present on mark,
  wallet, tabs, row names; text glyphs `⚒ ◆ ◇ ⬢ ⬡` gone.
- Reduced motion (`prefers-reduced-motion`): transitions suppressed, scene loops settle.
- Quick-stock strip absent; wallet + Inventory ledger carry the numbers.

### V5 — Preservation gates (SC-005, SC-006)

1. `git diff --stat` against the branch base touches only `src/ui/**` and `tests/**` —
   no engine, content, or save-schema files.
2. Load an existing v21/v22 save (Settings → Import): loads without warning; save version
   unchanged.
3. `npm run typecheck`, `npm run lint` green locally; CI suite green including the
   combat-word smoke gate.
4. `/ponytail-debt` run — no `ponytail:` comments in shipped code (FR-023: zero comments).
5. `web-game-playtest` verdict text-only (owner rule); screenshots only as last resort
   (max two, via fresh subagent, coordinator asked first).