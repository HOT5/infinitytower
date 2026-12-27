# Phase 0 Research: Forest Riverbank Fidelity

All unknowns resolved from live source on `HOT5/142-riverbank-fidelity` (base 83574be). No NEEDS CLARIFICATION remains.

## D1 — Flint spot: where "loose stones along the path" lives on the canvas

**Decision**: a small resting cluster of three flint shards on the sandy footpath at scene coordinates **(90, 163)**, drawn in `forestRiverbankArt.ts` beside the other button-driven responses.

**Rationale**: `buildTerrain` (forestSceneArt.ts:540–542) paints a winding footpath band `|y − (168 + 9·sin(x/24))| < 9` on land only (`|x − riverY(y)| > 55`). At x = 90 the path centerline is y ≈ 162.8, and the spot is ~129 px from the river centerline (riverY(163) ≈ 219) — solidly on land, clear of the water contract 140, the dirt patch (32, 228, radius ~24), the clay patch (~151, 219), and the hero cedar trunk (132, 171). The terrain already scatters gray rocks (`#798472` body, `#a7ac83` highlight, `#17242788` shadow, forestSceneArt.ts:557–575), so the cluster reuses an existing drawing vocabulary at ~60% scale in flint-dark tones (`#303e47` body shared with the gravel stones, `#a7ac83` highlight). The flint row's detail text ("Loose stones along the path", SteamMvpScreen.tsx:897) becomes literally true in-scene, and the resting pose matches the riverbank responses' always-drawn resting tools (`paintRiverbankTool` with `elapsed === null`).

**Alternatives considered**:
- *Vignette-only (no resting art, stones appear on press)*: smaller diff, but reads as a floating effect rather than picking up the row's promised loose stones, and diverges from the riverbank rest-pose parity FR-007 demands ("consistent in style"). Rejected.
- *Right-bank path spot (~279, 166)*: occupied by the baked stump/log art (buildTerrain:583–588). Rejected.

## D2 — Flint animation mechanism and timing

**Decision**: reuse the riverbank animation window verbatim — `RIVERBANK_DURATION` (0.6 s) and `RIVERBANK_STILL` (0.35 s) from forestRiverbankArt.ts, a timestamp ref (`flintRef`), and the same reduced-motion branch (`reducedRef.current ? RIVERBANK_STILL : age`). Motion: shards hop with a small staggered sine lift (~7 px) and 2–3 `paint.box` dust clods scatter from the same origin, mirroring `paintRiverbankImpact`'s crumb pattern; the gather itself stays the unchanged vein dispatch.

**Rationale**: FR-007 pins duration parity ("about 0.6 s, like the 141 riverbank responses") and FR-008 pins the reduced-motion contract; reusing the constants and the age-vs-duration pattern is the shortest correct implementation. The pop is pure draw-time math off `timeRef` — no engine, no RNG (the scene's existing rAF clock is UI-layer, same as 138/141).

**Alternatives considered**: routing flint through `burst()` particles — `burst` hardcodes bark/cedar colors (forestSceneArt.ts:482) and would need a new particle type; `paint.box` clods match the riverbank impacts exactly. Rejected.

## D3 — Where the four riverbank buttons live

**Decision**: four more `VeinRow`s appended in the Forest panel's `#forest-actions` block, rendered through the existing `renderVeinRow` with `primary: true` — the same large two-column button grid as "Cut wood" / "Gather flint" (`.forest-gather` CSS, styles.css:1166–1170). Order per FR-003: Fill up bucket, Dig clay, Dig gravel, Dig dirt.

**Rationale**: FR-003 requires the buttons "placed outside the scene canvas alongside the existing 'Cut wood' and 'Gather flint' controls, styled consistently with the existing action buttons". Reusing `renderVeinRow` gives visible focus rings, the `aria-disabled` locked look (`.button[aria-disabled="true"]`, styles.css:1087), the reason-text slot, and keyboard activation for free — zero new CSS beyond deleting the hotspot block. A bespoke button row was rejected as duplicated styling for no gain.

**Alternatives considered**: plain `.button` row in a controls div — diverges from the panel's established row grammar. Rejected.

## D4 — Water locked state and announcement wording

**Decision**: the water row's visible `reason` (pre-bronze) is `describeBlocker(riverWater.blocker)` — which resolves to **"Alloy bronze to unlock this."** (the blocker's `jump.controlId` is `recipe-alloy-bronze`, so the `LOCKED_TEXT` lookup at SteamMvpScreen.tsx:79 hits instead of falling through to the `Requires ${gateLabel}.` fallback — this is the same existing string the Power tab "Draw water" row already shows for the same action, verified in the running build). The press handler calls the existing `onActionClick`, whose blocker branch already announces exactly that string. The panel's explanatory paragraph — including the existing bronze sentence `#forest-water-requirement` — is untouched (FR-010).

