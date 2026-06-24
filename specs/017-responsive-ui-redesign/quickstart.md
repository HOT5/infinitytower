# Quickstart — Validating Responsive UI Redesign

A runnable validation guide proving the feature end-to-end. Automated checks cover the pure scaling/preference logic; manual checks cover visual fit, immediacy, persistence, and icons (jsdom has no layout engine, so pixel fit and `transform: scale` are validated in a real browser). References: [spec.md](./spec.md), [contracts/viewport-scaling.md](./contracts/viewport-scaling.md), [contracts/ui-controls.md](./contracts/ui-controls.md), [data-model.md](./data-model.md).

> **Prerequisite — Principle XII gate**: the `/frontend-design` (impeccable) skill MUST have been invoked for this feature and its design direction applied before any of the UI under test was implemented (FR-021). Confirm this first; if the gate was skipped, the UI is unreviewed and validation does not count.

---

## Prerequisites

- Node + npm installed; dependencies installed (`npm install`).
- No new dependencies were added (verify `package.json` is unchanged except version/notes).

## Automated checks

```powershell
npm run typecheck   # tsc --noEmit — strict, must be clean
npm run lint        # eslint — must be clean
npm run test        # vitest run — all green, including viewport + smoke
```

Expected:
- `tests/unit/viewport.test.ts` passes, including the **new** cases: parameterized `fitScale` per preset factor (0.75 / 1.0 / 1.25), fit-to-window when the window is smaller than the preset, preset-table integrity (3 × 16:9), and `loadUISize()` fallback (absent → `default`, unknown → `default`).
- `tests/smoke/app.test.tsx` stays green (sidebar entries by accessible name, `.stage` wrapper present, swing/sell/buy round-trip, combat-word gate) — confirming **no regression** (SC-009) and that icons did not break accessible names.

## Run the app

```powershell
npm run dev   # open the shown localhost URL in a desktop browser
```

---

## Manual validation (maps to user stories & success criteria)

### US1 — Choose UI size with proportional scaling (P1)

1. Open **Settings** (gear). Confirm a **UI-size control** with three options — `Small (960×540)`, `Default (1280×720)`, `Large (1600×900)` — with the current size indicated as selected. → FR-002, SC-001
2. Select **Large**. The whole interface re-renders **immediately** (no reload), ~1.25× bigger; sidebar, top bar, panels, buttons, text, icons, and spacing all grow by the **same** proportion; nothing stretched/distorted. → FR-003/004/005, SC-003/004
3. Select **Small**. Interface re-renders ~0.75×; composition is **identical** to the other sizes, just smaller. → FR-003, SC-003
4. Note your credits/ore/inventory/equipment and the market countdown, switch sizes mid-session, and confirm they are **unchanged** — only the rendered size differs. → FR-006, SC-005
5. **Reload** the page. The last-chosen size is still active (no re-selection needed), with no flash of the default first. → FR-008, SC-006

### US2 — Everything fits at every size (P1)

For **each** size (Small, Default, Large), visit all four screens and the Settings overlay and confirm **nothing is clipped, pushed below the fold, or needs scrolling**:

| Surface | Check | Req |
|---|---|---|
| Mine (vein depleted) | Depleted indicator + all vein info fully visible & operable | FR-011/012 |
| Equipment | **Full** pickaxe ladder + every Buy/Equipped control visible without scroll | FR-011/012 |
| Market | Per-channel prices, countdown, and **Sell All** all visible & reachable | FR-011/012 |
| Inventory | All channel rows visible | FR-011 |
| Settings overlay | Export, Import, Reset, Close **and the new UI-size control** all visible | FR-012 |
| Text everywhere | Legible, not truncated, not overlapping | FR-013/018, SC-008 |

6. Shrink the browser window **below** the selected size (e.g. Large on a 800×450 window). The whole stage scales down uniformly to fit; **all** content stays visible (just smaller), no clipping. → FR-007, edge cases. (Because all sizes are one surface scaled, passing at Default strongly predicts the others — but verify all three to satisfy SC-002.)

### US3 — Friendlier UX with icons (P2)

7. Sidebar: each entry (Mine, Inventory, Equipment, Market) shows a **meaningful icon + its label**. → FR-014, SC-007
8. Each screen's primary action (Mine/swing, Sell All, Buy/upgrade) and Settings carry a **recognizable icon** and are visually emphasized over secondary controls. → FR-015
9. Accessibility: inspect any **icon-only** control with the accessibility tree / a screen reader — it exposes an accessible name describing its action. Icon+label controls keep their text name. → FR-016, SC-007
10. Compare to the previous version: every prior screen, control, and piece of information is still present and functional; the hand-drawn **sketch** identity is retained. → FR-017/019, SC-009
11. Rotate to portrait (or emulate): the landscape-only rotate hint shows as before, at every size. → FR-020

### Persistence edge cases

12. In DevTools, set `localStorage['infinity-tower/ui-size']` to a bogus value (e.g. `"huge"`) and reload → the game falls back to **Default** without error. → FR-010
13. Delete the key and reload → **Default** (first-run behavior). Existing players who never open the control see no change. → FR-009, SC-010
14. Confirm `localStorage['infinity-tower/save']` is **unchanged** by any size switch (no new field, no version bump). → Constitution V, spec §Assumptions

---

## Done when

- All automated checks are green and no new dependency was added.
- Every manual check above passes at **all three** sizes (US1, US2, US3).
- The size preference persists across reload and falls back safely on absent/invalid values.
- A size change never alters gameplay state, and the gameplay save is untouched.
- The `/frontend-design` gate was cleared before implementation (FR-021).
