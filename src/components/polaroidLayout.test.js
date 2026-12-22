import { describe, expect, it } from "vitest";
import { polaroidRow, printHeight } from "./polaroidLayout";

describe("polaroidRow", () => {
  // Phones to the desktop column.
  for (const width of [320, 358, 480, 680]) {
    it(`fits three prints across ${width}px, each a little over the last`, () => {
      const { prints, height } = polaroidRow(width, 3);
      expect(prints[0].left).toBe(0);
      expect(prints.at(-1).left + prints.at(-1).width).toBeLessThanOrEqual(width);
      for (let i = 1; i < prints.length; i++) {
        expect(prints[i].left).toBeGreaterThan(prints[i - 1].left);
        expect(prints[i].left).toBeLessThan(prints[i - 1].left + prints[i - 1].width);
        expect(prints[i].top).not.toBe(prints[i - 1].top);
      }
      for (const print of prints) expect(print.top + printHeight(print.width)).toBeLessThanOrEqual(height);
    });
  }

  it("grows with the row, within limits", () => {
    const narrow = polaroidRow(340, 3).prints[0].width;
    expect(polaroidRow(500, 3).prints[0].width).toBeGreaterThan(narrow);
    expect(polaroidRow(3000, 3).prints[0].width).toBe(176);
  });
});
