# Quickstart: Validating the 038 Mock Deliverable

Validation guide for the implement phase and for owner review. No local test suites are involved (CI-only rule); every check below is a runnable observation.

## Prerequisites

- Repo checkout on branch `HOT5/038-ui-mock-designs`, dependencies installed (`npm install`, Playwright available for renders).
- Any modern desktop browser.

## 1. Open the deliverable

1. Open `docs/mocks/038/index.html` in a browser (double-click or `file://` path). Expected: three direction cards, each with a name, a one-line idea, and a working link.
2. Open each direction link. Expected: a 1280×720 landscape stage that scales with the window, hash navigation across all 11 surfaces, no console errors.

## 2. Walk the game loop per direction

For each direction, follow one loop pass and confirm each step reads as an incremental mining game with no combat:

1. Mine screen: swing/collect action, vein with richness tier, shaft selector, equipped pickaxe state, mining XP.
2. Inventory: held ore and bars by rarity.
3. Furnace: ore-to-bar smelt flow with queue and progress.
4. Market: price bars, held counts, estimated values, sell action.
5. Research: nodes with costs and state, conversion, tree progression.
6. Equipment/Shop: pickaxe ladder or automation purchases, upgrade progression.

Expected: the loop is complete and the progression arc (broke miner to deeper shafts and automation) is legible.

## 3. Independence check (FR-001, SC-001)

Open two directions side by side. Expected: a reviewer can name at least three concrete differences in visual language, layout, or branding; no shared palette family, typeface role, layout skeleton, or brand mark.

## 4. Brand check (FR-006, SC-004)

For each direction: open `brand/symbol.svg` and `brand/lockup.svg` in a browser. Expected: legible at true 16 px (zoom out or set width), readable in one colour, distinct from the other two marks and from the current app brand (the curved pickaxe glyph in the top bar).

## 5. Copy scan (FR-008, SC-005)

Run over all mock files:

```sh
grep -rn -E "—|–" docs/mocks/038/            # em/en dashes: expect zero hits
grep -rn -i -E "\b(additionally|crucial|delve|enhance|foster|landscape|pivotal|showcase|testament|underscore|vibrant|leverage|utilize)\b" docs/mocks/038/   # AI vocabulary: expect zero hits in user-facing copy
```

Expected: zero violations. (The word "landscape" as screen orientation is a technical term; if it appears, it is reviewed, not auto-failed.)

## 6. Scope proof (FR-010, SC-006)

```sh
git diff --stat origin/main...HEAD -- src/ tests/   # expect empty output
git status --short                                  # expect only docs/mocks/038/ and specs/038-ui-mock-designs/ paths
```

## 7. Renders (FR-005)

Confirm each direction's `renders/` holds one 1280×720 PNG per surface. To regenerate:

```sh
npx playwright screenshot --viewport-size=1280,720 "file:///C:/Users/danii/orca/workspaces/infinitytower/038-ui-mock-designs/docs/mocks/038/<direction>/index.html#mine" docs/mocks/038/<direction>/renders/mine.png
```

(Or a throwaway node script with the Playwright API if the CLI form cannot load `file://` pages with hash navigation.)

## 8. Owner review handoff

The coordinator posts the results on Item 49. The owner opens the entry page, compares the three directions, and picks one (or requests rework). Nothing under `src/` is affected at any point.