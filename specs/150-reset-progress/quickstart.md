# Quickstart Validation Guide: Reset Progress Actually Resets

Feature 150 · validation scenarios proving the fix end-to-end. Contracts:
[contracts/popover-and-reset.md](./contracts/popover-and-reset.md). Data:
[data-model.md](./data-model.md).

Owner rules baked into every scenario below: **no vision** (DOM/console
assertions only — no screenshots, no image reads), **tests run in CI only**
(local gates are typecheck + lint + build), **npm only**, zero code comments.

## 1. Local gates (after implementation)

```bash
npm run typecheck
npm run lint
npm run build
```

Expected: all green. Do not run `npm test` locally (CI is the counting authority).

## 2. Targeted Vitest files (CI; run locally only if the owner lifts the rule)

```bash
npx vitest run tests/unit/ui/SteamMvpScreen.test.tsx
npx vitest run tests/unit/mining/save.storage.test.ts tests/unit/mining/vein-save.test.ts tests/unit/steam/persistence.test.ts tests/unit/steam/legacy.test.ts tests/unit/steam/budget.test.ts
npx vitest run tests/smoke/steam-mvp.test.tsx
```

Expected: the new `describe` block in `SteamMvpScreen.test.tsx` passes
(pointerdown-then-click reset, key wipe, popover inside/outside/Escape); every
sweep file passes **unedited** (FR-009, US3).

## 3. Manual DOM verification (dev server, programmatic only)

```bash
npm run dev
```

Open the app (fixed 1280×720 viewport). In devtools console:

### 3a. Seed a progress profile

Play a few gathers/crafts, or paste any steam save. Then confirm bytes exist:

```js
["infinity-tower/070-save","infinity-tower/steam-save","infinity-tower/vein-save","infinity-tower/steam-save-backup"]
  .map(k => [k, localStorage.getItem(k) !== null])
```

### 3b. The owner's repro — one mouse click

1. Click the **Settings** chip (opens `#settings-popover`).
2. Mouse-click **Reset progress** once.

Expected in the same gesture (contract C2):

- `#feedback` (role="status") reads `Progress reset.`
- Popover hidden; focus on the Forest tab button; Forest tab active.
- `#storage-status` shows no "New profile started…" text.
- Inventory/vein/quest surfaces read fresh (steam stock 0, no discovered veins).

### 3c. Wipe + persistence

```js
["infinity-tower/070-save","infinity-tower/steam-save","infinity-tower/vein-save","infinity-tower/steam-save-backup"]
  .map(k => [k, localStorage.getItem(k)])
```

Expected: all four `null` (steam key may reappear with fresh bytes after the next
steam action or autosave — fresh bytes are acceptable per SC-002).

Reload the page → profile is still fresh (no old resources/veins reappear).
Optionally wait >30 s (autosave) or hide the tab (pagehide write) and re-check
the keys above — bytes must remain fresh, never the old profile (RC-3 guard).

### 3d. Popover contract 118 still intact

- Open Settings → mouse-click **Export save** → a `steam-save-v22.json` download
  starts (was broken by mouse before this fix).
- Open Settings → pointerdown on the page body → popover closes, focus returns to
  `#settings-toggle`.
- Open Settings → press Escape → popover closes.

### 3e. Console hygiene

No new console errors/warnings during 3b–3d (existing `[save]` warnings on
corrupt data are unrelated and pre-existing).

## 4. Scope guard check (pre-merge)

```bash
git diff --stat main...HEAD -- src/engine/save src/content src/engine/mining
git diff main...HEAD -- src/engine/save/schema.ts | grep -i version
```

Expected: empty for both (SC-004). Full diff should touch only
`src/ui/screens/SteamMvpScreen.tsx`, `tests/unit/ui/SteamMvpScreen.test.tsx`,
and this feature's `specs/150-reset-progress/` documents.