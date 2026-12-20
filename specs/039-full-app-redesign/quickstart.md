# Quickstart: Validating the 039 Mock Set

Guide for proving the feature works end-to-end. Implementation details live in
[data-model.md](./data-model.md); the navigation matrix in
[contracts/hash-navigation.md](./contracts/hash-navigation.md); tokens in
[contracts/design-tokens.md](./contracts/design-tokens.md).

## Prerequisites

- Repo checkout on `HOT5/039-redesign` with `npm install` done (Playwright is
  an existing devDependency; chromium browsers installed under
  `%LOCALAPPDATA%/ms-playwright` — verified 2026-12-20).
- The deliverable exists: `docs/mocks/039/index.html` + `walk.mjs`.
- No dev server, no build step, no npm scripts — the mocks are static.

## 1. Automated walk (SC-001…SC-004, SC-006, FR-017)

```bash
node docs/mocks/039/walk.mjs
```

Run from the repo root (the script resolves `playwright` from the repo's
`node_modules`). Expected: a per-surface pass table — 12 hashes × the checks
listed in the hash-navigation contract — ending in `ALL PASS` and exit code
0. Any failure prints the surface, check name, and the offending value
(missing section, h-scroll at 360px, < 44px target, console error, external
request, combat-word match, font/color audit miss).

Note: this is the spec-mandated artifact validation tool (FR-012), not part of
the repo vitest suite — the owner's "tests in CI only" rule governs `npm test`
(`tests/`), which this feature does not touch (FR-015).

## 2. Offline / file:// check (SC-003, US4)

Open `docs/mocks/039/index.html` directly in a browser (double-click /
`file://` URL) with the network disabled (devtools → network → offline, or
airplane mode on the phone). Expected: fonts, icons, ring gauge, and all
sections render fully; devtools shows zero network requests.

## 3. Phone review (SC-005, US1 — manual, owner)

Send `index.html` as a single attachment (chat/mail/cloud). On the phone:

1. Open it; confirm the landing shows the strip (credits 1.24K, RP 30,
   Lv 12 + XP bar, Iron Shafts), the bottom thumb bar (7 tabs), and the Mine
   hero: ring gauge at 62%, one dominant Swing button, shaft rows below.
2. Tap Swing a few times: ring steps down, "+N" floats, vein readout ticks.
3. Walk every tab; confirm no horizontal scroll at the phone's width
   (≥ 360px), all tap targets comfortable.
4. Gear → settings → each dialog; open admin from settings; confirm the
   developer-only banner.

## 4. Copy pass (SC-007, FR-013/FR-017 — manual + scripted, US5)

Run AFTER all sections are drafted, BEFORE the feature commit (research R8):

1. **Filler grep** over `index.html` visible text — must find zero matches:
   `seamless|robust|leverage|dive into|embark|elevate|unleash|game-changer|
   next level|take your|welcome to|simply|easy-to-use|cutting-edge|
   state-of-the-art|powerful|awesome|amazing|blazing|lightning-fast|
   unlock the power|in today's world|whether you're` — plus no `!` and no
   rhetorical `?` in UI copy.
2. **Combat regex** (FR-017): `/\b(enem(y|ies)|\bHP\b|attack|defen[cs]e|
   fight\w*|combat)\b/i` — zero matches in markup and rendered text.
3. **Manual read** of every label, button, tooltip, toast, empty/locked
   state: plain verbs, sentence case, names what the player controls; locked
   states say what unlocks them and where; no hedging, no self-praise.

Fix findings in one edit pass, then re-run the walk (step 1).

## 5. Color/type audit spot-check (SC-006)

The walk asserts body background = `rgb(10, 14, 24)` and the font stack.
Manual spot-check in devtools on any surface: computed `font-family` resolves
to IBM Plex Mono (or the monospace fallback if inlining failed — layout must
not collapse); every saturated color on screen traces to the cyan/violet
hue-locked table in the design-tokens contract.

## Expected outcomes → success criteria map

| Criterion | Proven by |
|---|---|
| SC-001 (11 surfaces ≤ 2 interactions) | walk step 1 (hash table) + contract depth proof |
| SC-002 (zero dead links/errors) | walk step 1 (console + fallback routing) |
| SC-003 (zero external requests) | walk step 1 + offline check step 2 |
| SC-004 (360px, no h-scroll, ≥44px) | walk step 1 (geometry assertions) |
| SC-005 (owner phone review) | step 3 (manual) |
| SC-006 (palette/type audit) | walk step 1 + step 5 |
| SC-007 (zero filler phrases) | step 4 (scripted + manual) |