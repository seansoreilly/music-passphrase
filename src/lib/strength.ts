import { clampWordCount } from "@/lib/random-words";

const WORD_CHOICES = 7776; // EFF large wordlist
const NUMBER_CHOICES = 90; // 10 to 99, see api/_lib/passphrase.ts
const SYMBOL_CHOICES = 8; // see api/_lib/passphrase.ts

/** Below this many bits the random part is described as low. */
export const LOW_BITS = 50;

export interface RandomParts {
  randomWords: number;
  addNumber: boolean;
  addSpecialChar: boolean;
}

/**
 * Entropy of the uniformly random parts only, rounded down. The artist-based
 * words count as zero: assume an attacker knows the artist and the method.
 */
export function estimateRandomBits({ randomWords, addNumber, addSpecialChar }: RandomParts): number {
  return Math.floor(
    clampWordCount(randomWords) * Math.log2(WORD_CHOICES) +
      (addNumber ? Math.log2(NUMBER_CHOICES) : 0) +
      (addSpecialChar ? Math.log2(SYMBOL_CHOICES) : 0)
  );
}
