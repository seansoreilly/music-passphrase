// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatPassphrase } from "../../api/_lib/passphrase";
import { estimateRandomBits, LOW_BITS } from "./strength";

const none = { randomWords: 0, addNumber: false, addSpecialChar: false };

describe("estimateRandomBits", () => {
  it("counts only the random parts, rounded down", () => {
    expect(estimateRandomBits(none)).toBe(0);
    expect(estimateRandomBits({ ...none, addNumber: true })).toBe(6);
    expect(estimateRandomBits({ ...none, addSpecialChar: true })).toBe(3);
    expect(estimateRandomBits({ ...none, randomWords: 1 })).toBe(12);
    expect(estimateRandomBits({ ...none, randomWords: 4 })).toBe(51);
    expect(estimateRandomBits({ randomWords: 4, addNumber: true, addSpecialChar: true })).toBe(61);
  });

  it("calls three words or fewer low, even with a number and symbol", () => {
    expect(estimateRandomBits({ randomWords: 3, addNumber: true, addSpecialChar: true })).toBeLessThan(LOW_BITS);
    expect(estimateRandomBits({ ...none, randomWords: 4 })).toBeGreaterThanOrEqual(LOW_BITS);
  });

  it("matches the number of choices the server actually draws from", () => {
    const bounds: number[] = [];
    formatPassphrase("Example", { addNumber: true, addSpecialChar: true, includeSpaces: true, charCount: 20 }, (n) => {
      bounds.push(n);
      return 0;
    });
    const serverBits = bounds.reduce((bits, n) => bits + Math.log2(n), 0);
    expect(estimateRandomBits({ ...none, addNumber: true, addSpecialChar: true })).toBe(Math.floor(serverBits));
  });
});
