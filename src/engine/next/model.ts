import type { BlockReason, SteamCommand, SteamState } from "../../engine/model";

export interface RngState {
  seed: string;
  counter: number;
}

export interface CommandEnvelope<C = unknown> {
  module: string;
  command: C;
  nowMs: number;
  sequence: number;
}

export interface HostTransition<S> {
  state: S;
  blockReason: string | null;
  facts: string[];
}

export type SteamBoundaryCommand = SteamCommand;
export type SteamBoundaryState = SteamState;

export interface SteamBoundaryTransition {
  state: SteamState;
  blockReason: BlockReason | null;
  facts: string[];
}
