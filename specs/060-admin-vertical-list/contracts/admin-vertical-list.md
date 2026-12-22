# Contract: Admin Panel — Single Vertical Scroll List (060)

Binding layout rules for the implement step and its review. Each rule maps to
spec requirements (FR) / success criteria (SC) / design decisions
(research.md R1–R8). A diff that breaks any rule fails review.

## §1. Single vertical stack (FR-001, FR-009, SC-001)

The six section cards stack in ONE vertical column at every viewport size. No
multi-column flow (`columns`), no side-by-side arrangement, no grid/flex
row-of-cards layout is permitted for `.admin-flow`'s children. Every section
and row is reachable by vertical scrolling alone; 0 horizontal scrolls/pans.

## §2. Section order and presence (FR-002, R4)

DOM order == visual order: Currency, Ores, Equipment, Backpack, Robots,
Shafts. All six present; none merged, split, renamed, or reordered.

## §3. Width treatment (SC-003, R1 — binding design decision)

`.admin-screen` is a centered column: `max-width: 800px; margin-inline: auto`.
Header strip and cards share the same left/right edges. No new breakpoint or
media query (fixed 1280×720 stage scaled by `viewport.ts` — one value serves
all windows; FR-010 by construction). No new CSS selectors; edits are confined
to the three existing `.admin-*` rules named in plan.md.

**Revision 1 (owner override, 2026-12-22)**: the centered-column decision
is overridden — `.admin-screen` is FULL width (`max-width`/`margin-inline`
removed); `.admin-row` + `.admin-row__buttons` carry `flex-wrap: wrap`
(wrap downward, no clipping, no horizontal overflow); long sections scroll
inside their card via one shared rule (`.admin-card__body`:
`max-height: 320px; overflow-y: auto`). "No new selectors" still holds —
rev 1 adds properties to existing rules only.

**Revision 2 (owner override, 2026-12-22)**: §1's single-column,
no-side-by-side clause is overridden — short section cards tile
horizontally in a wrapping flex row container (`.admin-flow`:
`display: flex; flex-wrap: wrap; align-items: flex-start;
column-gap: 14px`; short cards `flex: 1 1 340px`, every row fully
consumed — no trailing gap at any width); tall sections (Ores, Robots)
keep their own full-width row + internal scroll via positional
selectors (`.admin-flow > .admin-card:nth-child(2)`, `:nth-child(5)`
with `flex: 1 1 100%`). The "no new selectors" clause is overridden for
this one documented positional pair; DOM order, structure, classes,
grants, and the gate are unchanged.

**Revision 3 (owner override, 2026-12-22)**: Robots joins tiling — the
positional full-width rule keeps only Ores
(`.admin-flow > .admin-card:nth-child(2)` with `flex: 1 1 100%`);
short-card basis 340px → 480px so rows pack as pairs
(Equipment+Backpack, Robots+Shafts, ~610px each) instead of a
three-card line. Equal grow / no trailing gap, internal scrolls,
wrapping, and full width all unchanged.

## §4. Row anatomy and behavior parity (FR-003, FR-004, FR-005, SC-002)

Rows, values, tags, disabled states, and grant dispatches are byte-identical
in behavior: every button dispatches the same `adminGrant` intent (same kind,
ids, amounts) through the same reducer; live readouts update from the store;
max-level and all-unlocked disabled states persist. JSX in `AdminScreen.tsx`
is NOT modified — comment-only edits permitted there.

## §5. Header and gate (FR-006, FR-007, SC-004)

Title + dashed DEV ONLY stamp + ← Back (returns to the originating screen)
unchanged. `ADMIN_ENABLED` double gate untouched; production build contains 0
admin UI strings (JSX tree-shake) and `adminGrant` still folds to a no-op;
inert `.admin-*` CSS shipping is the pre-existing, ledger-acknowledged status
quo — this feature adds no production surface.

## §6. Extensibility pattern (FR-008, SC-005, R4/§4 data-model)

A new admin feature stays exactly one more `<AdminSection>` block appended to
the list JSX. No registry, no framework, no layout machinery, no new wrapper
elements. If implementing seems to need a wrapper or new class, the design is
off-plan (research R2) — stop and re-read before proceeding.

## §7. Diff boundary and clean tree (FR-011, R8)

Changed paths: `src/ui/styles.css` (`.admin-*` rules + 2 comment blocks) and
`src/ui/screens/AdminScreen.tsx` (header doc-comment only). Everything else —
`state/`, `engine/`, `content/`, `lib/`, save schema, tests — zero diff. No
new test files (R5; CI carries the suite). Before the forced
`speckit.git.commit-push` (`git add -A`) runs: `git status --porcelain` must
show only intended paths; untracked junk (e.g. stray lockfiles) is removed
first, never committed.