# Phase 0 — Research: Responsive UI Redesign

All `NEEDS CLARIFICATION` from Technical Context are resolved here. Each decision is grounded in the actual codebase (paths cited) and the constitution. Format: **Decision / Rationale / Alternatives considered**.

---

## R1 — How to render three UI sizes (the core mechanism)

**Decision**: Treat the three sizes as **uniform scales of one shared design surface**. Keep the internal stage fixed at **1280×720** and express the preset as a **scale ceiling**: generalize the existing pure helper

```text
fitScale(w, h)              = min(1,            w/1280, h/720)   // today
fitScale(w, h, factor)      = min(factor,       w/1280, h/720)   // this feature
```

with `factor ∈ { 0.75 (Small), 1.0 (Default), 1.25 (Large) }`. The preset's *design dimensions* (960×540 / 1280×720 / 1600×900) equal `1280×factor`/`720×factor`; rendering the 1280×720 surface at base scale `factor` reproduces exactly those dimensions, then the existing fit-to-window `min(…, w/1280, h/720)` scales down further if the window is smaller.

**Rationale**:
- The stage is already internally 1280×720 and every element is sized in `rem`/relative units, scaled as **one unit** by `transform: translate(-50%,-50%) scale(var(--stage-scale))` (`src/ui/styles.css` `.stage`, lines 437–452; effect in `src/ui/App.tsx` lines 68–77). A single multiplier on that transform scales **everything** by one factor — exactly FR-003 ("every element scaled by the same single proportion; no element keeps a fixed pixel size") and FR-004 (uniform, aspect-preserving, no distortion) — **for free**, with **zero** per-element layout edits.
- It is the smallest possible change (Principle X): a one-line generalization of `min(1, …)` → `min(factor, …)`. The default factor `1.0` reproduces today's behavior byte-for-byte, so existing players see no change (FR-009, SC-010) and the existing unit test (`tests/unit/viewport.test.ts`) stays valid.
- `fitScale` has exactly **one caller** (`App.tsx:72`) and `STAGE_WIDTH`/`STAGE_HEIGHT` are used only inside `viewport.ts` and its test (grep confirmed) — generalizing the signature is fully contained.

**Alternatives considered**:
- *Re-dimension the `.stage` box per preset (change `width/height` to 960×540 / 1600×900) and rescale `rem`/root font-size.* Rejected: touches every layout value, risks reflow/rounding drift between sizes, and breaks the "identical composition" guarantee (SC-003). The transform approach keeps one authored layout.
- *CSS `zoom` or a viewport meta trick.* Rejected: `zoom` is non-standard/inconsistent and would fight the existing `transform: scale` centering; no benefit over the one-line factor.
- *A scaling/layout library.* Rejected: ponytail rung 4 — a few lines of native CSS transform already do it; no dependency justified.

---

## R2 — "Everything fits at every size" (US2) is preset-independent

**Decision**: Implement US2 as a **single overflow audit + fixes at the 1280×720 design surface**, not as per-size work. Because all three presets are the *same* surface scaled uniformly, **content that fits at 1280×720 fits at 960×540 and 1600×900** (they are geometrically identical, just smaller/larger). The audit covers the four screens (Mine/Inventory/Equipment/Market) and the Settings overlay at the design surface; fixes there satisfy FR-011/012/013 and SC-002 at all three sizes.

**Rationale**: The spec frames US2 as "adding new sizes risks introducing overflow." The chosen architecture (R1) **eliminates that risk by construction** — presets do not change the internal layout, so they cannot introduce *new* clipping. The genuine fit work is pre-existing density at the surface: feature 014's plan already fixed a `MineScreen` overflow that "cuts off the Depleted button," and the Equipment screen renders the full pickaxe ladder (`ToolPanel` maps `content.pickaxes` wholesale — a real vertical-overflow candidate). Those are surface-level fixes, validated once.

**Alternatives considered**: *Per-size media-query layouts.* Rejected: directly violates SC-003 (identical composition at every size) and the feature-008 decision to **not** key layout off window/viewport size (the stage scales, the layout does not reflow). Per-size CSS would reintroduce exactly the reflow feature 008 removed.

---

## R3 — Persisting the selected size

**Decision**: Store the preset id (`"small" | "default" | "large"`) under a **separate `localStorage` key `infinity-tower/ui-size`**, read at startup, written on change. It is **not** part of the gameplay save. Missing/invalid → fall back to `"default"`.

**Rationale**:
- Spec §Assumptions and FR-008/009/010 require a local display preference *outside* the gameplay save, so no save-schema migration (Constitution V is N/A). The existing save lives under `infinity-tower/save` (`src/engine/save/schema.ts:27`); using the `infinity-tower/ui-size` sibling key matches the namespace and keeps `engine/save/*` untouched.
- Read/parse/validate is trivial and pure-ish (a single `localStorage.getItem` + membership check). The fallback to `"default"` covers first run (FR-009) and corrupt/legacy values (FR-010).

**Alternatives considered**:
- *Add a field to the versioned save.* Rejected: forces a schema bump + migration for a non-gameplay display toggle, contradicting the spec's "no save-schema change" assumption and Principle X.
- *`sessionStorage` / in-memory.* Rejected: FR-008 requires persistence across reloads and sessions.

---

## R4 — Where the size control lives, and immediacy

