import { CURRENT_SAVE_VERSION } from "./schema";
import type { RawEnvelope } from "./schema";

export function migrate(envelope: RawEnvelope): RawEnvelope {
  if (envelope.version === CURRENT_SAVE_VERSION) return envelope;
  throw new Error(`Unsupported save version ${envelope.version}; expected ${CURRENT_SAVE_VERSION}`);
}
