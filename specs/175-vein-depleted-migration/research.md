# Phase 0 Research: Vein Depleted Migration

All Technical Context unknowns were resolved during investigation (systematic-debugging
Phases 1–3). No `[NEEDS CLARIFICATION]` items remain. This file records the root-cause
trace and the decisions that shape the plan.

## R1 — Root cause of "a vein can spawn already depleted"

**Decision:** The defect is a **save-load / budget-scaling interaction**, not a defect in
vein generation or the mining loop.

**Trace (evidence):**
- `layerBlockBudget(mix) = 5 * (ceil(mix.size / 8) + mix.density)` (`src/content/veins.ts`).
  Commit `335d330` ("156 Vein block budgets x5", merged to `origin/main`) multiplied the
  per-layer total by 5 — old totals ≈12–44/layer became ≈60–220/layer.
- `freshCell` builds remainders from the **current** `layerBlockBudget`, so newly
  generated veins are healthy. `generateVeinField` / `respawnVein` both route through
  `freshCell`.
- `deserializeVeinCell` (`src/engine/save/schema.ts`) validates a stored cell
  (mixId, layerIndex 0–3, non-negative remainders, progress ≤ threshold, identified
  boolean) but performs **no reconciliation against the current budget**. Spec 156
  explicitly chose "cells loaded from an existing save keep their stored remainders
  unchanged (no retroactive refill)" (FR-003).
- Net effect: a save written **before** `335d330` loads veins whose stored remainders are
  in old units (≈12–44/layer). Against the current budget those read as nearly empty;
  the active layer can show a handful of blocks and deeper/passed layers flag "depleted"
  → the player perceives a vein that "spawned already depleted."

**Engine proven clean (counter-evidence to a generation bug):** a 20k-command random
session (`tests/unit/vein/simulation.test.ts`, kept as a regression check) asserts the
active layer never sits at 0, layers ≥ active > 0, identified ⇒ progress ≥ threshold,
respawns are always fresh, and serialize/deserialize round-trips are lossless. A fresh
game playtest spawns healthy veins (45 blocks). The symptom reproduces **only** via a
pre-x5 save.

**Alternatives considered:**
- *Reconcile budgets inside `deserializeVeinCell` on every load* — rejected: would refill
  on every autosave/load, erasing legitimate mining progress forever (violates VII and
  the "refill once" intent).
- *Rescale remainders proportionally (old→new ratio)* — rejected: the old→new mapping is
  not a single ratio (budget depends on each mix's size/density), and partial rescale
  leaves veins arbitrarily under-filled. The owner directed a clean refill to the current
  budget, not a proportional rescale.
- *Detect pre-x5 vs post-x5 saves* — rejected: the stored envelope carries no budget-scale
  marker, so they are indistinguishable. Refilling all v2 cells once is the simplest
  consistent behavior (see R3).

## R2 — Secondary bug: false success on a tool-gap-blocked strike

**Decision:** Fix in the UI action handler by reading `transition.blockReason`.

**Trace:** `breakBlock` (`src/engine/vein.ts`) returns
`{ state: { ...state, rng }, blockReason: "tool-gap" }` unchanged when the drawn ore's
level exceeds the equipped pickaxe (and not identifying). `applyVeinCommand` →
`mineVein` returns that transition. `onVeinRowAction`
(`src/ui/screens/SteamMvpScreen.tsx`) destructures only `{ state: next }` and, seeing the
cell still `identified`, announces "You mine the <Mix> vein." — a false success while
remainders never move. Reproduced live: a Diamond vein (graphite draw level 2 vs flint
pickaxe level 1, ~7/8 of draws) stalled 10/12 clicks behind "success" messages.

**Note:** the row's own gate (`layerRequiredLevel` = min level over the layer's draw
entries) can pass while an individual higher-level draw is still blocked — so the
engine block is per-block and the UI must surface it rather than infer it.

## R3 — Migration scope: refill all v2 cells (owner-directed)

**Decision:** The v2→v3 migration refills **every** v2 save's reachable layers, preserving
everything else.

**Rationale:** v2 saves cannot be distinguished as pre- or post-x5 (no scale marker). The
owner explicitly directed: "ship the one-time v2-to-v3 migration that refills old
remainders to the current budget, preserving depth, identification, and stock." A
post-x5 save therefore receives a one-time, harmless re-grant of already-mined blocks on
reachable layers; a pre-x5 save is repaired. Refill happens exactly once (v2→v3); v3
loads never refill (FR-003).

**Refill rule:** for each cell, layers `< layerIndex` keep their stored remainder
(passed-through, normally 0); layers `>= layerIndex` are set to
`d(layerBlockBudget(mix))`. `layerIndex`, `identified`, `discoveredProgress`, `rng`,
`stock`, `pickaxesOwned`, and `characterCell` are preserved verbatim.

## R4 — Block-reason message copy

**Decision:** Surface a short, honest message on a tool-gap-blocked strike. There is no
existing "too hard/soft" copy in the codebase; the established vein gap voice is
"Requires a level-N pickaxe." (`VeinDepthRow`). The block-reason message will be terse and
pickaxe-referencing (e.g. "Too hard for your pickaxe.") to match that voice. Exact wording
is finalized at the `/frontend-design` gate (Principle XII) before implementation.

**Visibility:** the message must be visible to sighted players, not only announced to the
live region. `veinActionResult` currently renders a row result only when
`message.text.startsWith("You mine")`; with the success text removed (US3) that filter
would never match, so it must be broadened to render the block-reason message for the
clicked row.

## R5 — Stale-message guard

**Decision:** A silent success click must not leave the previous row's block-reason text
lingering. The screen keeps a single `message = {owner, text, sequence}` and renders a row
result only when `message.owner === mine-vein-<index>`. Because a successful strike will
no longer announce (US3), the previous row's message would persist. The handler moves the
message owner to the clicked row on success (empty text → empty slot), clearing any stale
text on other rows. Verified against the `announce`/`result`/`message` machinery
(`SteamMvpScreen.tsx` L243–256).

## R6 — "Layer depleted." removal mechanics

**Decision:** Remove the "Layer depleted." note from `VeinDepthRow.noteFor`. Depletion
remains communicated by the existing "Depleted" block-count text (`blocksText`) and the
depth-mark depleted state (`data-depleted` + aria "depleted"). The Mine button's
enabled/disabled state must stay correct after the change — the exact `noteFor`
restructure (so a previewed passed-through layer neither shows a misleading note nor
enables mining) is finalized at the `/frontend-design` gate, since it changes what the row
communicates on interaction.