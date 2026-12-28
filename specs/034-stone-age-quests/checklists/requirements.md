# Requirements Quality Checklist — 034 Stone Age Quests (Revision 1)

Validated against `specs/034-stone-age-quests/spec.md` (owner answers applied 2026-12-28).

## Scope & Owner Decisions

- [x] Owner Decision 1 (chapter placement): Stone Age is the first chapter; Handwork + Metallurgy cleared with an explicit function-mapping table; Steam Power kept after Stone Age; interpretation flagged for owner sign-off.
- [x] Owner Decision 2 (vending/cotton/leather/fiber): vending system explicitly excluded (verified zero code references); Coins! ships as milestone; cotton/leather/string spec'd as mock items with a placeholder gather source.
- [x] Owner Decision 3 (counts): all targets halved from GTNH; original GTNH counts kept in parentheses for audit (SC-008).
- [x] Owner Decision 4 (pickaxes): simplified single-step pickaxe recipes gate mine-copper/tin/coal and mine-iron; vein ladder untouched.
- [x] Owner Decision 5 (renumber): spec at `specs/034-stone-age-quests`; `.specify/feature.json` updated; 034 collision with `034-pickaxe-card-mats-dedup` noted (owner-chosen).

## Clarity & Completeness

- [x] All 24 quests listed with id, title, depth, prerequisite facts, required items (E/N marked, half-scale), reward text, glyph.
- [x] Every prerequisite fact id resolves to either a quest in the table or a kept Steam Power quest.
- [x] Every required item/mechanic exists today or is added in FR-008/FR-009/FR-011/FR-012 (no dangling references — FR-007).
- [x] Gate map complete (FR-010) covering all previously cleared-quest gates (q-pick, q-bronze) plus new lathe/grind gates.
- [x] Designed-out cycles documented: coal↔pickaxe deadlock, furnace build timing vs charcoal quest (Edge Cases + Progression notes).
- [x] Save migration specified (FR-015): v22→v23, lossless except deliberately stripped cleared-quest facts/counters.
- [x] Validation requirements (FR-016): registry + content validators must return []; no circular gates.
- [x] Three milestone quests use existing zero-event auto-complete; no engine change.
- [x] Frontend-design gate (FR-017) and mockup fidelity check (FR-018) required for the UI surface changes.
- [x] Owner rules captured: zero code comments (FR-019), tests CI-only, no combat/countdowns (FR-020).
- [x] Acceptance scenarios per user story; edge cases incl. Available-but-blocked (#12 iron), milestone settle timing, mock multi-gain, 24-row scrolling.

## Constraints & Boundaries

- [x] Tier 0 machine scope enforced (FR-011): Crafting Table, vanilla Furnace, Primitive Blast Furnace, hand-cranked Mortar, hammer grinding in grid, Coke Oven, Lathe/Saw; no powered machines (SC-006).
- [x] No Tinkers' Construct content anywhere (FR-001, SC-003).
- [x] Decimal wrapper for all quantities (FR-008); deterministic engine (no new engine seams — data + existing handlers only).
- [x] Glyph reuse only — no new glyph art (Assumptions).
- [x] Vein side (`src/content/veins.ts`) untouched (Assumptions).
- [x] `designs/` read-only; mock content superseded, visual language preserved (FR-018).

## Open Items (for the plan step)

- [ ] Confirm cleared-chapter interpretation (Handwork + Metallurgy cleared, Steam Power kept) — flagged in worker_done.
- [ ] Note the 034 number collision with `034-pickaxe-card-mats-dedup` on main — owner chose 034 explicitly.
- [ ] Glyph assignment per quest may be swapped within the existing 8-mask set at plan time.
- [ ] v23 migration mechanics (STEAM_SAVE_VERSION bump + strip list) planned in plan.md.