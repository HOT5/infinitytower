import { createInitialState } from "../../../src/engine/state";
import { toEnvelope, type RawEnvelope } from "../../../src/engine/save/schema";
import type { GameContent, GameState } from "../../../src/engine/model";

export function freshState(content: GameContent, nowMs = 0): GameState {
  return createInitialState(content, nowMs);
}

export function freshV2Envelope(content: GameContent, nowMs = 0): RawEnvelope {
  return toEnvelope(freshState(content, nowMs), nowMs) as unknown as RawEnvelope;
}
