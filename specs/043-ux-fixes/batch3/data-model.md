# Data Model: UX Fixes Batch 3 — Settings & Dialog Polish

**Date**: 2026-12-20 · Phase 1 output for [plan.md](plan.md). No persisted
entities change: the save schema stays **v19**, the persisted format is
byte-identical, and no state fields are added. What follows are (1) the F-11
parse-step input classification and (2) the two transient UI state machines
(F-09 cloud row, F-10 export dialog) the probes assert against.

## 1. Durability-map parse step (F-11 → `schema.ts` `parsePickaxeDurability`)

Input `raw: unknown` (the `mine.pickaxeDurability` value from save data),
with `ownedIds: string[]` and `equippedId: string`. Input classification →
behavior → output:

| Input class | Example | Warn? | Seeded result |
|-------------|---------|-------|---------------|
| **Absent** (`undefined` — key legitimately omitted; what a fresh v19 serialize produces) | fresh save round-trip | **NO** (the fix) | full `durabilityMax` for every owned ∪ equipped id (documented "absent = FULL" contract) |
| Malformed non-object | `null`, `42`, `[]`, `"str"` | yes — existing message, unchanged | same full seed as today |
| Well-formed object | `{ wood: "150", iron: "300" }` | per-entry only | per-entry loop, **untouched**: unparseable/negative → full for that id + warn; above `durabilityMax` → clamp to max; unknown ids kept |

Invariants:

- **Output identity**: for every input class the returned
  `Record<string, Decimal>` is **identical to today's** — the fix removes a
  diagnostic side-effect (console.warn), never changes a value.
- **Migration interplay**: old-version saves always pass through migration,
  which seeds the map — the silent-absent branch only ever fires for
  current-version saves where serialize legitimately omitted the key.
- **Format identity**: serialize (`schema.ts:540-544`) is untouched — an
  undefined map stays omitted on write; the file bytes do not change.

## 2. Cloud-save row (F-09 → `App.tsx` settings menu)

State inputs: `tgId: number | null` (Telegram account; null outside
Telegram), `cloudSyncing: boolean`, `lastSyncedMs: number | null`.

| State | `tgId` | Button face | Enabled? | Hint under row | `aria-describedby` |
|-------|--------|-------------|----------|----------------|--------------------|
| Desktop (no account) | `null` | "Save to cloud" | no | **"Cloud sync works inside Telegram"** (`id="cloud-sync-hint"`, class `settings-menu__hint`) | → `cloud-sync-hint` |
| Account, idle | set | "Save to cloud" | yes | none | undefined |
| Account, syncing | set | "Saving…" | no | none | undefined |
| Account, synced | set | "Save to cloud" | yes | "Synced {time}" (existing, `lastSyncedMs` set) | undefined |

Invariants:

- The unavailable hint (`tgId === null`) and the sync hint (`lastSyncedMs`
  requires a successful sync, which requires `tgId`) are **mutually
  exclusive by construction** — they can never render together.
- The row is never hidden (explain-not-hide, spec assumption).
- Visible hint text and the `aria-describedby` target are the **same element**
  — one source of truth, no drift possible (research R3).
- Inside Telegram (probe: init-script stub), the desktop row renders exactly
  as today.

## 3. Export dialog copy control (F-10 → `App.tsx` dialog state)

New transient React state: `copied: boolean` (component-level, reset by
`handleExport` on every dialog open — a fresh dialog always starts honest).

| `copied` | Button label | Meaning |
|----------|--------------|---------|
| `false` (initial, and after 1.5s) | "Copy" | idle |
| `true` (only inside `writeText().then()`) | "Copied" | clipboard write **succeeded**; reverts after ~1.5s |

On write **rejection** (denied permission / non-secure context): `copied`
stays `false` — the label never claims a copy that did not happen. The
manual recovery path (textarea select-on-focus + Ctrl+C, keep-as-is) is
unaffected by the button's existence.

Dialog layout order (stacked, existing full-width idioms — research R4):

1. `h2.settings-menu__title` "Export save" (existing)
2. `textarea.save-code-area` readonly, select-on-focus (existing, keep-as-is)
3. **`button.settings-menu__item.sketch-btn` "Copy"/"Copied"** (new)
4. `button.settings-menu__close.sketch-ghost` "Close" (existing)

Keyboard contract: the enabled Copy button is matched by batch-1's focus-trap
selector (`button:not([disabled])…`) automatically; Escape closes the
topmost layer only; backdrop-click closing unchanged — no keyboard code
changes in this batch.