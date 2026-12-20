# Research: UX Fixes Batch 3 — Settings & Dialog Polish

**Date**: 2026-12-20 · Phase 0 output for [plan.md](plan.md). Every decision
below is measured against the repo as it stands on `HOT5/043-ux-fixes`
(commit `370f171`); the spec's open judgment calls (F-11 mechanism, F-10
feedback mechanism/placement, F-09 accessible mechanism, CI-check inclusion)
are resolved here.

## R1. F-11 — Parser-side guard split (mechanism)

**Decision**: in `parsePickaxeDurability` (`src/engine/save/schema.ts:277-294`),
treat `raw === undefined` as the documented legitimate-absent case: seed full
durability for owned ∪ equipped ids **without** `console.warn`. Keep the
existing warn + seed for `null` / non-object / array, and leave the
per-entry parse/fallback loop (lines 295-314) completely untouched.

**Why parser-side, not serialize-side**: the audit's alternative ("always
serialize the map") would change the **persisted format** — every existing
save file and every round-trip output would gain a key, which FR-001 forbids
("the persisted format is unchanged") and drags in versioning questions the
diagnostic-only fix must not raise. The parser-side diff is two lines:

```ts
const absent = raw === undefined;            // documented contract: absent = FULL
if (absent || raw === null || typeof raw !== "object" || Array.isArray(raw)) {
  if (!absent) console.warn("save: mine.pickaxeDurability missing/malformed; …");
  // …existing seed block, unchanged…
}
```

The doc comment (lines 271-276: "Absent or malformed … with a warn") gets one
sentence updated to match — comments that lie are how the next bug starts.

**Verified — no CI test asserts a warn on the absent field**: grepped all of
`tests/` — every `console.warn` assertion on durability targets **malformed**
input: `save-migration-v16.test.ts:206-240` (`pickaxeDurability: 42`,
`{ wood: "abc" }`), and the "non-array ownedPickaxeIds" test
(`:197-203`) asserts seeded state but never a warn count. `save-migration-v17/v18/v19`
warn asserts are furnace/bars/miningXp — unrelated fields. The v4/v5
discard-and-seed chain never reaches this parser branch with a warn assert.
Silencing `undefined` therefore breaks nothing in CI.

**Why `undefined` specifically and not `null`**: serialize omits the key when
the map is undefined (`schema.ts:540-544` — "absent map stays absent"); a
fresh v19 save therefore parses with `raw === undefined`. `null` is a value
a hand-edited save could contain — present-but-corrupt, warn stays (spec
Edge Cases: silence scope is the absent case only).

**Alternatives considered**:
- *Serialize-side (always write the map)* — rejected: changes the persisted
  format (FR-001 violation), bigger diff, versioning questions for zero gain.
- *Silence all non-object inputs* — rejected: `null`/garbage is exactly the
  corruption warnings exist for (spec scenario 2; malformed-side tests assert
  it).

## R2. F-11 — CI check: one absent-silence assertion (inclusion)

**Decision**: add **one** small check to `tests/unit/mining/save-migration-v19.test.ts`
(the existing "current-version deserialize grace" suite, scenario 4 area):
deserialize a hand-built v19 envelope with **no** `pickaxeDurability` key,
spy `console.warn`, assert (a) zero warns, (b) full durability seeded for
owned ∪ equipped ids. Malformed-side coverage stays with the untouched v16
tests.

**Why include it at all** (spec left it optional): the fix is a **branch**
(absent → silent vs malformed → warn), and branch logic leaves one runnable
check behind (ponytail rule). The live round-trip probe proves the user-facing
outcome, but a unit assertion pins the parser contract at CI speed and fails
loudly if someone re-merges the warn into the absent path. Cost: ~15 lines in
an existing file, no new file, no fixture (the v19 file already imports
`serialize`/`deserialize` and has envelope builders).

**Placement**: `save-migration-v19.test.ts` — it is the current-version
(terminus) grace suite; the absent case only arises for current-version saves
(migration always seeds old-version saves — spec Edge Cases), so v19 is the
honest home. CI only per owner policy — no local test runs.

## R3. F-09 — Visible hint + `aria-describedby` (mechanism)

