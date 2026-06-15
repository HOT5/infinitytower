/**
 * Player intents as pure reducers (Constitution IV): each returns a NEW state and
 * never mutates its input.
 */
import { ONE } from "../lib/decimal";
import type { GameContent, GameState } from "./economy";
import { clickValue, nextCost, ownedOf } from "./economy";

/**
 * Apply one manual click: essence += clickValue, stats.totalClicks += 1.
 * Returns a new state.
 */
export function applyClick(state: GameState, content: GameContent): GameState {
  const gain = clickValue(state, content);
  return {
    ...state,
    essence: state.essence.add(gain),
    stats: {
      ...state.stats,
      totalEssenceEarned: state.stats.totalEssenceEarned.add(gain),
      totalClicks: state.stats.totalClicks + 1,
    },
  };
}

/**
 * Buy one copy of a generator if affordable; otherwise return the SAME state.
 * Deducts the exact nextCost, increments owned by 1, never lets essence go
 * negative (FR-004/005/006). Cost equal to balance is affordable.
 */
export function buyGenerator(state: GameState, content: GameContent, id: string): GameState {
  const gen = content.generators.find((g) => g.id === id);
  if (!gen) return state;
  const cost = nextCost(state, content, id);
  if (state.essence.lt(cost)) return state; // cannot afford → identity
  const owned = ownedOf(state, id);
  return {
    ...state,
    essence: state.essence.sub(cost),
    ownedGenerators: { ...state.ownedGenerators, [id]: owned.add(ONE) },
  };
}

/**
 * Unlock a skill if affordable AND not already unlocked; otherwise return the SAME
 * state (FR-008/009). Deducts the cost and appends the id to unlockedSkills.
 */
export function unlockSkill(state: GameState, content: GameContent, id: string): GameState {
  const skill = content.skills.find((s) => s.id === id);
  if (!skill) return state;
  if (state.unlockedSkills.includes(id)) return state; // already unlocked → identity
  if (state.essence.lt(skill.cost)) return state; // cannot afford → identity
  return {
    ...state,
    essence: state.essence.sub(skill.cost),
    unlockedSkills: [...state.unlockedSkills, id],
  };
}
