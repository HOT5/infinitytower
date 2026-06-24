# Contract: Shafts Progression & Selection

## Purpose
Define unlock + selection behavior for starter/deeper shafts.

## Inputs
- Authored shaft definitions (including unlock rules and summaries)
- Current player progression state
- Current unlock state

## Behavioral Contract

1. Locked shafts are visible but non-selectable.
2. When unlock conditions become true, shafts transition to unlocked immediately.
3. If multiple unlocks become true in one state transition, all unlock in deterministic authored order.
4. Active shaft changes only from explicit user selection.
5. Mining actions always resolve against active shaft site/node context.
6. Unlocking a shaft does not force active shaft change.

## UI Contract
- Selector row per authored shaft:
  - `name`
  - `lock-state` (Locked/Unlocked)
  - `summary.richnessTier`
  - `summary.dominantOreIds` (formatted labels)

## Invariants
- `activeShaftId` must be in unlocked set.
- starter shaft must always be unlocked.
- selector ordering is stable across sessions.
