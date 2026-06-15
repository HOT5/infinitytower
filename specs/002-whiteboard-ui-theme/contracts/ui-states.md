# Contract: UI States & Preserved-Behavior Invariants

**Feature**: 002-whiteboard-ui-theme | **Type**: presentational state + behavior contract

Two contracts in one document:

- **A. Visual states** each surface MUST express in the sketch language (FR-004, FR-005).
- **B. Preserved-behavior invariants** the reskin MUST NOT break (FR-002/003/008, SC-002/005).

Because this feature is presentation-only, Part B is as important as Part A: it is the
regression boundary.

---

## A. Required visual states per surface

### Tower control (`ClickTower`)

| State | Required appearance |
|-------|--------------------|
| default | rough-bordered button, inline hand-drawn tower SVG (ink), `Channel Essence` label |
| hover | subtle sketch wobble / outline emphasis (suppressed under reduced-motion) |
| active/pressed | brief press feedback (e.g., slight scale/offset) |
| focus-visible | clearly visible focus outline distinct from hover |

### Buy button (`FloorList`) and Unlock button (`SkillList`)

| State | Required appearance |
|-------|--------------------|
| affordable / enabled | hand-drawn button, ink outline + cost in `--accent-amber` |
| unaffordable / disabled | reduced opacity **and** dashed/ghosted outline (not color-only); non-interactive |
| hover (enabled) | sketch micro-motion / emphasis |
| focus-visible | visible focus outline |

### Skill card unlocked vs locked (`SkillList`)

| State | Required appearance |
|-------|--------------------|
| locked | shows Unlock button (see above) |
| unlocked | hand-drawn "✓ unlocked" mark using `--accent-green`, visibly distinct from purchasable skills |

### Footer ghost buttons (`App`)

| State | Required appearance |
|-------|--------------------|
| default | hand-drawn ghost (paper fill, ink outline) |
| Reset (destructive) | same idiom in `--accent-danger`, visibly distinct as destructive |
| hover / active / focus-visible | sketch emphasis / visible focus |

### Essence counter (`EssenceCounter`)

| State | Required appearance |
|-------|--------------------|
| normal | marker value + `Essence` label + green `/s` rate |
| large magnitude | compact notation, tabular alignment, no clip/overflow |

### Click "+N" float (`App`/Tower, P3)

| State | Required appearance |
|-------|--------------------|
| animating | hand-drawn `+N` floats up & fades near the Tower |
| reduced-motion | suppressed (no movement) |

---

## B. Preserved-behavior invariants (regression boundary)

The reskin MUST keep all of the following **byte-for-byte at the behavior level**. These are
verified by the existing test suite plus manual checks in [quickstart.md](../quickstart.md).

### B1. DOM text / accessible names (smoke-test anchors)

| Invariant | Why |
|-----------|-----|
| Text node `Essence` is present | `tests/smoke/app.test.tsx` queries `getByText("Essence")` |
| A button with accessible name matching `/channel essence/i` exists | smoke test `getByRole("button", { name: /channel essence/i })` |
| Clicking that button shows `1` then `2` from zero state | smoke test counter assertions |

> The Tower's visible label **and** `aria-label` MUST remain `Channel Essence`. Replacing the
> emoji with an SVG MUST keep the `aria-hidden` decorative icon + the text label.

### B2. Intents & props (no behavioral change — FR-002)

| Component | Must keep dispatching / accepting |
|-----------|----------------------------------|
| `ClickTower` | `onClick` → `{ type: "click" }` |
| `FloorList` | `onBuy(id)` → `{ type: "buy", id }`; `disabled` when `!affordable` |
| `SkillList` | `onUnlock(id)` → `{ type: "unlock", id }`; unlocked items show no button |
| `App` footer | Export (`exportSave`), Import (`importSave`), Reset (`{ type: "reset" }` after confirm) |

### B3. Accessibility (FR-008)

- The Essence wrapper keeps `aria-live="polite"`.
- All controls remain keyboard-operable with **visible** focus indicators.
- Decorative SVGs use `aria-hidden="true"`; no control loses its accessible name.

### B4. Numbers (FR-006)

- All values render via `formatDecimal()` (no UI-side math); tabular, compact at scale, never
  `NaN`/`Infinity`/clipped.

### B5. Engine / economy / content / save (FR-003, Constitution II–V)

- **No** edits under `src/content/`, `src/engine/`, `src/state/`, `src/engine/save/`,
  `src/lib/`.
- **No** change to `SaveEnvelope` shape or `version`; **no** new migration.
- A save exported before the reskin imports/loads afterward with no migration and no data
  loss (SC-005).

### B6. Test suite

- `npm test` (Vitest unit + smoke) passes **unchanged** — no test file is modified to
  accommodate the reskin (SC-002).
