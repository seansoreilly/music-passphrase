// @vitest-environment node
import { describe, expect, it } from "vitest";
import { appendWords, clampWordCount, pickWords, randomIndex, type RandomFill } from "./random-words";
import { WORDS } from "./eff-wordlist";

const sequence = (...values: number[]): RandomFill => (target) => {
  const next = values.shift();
  if (next === undefined) throw new Error("sequence exhausted");
  target[0] = next;
};

describe("word list", () => {
  it("has exactly 7,776 distinct lowercase words", () => {
    expect(WORDS).toHaveLength(7776);
    expect(new Set(WORDS).size).toBe(7776);
    expect(WORDS.every((word) => /^[a-z]+(-[a-z]+)?$/.test(word))).toBe(true);
  });
});

describe("randomIndex", () => {
  it("rejects values in the biased tail and draws again", () => {
    const limit = 2 ** 32 - (2 ** 32 % 7776);
    expect(randomIndex(7776, sequence(limit, 0xffffffff, 7777))).toBe(1);
    expect(randomIndex(7776, sequence(limit - 1))).toBe(7775);
  });

  it("uses the crypto source by default and stays in bounds", () => {
    for (let i = 0; i < 1000; i++) {
      const value = randomIndex(5);
      expect(value >= 0 && value < 5).toBe(true);
    }
  });
});

describe("appendWords", () => {
  it("separates words with spaces, or capitalises them without", () => {
    const words = pickWords(["apple", "t-shirt"], 2, sequence(0, 1));
    expect(appendWords("Base", words, true)).toBe("Base apple t-shirt");
    expect(appendWords("Base", words, false)).toBe("BaseAppleT-shirt");
    expect(appendWords("Base", [], false)).toBe("Base");
  });
});

describe("clampWordCount", () => {
  it("allows 0 to 4 whole words only", () => {
    expect([0, 4, 9, -1].map(clampWordCount)).toEqual([0, 4, 4, 0]);
    expect([2.5, "3", null, Number.NaN].map(clampWordCount)).toEqual([0, 0, 0, 0]);
  });
});
