import type { Decimal } from "../../decimal";
import type { RngState } from "../../model";
import type { VeinCell, VeinCommand } from "../../../model";

export interface VeinSlice {
  rng: RngState;
  cells: VeinCell[];
  pickaxesOwned: number[];
  characterCell: number;
}

export interface VeinSliceTransition {
  state: VeinSlice;
  blockReason: string | null;
  gain?: Record<string, Decimal>;
  spend?: Record<string, Decimal>;
}

export type { VeinCell, VeinCommand };