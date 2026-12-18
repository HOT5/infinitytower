# Quickstart — validating 027 Unique Ore Icons

## Prerequisites

- Repo `C:/Users/danii/orca/infinitytower`, branch `027-unique-ore-icons`
  (base: latest origin/main). Run `git fetch --all --prune` first.
- **npm** — pnpm is not installed on the owner's machine. `npm install` if
  `node_modules` is absent.

## Automated checks

1. `npm run typecheck` and `npm run lint` — green locally (allowed).
2. **Tests run in CI only** (owner policy — never run vitest locally in a
   worker). After the branch is pushed, GitHub Actions runs
   `tests/unit/ui/OreIcon.test.tsx`, which asserts (research R4):
   - 49/49 ids render a dedicated motif (not the fallback);
   - 49/49 ids resolve to a curated palette (not `FALLBACK_COLORS`);
   - all 1,176 id pairs render distinct motif markup;
   - copper/gold art unchanged; iron art === iron-ore art;
   - unknown ids still fall back gracefully.

## Visual validation (programmatic first — owner policy)

1. `npm run dev` → open the game (do NOT disturb the owner's own dev server
   session; close your terminal when done).
2. Check ores on every surface at its real size: admin list (16), vein card
   (46), swing feedback (30), ops column (26), market (40), inventory
   (56/36/28), App header (20).
3. Compare the rendered set against
   `specs/027-unique-ore-icons/preview-v2.html` (open it in a browser — 49
   cards with tags). Expected: 49 distinct icons, 49/49 match the approved
   motif + palette; copper/gold/iron visually unchanged; coal near-black
   with sheen.
4. Screenshots only as a last resort: if programmatic checks cannot answer,
   a fresh-context subagent takes at most two (before/after) and returns a
   text verdict only. More than two → ask the owner first.

## Expected outcomes

- SC-001…SC-005 hold; SC-006 (blind 5/5 identification) is a human review
  step at PR time, not CI.
- Diff confined to `src/ui/components/OreIcon.tsx`,
  `src/ui/components/oreColors.ts`, `tests/unit/ui/OreIcon.test.tsx` (+
  roadmap ledger entry).