**Decision**: Add a **UI-size selector to the existing inline Settings overlay** in `App.tsx` (three options, active one indicated — FR-002). Selection updates a React `uiSize` state (initialized from `localStorage`), writes the preference, and the `--stage-scale` `useLayoutEffect` (which gains `uiSize` as a dependency) recomputes the scale immediately — no reload (FR-005).

**Rationale**:
- Settings is the natural home (spec FR-002 says "in the Settings menu"); the overlay already exists inline in `App.tsx` (lines 169–217) and is the single consumer (Principle X rung 3 — keep it inline until a second consumer appears).
- The **scale itself** is applied via the CSS variable mutated directly (never React state for the scale), so a size change never re-renders gameplay or interrupts it (FR-006, SC-005). Only the *preset selection* is React state, used by the control's active indicator and as the effect's dependency.

**Alternatives considered**: *A separate settings screen / new modal.* Rejected: YAGNI — one more control in the existing overlay is the smallest change; no new component or route warranted.

---

## R5 — Icons and the UX refresh (US3)

**Decision**: Use **inline SVG** icons (stroke-based, currentColor) on the four sidebar entries and each screen's primary action, matching the existing inline gear icon (`App.tsx` lines 145–154). Each icon-only control exposes an accessible name via `aria-label`; icon+label controls keep their visible text. **No** icon font, sprite sheet, or raster asset. This **revisits feature 014's deliberate "text-only labels, no icons"** decision (`src/ui/components/Sidebar.tsx` header comment), which FR-014 now overrides.

**Rationale**:
- Spec §Assumptions mandates "lightweight inline vector art consistent with the existing inline gear icon; no raster assets, sprite sheets, or icon-font dependencies." Inline SVG is already the in-repo pattern and adds no dependency (ponytail rung 4).
- Accessibility is never simplified away (Principle X): `aria-label` on icon-only controls (FR-016, SC-007) and contrast retained (FR-018, SC-008).

**Alternatives considered**: *An icon library / icon font (lucide, FontAwesome).* Rejected: new dependency for art a handful of inline `<svg>` paths cover; conflicts with the sketch aesthetic and the spec's no-dependency assumption.

---

## R6 — The frontend-design (impeccable) gate — what's decided now vs. deferred

**Decision**: This plan settles only the **technical architecture** (R1–R5: scaling mechanism, persistence, control placement, icon technique, accessibility contract). All **binding visual decisions** — the exact icon glyph per nav entry/action, the spacing/density scale, the primary-vs-secondary emphasis treatment, and any hierarchy changes — are **deferred to the `/frontend-design` (impeccable) skill**, which **MUST** run at the start of implementation and whose output is binding (FR-021, Constitution Principle XII). No component or CSS code may be written before that gate clears.

**Rationale**: Principle XII scopes the gate to "what the player sees or interacts with" — icon choice, typography, layout density, hierarchy. Those are precisely the decisions this plan declines to pre-empt; pre-deciding them in the plan would produce unreviewed UI that the gate would have to redo. The architectural choices above are *not* visual-design decisions (they are how scaling/persistence work), so the plan can settle them now. "When in doubt, run the skill first" — recorded as a hard prerequisite, not advisory.

**Alternatives considered**: *Specify the full icon set + spacing scale in this plan.* Rejected: violates Principle XII (would be writing binding UI design before the gate) and pre-commits decisions the skill is mandated to own.

---

## R7 — Testing strategy under jsdom

**Decision**: Unit-test the **pure** parts — parameterized `fitScale` (each preset factor; fit-to-window when the window is smaller than the preset; `min` ceiling behavior) and the preference **parse/validate/fallback** (valid ids, missing key, unknown/legacy value → `"default"`). Keep the existing `.stage`-wrapper smoke assertion green. Validate **visual fit, immediacy, persistence, icons, and no-regression manually** per `quickstart.md`, because jsdom has no layout engine (it cannot measure overflow or `transform: scale`) — the same boundary feature 008 documented.

**Rationale**: Mirrors the existing split (`tests/unit/viewport.test.ts` for pure math; `tests/smoke/app.test.tsx` for structure). Non-trivial logic gets its smallest runnable check (Principle X/IV); pixel fit is inherently a rendered-DOM concern out of jsdom's reach.

**Alternatives considered**: *Add a headless-browser/visual-regression harness.* Rejected for this slice: heavy new tooling for a manual checklist that the quickstart covers; revisit only if size-fit regressions recur.

---

## Resolved unknowns summary

| Unknown | Resolution |
|---|---|
| How to scale every element by one proportion | One internal 1280×720 surface; preset = scale-ceiling multiplier on the existing transform (R1) |
| Does adding sizes risk new overflow? | No — presets are the same surface scaled; US2 = one surface-level audit (R2) |
| Where/how to persist the size | Separate `infinity-tower/ui-size` localStorage key; default fallback; no save migration (R3) |
| Where the control lives / immediacy | Existing inline Settings overlay; CSS-var recompute, no reload (R4) |
| Icon technique | Inline SVG, no deps, accessible names; overrides 014 text-only (R5) |
| Visual specifics (glyphs, spacing, emphasis) | **Deferred to the mandatory `/frontend-design` gate** (R6) |
| Test approach | Pure unit tests + manual fit/visual validation (jsdom has no layout) (R7) |

**No `NEEDS CLARIFICATION` remain.** Proceed to Phase 1.
