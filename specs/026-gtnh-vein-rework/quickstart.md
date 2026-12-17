# Quickstart / Validation Guide: GTNH Vein Rework (feature 026)

**Branch**: `026-gtnh-vein-rework` · Tests are **CI-only** (owner policy —
no local test runs). This guide lists the runnable scenarios that prove the
feature end-to-end; implementation details live in `tasks.md`, contracts in
`contracts/save-migration-v15.md`, authored numbers in `data-model.md`.

## Prerequisites

- Node/npm installed; repo on branch `026-gtnh-vein-rework` (latest main).
- `npm install` once (npm — pnpm is not installed on the owner machine).

## Gate sequence (order matters)

1. `/frontend-design` gate BEFORE any UI edit (Principle XII) — 17-shaft
   selector + 49 ore rows widening; decisions captured in
   `specs/026-gtnh-vein-rework/design-notes.md`.
2. Content edit (`src/content/mining.ts`) → module-load validation must pass
   (49-ore invariant + all inherited invariants; dev builds throw on
   violation).
3. Migration (`migrateV14toV15`, schema v15).
4. UI widening (after gate 1).
5. `/ponytail-debt` sweep over all changed files (quality gate 6).
6. Roadmap ledger row M-017.2 → ✅ + Current State snapshot (quality gate 4).

## Validation scenarios (map to CI tests)

| # | Scenario | Proves | Test home |
|---|----------|--------|-----------|
| V1 | `validateMiningContent(miningContent)` returns [] with the new data; ore count = 49 | FR-003/FR-006, SC-001/SC-002 | content-validation test |
| V2 | Enumerate shafts: 17 `MineDef`s, 1:1 with the 17 CSV rows; each node type has exactly 1 vein whose material ids ⊆ the 49 channels | FR-001, SC-001 | content test |
| V3 | Seeded deposit draws for each shaft: primary present 100%, sporadic < 25% over N seeds, identical seed+state → identical composition | FR-002, SC-003/SC-004 | vein-model test (025 helpers unchanged) |
| V4 | Starter (rusty, T1): copper shaft's chalcopyrite+copper minable; a material above thresholds yields nothing (existing rule) | US3 SC-1/SC-2, SC-006 | extract/economy test |
| V5 | Per-shaft unlock check: every shaft has ≥ 1 material with `hardnessTier ≤` the pickaxe tier its unlock rule provides | SC-006, US3 SC-3 | content test |
| V6 | v14 fixture (inventory across all 15 old ids + robots + credits + pickaxes) → `migrate`: preservation table of contracts §3; remap merges; value-preserve credit delta exact; 17 sites re-seeded; never throws | FR-008, SC-005 | `save-migration-v15.test.ts` |
| V7 | Bulk channel end-to-end (e.g. Coal): mine → inventory → backpack capacity count → `sellOre` + `sellAll` → robot fill contribution | SC-008, FR-012 | economy test |
| V8 | Traceability spot-check: 5 authored values (weight band, rareFreq, price, unlock tier, H/D tier) found in data-model tables ↔ CSV/reference §1 | FR-009, SC-007 | manual review |
| V9 | UI: shaft selector lists 17; inventory/market render 49 channels in the Charcoal Forge idiom; no 4-shaft/15-ore hardcoding | FR-011 | UI component tests |

## Manual smoke (optional, owner's machine)

`npm run dev` → new game: Copper Vein minable with the rusty pickaxe; sell
coal/lignite bulk ores; buy the iron pickaxe (15 cr) → Magnetite/Iron/Europa
unlock ladder opens as credits grow; load an exported v14 save → migrates to
v15 silently, credits/inventory/robots intact, mines immediately. (No
screenshots needed — DOM/state checks via Playwright MCP if visual check is
ever required, per the owner's screenshot rule.)

## Expected outcomes

- Typecheck/lint/test green in CI (36+ test files; new/updated migration +
  content tests).
- No resolver/`actionStages`/`veins.ts`/state-shape diffs (FR-007).
- `/ponytail-debt`: 0 unresolved `ponytail:` markers introduced (the legacy
  price table's marker is resolved or promoted per the sweep).