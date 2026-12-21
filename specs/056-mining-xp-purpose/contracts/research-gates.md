# Contract: Research Level Gates

## §1 `buyResearchNode(state, content, nodeId): MiningState`

Reject order (each → same state reference, nothing consumed):

1. unknown nodeId
2. already researched
3. missing prerequisite
4. **mining level below `minMiningLevel`** (derived via `miningLevelFromXp(state.mine.miningXp ?? ZERO)`)
5. insufficient research points

On success: deduct cost, append id (unchanged from 030).

## §2 `researchNodeViews(state, content): NodeView[]`

`NodeView = { node, status, missingPrereqIds, requiredLevel: number | null, levelBlocked: boolean }`

- `requiredLevel` = `node.minMiningLevel ?? null`.
- `levelBlocked` = `requiredLevel !== null && currentLevel < requiredLevel`.
- `status` stays prereq-driven: `researched` | `available` | `locked`.
- UI: prereq reason first; when `levelBlocked`, render
  `Requires Mining level X — you are Y`.

## §3 Validation

`validateMiningContent`: `minMiningLevel`, when present, must be an integer
in [1, 99]; otherwise a problem entry (load-time failure).

## §4 Tests (CI-only)

- Gate rejects at level gate−1 for 8/10/15/20, succeeds at the gate with
  prereqs + RP met; `efficient-mining` ungated.
- Reject order: level check precedes cost (level below + insufficient RP →
  rejected, and state unchanged); already-researched precedes level.
- `researchNodeViews` exposes `requiredLevel`/`levelBlocked` for all five
  nodes; prereq reason and level reason both present when both apply.
