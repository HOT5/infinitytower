# 072 — Redesign Research 2: centred village + Stardew-style workers

Date: 2026-12-24. Branch surveyed: `HOT5/070-full-cleanup`.
Inputs: `specs/072-redesign/research.md` (§3 Direction A, §7 grid/walkers),
`specs/072-redesign/prototypes/a-control-room.html`, `src/lib/viewport.ts`
(fixed 1280×720 stage), `package.json` (React 18 + Vite 5, no Tailwind,
no canvas/physics deps), `src/ui/styles.css` (existing keyframes:
`forge-breathe`, `mine-swing-anim`, `float-pop`).

**Owner changes vs research.md §7 — these supersede it:**

1. Village 16×16 grid moves to the **centre** of the screen; helper
   panels go on **both sides** (not right column only).
2. Workers animate in **Stardew Valley style**: charming tile-based
   movement, bobbing/walking feel.
3. Owner question: does this need a game engine (Unity) or HTML/CSS
   (+ Tailwind?) — answered in §4: **no engine; web stack suffices.**

No code, prototype, or branch changes were made in this step.

---

## 1. Layout — village in the centre, helpers both sides

### Budget inside the fixed 1280×720 stage

| Piece | Size | Source |
|---|---|---|
| Top bar | 52px | prototype `a-control-room.html:8`, current `App.tsx` |
| Main area | 720 − 52 = **668px** tall | `viewport.ts:19-20` (`STAGE_HEIGHT = 720`) |
| Main padding + gaps | 12px + 12px | prototype `.main` |
| Usable main height | **644px** | 668 − 24 |

A 16×16 grid wants to be **square** (Stardew tiles read as squares;
stretching cells to fill a rectangle is what makes the prototype's
right-column grid look like a spreadsheet). Square options:

| Cell size | Grid square | Fits 644px usable height? | Side columns left |
|---|---|---|---|
| 40px | 640px | Yes — 4px slack | 1280 − 24 (pad) − 640 − 24 (gaps) = **592px** |
| 36px | 576px | Yes, with breathing room | 656px |
| 32px | 512px | Yes, but wastes the centre | 720px |

**Recommended: 40px cells, 640px square, full-height main.** This is
only possible if the prototype's separate bottom research rail (128px)
is dropped — research moves into the side columns as cards. The
prototype's 300px / 1fr / 360px split with a bottom rail cannot host a
640px square; the new requirement changes the geometry, so the
geometry changes.

### ASCII sketch (1280×720, full-height main)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ TOP BAR 52px — brand ⛏ Infinity Miner │ Coal │ Science │ Power made/s  │
├────────────┬──────────────────────────────────┬─────────────────────────┤
│ LEFT 296px │         CENTRE 640px             │ RIGHT 296px             │
│            │                                  │                         │
│ Generators │   ┌──────────────────────────┐   │ Labs                     │
│   card     │   │  16 × 16 VILLAGE GRID    │   │   card                   │
│            │   │  40px cells, 640px sq.   │   │                         │
│ Drills     │   │                          │   │ Power split             │
│   card     │   │  houses (lit/unlit),     │   │   (slider) card         │
│            │   │  shaft entrance, paths,  │   │                         │
│ Power      │   │  walking worker sprites  │   │ Research rail           │
│ split card │   └──────────────────────────┘   │   (sequence cards)      │
│            │                                  │                         │
│ (stack,    │   header: lit houses / next     │ Village status /         │
│  vertical) │   threshold / era goal          │ era-goal card           │
├────────────┴──────────────────────────────────┴─────────────────────────┤
│ (no bottom rail — research lives in the right column)                    │
└──────────────────────────────────────────────────────────────────────────┘
   12px padding · 12px gaps · main height 668px (644px usable)
