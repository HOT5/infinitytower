/**
 * GameState construction (pure). createInitialState produces a valid, fresh dao at
 * version = CURRENT_SAVE_VERSION (FR-003). No clock read here — `nowMs` is supplied.
 */
import { ZERO, d } from "../lib/decimal";
import { generateZoneRun } from "./encounters";
import { createRng } from "./rng";
import { deriveStats } from "./stats";
import type { Attributes, GameContent, GameState } from "./model";
import { CURRENT_SAVE_VERSION } from "./save/schema";

/** Build a fresh GameState: a level-1 dao on Floor 0 / Zone 1 with full HP/MP. */
export function createInitialState(content: GameContent, nowMs: number): GameState {
  const { baseStr, baseAgi, baseInt } = content.tuning;
  const attributes: Attributes = { str: d(baseStr), agi: d(baseAgi), int: d(baseInt) };
  const derived = deriveStats(attributes, content);
  const rng = createRng(nowMs);
  const generated = generateZoneRun(content, 0, 0, rng);
  const firstEnemy = generated.run.roster[0];

  return {
    version: CURRENT_SAVE_VERSION,
    spiritStones: ZERO,
    player: {
      level: d(1),
      xp: ZERO,
      attributes,
      unspentPoints: ZERO,
      currentHp: derived.maxHp,
      currentMp: derived.maxMp,
    },
    position: { floorIndex: 0, zoneIndex: 0, enemyIndex: 0 },
    enemyHp: firstEnemy ? firstEnemy.maxHp : ZERO,
    skills: {},
    rng: generated.rng,
    activeRun: generated.run,
    clearedZones: [],
    stats: {
      totalSpiritStonesEarned: ZERO,
      totalEnemiesDefeated: 0,
      totalPunches: 0,
    },
    lastTick: nowMs,
  };
}
