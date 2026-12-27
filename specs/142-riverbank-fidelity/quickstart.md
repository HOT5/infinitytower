# Quickstart Validation Guide: Forest Riverbank Fidelity

Validation scenarios proving the feature end-to-end. Prerequisites: Node + npm installed; branch `HOT5/142-riverbank-fidelity` checked out; implementation complete.

## Local gates (allowed everywhere)

```bash
npm run typecheck
npm run lint
npm run build
```

The full test suite runs in CI only (owner rule) — do not run `npm test` locally. npm only; never pnpm.

## Playtest pass (invoke /web-game-playtest before declaring verified)

Start the dev server (`npm run dev`) and drive the real game. Never touch the owner's dev server on 5173 if one is running — use a distinct port.

1. **Fresh profile → Forest tab**: six visible buttons in the action panel (Cut wood, Gather flint, Fill up bucket, Dig clay, Dig gravel, Dig dirt); the scene canvas shows the flint-shard cluster on the footpath at the left.
2. **Riverbank grants (SC-001)**: press each riverbank button once — Inventory/steam stock rises exactly +1 Clay, +1 Gravel, +1 Dirt; the announcement area shows "Dug 1 clay." / "Collected 1 gravel." / "Dug 1 dirt."; each press plays its in-scene response (bucket scoop + ripples; shovel cut + crumbs; stone lift; shovel cut + dark clods).
3. **Water gate (SC-003)**: pre-bronze, "Fill up bucket" shows the locked look and "Alloy bronze to unlock this." reason; pressing announces the prerequisite and gathers 0 Water. Alloy bronze (existing walkthrough), then one press adds exactly 5 Water with the bucket response. The Power tab "Draw water" row still works identically.
4. **Flint (SC-004)**: press "Gather flint" — +1 Flint, announcement "Gather flint accepted." unchanged, and the shard pop plays on the path.
5. **Display-only canvas (SC-002)**: click/tap the scene canvas — nothing gathers, no animation starts.
6. **Reduced motion**: enable `prefers-reduced-motion`, repeat 2 and 4 — static poses (no motion), grants and announcements identical.
7. **Rapid presses**: hammer each button and hold Enter — one grant per activation, responses stay independent; no stuck state.
8. **Tab switch mid-animation**: press a riverbank button, immediately switch tabs and back — scene unmounts cleanly, resting scene on return, no console errors.
9. **Reload persistence**: gather clay + water, reload — stocks persist; buttons return to normal (or locked) state.
10. **Viewports (SC-005)**: at 1440, 959, 470, 365 the six tabs keep the square scene surface, the Forest canvas stays 500×500, and the six buttons wrap inside the panel.

Verification is text-only (owner rule): report findings as prose, never screenshots in the main context.

## CI-side checks (Vitest, run by CI only)

- `tests/unit/ui/SteamMvpScreen.test.tsx` — appended forest-scene describes: six labeled buttons; per-press grants + announcements; water gate before/after bronze; zero interactive elements inside `.forest-scene`; `data-forest-flint` counter per flint press; existing display-only canvas test still passes.
- `tests/unit/ui/forestScene.test.ts` — flint painter stubKit check (deterministic, error-free, resting pose when inactive).
- `tests/unit/content/steam-content.test.ts` — unchanged; source ids untouched.
- `tests/smoke/app.test.tsx` — combat-word gate must stay green (new labels contain no forbidden words).

## Cross-references

- Exact strings and DOM ids: [contracts/ui-contract.md](./contracts/ui-contract.md)
- Shapes and constants: [data-model.md](./data-model.md)
- Rationale for each decision: [research.md](./research.md)