# ADR 0001: Engine refactor approach

Date: 2027-01-02
Status: accepted (design guide: infinitytower-engine repo, docs/decision.md ADR 01 + docs/migration.md)

## Context

The shipped engine couples game rules to React state, storage side effects, and wall-clock time. The owner wants a playable version with the same behavior and UI, but running on a new underlying codebase.

## Decision

Build a second pure engine beside the shipped one (`src/engine/next/`): statically linked TypeScript modules (host, registry, stock, steam, production, legacy, vein, bridge, codecs, persistence), compiled content catalogs with namespaced IDs, seeded RNG, transactional stock operations, and an IndexedDB envelope v1 save format. The shipped engine remains the playable authority and the parity oracle until the compat layer (stage 6) cuts over. Work proceeds as stacked PRs, one stage per item, merged in order.

## Consequences

- Behavior parity is provable command by command against the oracle.
- New mechanics need module registration, not store edits.
- All profiles start fresh (owner decision 2027-01-02): no old-save migration.
- The separate timing correction requires explicit owner approval before release.
- UI and store behavior must not change during parity work; cutover happens only at stage 6.