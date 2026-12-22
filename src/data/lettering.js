/**
 * The rest of the island alphabet. The letters of JASON are the strokes the
 * islands are made from (nameIslands.js); these are the others, drawn the
 * same way, so the surname and the section headings are in the same hand as
 * the world.
 */
import { GLYPHS, RADIUS } from "./nameIslands";

const ALPHABET = {
  ...GLYPHS,
  B: {
    strokes: [
      [[2, 12.5], [9, 12.5], [12.5, 9.5], [12.5, 4], [9, 1], [2, 1], [2, 25], [9.5, 25], [13.5, 21.5], [13.5, 16], [9, 12.5]],
    ],
  },
  C: { strokes: [[[14, 5.5], [11.5, 2], [8, 1], [4.2, 3], [1.9, 8], [1.5, 14], [2.8, 20], [5.8, 24.2], [9, 25], [12.4, 23.5], [14.5, 20]]] },
  D: { strokes: [[[2, 25], [2, 1], [8, 1], [12.5, 4.5], [14.2, 13], [12.5, 21.5], [8, 25], [2, 25]]] },
  E: {
    strokes: [
      [[13, 1], [2, 1], [2, 25], [13.5, 25]],
      [[2, 12.8], [11, 12.8]],
    ],
  },
  F: {
    strokes: [
      [[13, 1], [2, 1], [2, 25]],
      [[2, 12.8], [11, 12.8]],
    ],
  },
  G: {
    strokes: [[[14, 5.5], [11.5, 2], [8, 1], [4.2, 3], [1.9, 8], [1.5, 14], [2.8, 20], [5.8, 24.2], [9, 25], [12.8, 23.4], [15, 19.5], [15, 14.5], [10, 14.5]]],
  },
  H: {
    strokes: [
      [[2, 1], [2, 25]],
      [[14, 1], [14, 25]],
      [[2, 13], [14, 13]],
    ],
  },
  I: { strokes: [[[2, 1], [2, 25]]] },
  K: {
    strokes: [
      [[2, 1], [2, 25]],
      [[13.5, 1], [2, 14.5]],
      [[6, 10], [14.5, 25]],
    ],
  },
  L: { strokes: [[[2, 1], [2, 25], [13, 25]]] },
  M: { strokes: [[[2, 25], [2.6, 1], [10, 16], [17.4, 1], [18, 25]]] },
  P: { strokes: [[[2, 25], [2, 1], [9.5, 1], [13.5, 4.2], [13.5, 11], [9.5, 14.2], [2, 14.2]]] },
  Q: {
    ellipse: GLYPHS.O.ellipse,
    strokes: [[[9.5, 18.5], [14.5, 25]]],
  },
  R: {
    strokes: [
      [[2, 25], [2, 1], [9.5, 1], [13.5, 4], [13.5, 10], [9.5, 13], [2, 13]],
      [[8, 13], [14.5, 25]],
    ],
  },
  T: {
    strokes: [
      [[1, 1], [15, 1]],
      [[8, 1], [8, 25]],
    ],
  },
  U: { strokes: [[[2, 1], [2, 18.5], [4.2, 23.2], [8, 25], [11.8, 23.2], [14, 18.5], [14, 1]]] },
  V: { strokes: [[[1, 1], [8, 25], [15, 1]]] },
  W: { strokes: [[[1, 1], [5.5, 25], [10.5, 8], [15.5, 25], [20, 1]]] },
  X: {
    strokes: [
      [[1.5, 1], [14.5, 25]],
      [[14.5, 1], [1.5, 25]],
    ],
  },
  Y: {
    strokes: [
      [[1, 1], [8, 13], [15, 1]],
      [[8, 13], [8, 25]],
    ],
  },
  Z: { strokes: [[[1.5, 1], [14.5, 1], [1.5, 25], [14.5, 25]]] },
};

// The strokes' thickness, and the space left between two letters' edges.
export const STROKE = 2 * RADIUS;
const SPACE = 3.4;
const WORD_SPACE = 9;
// Pairs that leave a hole between them at the usual spacing.
const KERN = { TA: -3.5, AT: -3.5, AC: -1.2, CT: -0.8, CO: -0.6, RO: -0.6, TT: -0.6, TE: -0.6, OT: -0.8, OJ: -1.5 };

/**
 * A word as SVG path data: { d, width, height }, in the glyphs' own units,
 * with its top-left at the origin. `tracking` is extra space per letter.
 * Anything that isn't a letter leaves a gap.
 */
export function lettering(text, tracking = 0) {
  const word = text.toUpperCase();
  let gap = 0;
  let drawn = false;
  let d = "";
  // The left edge of the next letter's strokes, by their middles.
  let left = RADIUS;
  let right = 0;
  const place = (x, y) => `${+x.toFixed(2)} ${+(y - 1 + RADIUS).toFixed(2)}`;

  [...word].forEach((char, index) => {
    if (!ALPHABET[char]) {
      gap += WORD_SPACE;
      return;
    }
    const { strokes = [], ellipse } = ALPHABET[char];
    if (drawn) left += STROKE + SPACE + tracking + gap + (KERN[word[index - 1] + char] ?? 0);
    drawn = true;
    gap = 0;
    const xs = strokes.flat().map(([x]) => x);
    if (ellipse) xs.push(ellipse[0] - ellipse[2], ellipse[0] + ellipse[2]);
    const shift = left - Math.min(...xs);
    for (const stroke of strokes) d += stroke.map(([x, y], i) => `${i ? "L" : "M"}${place(x + shift, y)}`).join("");
    if (ellipse) {
      const [cx, cy, rx, ry] = ellipse;
      d += `M${place(cx - rx + shift, cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
    }
    left = Math.max(...xs) + shift;
    right = left + RADIUS;
  });

  return { d, width: right, height: 24 + STROKE };
}