```

Side columns: `296px` each (1280 − 24 pad − 640 centre − 24 gaps = 592,
split evenly). Cards stack vertically with 12px gaps, matching the
prototype's `.plant` rhythm. Left = production (Generators, Drills,
Power split). Right = consumption + progress (Labs, Research sequence,
Village status / era goal). This keeps the fuel → power → consumers
reading top-down per column and puts both helper panels at the same
distance from the village they serve.

### What this changes vs research.md §3/§7

- Centre is no longer the Mine button. The Mine button / float pops
  must move: **recommend** keeping it as a card in the left column
  (below Drills) or as a slim action bar directly under the top bar —
  decide in plan; the village owns the centre now. Starved banner
  stays above the button wherever it lands.
- Village header (next threshold / fully lit / era goal) becomes a
  thin strip above or below the grid inside the centre column, not a
  separate right-column card.
- Shaft anchor: bottom-right cell of the grid (prototype used cell
  255); paths run row-major from settlements to the shaft. Unchanged
  from §7, just now drawn on a larger, square canvas.

---

## 2. Animation — Stardew-style tile walking in the web stack

### What "Stardew style" actually requires

1. **Tile-stepping**: the walker moves one tile at a time, pausing
   briefly per tile (not gliding smoothly) — the charm is the
   discrete steps.
2. **Walk cycle**: 2–4 sprite frames per direction (left/right/front/
   back), swapping at ~6–8 fps (one frame every 125–165ms).
3. **Bob**: slight vertical bob on each step (translateY ±1–2px at
   40px cell scale, or a crouch/lean frame), plus a tiny idle
   breathing frame when paused.
4. **Direction awareness**: sprite faces travel direction; horizontal
   travel flips the sprite (scaleX(-1)) rather than needing a
   separate left set.
5. **Pause at destination**: arrival at the shaft → idle frame for a
   beat (digging bob in place, cheap to add), then walk back.

None of this needs physics, collision, or a game loop. It is a
**presentational animation over counts the store already exposes**
(`drillsRunning` / `labsRunning` — same derivation as research.md §7).
Workers do not change game state; they illustrate it.

### Option A — CSS/DOM (recommended)

- **Position**: absolutely-positioned worker element inside the grid
  wrapper. Movement along the precomputed Manhattan path uses CSS
  Motion Path (`offset-path: path('M…')` + animated
  `offset-distance: 0% → 100%`). The path is computed once per
  walker from settlement cell → shaft cell (deterministic, pure).
  Tile-stepping feel: animate `offset-distance` with a stepped
  easing (`steps()` on a wrapping keyframe, or keyframes at each
  tile boundary with equal time per tile and a short hold).
- **Sprite**: inner element swaps frames with a second keyframe using
  `steps(4)` stepping `background-position` over a small sprite
  sheet (4 frames × 2 directions: side + front = 8 frames total).
  Bob is a third, nested keyframe: `translateY(0 → -2px → 0)` at
  the step cadence.
- **Direction**: `transform: scaleX(-1)` on the sprite when the
  dominant axis of the current segment is leftward; front frame for
  vertical segments. Segment changes are handled by splitting the
  path into per-segment keyframes — or, cheaper, accept the side
  sprite for all horizontal runs and the front sprite for vertical
  runs, switching via a `data-dir` attribute set by the same pure
  path computation (no animation loop).
- **Stagger**: each walker gets a fixed `animation-delay` offset
  (prototype already does this: `d1/d2/d3` delays 1.5s/3s/4.5s).
- **Reduced motion**: existing `prefers-reduced-motion` block
  collapses all keyframes; workers render statically at the shaft.
- **Cost**: ~3 keyframes + one pure path helper. No JS tick, no
  rAF, no new dependency. React re-renders only when counts change.

### Option B — Canvas 2D overlay

- One `<canvas>` overlaying the grid; a `requestAnimationFrame` loop
  advances a tiny presentational state machine (position, facing,
  frame index, pause timers), drawing sprite frames from an
  `Image` sprite sheet.
- **Pros**: exact tile-step timing, per-walker pause/queue, easy to
  add carry/queue-at-door behaviour later, pixel-perfect bob.
- **Cons**: more code (loop + state machine + draw code), workers
  leave the DOM (no `aria`/focus, harder to test, harder to style
  with the rest of the UI), and the fixed-stage scaling means the
  canvas must track the same scale factor as the DOM stage.
  Premature: the current feature only needs "walk to shaft, walk
  back" — the state machine is exactly the thing Option A avoids.

### Verdict

**Option A (CSS/DOM) now; Option B only if a future feature makes
workers *do* things** (carry coal, queue at doors, block paths).
CSS Motion Path + `steps()` keyframes reproduce the Stardew read —
discrete tile steps, frame swaps, bob — with zero runtime loop.
This matches research.md §7's "pure CSS keyframes, no JS animation
loop" direction, upgraded with `offset-path` for real path turns
instead of the prototype's single diagonal `translate()`.

Sprite source: reuse the existing brand-mark pickaxe path as the
base silhouette (as §7 proposed) — hand-drawn 2–3 frames per
direction in the Charcoal Forge palette, no external art dependency.

---

## 3. Tailwind vs plain CSS for this project

| | Plain CSS (current) | Tailwind |
|---|---|---|
| Present state | `src/ui/styles.css` (~3,934 lines, token-based Charcoal Forge, existing keyframes) | Not installed; no config, no PostCSS step |
| Fit for fixed 1280×720 stage | Direct: px grid, 640px square, keyframes live next to their components | Utility classes fight pixel-exact grids; keyframes/animation still need custom CSS anyway |
| Cost to adopt | None | New build step + dependency + re-skinning every panel; dual styling systems during transition |
| What it would add | — | Faster ad-hoc spacing tweaks; not needed — spacing already has a 4px rhythm and tokens |

**Recommendation: plain CSS, keep the token system.** Tailwind adds
build complexity for a fixed-stage game UI whose layout is a
hand-computed grid, not responsive marketing pages. The animation
work is keyframes either way. If a future screen needs rapid
utility-class iteration, revisit then — not as part of this feature.

---

## 4. Tech verdict — no Unity, web stack suffices

**No game engine is needed.** Reasons:

1. **The game is an idle sim, not a game.** The engine is a pure
   deterministic resolver (`src/engine/mining/resolver.ts`); the
   UI is a read-only presentation over store counts. Workers are
   decorative illustration of state that already exists — there is
   no gameplay simulation to run in an engine.
2. **The animation is presentational.** CSS keyframes + Motion Path
   (Option A) reproduce Stardew's tile-stepping read without a
   loop, physics, or collision. A browser is the cheapest engine
   for this.
3. **Unity would cost more than it buys.** Re-platforming means
   rebuilding the deterministic engine, Decimal handling, and
   versioned save/migrations (v20) in C#, losing the GitHub Pages
   web build (WebGL output is large, slower to load, and awkward
   for an idle game people leave open). All for animation the web
   already does.
4. **The stack is already proven for this.** React 18 + Vite 5,
   fixed-stage scaling (`src/lib/viewport.ts`), existing keyframes,
   `prefers-reduced-motion` support — the redesign is a layout and
   CSS change, not a technology change.

**Exact recommendation:** React 18 + Vite, plain CSS with the
existing Charcoal Forge tokens, DOM workers animated by CSS
keyframes + `offset-path`, sprite sheet as CSS `background-position`
steps. No new dependencies. No Tailwind. No canvas (yet). No Unity.

---

## 5. Open questions for the plan phase

1. **Mine button home**: with the village in the centre, does the
   Mine button go in the left column (below Drills), a slim bar
   under the top bar, or stay as a floating action on the grid's
   shaft cell? (Recommendation: left column, below Drills.)
2. **Walker identity**: drills only, labs only, or both? (Carried
   over from research.md §7 Q1; proposed: both — pickaxe sprite for
   drills, flask/gear for labs. Cap visible walkers at 6.)
3. **Pause at the shaft**: idle/digging bob in place for a beat
   before returning? Cheap in Option A (hold at 100% of
   `offset-distance`); decide in plan.
4. **Cell layout**: row-major fill vs authored per-milestone layout?
   (Proposed: row-major, shaft anchored bottom-right — revisit if
   it reads as a parking lot. 40px cells give room for authored
   shapes if the plan wants them.)
5. **Side column split**: left = Generators/Drills/split, right =
   Labs/Research/Village status (as sketched above) — confirm, or
   mirror (Labs left, production right)?
6. **Sprite art**: hand-drawn frames in-code (SVG/CSS) vs a small
   generated sprite sheet asset? Either fits Option A; pick in plan.
7. **Starved banner location** follows Q1 — confirm it sits above
   the Mine button wherever it lands.

---

## 6. What was NOT done

- No source, prototype, or branch changes. Only this file was
  written. Next SDD step (specify → plan → tasks) is for the
  coordinator/owner to start — not started here.
