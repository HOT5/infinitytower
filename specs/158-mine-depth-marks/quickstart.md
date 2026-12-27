# Quickstart: verification guide

Runnable validation scenarios for the depth-marks row. Contracts and derivations live in
[contracts/vein-row.md](./contracts/vein-row.md) and [data-model.md](./data-model.md) —
not duplicated here.

## Prerequisites

- Worktree on `HOT5/hotfix-168-depth-marks`, deps installed (`npm install` — the repo uses
  npm; pnpm files in the workspace are foreign and must not be committed).
- Dev server via the `run-game` skill convention: start detached (WMI), log to
  `%TEMP%\it-dev.log`, URL `http://localhost:5173/`.
- Verification via the `web-game-playtest` skill (real inputs + game state + console
  errors). The test suite itself is CI-only per owner policy — do not run it locally.

## Quality gates (before playtest)

1. `npm run typecheck`
2. `npm run lint`

## Scenario 1 — depth scale and layer preview (1116 px)

1. Start a fresh profile, craft a flint pickaxe (Workshop: 5 flint + 2 wood — gather in
   the Forest tab), prospect one vein (Search for a vein ×10 samples).
2. Open the Mine tab. On the row verify: four marks 1–4; mark 1 selected and marked
   current; contents line "Layer 1 · N blocks left"; ore chips with sprite icons + names
   matching the vein's layer-1 roles (e.g. Coal vein → Coal/Lignite Coal).
3. Click mark 3. Verify contents switch to layer 3's ores and blocks (full budget), the
   Mine button is disabled with note "Finish layer 1 first." (N = the active layer's 1-based number), and mark
   3 is selected while mark 1 keeps the current marker.
4. Click mark 1 again → Mine enabled, no note (or the last action result).

## Scenario 2 — locked layer (1116 px)

1. Prospect a vein whose layer requirement exceeds the equipped tier (e.g. a Magnetite or
   Gold vein with the flint pickaxe equipped; or Cassiterite with tier ≤ 2).
2. Verify the locked marks show the lock indicator and selecting one shows note
   "Requires a level-X pickaxe." with X = the layer's required level; Mine disabled.
3. Clicking the disabled Mine announces the same text (console/DOM check, nothing mined:
   remainders unchanged).

## Scenario 3 — depletion handling (390 px)

1. At 390 px width, verify the row reflows (contents wrap, action reachable, no horizontal
   scroll) and everything from Scenario 1 still holds.
2. Mine the active layer down to its last blocks. While watching the row (preview = active
   layer): when the layer depletes, the shown layer switches to the next one with no extra
   click; the current marker moves; contents update; the "depleted" note is not stuck.
3. Select an already-mined (past) layer: mark muted, contents "Layer N · Depleted", note
   "Layer depleted.", Mine disabled.
4. With the preview on another layer, deplete the active layer: the selection stays.

## Scenario 4 — kept surroundings

- Prospecting controls, Dig stone, Mine section heading, `#vein-counter`, and the
  three-row measured scroll (prospecting ≥ 4 veins → list scrolls, only the list) all
  behave as before.
- No removed strings anywhere in the Mine tab: "your pickaxe", "+1 ore", row-level
  "Layer N, X blocks left", "This layer", "Other layers".

## Expected outcomes

- SC-001…SC-005 of the spec hold at both widths; zero console errors; combat-regex smoke
  gate unaffected (no new UI words from that list).