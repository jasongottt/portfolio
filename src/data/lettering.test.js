import { describe, expect, it } from "vitest";
import { lettering } from "./lettering";

describe("lettering", () => {
  it("draws every letter, each a bit further right than the last", () => {
    let width = 0;
    let word = "";
    for (const char of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      word += char;
      const drawn = lettering(word);
      expect(drawn.d, char).not.toMatch(/NaN|undefined/);
      expect(drawn.width, char).toBeGreaterThan(width);
      width = drawn.width;
    }
  });

  it("keeps every stroke inside the word's box", () => {
    const { d, width, height } = lettering("Gottesman");
    for (const [, x, y] of d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
      expect(Number(x)).toBeGreaterThan(0);
      expect(Number(x)).toBeLessThan(width);
      expect(Number(y)).toBeGreaterThan(0);
      expect(Number(y)).toBeLessThan(height);
    }
  });

  it("leaves a gap for anything it can't draw", () => {
    expect(lettering("ON ON").width).toBeGreaterThan(lettering("ONON").width);
    expect(lettering("").d).toBe("");
  });
});