**Rationale**: FR-006 requires the locked state to show "the prerequisite explanation" and the press to "announce the prerequisite"; using the selector's own blocker text makes the visible reason and the announcement one shared vocabulary with zero new strings, and preserves today's exact announcement behavior.

**Alternatives considered**: duplicating the full panel sentence ("Use the river bucket to collect water after alloying bronze.") as the button reason — same words on screen twice, and the sentence describes the scene spot, not the gate. Rejected.

## D5 — Button press handler and animation trigger wiring

**Decision**: port the existing `onGather` closure (SteamMvpScreen.tsx:1002–1012) verbatim into a named handler `onRiverbankPress(resource)` used by the four rows: resolve the action via `allTabAction`, snapshot inventory, `onActionClick(action)`, diff the gain, announce `Dug N clay.` / `Collected N water.` (current wording, FR-004), and on gain > 0 call the scene handle. `ForestSceneHandle` grows one method `pulse(key: SceneAnimKey)` (`SceneAnimKey = RiverbankAction | "flint"`) that stamps the animation timestamp; `ForestScene` loses its `waterLocked` / `onGather` props and its hotspot button block. Flint wiring is one line in `onVeinGather` beside the existing `fell()` call (sourceId === "forest-flint"), unconditional like wood — the flint row has no reason/complete state, so a press is always an activation.

**Rationale**: the closure already implements FR-004/FR-005 semantics (exactly-one activation, gain-diff announcement, independent rapid responses); moving it out of the JSX prop is the minimal re-home. The handle method keeps all animation state inside the scene component, mirroring `fell()`.

**Alternatives considered**: keeping the callback-prop pattern with buttons rendered inside ForestScene — violates FR-001/FR-003 (controls outside the canvas). Rejected.

## D6 — Test observability for the flint response

**Decision**: `pulse("flint")` bumps a `data-forest-flint` counter attribute on the canvas, following the `data-forest-falling` / `data-forest-falls` precedent (ForestScene.tsx:106, 259). Unit tests assert the counter increments per successful flint press; riverbank responses keep their 141 verification posture (Playwright/pixel checks), and the flint painter gets one stubKit determinism check in `forestScene.test.ts` per the existing painter-test pattern.

**Rationale**: canvas animation is invisible to jsdom; the codebase already solved this with data attributes. No new test infrastructure.

**Alternatives considered**: exposing animation state through React state — rerenders the scene per press for no consumer. Rejected.

## D7 — Test sweep scope (recurring CI-breakage class)

**Decision**: grep-verified — **no unit test encodes the hotspot buttons** (no test references "Collect water", "Collect gravel", `forest-water`/`forest-clay`/`forest-gravel`/`forest-dirt` DOM ids, or `.riverbank-action`). `tests/unit/content/steam-content.test.ts:117–119` asserts the `forest-clay`/`forest-gravel`/`forest-dirt` **content source ids**, which are unchanged. The display-only canvas test (SteamMvpScreen.test.tsx:230) and the combat-word smoke gate (app.test.tsx:49) keep passing and are extended, not rewritten. New DOM assertions are appended to the existing "Steam MVP shell — forest scene" describe.

**Rationale**: owner rule requires sweeping tests that encode old mechanics; the sweep found none beyond assertions that must keep passing.

**Alternatives considered**: none needed.

## D8 — designs/ folder handling

**Decision**: `designs/` stays untouched (owner rule: read-only reference). The spec's regeneration convention (Assumptions: "if implementation changes a shared art module, the preview is regenerated") is superseded by the owner's read-only rule for this feature; the preview simply lacks the flint response, which the spec's Scope Boundary already declares out of scope ("designs/forest-riverbank.html is not a target of this feature").

**Rationale**: two owner rules conflict; the task brief's "designs/ folder is read-only reference" is the later, explicit instruction and wins. Noted in the plan so the implement step does not regenerate.

**Alternatives considered**: regenerating the preview — writes into a read-only folder. Rejected.

## D9 — RIVERBANK label field

**Decision**: drop the now-dead `label` field from the `RIVERBANK` entries in forestRiverbankArt.ts (it existed only for the hotspot `aria-label`s); button label strings are authored with the rows in SteamMvpScreen.tsx. `RIVERBANK` keeps `x`/`y` (art coordinates), and `RIVERBANK_ACTIONS` is unchanged.

**Rationale**: FR-002 removes the hotspots and their dedicated styling; leaving dead label data behind is the kind of residue the sweep rule targets. `RiverbankAction` type derives from the keys, unaffected.