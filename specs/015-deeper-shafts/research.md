# Phase 0 — Research: Deeper Shafts Expansion

**Feature**: `015-deeper-shafts` · **Date**: 2026-06-24 · **Spec**: [spec.md](./spec.md)

## Decision 1: Model deeper shafts as additional authored mine entries

**Decision**: Reuse the existing mine/activeMine seam and add at least two authored deeper shaft definitions in `content/mining.ts`, each with its own node type(s), regen mix, unlock rule metadata, and summary fields.

**Rationale**: The current state already switches `activeMineId`; extending content is the smallest additive change and stays aligned with Constitution II + XI.

**Alternatives considered**:
- Add a separate `shaft` subsystem with adapters to `mine` (rejected: extra indirection for same concept).
- Hardcode deeper-shaft logic in UI/store only (rejected: violates data-driven content).

## Decision 2: Persist explicit shaft unlock state and validate active shaft on load

**Decision**: Add `unlockedShaftIds` (or equivalent keyed unlock map) to persisted state, default starter as unlocked, and guard active shaft selection so invalid/unlocked states fall back safely to starter.

**Rationale**: Meets FR-003/004/012 and SC-004 while preserving deterministic behavior and load safety.

**Alternatives considered**:
- Derive unlocks from transient stats each render (rejected: brittle across save/load and milestone changes).
- Store only active shaft with no unlock state (rejected: cannot represent lock/unlock visibility history).

## Decision 3: Richer veins are authored value differences only (no hidden multipliers)

**Decision**: Encode deeper richness through per-shaft node `regenMix` and ore price composition already in content, and validate richer expected value through deterministic seed runs.

**Rationale**: Directly satisfies FR-007/008 and SC-002 while preserving existing extraction determinism (FR-009).

**Alternatives considered**:
- Apply runtime “depth bonus” multipliers (rejected: hidden modifiers violate FR-008).
- Introduce new random richness events (rejected: unnecessary complexity and replay risk).

## Decision 4: Unlock checks are milestone-based and evaluated in deterministic reducer paths

**Decision**: Define unlock rules as declarative thresholds (credits, upgrades, extraction counts), and evaluate them on player actions that already mutate progression state.

**Rationale**: Keeps unlock transitions immediate (edge case: multiple unlocks at once) without introducing polling loops.

**Alternatives considered**:
- Time-based unlocks (rejected: weak player agency).
- Background tick unlock checks (rejected: needless runtime churn).

## Decision 5: Save migration v6→v7 is preserving

**Decision**: Migrate existing saves by seeding unlock state with starter unlocked, initializing deeper shafts as locked unless explicit legacy mapping exists, and preserving inventory/credits/equipped tier/RNG/market values.

**Rationale**: Preserves prior progress and avoids data loss per Constitution V.

**Alternatives considered**:
- Reset to fresh state on version bump (rejected: violates save sanctity for non-pivot features).
- Partial migration dropping active shaft validity checks (rejected: can strand players in invalid state).

## Decision 6: Shaft selection/summaries live on Mine screen, manual switch only

**Decision**: Add a concise shaft selector on `MineScreen` showing locked/unlocked state, richness tier, and dominant ore channels; switching is explicit user action.

**Rationale**: Matches FR-005/011 and assumption that unlock does not auto-switch active shaft.

**Alternatives considered**:
- Auto-switch to newest unlocked shaft (rejected by spec assumption).
- Put selector on separate screen (rejected: slower loop and unnecessary navigation overhead).
