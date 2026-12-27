# Contract: Mine-Row Feedback (post-175)

Updates the Mine-row UI contract from spec 158 (`specs/158-mine-depth-marks/contracts/vein-row.md`).
Behavioral contract for `VeinDepthRow` + `SteamMvpScreen.onVeinRowAction`. Exact block-reason
wording and the depleted-layer note restructure are finalized at the `/frontend-design`
gate (Principle XII) before implementation.

## Removed strings (FR-006/007/008) — must appear 0 times in the Mine UI

| String | Location today | After |
|--------|----------------|-------|
| `"Layer depleted."` | `VeinDepthRow.noteFor` depleted branch | removed; depletion shown by `"Depleted"` block-count + depth-mark depleted state |
| `" · equipped"` suffix | `SteamMvpScreen` tool-state (`<small id="tool-state">`) | pickaxe name only (or `"Bare hands"` when none) |
| `"You mine the <Mix> vein."` | `onVeinRowAction` success announce | removed; success gives no text feedback |

## Depletion communication (unchanged channels)

- Block-count text (`blocksText`): `"N blocks left"` or `"Depleted"`.
- Depth marks: `data-depleted`, aria `"depleted"` part, muted color.
- A non-mineable layer's Mine button stays `aria-disabled` (no false affordance). The
  exact `noteFor` restructure so a previewed passed-through layer neither shows a
  misleading note nor enables mining the active layer is a design decision for the gate.

## Block-reason feedback (FR-004/005) — `onVeinRowAction`

Read `transition.blockReason` from `dispatchVein({ kind: "mineVein", cellIndex })`:

| `blockReason` | Behavior |
|---------------|----------|
| `"tool-gap"` | Show an honest block message (drawn ore too hard for the equipped pickaxe) in the row's result slot **and** announce it to the live region. **Never** announce/show success. Remainders/depth/stock unchanged (engine returns state untouched). |
| cell no longer `identified` (depleted/respawn) | announce `"<Mix> vein depleted."` to `"veins"` (existing). |
| success (`blockReason === null`, still identified) | **no** text feedback. Move the message owner to the clicked row with empty text so any stale block message on another row clears (R5). |

`veinActionResult` filter must be broadened from `message.text.startsWith("You mine")` to
"any message owned by this row", so the block-reason message is visible to sighted
players (not only announced). Empty text renders nothing (slot reserved, no jump).

## Layout (FR-009)

- The row's note/result `<p>` keeps a stable footprint across states (no clipped text, no
  overlap, no height jump between mineable / blocked / depleted) at **1116px** and
  **390px**. If removing the success text collapses the empty slot, reserve its height
  (e.g. min-height on the result paragraph) so rows do not jiggle.

## Test surface (FR-011b)

- A tool-gap-blocked `mineVein` transition yields a block message and leaves
  `remainders`, `layerIndex`, `identified`, and `stock` unchanged.
- A successful `mineVein` yields no success text and clears a previously-set block
  message on a different row.
- The three removed strings are absent from the rendered Mine UI.