/**
 * Where the About section's polaroids lie (Polaroids.jsx): a loose row, each
 * a little over the last and none quite level with the next. Plain math, in
 * px.
 */

// A print's paper, as shares of its width: the margin around the photo and
// the deeper one under it. The photo is 3:4.
const MARGIN_SIDE = 0.056;
const MARGIN_UNDER = 0.21;

// A print's width as a share of the row's, between these widths; the spacing,
// as a share of a print's width; and how far down each lies, likewise.
const ACROSS = 0.3;
const WIDE = [92, 176];
const SPACING = 0.93;
const DROPS = [0.1, 0, 0.16];

const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value));

/** A print's height for its width. */
export const printHeight = (width) => width * (MARGIN_SIDE + (1 - 2 * MARGIN_SIDE) * (4 / 3) + MARGIN_UNDER);

/** A print's paper margins (CSS padding) for its width. */
export const printPadding = (width) => `${MARGIN_SIDE * width}px ${MARGIN_SIDE * width}px ${MARGIN_UNDER * width}px`;

/** `count` prints, { left, top, width }, across `width` px, and the row's height. */
export function polaroidRow(width, count) {
  const print = clamp(width * ACROSS, WIDE);
  const prints = Array.from({ length: count }, (_, i) => ({
    left: i * print * SPACING,
    top: DROPS[i % DROPS.length] * print,
    width: print,
  }));
  return { prints, height: Math.max(...prints.map(({ top }) => top)) + printHeight(print) };
}
