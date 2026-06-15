/**
 * Save migration pipeline + content reconciliation (pure, Constitution V).
 *
 * `migrate` applies ordered steps v(n) -> v(n+1) until version === CURRENT.
 * MVP has no steps (v1 is the baseline); each future schema bump adds one pure
 * step here plus a test. `reconcileWithContent` drops unknown/duplicate ids so a
 * retired or renamed content entry can never corrupt a load.
 */
import type { GameContent, GameState } from "../economy";
import { CURRENT_SAVE_VERSION, type SaveEnvelope } from "./schema";

/** Ordered migration steps keyed by the version they upgrade FROM. Empty for MVP. */
const MIGRATIONS: Record<number, (env: SaveEnvelope) => SaveEnvelope> = {
  // 0: (env) => ({ ...env, version: 1, state: /* upgrade */ env.state }),
};

/**
 * Apply ordered migration steps until version === CURRENT_SAVE_VERSION.
 * Idempotent at the current version. Throws if no step exists for an older
 * version (caller treats a throw as "start fresh").
 */
export function migrate(env: SaveEnvelope): SaveEnvelope {
  let current = env;
  let guard = 0;
  while (current.version < CURRENT_SAVE_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) {
      throw new Error(`No migration step from version ${current.version}`);
    }
    current = step(current);
    if (++guard > 100) throw new Error("Migration exceeded step limit");
  }
  return current;
}

/**
 * Drop unknown generator/skill ids and dedup skills against current content,
 * so retired/renamed content can't corrupt a load. Pure.
 */
export function reconcileWithContent(state: GameState, content: GameContent): GameState {
  const knownGenerators = new Set(content.generators.map((g) => g.id));
  const knownSkills = new Set(content.skills.map((s) => s.id));

  const ownedGenerators: Record<string, typeof state.essence> = {};
  for (const [id, count] of Object.entries(state.ownedGenerators)) {
    if (knownGenerators.has(id)) ownedGenerators[id] = count;
  }

  const seen = new Set<string>();
  const unlockedSkills: string[] = [];
  for (const id of state.unlockedSkills) {
    if (knownSkills.has(id) && !seen.has(id)) {
      seen.add(id);
      unlockedSkills.push(id);
    }
  }

  return { ...state, ownedGenerators, unlockedSkills };
}