**Decision**: when `!tgId`, render under the disabled cloud button:

```tsx
{!tgId && (
  <p id="cloud-sync-hint" className="settings-menu__hint">Cloud sync works inside Telegram</p>
)}
```

and bind the button: `aria-describedby={!tgId ? "cloud-sync-hint" : undefined}`.

- **Explain-not-hide is pinned by spec** (hiding is rejected — discoverability
  + this cycle's surface-the-reason pattern, batch-2 F-05/F-08).
- **`aria-describedby` over duplicating the reason into `aria-label`**: the
  button's accessible *name* stays "Save to cloud" (what it does); the
  description carries *why it is unavailable*. One source of truth — the hint
  element — so visible text and AT text cannot drift (FR-002 "must agree" is
  structural, not duplicated). This matches the batch-2 pattern where the
  reason lives in one expression feeding both face and accessible name; here
  the idiom is description rather than label because the visible reason is a
  full sentence, and `aria-label` on a button replaces (not supplements) its
  text content.
- **Mutual exclusivity is structural**: the "Synced <time>" hint
  (`App.tsx:349-351`) renders only after `store.cloudSave()` succeeds, which
  requires `tgId` (the button is disabled without it) — so the unavailable
  hint (`!tgId`) and the sync hint (`tgId`) can never co-render. No extra
  guard needed; probe P2 asserts it.
- **Disabled-button caveat**: some AT combinations skip disabled controls;
  the probe therefore asserts the *attribute wiring* (button's
  `aria-describedby` resolves to the hint's text) plus the visible hint —
  that is the FR-002 contract as specified.
- **Copy pinning**: "Cloud sync works inside Telegram" (audit suggestion,
  spec-pinned default). The `/frontend-design` gate may refine wording;
  probes pin the final string.

**Alternatives considered**:
- *`title` attribute only* — rejected: the audit's tooltip system is a
  keep-as-is hover idiom for rows, not settings buttons; `title` is not
  reliably surfaced to AT and gives no visible hint (FR-002 needs both).
- *`aria-label` carrying the reason* — rejected above (name/description split).

## R4. F-10 — Copy button: label-swap feedback, stacked placement (mechanism)

**Decision** (~6 lines, matching the audit's quick-win estimate):

```tsx
// App component state, next to the other dialog state:
const [copied, setCopied] = useState(false);

// handleExport resets it (a fresh dialog always starts honest):
const handleExport = () => { setCopied(false); setDialog({ kind: "export", code: store.exportSave() }); };

// inside the export dialog branch, above the existing Close button:
<button type="button" className="settings-menu__item sketch-btn"
  onClick={() => { void navigator.clipboard.writeText(dialog.code).then(() => {
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  }); }}>
  {copied ? "Copied" : "Copy"}
</button>
```

- **Truthful by construction**: the label swaps only inside `.then()` — a
  rejected write (denied permission, non-secure context) leaves "Copy"
  showing. No false success is possible (FR-003 / spec scenario 3). The
  manual path (select-on-focus + Ctrl+C) is untouched, so a failed click
  still recovers.
- **Transient**: 1.5s is long enough to read, short enough not to lie about
  the clipboard's current contents; no animation → reduced-motion safe
  (batch-1 property) and zero CLS risk (the button is fixed full-width with
  `text-align: center`, so the "Copy"→"Copied" label change shifts nothing).
- **No timer cleanup**: the timeout only `setState`s on `App`, which never
  unmounts while the app runs; `handleExport` resets `copied` on every dialog
  open, and closing the dialog unmounts the button. A stale timer firing on
  a closed dialog is a no-op state write — ponytail ceiling noted; the
  upgrade path (clear on dialog change) is not worth the ref plumbing.
- **Placement — stacked is the default**: the audit says "next to Close";
  the existing dialog buttons are full-width stacked (`settings-menu__item`
  / `settings-menu__close`, `text-align: center`). Stacking Copy above Close
  needs **zero CSS**. A side-by-side row would need one new class
  (`.settings-menu__row { display: flex; gap }`) — allowed as the single CSS
  exception if the `/frontend-design` gate picks it, but stacked is the
  ponytail default and matches every other settings button.
- **Class choice**: Copy uses `settings-menu__item sketch-btn` (a primary
  action, same family as Import's "Load"); Close keeps `settings-menu__close
  sketch-ghost` (dismissal). Two different roles, two existing idioms.
- **Focus containment**: batch-1's trap queries
  `button:not([disabled]), input:not([disabled]), textarea, select`
  (`App.tsx:148-153`) — the enabled Copy button is included automatically;
  no keyboard-code change. Escape/backdrop contract untouched.

**Alternatives considered**:
- *Brief hint line ("Copied!") under the button* — rejected: extra markup +
  conditional render inside a 4-row card; the label swap says the same thing
  with one state flag. (frontend-design gate may still prefer it — the
  requirement is "transient truthful confirmation", either satisfies.)
- *`navigator.clipboard` feature-detect / fallback `execCommand`* — rejected:
  `execCommand("copy")` is deprecated; on failure the spec requires only
  "no false success + manual path intact", which the promise-rejection path
  already delivers.
- *Copy-on-textarea-click instead of a button* — rejected: FR-003 pins a
  labeled **Copy** button; invisible affordances are what this cycle removes.

## R5. Verification tooling — how the probes run

**Decision**: Playwright (existing devDependency ^1.61.1) against the
WMI-detached dev server, reusing batch-2's environment rules verbatim
(quickstart §1): fingerprint **:5174** via `--mut2: #848c9e` before reuse;
**:5173 forbidden**; throwaway probe scripts, never committed.

Per-probe mechanics:

- **Warning capture (P1)**: `page.on("console", m => …)` filtering
  `msg.type() === "warning"` across the whole round-trip flow — mirrors the
  audit's own `audit-b.json` `consoleWarnings` capture (the baseline: exactly
  1 warning, at 18.2s, during import).
- **Clipboard read (P3)**: `context.grantPermissions(["clipboard-read",
  "clipboard-write"])` on the Playwright chromium context (localhost is a
  secure context), then `page.evaluate(() => navigator.clipboard.readText())`
  and compare character-for-character with the textarea value read in the
  same page.
- **Telegram simulation (P2)**: `context.addInitScript` stubbing
  `window.Telegram.WebApp` **before app load** with the surface the app
  touches: `ready()`, `expand()`, `onEvent/offEvent` no-ops, and
  `initDataUnsafe.user.id = <number>` (`App.tsx:66-68` reads exactly these).
- **State snapshot (P1)**: credits/owned-tools/vein read from the DOM before
  export and after import-load (the audit's "round-trip restored state"
  positive must survive).
- **axe-core**: CDN v4.10.2 as audited (batch-1 rerun, P4) — no new dep.

**Alternatives considered**: manual verification via the owner — rejected:
the owner rule is programmatic probes, screenshots last resort.

## R6. Open questions resolved (consolidated)

| Question (spec pointer) | Resolution |
|--------------------------|------------|
| F-11 mechanism (Assumption "smallest-patch guidance") | Guard split in `parsePickaxeDurability` — R1. Parser-side confirmed smaller than serialize-side; format untouched. |
| F-11 CI check inclusion (Edge Cases) | One absent-silence assertion added to `save-migration-v19.test.ts` — R2. Malformed-side CI tests untouched. |
| F-09 accessible mechanism (FR-002 "name/description") | `aria-describedby` → hint element; visible + AT text share one source — R3. |
| F-10 feedback mechanism + duration (Assumption) | Transient label swap "Copy"→"Copied", 1.5s, promise-`.then()`-only — R4. frontend-design gate confirms. |
| F-10 placement (Edge Cases "row vs stacked") | Stacked Copy-above-Close, zero CSS — R4. Row allowed as the single CSS exception if the gate picks it. |
| Schema version (Assumption "no bump") | Confirmed: `CURRENT_SAVE_VERSION = 19` (`schema.ts:38`); diagnostic-only change needs no bump — R1. |
| Probe environment (Verification Approach) | :5174 fingerprint-reuse / WMI spawn, never :5173 — R5 (batch-2 rules verbatim). |