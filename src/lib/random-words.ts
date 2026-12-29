/**
 * Random words added to a passphrase. Everything here runs in the browser: the
 * words are never sent to the server, stored or logged.
 */

export const MAX_RANDOM_WORDS = 4;

/** Fills the array with cryptographically secure random values. */
export type RandomFill = (target: Uint32Array) => void;

const cryptoFill: RandomFill = (target) => {
  crypto.getRandomValues(target);
};

/** Uniform integer in [0, size). Rejection sampling avoids modulo bias. */
export function randomIndex(size: number, fill: RandomFill = cryptoFill): number {
  const range = 0x1_0000_0000;
  const limit = range - (range % size);
  const buffer = new Uint32Array(1);
  do {
    fill(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % size;
}

export function pickWords(list: readonly string[], count: number, fill?: RandomFill): string[] {
  return Array.from({ length: count }, () => list[randomIndex(list.length, fill)]);
}

/**
 * Adds the words after the passphrase. Without spaces each word is capitalised,
 * so different word choices can never run together into the same string.
 */
export function appendWords(base: string, words: readonly string[], includeSpaces: boolean): string {
  if (includeSpaces) return [base, ...words].join(" ");
  return base + words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join("");
}

/** Keeps a stored or submitted count within 0 to MAX_RANDOM_WORDS. */
export function clampWordCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) return 0;
  return Math.min(Math.max(value, 0), MAX_RANDOM_WORDS);
}
