# Phase 0 Research — 027 Unique Ore Icons

No NEEDS CLARIFICATION items: every owner decision is already folded into the
spec (design approved via preview v2 — "Отлично"; scope UI-only; legacy dead
keys stay; coal near-black palette; iron reuses the legacy art). This file
records the implementation-approach decisions the tasks step builds on.

## R1 — How the 46 new motifs are encoded in OreIcon.tsx

- **Decision**: extend the existing per-ore `switch` with 46 new cases (24
  `new` + 22 `redrawn` from preview v2). Pure addition — the copper, gold and
  13 legacy dead-key cases are not touched.
- **Rationale**: smallest working diff; reuses the established drawing
  language (the switch IS the existing pattern); FR-005/FR-006 (keep/reuse/
  legacy stay unchanged) are structurally guaranteed because no existing line
  changes except the one-line iron fallthrough (R2).
- **Alternatives considered**: a keyed motif-function map mirroring the
  preview's `ORES` array — rejected: it restructures the 15 existing approved
  art cases into a new shape (bigger diff, real risk to the keep-unchanged
  guarantees) for zero functional gain.

## R2 — Iron reuses the legacy iron-ore art

- **Decision**: group `case "iron":` with the existing `case "iron-ore":`
  block (fallthrough) — a one-line diff. Both keys render identical art; the
  existing `iron` palette entry already equals the preview's iron palette
  (`#e8b483/#b45309/#7c2d12`), so no palette work for iron.
- **Alternatives considered**: copying the art into a new case (duplication);
  an id-alias map (indirection for one key).

## R3 — HTML → JSX conversion of the preview motifs

Mechanical translation, zero creative latitude (FR-004 — the preview is the
binding source of truth, art is NOT re-derived):

| preview-v2.html | OreIcon.tsx JSX |
|---|---|
| `${a}` / `${b}` / `${c}` | `{m0}` / `{m1}` / `{m2}` |
| `${R}` (fill=none, round caps/joins) | existing `round` spread (identical attributes) |
| `stroke-width`, `stroke-linecap`… | `strokeWidth`, `strokeLinecap`… |
| hardcoded hex (coal sheen `#111827`/`#0b0f19`, spodumene/trona white sheen) | copied as-is — approved art |

## R4 — CI test strategy (tests run in CI only — owner policy)

- **Decision**: one new file `tests/unit/ui/OreIcon.test.tsx`, pure
  markup/DOM assertions via the established `@testing-library/react` + jsdom
  pattern (`tests/unit/ui/*.test.tsx`):
  1. **Coverage (FR-001/SC-001)**: all 49 `miningContent.oreTypes` ids render
     a dedicated motif — inner markup differs from the unknown-id fallback
     render.
  2. **Palette (FR-002/SC-002)**: all 49 ids have an `ORE_COLORS` entry that
     is not deep-equal to `FALLBACK_COLORS` (coal included).
  3. **Distinctness (FR-003/SC-003)**: all 1,176 pairs of the 49 ids render
     different motif markup — the owner's rejection criterion as a
     machine-checkable invariant.
  4. **Keep/reuse (FR-005/SC-004)**: copper and gold markup unchanged
     (inline snapshot capturing today's approved art); iron markup equals
     iron-ore markup.
  5. **Fallback retained (edge case)**: an unknown id still renders the
     generic single-vein motif + grey palette.
- **Rationale**: smallest runnable checks (Principle X); no visual-regression
  infrastructure; the assertions ARE the owner's acceptance bar.
- **Alternatives considered**: snapshotting all 49 (encodes art but does not
  express "distinct from each other" / "not the fallback"); pixel/visual diff
  (heavyweight; screenshots are the owner's last-resort check anyway).

## R5 — Dark-rock variant

No change. `dark` stays tied to the legacy `obsidian`/`voidstone` keys only;
preview v2 uses the standard `ROCK` tones for all 49 current ores (no dark
ores exist in the current universe). Matches the spec edge case.

## R6 — Palette delta (verified against the preview)

- 7 existing curated entries for current ores are byte-identical to the
  preview (lignite, chalcopyrite, iron, copper, gold, redstone, ruby) → stay
  as-is (spec assumption confirmed).
- `coal` entry changes from the grey fallback values to the preview's
  near-black `["#9ca3af", "#4b5563", "#1f2937"]` (sheen lives in the motif).
- The remaining **41** ids get new entries. Total: 41 additions + 1 update;
  the 13 legacy keys stay.

## R7 — Feature Ledger (quality gate #4)

The implement step appends a short 027 entry to `.specify/memory/roadmap.md`
after implementation (Constitution v3.0.0 replaced claude-mem with the
ledger; Principle VIII is retired).