# UI Contract: Forest Riverbank Fidelity

Binding strings and DOM surface for the implement step. Anything not listed here keeps its current behavior.

## Button labels (owner enumeration — FR-003)

| Control | Label (verb text on the button) |
|---|---|
| Water | `Fill up bucket` |
| Clay | `Dig clay` |
| Gravel | `Dig gravel` |
| Dirt | `Dig dirt` |

> **Superseded by 148**: the water button label now reads `Fill bucket`. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

Unchanged neighbors: `Cut wood`, `Gather flint`. Panel order in `#forest-actions`: Cut wood, Gather flint, Fill up bucket, Dig clay, Dig gravel, Dig dirt.

> **Superseded by 148**: `#forest-actions` is now a grouped compact panel — "Forest edge" (Cut wood, Gather flint, Dig dirt), then "Riverbank" (Dig clay, Dig gravel, Fill bucket); rows render as compact action rows without a tool stamp (stamps render on Inventory rows only). Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

## Announcements (current wording preserved — FR-004/FR-006/FR-007)

| Event | Announcement text |
|---|---|
| Dig clay / dig gravel / dig dirt success | `Dug 1 clay.` / `Collected 1 gravel.` / `Dug 1 dirt.` (verb: "Dug" for clay+dirt, "Collected" otherwise; amount is the gain diff) |
| Fill up bucket success (post-bronze) | `Collected 5 water.` |
| Fill up bucket pre-bronze | `Alloy bronze to unlock this.` (existing `describeBlocker` output; no dispatch, no animation) |
| Gather flint | `Gather flint accepted.` — unchanged |
| Cut wood | `Cut wood accepted.` — unchanged |

> **Superseded by 148**: the water events above name a button that now reads `Fill bucket`. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

## DOM surface

- `#forest-actions` contains exactly six action buttons on the Forest tab: `#vein-gather-wood`, `#vein-gather-flint`, `#forest-water`, `#forest-clay`, `#forest-gravel`, `#forest-dirt`.
- The four riverbank buttons are `<button type="button">` with visible text labels, keyboard-focusable with the existing focus ring, activatable with Enter/Space (FR-009).
- Pre-bronze, `#forest-water` carries `aria-disabled="true"` and a visible reason line reading `Alloy bronze to unlock this.`; it stays clickable and announces the prerequisite (FR-006).
- `.forest-scene` (the canvas wrapper) contains **zero interactive elements** — no buttons, no links, no tabindex elements (FR-001/SC-002). The `#forest-scene` canvas keeps `aria-hidden="true"`, `width="500"`, `height="500"` (137).
- `#forest-water-requirement` (panel sentence "Use the river bucket to collect water after alloying bronze.") remains in the panel copy (FR-010).
  - **Superseded by 148**: the sentence was removed from the panel copy in the 148 Forged Iron pass; the panel no longer carries `#forest-water-requirement`. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.
- Canvas animation observable: `data-forest-flint` counter attribute increments once per successful flint press (test hook, research D6). `data-forest-falling` / `data-forest-falls` behavior unchanged (138).

## Preserved contracts (no regression — FR-010)

- **118**: six-tab Forest-first UI, 65/35 split, persistent scene column — panel layout untouched.
- **136**: square scene surface at 1440/959/470/365 — zero CSS geometry changes; the only CSS diff deletes `.riverbank-action` rules.
- **137**: 500×500 square canvases, mirrored-tile extension — canvas attributes and offsets (`SCENE_LEFT` 36, `SCENE_TOP` 116) unchanged.
- **138**: multi-direction tree fall + direction readout — fall code untouched.
- **140**: single downstream water current — `drawWater` untouched; the flint spot sits ~129 px from the river centerline, on land.
- Power tab `Draw water` row (`#gather-spring-water`) — untouched; the Forest button dispatches the same `gather-spring-water` command (FR-004/FR-006).

## Owner rules (enforced in review)

- Zero code comments in the diff (overrides the `ponytail:` comment habit — same precedent as 137).
- npm only; no new dependencies; no engine/content/save edits.
- `designs/` untouched (read-only reference; research D8).
- Tests run in CI only; local gates: `npm run typecheck`, `npm run lint`, `npm run build` (+ named test files only if explicitly requested).