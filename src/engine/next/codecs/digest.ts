import { Decimal } from "../decimal";

export function stableText(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    entry instanceof Decimal ? entry.toString() : entry,
  );
}

export function digest(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}

export function digestValue(value: unknown): string {
  return digest(stableText(value));
}