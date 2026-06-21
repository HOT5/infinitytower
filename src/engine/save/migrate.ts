/**
 * Save migration pipeline (pure, Constitution V).
 *
 * `012-mining-pivot` is a HARD RESET: the v1–v4 combat schemas are not
 * upgradable to v5 (no shared fields beyond `lastTick`, and the legacy
 * content is gone). Every pre-v5 save therefore collapses to a fresh v5
 * starter mine via `discardAndSeed`. Legacy ssp/credits/skill data is
 * intentionally discarded (acknowledged in 012's quickstart Gate 6 — fresh
 * start is the spec-sanctioned outcome).
 *
 * The chain-walker loop is preserved so any future v5→v6 step plugs in by
 * adding a single entry to `MIGRATIONS`.
 */
import { miningContent } from "../../content/mining";
import { createInitialMiningState } from "../state";
import {
  CURRENT_SAVE_VERSION,
  serialize,
  type RawEnvelope,
  type SaveEnvelope,
  type SerializedState,
} from "./schema";

/**
 * Drop the loaded state entirely and re-seed a fresh v5 mine. Used by every
 * pre-v5 migration step. The savedAt anchor is reused for the new state's
 * `lastTick` so offline catch-up (Tier 1+) starts from the original save.
 */
function discardAndSeed(env: RawEnvelope): RawEnvelope {
  const fresh = createInitialMiningState(miningContent, env.savedAt);
  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: env.savedAt,
    state: serialize(fresh) as unknown as Record<string, unknown>,
  };
}

/** Exported for the migration contract — every legacy step is the same collapse. */
export const migrateV1toV5 = discardAndSeed;
export const migrateV2toV5 = discardAndSeed;
export const migrateV3toV5 = discardAndSeed;
export const migrateV4toV5 = discardAndSeed;

/**
 * Ordered migration steps keyed by the version they upgrade FROM. Every
 * legacy version jumps straight to v5 (chain-collapse); the walker exits on
 * the first step that brings `version` to CURRENT_SAVE_VERSION.
 */
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  1: migrateV1toV5,
  2: migrateV2toV5,
  3: migrateV3toV5,
  4: migrateV4toV5,
};

/**
 * Apply ordered migration steps until version === CURRENT_SAVE_VERSION.
 * Idempotent at the current version. Throws if no step exists for an older
 * version (caller treats a throw as "start fresh").
 */
export function migrate(env: RawEnvelope): SaveEnvelope {
  let current = env;
  let guard = 0;
  while (current.version < CURRENT_SAVE_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) throw new Error(`No migration step from version ${current.version}`);
    current = step(current);
    if (++guard > 100) throw new Error("Migration exceeded step limit");
  }
  if (current.version !== CURRENT_SAVE_VERSION) {
    throw new Error(`Unknown save version ${current.version}`);
  }
  return {
    version: current.version,
    savedAt: current.savedAt,
    state: current.state as unknown as SerializedState,
  };
}
