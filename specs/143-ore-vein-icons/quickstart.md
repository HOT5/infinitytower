# Quickstart: Ore/Vein Icon Set Swap — Validation Guide

Runnable validation scenarios proving the feature end-to-end. References: [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md), research D1–D9.

## Prerequisites

- Node + npm on PATH (npm only, never pnpm); repo dependencies installed (`npm ci` if needed).
- Git Bash or PowerShell for the extraction steps below.
- Tests are **CI-only** per owner policy — never run the suite locally. Local gates are typecheck, lint, build.

## 1. Pre-implement gate (mandatory first step)

Invoke `/frontend-design` with the mixed-icon-language question (research D9): designer sprite tokens beside kept chrome masks in vein rows, the ledger, and the wallet. Its binding output governs the implement step; a rejected surface keeps chrome (FR-006).

## 2. Extraction reproduction (FR-013)

From the repo root (PowerShell), reproduce the committed assets from the untouched `designs/` sources:

```powershell
$tmp = Join-Path $env:TEMP "pxo-143"; Remove-Item $tmp -Recurse -Force -ErrorAction Ignore
New-Item -ItemType Directory $tmp | Out-Null
Copy-Item designs/mine-veins.pxo "$tmp/mine-veins.zip"
Expand-Archive "$tmp/mine-veins.zip" "$tmp/unzipped"
node scripts/extract-vein-atlas.mjs "$tmp/unzipped"
```

Expected outcomes:

- `public/assets/veins/ore-atlas.png` — 400×425 PNG; spot-check slot (6,0) = `mix:Copper` (spec index 7) and slot (12,16) = `material:Zeolite` (index 269); slots (13–15,16) fully transparent.
- `src/ui/components/mine-vein-cells.json` — 269 entries; `x = column*25`, `y = row*25` for every row; re-running the script produces a byte-identical result (determinism).
- Visual verification: open `designs/mine-veins.html` beside the extracted sheet (or a scratch HTML that draws the sheet at 1:1) and compare a spread of specimens — edge cells (column 0, row 0, column 15, row 16) especially, per the spec's offset-clipping edge case. Use a **text-only subagent** for any screenshot comparison (owner rule).

## 3. Local gates (owner policy: typecheck + lint + build only)

```bash
npm run typecheck && npm run lint && npm run build
```

Expected: all green. `npm run build` also proves the PNG and JSON bundle through Vite.

## 4. Test sweep verification (CI)

- `tests/unit/vein-field-art.test.ts` — primitives' goldens kept; coin assertions recast as the atlas-absent fallback path (research D8).
- `tests/unit/vein-atlas.test.ts` — mapping coverage: 21 mixes, 5 ledger materials (124/247/162/121/146), case-insensitivity, gap ids → null, geometry.
- CI run green with no test asserting the old coin appearance as the primary path (SC-005).

## 5. In-game playtest (`/web-game-playtest`, text-only verification)

On a steam profile with identified cells:

1. **Mine tab field (US1)**: each identified 25×25 tile shows its mix's designer specimen (compare against the atlas/HTML preview per mix via subagent verdict); unidentified cells keep the rock art; the focus ring, pickaxe overlay, and character move as before.
2. **Vein rows (US2)**: a `mine-vein-{i}` row for a `Copper` cell shows the `mix:Copper` sprite; forest/riverbank/smelt/craft rows keep their current icons.
3. **Ledger (US2)**: copper/tin/iron/coal/gold rows show `material:` sprites at 20×20, pixel-crisp (no blur); wood/flint/water/clay/gravel/dirt/charcoal/ingots/science rows keep current icons.
4. **Mining behavior (US1/US3)**: mine a cell through its layers — yields, discovery, identification, layer progression, sounds, and announcements identical to pre-swap behavior.
5. **Console**: no errors, no failed asset request for `ore-atlas.png`.

## 6. Regression spot-checks (US3 / SC-003)

```bash
git diff --stat main...HEAD -- designs/ src/engine/ src/content/ src/state/ src/lib/   # expect: empty
git diff HEAD -- src/engine/save/schema.ts                                              # expect: empty (v21/v22 unchanged)
```

Contract spot-checks per contracts/ui-contract.md: 116 (canvas display-only), 118 (six-tab shell), 136/137 (square surface + geometry), 138 (forest trees), 140 (river flow) — all observable behavior unchanged. Owner visual sign-off (SC-006) closes the feature.